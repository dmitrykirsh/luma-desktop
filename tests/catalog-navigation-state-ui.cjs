'use strict';

const assert = require('node:assert/strict');
const { mkdtempSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { app, BrowserWindow, ipcMain, net } = require('electron');

process.env.LUMA_TEST_USER_DATA = mkdtempSync(path.join(tmpdir(), 'luma-catalog-navigation-'));
process.env.LUMA_HEADLESS_TEST = '1';
app.setPath('sessionData', process.env.LUMA_TEST_USER_DATA);
app.commandLine.appendSwitch('host-resolver-rules', 'MAP * ~NOTFOUND, EXCLUDE localhost');
const offline = async () => { throw new Error('Offline fixture'); };
global.fetch = offline;
net.fetch = offline;
require('../bypass.js');
require.cache[require.resolve('../bypass.js')].exports = () => ({ start: async () => {}, ready: () => false });
require('../main.js');

const film = (id, title, kind = 'movie', date = '2002-01-01') => ({ id, title, kind, date, rating: 7,
  origin: '', poster: '', backdrop: '', genres: [], overview: '' });
const demo = film(19, 'Тестовый фильм');
const credits = {
  actor: [film(19, 'Работа актёра'), film(19, 'Работа в сериале', 'tv')],
  director: [film(30, 'Новый фильм', 'movie', '2021-01-01'), film(31, 'Ранний фильм', 'movie', '1999-01-01'), film(32, 'Телевизионная работа', 'tv')]
};
let finishPeople, profileRetryCount = 0, creditRetryCount = 0;
const personProfile = { name: 'Тестовый человек', roles: ['actor'], bio: 'Биография. '.repeat(70) };
function ipc(channel, handler) {
  ipcMain.removeHandler(channel);
  ipcMain.handle(channel, handler);
}
ipc('api', () => ({ items: [] }));
ipc('api:post', () => ({ items: [] }));
ipc('animeon:search', () => []);
ipc('animeon:slider', () => []);
ipc('animeon:catalog', () => ({ items: [] }));
ipc('tmdb:media-search', (_e, query) => ({ items: query ? [demo] : [], page: 1, totalPages: 1 }));
ipc('tmdb:media-details', (_e, kind, id) => ({ ...film(id, 'Карточка ' + id, kind), seasons: [], actors: [], directors: [] }));
ipc('tmdb:franchise-links', () => ({ items: [] }));
ipc('people:search', () => new Promise(resolve => { finishPeople = resolve; }));
ipc('person:get', (_e, { tmdb }) => {
  if (tmdb === 406 && profileRetryCount++ === 0) return { error: 'NETWORK' };
  if (tmdb === 407 && creditRetryCount++ === 0) return { person: personProfile, creditsError: 'NETWORK' };
  return { person: personProfile, credits };
});

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
async function until(read, name) {
  const end = Date.now() + 10000;
  while (Date.now() < end) {
    const result = await read();
    if (result) return result;
    await wait(80);
  }
  throw new Error('Timed out waiting for ' + name);
}

async function check() {
  await app.whenReady();
  const win = await until(() => BrowserWindow.getAllWindows()[0], 'main window');
  assert.equal(win.isVisible(), false);
  const js = async source => {
    try { return await win.webContents.executeJavaScript(source); }
    catch (error) { throw new Error('Renderer expression failed: ' + source, { cause: error }); }
  };
  await until(() => js('Boolean(document.querySelector("#splash.gone"))'), 'startup');

  await js('document.querySelector("#searchPill").click();const input=document.querySelector("#palInput");input.value="Тест";input.dispatchEvent(new Event("input",{bubbles:true}));');
  await until(() => js('Boolean(document.querySelector("#palResults .pr"))'), 'movie search result');
  await js('document.querySelector("#palResults .pr").focus()');
  await until(() => finishPeople, 'pending people search');
  finishPeople({ people: [{ tmdb: 405, name: 'Тестовый человек', known: [] }] });
  await until(() => js('Boolean(document.querySelector("#palResults .person-row"))'), 'late people search result');
  const searchFocus = await js('document.activeElement.closest("#palResults .pr")?.querySelector("b")?.textContent || ""');
  await js('document.querySelector("#palResults .person-row").click()');

  await until(() => js('Boolean(document.querySelector("#pGrid .card"))'), 'person credits');
  await js('document.querySelector("#pSeg [data-m=director]").click(); document.querySelector("#pKindMenu [data-value=film]").click(); document.querySelector("#pSortMenu [data-value=old]").click(); document.querySelector(".person-layout [data-layout=list]").click();');
  const cardButton = await js('(()=>{const title=document.querySelector("#pGrid .card .t");const tag=title.tagName;title.click();return tag})()');
  await until(() => js('currentRoute.name==="details" && currentRoute.id==="tmdb:31"'), 'film opened from filmography');
  await js('document.querySelector("#btnBack").click()');
  await until(() => js('Boolean(document.querySelector("#pGrid .card"))'), 'person credits on Back');
  const person = await js('({mode:document.querySelector("#pSeg .on").dataset.m,kind:document.querySelector("#pKind").dataset.value,sort:document.querySelector("#pSort").dataset.value,layout:document.querySelector(".person-credits").dataset.layout,card:document.querySelector("#pGrid .card").dataset.id})');

  await js('go({name:"person",tmdb:406})');
  await until(() => js('document.querySelector("#view").textContent.includes("Не получилось открыть страницу")'), 'failed person profile');
  const retry = await js('(()=>{const button=document.querySelector("#view [data-person-retry]");button?.click();return !!button})()');
  if (retry) await until(() => js('Boolean(document.querySelector("#pGrid .card"))'), 'person profile retry');
  await js('go({name:"person",tmdb:407})');
  await until(() => js('document.querySelector("#view").textContent.includes("Не удалось загрузить фильмографию")'), 'failed filmography');
  const partial = await js('(()=>{const bio=Boolean(document.querySelector("#pBio")?.textContent);document.querySelector("[data-person-retry]").click();return bio})()');
  await until(() => js('Boolean(document.querySelector("#pGrid .card"))'), 'filmography retry');

  await js(`window.__auditPlatformCalls=[]; platformRequest=async(_platform,kind,options)=>{
    window.__auditPlatformCalls.push({kind,...options});
    const base=kind==="tv"?400:600;
    const page=Number(options.page);
    return {items:Array.from({length:28},(_,i)=>({item:tmdbMediaCard({id:base+page*30+i,kind,title:"Платформа "+kind+" "+page+" "+i,date:"2020-01-01",genres:[]})})),hasMore:page<2};
  };go({name:"home"});`);
  await until(() => js(`Boolean(document.querySelector('[data-platform="8"]'))`), 'home platforms');
  await js(`document.querySelector('[data-platform="8"]').click()`);
  await until(() => js('Boolean(document.querySelector("#platformGrid .card"))'), 'platform');
  await js(`document.querySelector("[data-kind=tv]").click();
  for(const [id,value] of [["platformGenre","35"],["platformYear","2024"],["platformSort","vote_average.desc"]]){
    const field=document.getElementById(id);field.value=value;field.dispatchEvent(new Event("change",{bubbles:true}));
  }`);
  await until(() => js(`Boolean(document.querySelector('#platformGrid .card[data-id="tmdb:tv:430"]'))`), 'filtered platform page one');
  await js('document.querySelector("#platformMore").scrollIntoView({block:"end",behavior:"instant"})');
  await until(() => js(`Boolean(document.querySelector('#platformGrid .card[data-id="tmdb:tv:460"]'))`), 'platform page two');
  const requestCount = await js('window.__auditPlatformCalls.length');
  await js(`document.querySelector('#platformGrid .card[data-id="tmdb:tv:460"] .t').click()`);
  await until(() => js('currentRoute.name==="details" && currentRoute.id==="tmdb:tv:460"'), 'platform work opened');
  await js('document.querySelector("#btnBack").click()');
  await until(() => js('Boolean(document.querySelector("#platformGrid .card"))'), 'platform on Back');
  const platform = await js('(()=>{const cards=[...document.querySelectorAll("#platformGrid .card")];return {kind:document.querySelector(".platform-types .on").dataset.kind,genre:document.querySelector("#platformGenre").value,year:document.querySelector("#platformYear").value,sort:document.querySelector("#platformSort").value,cards:cards.length,hasSecondPage:cards.some(card=>card.dataset.id==="tmdb:tv:460")}})()');

  console.log(JSON.stringify({ searchFocus, cardButton, person, retry, partial, platform }));
  assert.equal(searchFocus, 'Тестовый фильм');
  assert.equal(cardButton, 'BUTTON');
  assert.deepEqual(person, { mode: 'director', kind: 'film', sort: 'old', layout: 'list', card: 'tmdb:31' });
  assert.equal(retry, true);
  assert.equal(partial, true);
  assert.deepEqual(platform, { kind: 'tv', genre: '35', year: '2024', sort: 'vote_average.desc', cards: 56, hasSecondPage: true });
  assert.equal(await js('window.__auditPlatformCalls.length'), requestCount);
  app.exit(0);
}

check().catch(error => { console.error(error); app.exit(1); });

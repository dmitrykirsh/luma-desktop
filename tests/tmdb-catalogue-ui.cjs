'use strict';

// Desktop catalogue regression. Run with Electron, not Node.
const assert = require('node:assert/strict');
const { mkdtempSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { app, BrowserWindow, ipcMain, net } = require('electron');

process.env.LUMA_TEST_USER_DATA = mkdtempSync(path.join(tmpdir(), 'luma-tmdb-catalogue-'));
process.env.LUMA_HEADLESS_TEST = '1';
app.setPath('sessionData', process.env.LUMA_TEST_USER_DATA);
app.commandLine.appendSwitch('host-resolver-rules', 'MAP * ~NOTFOUND, EXCLUDE localhost');
const offline = async () => { throw new Error('Offline fixture'); };
global.fetch = offline;
net.fetch = offline;
require('../bypass.js');
require.cache[require.resolve('../bypass.js')].exports = () => ({ start: async () => {}, ready: () => false });
require('../main.js');

const calls = [];
const legacyLookups = [];
const lumaCatalog = [];
const curatedCalls = [];
const batchCalls = [];
const lumaShows = [];
const firstPageSize = 40;
let failFilmSearchNextPage = true;
let failNativeFilmNextPage = true;
let failSeriesWeek = true;
let resolveFilmRatings;
let releaseFilmGrid;
const lumaSections = { films: { firstId: 2000, type: 1 }, series: { firstId: 3000, type: 3 } };
const sections = {
  films: { kind: 'movie', genre: [] }, series: { kind: 'tv', genre: [] },
  cartoons: { kind: 'movie', genre: [16] }, anime: { kind: 'tv', genre: [16] }
};
const makeMedia = (section, query, page) => {
  const category = sections[section] || { kind: section === 'tv' ? 'tv' : 'movie', genre: [] };
  const upcoming = query === 'Поиск films';
  return { id: 700 + page, kind: category.kind, date: upcoming ? '2099-04-21' : '2020-01-01', title: query || 'Премьера ' + section,
    origin: '', genres: category.genre, originCountry: section === 'anime' ? ['JP'] : [], poster: upcoming ? '' : '/fixture.jpg', overview: '' };
};
function replaceHandler(channel, handler) {
  ipcMain.removeHandler(channel);
  ipcMain.handle(channel, handler);
}
function lumaCard(id, type, name) {
  return {
    id, type, name, origin_name: 'Original title', year: 2020, quality: '4K',
    poster: 'data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=', views: 100,
    kp_rating: 8.6, imdb_rating: 7.9
  };
}
replaceHandler('tmdb:media-search', (_e, query, filters) => {
  calls.push({ query, ...filters });
  const page = filters.page || 1;
  const item = makeMedia(filters.section, query, page);
  if (!sections[filters.section] || ['week', 'top'].includes(filters.feed)) {
    return { items: [item], page, totalPages: 1, totalResults: 1 };
  }
  if (filters.section === 'films' && query === 'Поиск films' && page === 2 && failFilmSearchNextPage) {
    failFilmSearchNextPage = false;
    return { error: 'NETWORK' };
  }
  const items = page === 1 ? Array.from({ length: firstPageSize }, (_, index) => index ? { ...item, id: 1000 + index } : item) : [item];
  return { items, page, totalPages: 2, totalResults: firstPageSize + 1 };
});
replaceHandler('tmdb:curated', (_e, kind, feed) => {
  curatedCalls.push({ kind, feed });
  if (kind === 'tv' && feed === 'week' && failSeriesWeek) {
    failSeriesWeek = false;
    return { error: 'NETWORK', items: [] };
  }
  const fixture = lumaSections[kind === 'tv' ? 'series' : 'films'];
  const id = fixture.firstId + (feed === 'top' ? 902 : 901);
  return { items: [{ id, kind, title: 'Подборка TMDB ' + feed, origin: 'Original title', date: '2020-01-01', poster: '/fixture.jpg', rating: 7.3 }] };
});
replaceHandler('tmdb:curated-ratings', (_e, kind, feed) => {
  const fixture = lumaSections[kind === 'tv' ? 'series' : 'films'];
  const id = fixture.firstId + (feed === 'top' ? 902 : 901);
  const ratings = [{ id, kp_rating: 8.6, imdb_rating: 7.9, quality: '4K' }];
  if (kind === 'movie' && feed === 'week' && !resolveFilmRatings) {
    return new Promise(resolve => { resolveFilmRatings = () => resolve(ratings); });
  }
  return ratings;
});
replaceHandler('api', (_e, route) => {
  const url = new URL(route, 'https://fixture.invalid');
  const category = url.searchParams.get('category');
  if (url.pathname === '/list/categories' && lumaSections[category]) {
    const filters = Object.fromEntries(url.searchParams);
    lumaCatalog.push(filters);
    const page = Number(filters.page);
    if (category === 'films' && filters.sort === 'popular' && !filters.genre && page === 2 && failNativeFilmNextPage) {
      failNativeFilmNextPage = false;
      return { error: 'NETWORK' };
    }
    const fixture = lumaSections[category];
    const base = fixture.firstId + (filters.sort === 'kp' ? 100 : filters.sort === 'imdb' ? 200 : 0) + (filters.genre ? 500 : 0);
    const ids = page === 1 ? Array.from({ length: firstPageSize }, (_, index) => base + index + 1) : page === 2 ? [base + 80] : [];
    const items = ids.map(id => lumaCard(id, fixture.type, 'Luma ' + category + ' ' + id));
    const result = { items, page, totalPages: 2, total: firstPageSize + 1, totalResults: firstPageSize + 1 };
    if (category === 'films' && filters.sort === 'popular' && !filters.genre && page === 1 && !releaseFilmGrid) {
      return new Promise(resolve => { releaseFilmGrid = () => resolve(result); });
    }
    return result;
  }
  if (url.pathname === '/list/categories' && category === 'tvshows') {
    const filters = Object.fromEntries(url.searchParams);
    lumaShows.push(filters);
    const id = filters.genre ? 580 : filters.sort === 'kp' ? 560 : 540;
    return { items: filters.page === '1' ? [{ id, name: 'ТВ-шоу Luma', type: 4, poster: '', views: 50, kp_rating: 8.5 }] : [] };
  }
  if (/^\/(?:search\?|list\/categories)/.test(route)) legacyLookups.push(route);
  return { items: [] };
});
replaceHandler('api:post', (_e, route, body) => {
  if (route !== '/info/batch') return { items: [] };
  const ids = body.ids.map(Number);
  batchCalls.push(ids);
  const items = ids.map(id => ({
    id, year: 2020, info: {
      country: ['США'],
      genre: id === 2702 ? ['Комедия'] : ['Комедия', 'Драма']
    }
  }));
  return { items };
});
replaceHandler('animeon:catalog', () => ({ items: [{ slug: 'animeon-fixture', title: 'Аниме AnimeOn', type: 7, poster: '' }] }));
replaceHandler('animeon:slider', () => []);
replaceHandler('rutube:show-groups', () => ({ groups: [] }));
replaceHandler('vk:shows', () => ({ groups: [] }));
replaceHandler('lists:get', (_e, url) => ({ list: {
  url, source: 'letterboxd', title: 'Проверочная подборка', count: 1,
  films: [{ title: 'Фильм TMDB из списка', year: 2020, kind: 'movie' }]
} }));
replaceHandler('lb:match', () => {
  legacyLookups.push('lb:match');
  return { items: [] };
});

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
async function until(read, expected, label) {
  const stop = Date.now() + 10000;
  while (Date.now() < stop) {
    if (await read() === expected) return;
    await wait(100);
  }
  throw new Error('Timed out: ' + label);
}

async function run() {
  await app.whenReady();
  let window;
  await until(() => Boolean(window = BrowserWindow.getAllWindows()[0]), true, 'main window');
  window.setSize(980, 700);
  const js = source => window.webContents.executeJavaScript(source);
  await until(() => js('Boolean(document.querySelector("#splash.gone"))'), true, 'startup');
  const cardId = () => js('document.querySelector("#tmdbCatalogGrid [data-id]")?.dataset.id || ""');
  const cardIds = () => js('[...document.querySelectorAll("#tmdbCatalogGrid [data-id]")].map(card => card.dataset.id)');
  const numberOfCards = () => js('document.querySelectorAll("#tmdbCatalogGrid [data-id]").length');
  const scrollToFurtherResults = () => js('document.querySelector("#tmdbCatalogMore").scrollIntoView({ block: "end", behavior: "instant" })');
  const shelvesVisible = () => js('Boolean(document.querySelector("#sectionWeek, #sectionTop")?.getClientRects().length)');
  const applyGenres = async (...names) => {
    await js('document.querySelector("[data-anime-genres]").click()');
    for (const name of names) {
      await js(`[...document.querySelectorAll('.genre-dialog [data-genre]')].find(button => button.dataset.genre === ${JSON.stringify(name)}).click()`);
    }
    await js('document.querySelector(".genre-dialog [data-apply]").click()');
  };
  for (const [key, { kind }] of Object.entries(sections)) {
    const prefix = kind === 'tv' ? 'tmdb:tv:' : 'tmdb:';
    const native = lumaSections[key];
    await js(`go({name:'section',key:${JSON.stringify(key)}})`);
    if (key === 'anime') {
      await until(() => js('document.querySelector("#aoPopular [data-id]")?.dataset.id || ""'), 'ao:animeon-fixture', 'default AnimeOn');
      await js('document.querySelector("[data-tmdb-provider]").click()');
    }
    if (native) {
      if (key === 'films') {
        await until(() => js('document.querySelectorAll("#sectionHighlights .card[data-id]").length'), 2, 'both TMDB shelves load before a slow native grid');
        assert.equal(resolveFilmRatings, undefined, 'optional Luma searches yield to the initial grid request');
        releaseFilmGrid();
      }
      await until(cardId, String(native.firstId + 1), 'default native ' + key);
      assert.ok(lumaCatalog.some(call => call.category === key && call.sort === 'popular' && call.page === '1'));
      if (key === 'series') {
        await until(() => js('Boolean(document.querySelector("#sectionWeek [data-retry]"))'), true, 'only the failed shelf offers retry');
        await until(() => js('Boolean(document.querySelector("#sectionTop [data-id]"))'), true, 'the other shelf still appears');
        await js('document.querySelector("#sectionWeek [data-retry]").click()');
      }
      await until(() => js('document.querySelectorAll("#sectionHighlights .card[data-id]").length'), 2, 'highlight shelves ' + key);
      assert.ok(curatedCalls.some(call => call.kind === kind && call.feed === 'week'));
      assert.ok(curatedCalls.some(call => call.kind === kind && call.feed === 'top'));
      assert.deepEqual(await js('["#sectionWeek", "#sectionTop"].map(selector => document.querySelector(selector + " [data-id]").dataset.id)'), [901, 902].map(offset => prefix + (native.firstId + offset)));
      assert.equal(await js(`(() => {
        const header = [...document.querySelectorAll('#view h2')].find(heading => heading.textContent.trim() === 'Каталог');
        const nodes = [document.querySelector('#filters'), document.querySelector('#sectionHighlights'), header, document.querySelector('#tmdbCatalogGrid')];
        return nodes.every(Boolean) && nodes.slice(1).every((node, i) => Boolean(nodes[i].compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING));
      })()`), true, 'filters, shelves, catalogue heading and grid appear in order');
      assert.match(await js('document.querySelector("#sectionHighlights").textContent'), /Подборки TMDB/);
      if (key === 'films') {
        assert.equal(await js('document.querySelector("#sectionWeek .badge.r").textContent'), '7.3', 'the TMDB score appears while Luma enrichment is pending');
        await js('void (window.weekCard = document.querySelector("#sectionWeek .card"))');
        await until(() => Boolean(resolveFilmRatings), true, 'Luma ratings request was deferred until the shelf rendered');
        resolveFilmRatings();
        await until(() => js('document.querySelector("#sectionWeek .badge.r")?.textContent'), '8.6', 'optional Luma rating enriches the existing card');
        assert.equal(await js('window.weekCard === document.querySelector("#sectionWeek .card")'), true, 'Luma enrichment preserves the original card and route');
      }
      await until(() => js('document.querySelector("#sectionWeek .badge.q")?.textContent'), '4K', 'optional Luma quality remains visible');
      assert.equal(await js('document.querySelector("#tmdbCatalogGrid .badge.r").textContent'), '8.6');
      if (key === 'films') {
        const firstPage = await cardIds();
        assert.equal(firstPage.length, firstPageSize);
        await js('void (window.catalogFirstCard = document.querySelector("#tmdbCatalogGrid [data-id]"))');
        await scrollToFurtherResults();
        await until(() => js('Boolean(document.querySelector("#tmdbCatalogRetry"))'), true, 'native next-page retry');
        assert.deepEqual(await cardIds(), firstPage, 'native page failure keeps all existing cards');
        await js('document.querySelector("#tmdbCatalogRetry").click()');
        await until(numberOfCards, firstPageSize + 1, 'native pagination');
        assert.deepEqual(await cardIds(), [...firstPage, String(native.firstId + 80)]);
        assert.equal(await js('window.catalogFirstCard === document.querySelector("#tmdbCatalogGrid [data-id]")'), true);
        assert.deepEqual(lumaCatalog.filter(call => call.category === key && call.sort === 'popular').map(call => call.page), ['1', '2', '2']);
      }
      await js('document.querySelector("#sortSeg [data-s=kp]").click()');
      await until(cardId, String(native.firstId + 101), 'Kinopoisk native sort ' + key);
      await until(shelvesVisible, true, 'rating sort keeps both curated shelves');
      await js('document.querySelector("#sortSeg [data-s=imdb]").click()');
      await until(cardId, String(native.firstId + 201), 'IMDb native sort ' + key);
      assert.equal(await js('document.querySelector("#tmdbCatalogGrid .badge.r").textContent'), '7.9');
      assert.ok(lumaCatalog.some(call => call.category === key && call.sort === 'imdb' && call.kpMin === '6'));
      if (key === 'films') {
        await applyGenres('Комедия', 'Драма');
        await until(cardId, '2701', 'native films genre intersection');
        assert.ok(lumaCatalog.some(call => call.category === key && call.genre === 'Комедия' && call.page === '1'));
        assert.ok(batchCalls.some(ids => ids.includes(2702)), 'native genre intersection checks full title metadata');
        assert.ok(!(await cardIds()).includes('2702'), 'single matching genre must not pass the intersection');
        assert.equal(await shelvesVisible(), false);
        await js('document.querySelector("[data-anime-genres]").click(); document.querySelector(".genre-dialog [data-reset]").click(); document.querySelector(".genre-dialog [data-apply]").click()');
        await until(cardId, String(native.firstId + 201), 'clearing genres restores IMDb catalogue');
        await until(shelvesVisible, true, 'clearing genres restores curated shelves');
      }
    } else {
      await until(cardId, prefix + '701', 'default ' + key);
      assert.ok(calls.some(call => call.section === key && !call.query && call.requireArtwork));
      assert.equal(await shelvesVisible(), false);
    }
    if (key === 'cartoons') {
      await js(`document.querySelector('#sortSeg [data-s="new"]').click()`);
      await until(() => calls.some(call => call.section === key && call.sort === 'new' && call.feed === 'recent' && call.requireArtwork), true, 'recent options ' + key);
      await until(cardId, prefix + '701', 'recent ' + key);
      assert.equal(await js('Boolean(document.querySelector("#sectionWeek, #sectionTop"))'), false);
    }
    const title = 'Поиск ' + key;
    const searchPages = () => calls.filter(call => call.section === key && call.query === title && !call.genre).map(call => call.page);
    await js(`{ const form = document.querySelector('#tmdbCatalogSearch'); form.querySelector('input').value = ${JSON.stringify(title)}; form.requestSubmit(); }`);
    await until(() => js('document.querySelector("#tmdbCatalogGrid .card .t")?.textContent || ""'), title, 'search ' + key);
    assert.ok(calls.some(call => call.section === key && call.query === title && call.page === 1 && !call.requireArtwork && !call.feed));
    assert.equal(await js('Boolean(document.querySelector("#sectionWeek, #sectionTop, #tmdbCatalogMore [data-page]"))'), false);
    const firstPage = await cardIds();
    assert.equal(firstPage.length, firstPageSize);
    assert.deepEqual(searchPages(), [1]);
    if (key === 'films') assert.equal(await js('document.querySelector("#tmdbCatalogGrid .card .s").textContent'), 'Премьера 21.04.2099');
    await js('void (window.catalogFirstCard = document.querySelector("#tmdbCatalogGrid [data-id]"))');
    await scrollToFurtherResults();
    if (key === 'films') {
      await until(() => js('Boolean(document.querySelector("#tmdbCatalogRetry"))'), true, 'next-page retry');
      assert.deepEqual(await cardIds(), firstPage, 'failed append leaves all loaded films in place');
      assert.deepEqual(searchPages(), [1, 2]);
      await js('document.querySelector("#tmdbCatalogRetry").click()');
    }
    await until(numberOfCards, firstPageSize + 1, 'append next page ' + key);
    assert.deepEqual(await cardIds(), [...firstPage, prefix + '702']);
    assert.equal(await js('window.catalogFirstCard === document.querySelector("#tmdbCatalogGrid [data-id]")'), true);
    const expectedPages = key === 'films' ? [1, 2, 2] : [1, 2];
    assert.deepEqual(searchPages(), expectedPages);
    assert.equal(await js('Boolean(document.querySelector("#tmdbCatalogMore button"))'), false);
    await js('document.querySelector("#main").scrollTop = 0');
    await wait(120);
    await js('document.querySelector("#main").scrollTop = document.querySelector("#main").scrollHeight');
    await wait(120);
    assert.deepEqual(searchPages(), expectedPages, 'no fetches past the final page');
    if (key === 'films') {
      await applyGenres('Комедия');
      await until(() => calls.some(call => call.section === key && call.query === title && call.genre === 'Комедия' && call.page === 1), true, 'genre reset to first page');
      await until(numberOfCards, firstPageSize, 'filtered cards replace previous pages');
      assert.equal(await js('document.querySelector(".catalog-genre-value").textContent'), 'Комедия');
    }
  }
  await js('document.querySelector("[data-anime-provider]").click()');
  await until(() => js('document.querySelector("#aoPopular [data-id]")?.dataset.id || ""'), 'ao:animeon-fixture', 'return to AnimeOn');
  await js('document.querySelector("[data-anime-all]").click()');
  await until(() => js('document.querySelector("#grid [data-id]")?.dataset.id || ""'), 'ao:animeon-fixture', 'AnimeOn catalogue');
  assert.equal(await js('document.querySelector("[data-anime-provider]").getAttribute("aria-pressed")'), 'true');
  await js('go({name:"section", key:"tvshows"})');
  const showCard = () => js('document.querySelector("#grid [data-id]")?.dataset.id || ""');
  await until(showCard, '540', 'default Luma TV shows');
  await js('document.querySelector("#sortSeg [data-s=kp]").click()');
  await until(showCard, '560', 'Luma TV shows sort');
  await js('{ const genre = document.querySelector("#showGenre"); genre.value = "Комедия"; genre.dispatchEvent(new Event("change")); }');
  await until(showCard, '580', 'Luma TV shows genre');
  assert.ok(lumaShows.some(call => call.sort === 'kp' && call.genre === 'Комедия'));
  assert.ok(lumaShows.some(call => call.page === '2'));
  await js('document.querySelector("#showsRutube").click()');
  await until(() => js('Boolean(document.querySelector("#showsContent"))'), true, 'Rutube source');
  await js('document.querySelector("#showsBack").click()');
  await until(showCard, '540', 'return from Rutube');
  await js('document.querySelector("#showsVk").click()');
  await until(() => js('Boolean(document.querySelector("#vkShowsContent"))'), true, 'VK source');
  assert.ok(!calls.some(call => call.section === 'tvshows'), 'TV shows use the Luma catalogue instead of TMDB');
  await js('window.LumaOriginals.query = async () => null; go({name:"platform",id:8})');
  await until(() => js('Boolean(document.querySelector("#platformGrid .card[data-id]"))'), true, 'platform');
  assert.ok(calls.some(call => call.section === 'movie' && call.company === 178464));
  assert.ok(calls.some(call => call.section === 'tv' && call.network === 213));
  await js('go({name:"list",url:"https://letterboxd.com/test/list/test/"})');
  await until(() => js('document.querySelector("#lGrid .card .t")?.textContent || ""'), 'Фильм TMDB из списка', 'external list');
  assert.ok(calls.some(call => call.section === 'movie' && call.query === 'Фильм TMDB из списка' && call.year === 2020));
  assert.deepEqual(legacyLookups, [], 'text search and other TMDB views do not use legacy catalogue queries');
  console.log('Luma catalogue and TMDB shelves, native and TMDB pagination, retry, filters, AnimeOn, TV shows, platform and external list checks passed');
}

run().then(() => app.exit(0), error => { console.error(error); app.exit(1); });

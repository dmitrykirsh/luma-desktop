'use strict';

// Run with electron tests/source-switch-ui.cjs. No LAN sync, external media or user profile.
const assert = require('node:assert/strict');
const { mkdtempSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { app, BrowserWindow, dialog, ipcMain, net } = require('electron');

dialog.showErrorBox = (title, text) => { console.error(title, text); app.exit(1); };
process.env.LUMA_TEST_USER_DATA = mkdtempSync(path.join(tmpdir(), 'luma-switch-'));
process.env.LUMA_HEADLESS_TEST = '1';
app.setPath('sessionData', process.env.LUMA_TEST_USER_DATA);
app.commandLine.appendSwitch('disable-background-networking');
app.commandLine.appendSwitch('no-proxy-server');
app.commandLine.appendSwitch('host-resolver-rules', 'MAP * ~NOTFOUND');
global.fetch = net.fetch = async () => { throw new Error('Offline fixture'); };
for (const [moduleName, factory] of [
  ['../bypass', () => ({ start: async () => {}, ready: () => false })],
  ['../sync', () => ({ doScan: async () => [] })],
]) {
  require(moduleName);
  require.cache[require.resolve(moduleName)].exports = factory;
}
require('../main');

const series = {
  id: 880013, kind: 'tv', title: 'Второй берег', origin: 'The Second Shore',
  date: '2024-01-12', genreIds: [18], genres: ['Драма'], originalLanguage: 'en',
  seasons: [{ season: 1, episodes: [1, 2] }, { season: 2, episodes: [1, 2, 3] }],
};
const nativeSeries = {
  id: 91402, type: 3, name: series.title, origin_name: series.origin, year: 2024,
  episodes: { 1: ['1', '2'], 2: ['1', '2', '3'] }, iframe_uri: 'https://player.invalid/title',
  info: {}, people: {},
};
const movie = {
  id: 91403, type: 1, name: 'Порог', year: 2022,
  iframe_uri: 'https://player.invalid/movie', info: {}, people: {},
};
const withSpecial = {
  ...nativeSeries, id:94996, name:'Ветер на севере', episodes:{ 1:[0,1,2] },
};
const titleId = 'tmdb:tv:' + series.id;
const vkId = '-100_234', rtId = 'a'.repeat(32);
const duration = 3765, saved = 3525;
const vkKey = 'vk~' + vkId + '~' + titleId + ':2:3';
const rtKey = 'rutube~' + rtId + '~' + titleId + ':2:3';
const history = {
  id: titleId, routeId: titleId, source: 'vk', vkId, type: 3, name: series.title,
  origin_name: series.origin, year: 2024, season: '2', episode: 3, ts: Date.now(),
};
const searches = [], playbackCommands = [], rates = [], seeks = [];
let vkAvailable = true, rtDirect = true, searchMode = 'normal';
function fake(channel, handler) {
  ipcMain.removeHandler(channel);
  ipcMain.handle(channel, handler);
}
fake('sync:state', () => ({ group: false, peers: [] }));
fake('sync:all', () => ({ ok: false }));
fake('tmdb:media-details', (_e, kind, id) => kind === series.kind && id === series.id ? series : null);
fake('tmdb:media-search', () => ({ items: [], totalPages: 1 }));
fake('tmdb:episode-detail', () => null);
fake('ratings:get', () => null);
fake('cinemeta:art', () => null);
fake('api', (_e, route) => {
  const url = new URL(route, 'https://fixture.invalid');
  if (url.pathname === '/info/' + nativeSeries.id) return nativeSeries;
  if (url.pathname === '/info/' + movie.id) return movie;
  if (url.pathname === '/info/' + withSpecial.id) return withSpecial;
  const matching = url.pathname === '/search' && [series.title, series.origin].includes(url.searchParams.get('q'));
  return { items: matching ? [nativeSeries] : [] };
});
for (const [provider, videoId] of [['vk', vkId], ['rutube', rtId]]) {
  fake(provider + ':search', (_e, query) => {
    searches.push([provider, query.title, String(query.season), String(query.episode)]);
    if (searchMode === 'error') return {error:'NETWORK'};
    const items = [{ id: videoId, title: query.title, duration, quality: 720 }];
    if (searchMode === 'missing') return {items:[]};
    if (searchMode === 'duplicate') items.push(...items);
    if (searchMode === 'unknown') items[0] = { id: provider === 'vk' ? '-998_43' : rtId, title:query.title, duration:0 };
    if (provider === 'rutube') items.push({ id: 'b'.repeat(32), title: query.title, duration: 230 });
    return { items };
  });
  fake(provider + ':stream', (_e, id) => (id === videoId || id === '-998_43') && (provider === 'vk' ? vkAvailable : rtDirect) ? 'https://player.invalid/' + provider + '.m3u8' : null);
}
fake('rutube:quality', () => 720);
fake('player:command', (_e, { c, k, v, t }) => {
  if (c === 'pause' || c === 'play') playbackCommands.push(c);
  if (c === 'set' && k === 'speed') rates.push(Number(v));
  if (c === 'seek') seeks.push(t);
});

async function until(check, label) {
  const end = Date.now() + (label==='startup' ? 35000 : 10000);
  while (Date.now() < end) {
    const result = await check();
    if (result) return result;
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  throw new Error('Timed out waiting for ' + label);
}

async function test() {
  await app.whenReady();
  const win = await until(() => BrowserWindow.getAllWindows()[0], 'main window');
  win.webContents.on('console-message', (_event,details) => {
    if (details?.level==='error' && !details.message.includes('ERR_')) console.error(details.message);
  });
  win.webContents.setBackgroundThrottling(false);
  win.setSize(1100, 740);
  const js = (fn, ...args) => win.webContents.executeJavaScript(
    '(' + fn.toString() + ')(...' + JSON.stringify(args) + ')'
  );
  const visible = selector => js(css => Boolean(document.querySelector(css)?.checkVisibility({
    visibilityProperty: true, opacityProperty: true,
  })), selector);
  async function click(selector) {
    await until(() => js(css => {
      const button = document.querySelector(css);
      if (!button || button.disabled || !button.checkVisibility({ visibilityProperty: true, opacityProperty: true })) return false;
      const rect = button.getBoundingClientRect();
      return button.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2));
    }, selector), selector);
    await js(css => document.querySelector(css).click(), selector);
  }
  const pick = provider => click('#sourceSwitch[open] [data-switch-provider="' + provider + '"]');
  const feed = (t, extra = {}) => js(async (t, d, extra) => {
    PL.feed({ t, d, p: false, wait: false, err: false, vol: 1, m: false, ...extra });
    await captureProgress();
    return PL.time()?.t;
  }, t, duration, extra);
  const playerError = () => js(() => window.dispatchEvent(new MessageEvent('message', {
    source:document.querySelector('#plFrame').contentWindow, data:{event:'playerError'},
  })));
  const speed = v => ({ v, ls:[0.5, 1, 1.25, 1.5, 2] });
  async function expectSource(source, start) {
    await until(() => js(name => playing?.watch?.source === name && window.opened?.source === name, source), source);
    const opened = await js(() => window.opened);
    assert.deepEqual([opened.season, opened.episode], ['2', '3'], 'stay on the selected episode');
    assert.equal(opened.at, start, 'seek at ' + source + ' startup');
    assert.equal(await feed(0), start, 'initial player state applies the requested seek');
    await feed(start + 1);
    assert.deepEqual(await js(() => state.history.map(h => [h.source, h.id])), [[source, titleId]],
      'commit the provider as one TMDB history entry after playback');
    return opened;
  }

  await until(() => js(() => !!document.querySelector('#splash.gone')), 'startup');
  // Hidden Electron windows throttle CSS animations to a few frames per second.
  await win.webContents.insertCSS('#sourceSwitch, #player *, .source-choose * { animation:none!important; transition:none!important }');
  await js((h, key, t, d) => {
    localStorage.setItem('luma.backgroundTrailers', '0');
    state.history = [h];
    state.sourceHistory = { [key]: h };
    state.progress = { [key]: { t, d, ts: h.ts } };
    // Keep the actual open, seek and progress logic. Only prevent navigation to media.
    const frame = document.querySelector('#plFrame');
    let url = 'about:blank';
    Object.defineProperty(frame, 'src', { get: () => url, set: value => { url = value; } });
    const open = PL.open;
    PL.open = function (at) {
      window.opened = {
        source: playing.watch.source, season: String(playing.season), episode: String(playing.episode),
        title: playing.d.id, at, url,
      };
      return open.apply(this, arguments);
    };
    openGridFilm(h.id, false);
  }, history, vkKey, saved, duration);
  await until(() => visible('#bWatch'), 'matching Luma series');
  assert.match(await js(() => document.querySelector('#bWatch').innerText), /58:45/);
  await click('#bSourceMenu');
  await pick('luma');
  await until(() => visible('#sourceSwitch [data-switch-at]'), 'transfer time option');
  assert.match(await js(() => document.querySelector('#sourceSwitch [data-switch-at]').innerText), /58:45/);
  assert.ok(await visible('#sourceSwitch [data-switch-start]'));
  await click('#sourceSwitch [data-switch-cancel]');
  assert.equal(await js(() => playing == null && state.history[0].source === 'vk'), true);

  await click('#bWatch');
  await expectSource('vk', saved);
  await feed(1234); // A backward seek must take priority over a later saved position.
  await click('#plSourceMenu');
  await pick('rutube');
  await until(() => visible('#sourceChooser .source-result'), 'Rutube results');
  assert.deepEqual(searches.at(-1), ['rutube', series.title, '2', '3']);
  await click('#sourceChooser [data-close]');
  assert.deepEqual(await js(() => [playing.watch.source, PL.time()?.t]), ['vk', 1234]);
  assert.deepEqual(playbackCommands.slice(-2), ['pause', 'play'], 'cancel resumes the interrupted player');
  await click('#plSourceMenu');
  await pick('rutube');
  await click('#sourceChooser .source-result');
  await expectSource('rutube', 1234);
  assert.equal(await js(key => state.progress[key]?.t, vkKey), 1234, 'save the outgoing VK position');

  await feed(1357);
  await click('#plSourceMenu');
  await pick('luma');
  const native = await expectSource('luma', 1357);
  assert.equal(native.title, nativeSeries.id);
  const url = new URL(native.url);
  assert.deepEqual(['season', 'episode', 't'].map(key => url.searchParams.get(key)), ['2', '3', '1357']);
  assert.equal(await js(key => state.progress[key]?.t, rtKey), 1357, 'save the outgoing Rutube position');
  assert.equal(await js(key => state.progress[key]?.t, vkKey), 1234, 'retain the old VK position');

  // Reject a too-short copy instead of seeking past its end. Cancel keeps the player.
  await js(() => PL.feed({ t: 1460, d: 3765, p: true, wait: false, err: false, vol: 1, m: false }));
  const beforeCancel = playbackCommands.length;
  await click('#plSourceMenu');
  await pick('rutube');
  await click('#sourceChooser .source-result[data-i="1"]');
  await until(() => visible('#sourceSwitch [data-switch-start]'), 'short version warning');
  assert.equal(await visible('#sourceSwitch [data-switch-at]'), false);
  await click('#sourceSwitch [data-switch-cancel]');
  assert.deepEqual(await js(() => [playing.watch.source, PL.time()?.t]), ['luma', 1460]);
  assert.equal(playbackCommands.length, beforeCancel, 'cancel leaves an already paused player paused');

  // A lookup failure must not discard the old video or poison Continue.
  vkAvailable = false;
  searchMode = 'duplicate';
  await click('#plSourceMenu');
  await pick('vk');
  await until(() => visible('#sourceChooser .source-result'), 'previous VK result');
  assert.equal(await js(() => document.querySelectorAll('#sourceChooser .source-result').length), 1, 'dedupe the last VK result');
  assert.match(await js(() => document.querySelector('#sourceChooser .source-result').innerText), /Последний просмотр/);
  await click('#sourceChooser .source-result');
  await until(() => js(() => document.querySelector('#sourceSwitch')?.innerText.includes('недоступно')), 'VK unavailable');
  await click('#sourceSwitch [data-switch-cancel]');
  assert.deepEqual(await js(() => [playing.watch.source, state.history[0].source, PL.time()?.t]), ['luma', 'luma', 1460]);

  vkAvailable = true;
  searchMode = 'missing';
  await js(id => { state.gone['h:'+id] = Date.now()+1000; }, titleId);
  await click('#plSourceMenu');
  await pick('vk');
  await until(() => visible('#sourceChooser .hint'), 'no deleted history in results');
  assert.equal(await visible('#sourceChooser .source-result'), false);
  await click('#sourceChooser [data-close]');
  await js(id => { delete state.gone['h:'+id]; }, titleId);

  // The target time displayed immediately after a seek is not proof of playback.
  // Keep the original pause and playback rate even if the new copy fails.
  searchMode = 'error';
  await feed(1460, {p:true, sp:speed(1.5)});
  await click('#plSourceMenu');
  await pick('vk');
  await click('#sourceChooser .source-result'); // Previously seen video survives a search outage.
  await until(() => js(() => opened.source==='vk'), 'VK player opens before failure');
  assert.equal(await feed(0, {sp:speed(1)}), 1460);
  assert.equal(await js(() => state.history[0].source), 'luma', 'optimistic seek cannot commit');
  await until(() => rates.at(-1)===1.5 && playbackCommands.at(-1)==='pause', 'transfer pause and speed to VK');
  const speedChanges = rates.length;
  await playerError();
  await until(() => js(() => opened.source==='luma' && opened.at===1460), 'rollback to Luma');
  await feed(0, {p:true, sp:speed(1)});
  await feed(1460, {p:true, sp:speed(1.5)});
  await until(() => rates.length>speedChanges && rates.at(-1)===1.5, 'restore speed after rollback');
  assert.equal(playbackCommands.at(-1), 'pause', 'paused outgoing stream must not auto-play on rollback');
  assert.equal(await js(key => state.progress[key]?.t, vkKey), 1234, 'failed VK seek preserves its own previous clock');

  searchMode = 'missing';
  await click('#plSourceMenu');
  await pick('vk');
  await click('#sourceChooser .source-result');
  await until(() => js(() => opened.source==='vk'), 'last VK when absent from search');
  await feed(0, {p:true, sp:speed(1)});
  await feed(1460, {p:true, sp:speed(1.5)});
  assert.equal(await js(() => state.history[0].source), 'vk', 'confirmed paused switch can be continued later');
  assert.equal(playbackCommands.at(-1), 'pause');

  // Recover the exact outgoing VK video even if a replacement fails via a state event.
  await feed(1470, {sp:speed(1.5)});
  await click('#plSourceMenu');
  await pick('luma');
  await until(() => js(() => opened.source==='luma'), 'switch to Luma');
  await feed(0, {wait:true});
  await feed(0, {err:true});
  const restored = await expectSource('vk',1470);
  assert.match(decodeURIComponent(restored.url), /player.invalid\/vk.m3u8/);
  await click('#plSourceMenu');
  await pick('luma');
  await expectSource('luma',1471);

  // A duration can first become known after opening the stream.
  searchMode = 'unknown';
  for (const accept of [false,true]) {
    const before = seeks.length;
    await click('#plSourceMenu');
    await pick('vk');
    await click('#sourceChooser .source-result[data-i="1"]');
    await until(() => js(() => opened.source==='vk'), 'VK with unknown length');
    await feed(0, {d:600});
    await until(() => visible('#sourceSwitch [data-switch-start]'), 'actual stream shorter than requested time');
    assert.equal(await js(() => state.history[0].source), 'luma');
    assert.equal(seeks.length, before, 'never seek beyond duration');
    if (!accept) {
      await click('#sourceSwitch [data-switch-cancel]');
      await expectSource('luma',1472);
    } else {
      await click('#sourceSwitch [data-switch-start]');
      await until(() => seeks.at(-1)===0, 'restart short video');
      await feed(5, {d:600});
      assert.equal(await js(() => state.history[0].vkId), '-998_43');
    }
  }
  await click('#plSourceMenu');
  await pick('luma');
  await expectSource('luma',5);

  // The current clock wins over any earlier saved time, including a rewind to zero.
  searchMode = 'normal';
  await feed(0);
  await click('#plSourceMenu');
  await pick('vk');
  await click('#sourceChooser .source-result[data-i="1"]');
  await expectSource('vk',0);
  assert.equal(await js(key => state.progress[key],vkKey), undefined, 'restart clears the old saved position after playback');
  await playerError();
  assert.equal(await js(() => playing.watch.source), 'vk', 'a later error must not roll back a confirmed switch');
  await click('#plSourceMenu');
  await pick('luma');
  await expectSource('luma',1);

  await feed(812);
  await click('#plSourceMenu');
  await pick('vk');
  await click('#sourceChooser .source-result');
  await expectSource('vk', 812);
  assert.equal(await js(id => state.progress[id + ':2:3']?.t, titleId), 812, 'preserve outgoing Luma time');
  await js(() => closePlayer());
  assert.equal(await js(key => state.progress[key]?.t, vkKey), 813, 'closing immediately preserves the new VK position');
  await until(() => visible('#bSourceMenu'), 'detail after closing player');
  assert.match(await js(() => document.querySelector('#bSourceMenu').innerText), /VK/);

  await click('#bSourceMenu');
  await pick('luma');
  await click('#sourceSwitch [data-switch-at]');
  await expectSource('luma', 813);

  // If the user changes episode in the provider picker the clock belongs to another episode.
  await click('#plSourceMenu');
  await pick('rutube');
  await until(() => visible('#sourceChooser .source-result'), 'results for original episode');
  await js(() => {
    const select = document.querySelector('#sourceChooser [data-episode]');
    select.value = '2';
    select.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await click('#sourceChooser .source-result');
  assert.deepEqual(searches.at(-1), ['rutube', series.title, '2', '2']);
  await until(() => js(() => window.opened?.source === 'rutube'), 'Rutube after episode change');
  assert.deepEqual(await js(() => [opened.season, opened.episode, opened.at]), ['2', '2', 0]);
  await feed(26);
  await js(() => closePlayer());

  // A native movie has no episode picker and a plain numeric title ID.
  await js(id => openGridFilm(id), movie.id);
  await until(() => js(id => currentRoute?.id === id && !!document.querySelector('#bWatch'), movie.id), 'movie card');
  await click('#bWatch');
  await until(() => js(id => window.opened?.title === id && opened.source === 'luma', movie.id), 'movie playback');
  await feed(95);
  await click('#plSourceMenu');
  await pick('rutube');
  await until(() => visible('#sourceChooser .source-result'), 'movie choices');
  assert.equal(await visible('#sourceChooser [data-episode]'), false);
  await click('#sourceChooser .source-result');
  await until(() => js(() => window.opened?.source === 'rutube'), 'movie switched to Rutube');
  assert.deepEqual(await js(() => [playing.watch.id, !!playing.season, !!playing.episode, opened.at]), [movie.id, false, false, 95]);
  assert.equal(await feed(0), 95);
  await feed(97);
  await click('#plSourceMenu');
  await pick('luma');
  await until(() => js(() => window.opened?.source === 'luma'), 'movie switched back to Luma');
  assert.equal(await feed(0), 97);
  assert.equal(await js(() => playing.key), String(movie.id));
  await feed(98);

  // The embedded Rutube fallback must not seek as soon as the page is opened.
  rtDirect = false;
  searchMode = 'unknown';
  await click('#plSourceMenu');
  await pick('rutube');
  await until(() => visible('#sourceChooser .source-result'), 'movie choices without a direct stream');
  assert.match(await js(() => document.querySelector('#sourceChooser .source-result').innerText), /Последний просмотр/);
  await click('#sourceChooser .source-result');
  await until(() => js(() => opened.source==='rutube' && playing.rutubeFallback), 'Rutube embed');
  const embed = new URL(await js(() => opened.url));
  assert.equal(new URLSearchParams(embed.hash.slice(1)).get('t'), '0');
  assert.equal(await feed(0, {d:0, wait:true}), undefined);
  assert.equal(await feed(0, {wait:true}), 0, 'wait for playable embed before seek');
  assert.equal(await feed(0), 98, 'seek once on confirmed Rutube duration');
  await feed(99);
  assert.equal(await js(() => state.history[0].source), 'rutube');
  await js(() => closePlayer());
  // A special remains available as episode zero, but is not the first default.
  searchMode = 'normal';
  await js(id => openGridFilm(id),withSpecial.id);
  await until(() => js(id => currentRoute?.id===id && !!document.querySelector('#bSourceMenu'),withSpecial.id), 'series with special');
  await click('#bSourceMenu');
  await pick('vk');
  await until(() => visible('#sourceChooser [data-episode]'), 'list with a special');
  const picker = () => js(() => {
    const select = document.querySelector('#sourceChooser [data-episode]');
    return [select.value, Array.from(select.options,option=>option.value)];
  });
  assert.deepEqual(await picker(), ['1',['0','1','2']], 'first regular episode is selected without reordering');
  await click('#sourceChooser [data-close]');
  // Exercise the standalone provider callbacks as well as the unified menu.
  async function checkProviderShortcuts(expected) {
    for (const id of ['bVk','bRutube']) {
      await js(id=>document.getElementById(id).click(),id);
      await until(() => visible('#sourceChooser [data-episode]'), id+' opens source chooser');
      assert.deepEqual(await picker(),[expected,['0','1','2']]);
      assert.equal(await js(()=>document.querySelector('#sourceChooser:modal').contains(document.activeElement)),true);
      await js(()=>document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true})));
      assert.equal(await js(()=>!document.querySelector('#sourceChooser') && currentRoute.id===94996), true,'Escape closes only the provider picker');
    }
  }
  await checkProviderShortcuts('1');
  await click('#bWatch');
  await until(() => js(id => opened.title===id && opened.episode==='1',withSpecial.id), 'start at episode one');
  await feed(10);
  await click('#epPrev');
  await until(() => js(() => opened.episode==='0'), 'manual selection of the special');
  await feed(37);
  await js(() => closePlayer());
  await until(() => visible('#bSourceMenu'), 'details with saved special');
  await click('#bSourceMenu');
  await pick('vk');
  await until(() => visible('#sourceChooser [data-episode]'), 'remember special in provider picker');
  assert.deepEqual(await picker(), ['0',['0','1','2']]);
  await click('#sourceChooser [data-close]');
  await checkProviderShortcuts('0');
  await click('#bWatch');
  await until(() => js(() => playing && opened.episode==='0' && opened.at===37), 'continue special at its exact time');
  await js(() => closePlayer());
  console.log('Source switching passed: saved provider, card and player handoff, pause, speed, rollback, short videos, history, special episodes and films.');
}

test().then(() => app.exit(0), error => { console.error(error); app.exit(1); });

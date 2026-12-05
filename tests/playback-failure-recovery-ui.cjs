'use strict';

const assert = require('node:assert/strict');
const { mkdtempSync } = require('node:fs');
const { createServer } = require('node:http');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { app, BrowserWindow, ipcMain } = require('electron');

process.env.LUMA_TEST_USER_DATA = mkdtempSync(join(tmpdir(), 'luma-playback-recovery-'));
process.env.LUMA_HEADLESS_TEST = '1';
app.setPath('sessionData', process.env.LUMA_TEST_USER_DATA);
require('../main');

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
async function until(check, timeout = 5000) {
  const end = Date.now() + timeout;
  do {
    const result = await check();
    if (result) return result;
    await sleep(60);
  } while (Date.now() < end);
  return null;
}

function testAudio() {
  const rate = 8000;
  const bytes = rate * 2 * 15;
  const wave = Buffer.alloc(44 + bytes);
  wave.write('RIFF', 0);
  wave.writeUInt32LE(36 + bytes, 4);
  wave.write('WAVEfmt ', 8);
  wave.writeUInt32LE(16, 16);
  wave.writeUInt16LE(1, 20);
  wave.writeUInt16LE(1, 22);
  wave.writeUInt32LE(rate, 24);
  wave.writeUInt32LE(rate * 2, 28);
  wave.writeUInt16LE(2, 32);
  wave.writeUInt16LE(16, 34);
  wave.write('data', 36);
  wave.writeUInt32LE(bytes, 40);
  return wave;
}

const audio = testAudio();
let brokenRequests = 0;
const server = createServer((req, res) => {
  if (req.url === '/broken.mp4' || req.url === '/broken-manual.mp4') {
    brokenRequests++;
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, { 'Content-Type': 'audio/wav', 'Content-Length': audio.length, 'Access-Control-Allow-Origin': '*' });
  res.end(audio);
});
const listen = new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const deadline = setTimeout(() => app.exit(2), 60000);

(async () => {
  await Promise.all([app.whenReady(), listen]);
  const win = await until(() => BrowserWindow.getAllWindows().find(item => item.webContents.getURL().endsWith('/index.html')));
  assert.ok(win);
  assert.equal(win.isVisible(), false);
  win.webContents.setAudioMuted(true);
  win.webContents.setBackgroundThrottling(false);
  const js = code => win.webContents.executeJavaScript(code, true);
  assert.ok(await until(() => js('Boolean(document.querySelector("#splash.gone"))'), 15000));

  const host = 'http://127.0.0.1:' + server.address().port;
  const broken = host + '/broken.mp4';
  const audioUrl = host + '/audio.mp4';
  const channels = [
    { id: 'failed', name: 'Error then backup', group: 'Test', sources: [{ url: broken }, { url: audioUrl }] },
    { id: 'stalled', name: 'Stall then backup', group: 'Test', sources: [{ url: audioUrl }, { url: audioUrl }] },
    { id: 'manual', name: 'Last source fails', group: 'Test', sources: [{ url: audioUrl }, { url: host + '/broken-manual.mp4' }] },
    { id: 'exhausted', name: 'No working sources', group: 'Test', sources: [{ url: broken }] }
  ];
  let rutubeAvailable = false, epgRefreshes = 0;
  const channelLoads = [];
  ipcMain.removeHandler('tv:channels');
  ipcMain.handle('tv:channels', (_e, scope, force) => {
    channelLoads.push({ scope, force });
    if (scope === 'rutube' && !rutubeAvailable) return { channels: [], errors: [{ list: 'Rutube' }] };
    return { channels, errors: [] };
  });
  ipcMain.removeHandler('tv:epg-refresh');
  ipcMain.handle('tv:epg-refresh', () => { epgRefreshes++; return { ok: true }; });
  ipcMain.removeHandler('rutube:stream');
  ipcMain.handle('rutube:stream', () => broken);

  await js('go({name:"tv",scope:"rutube"})');
  assert.ok(await until(() => js(`Boolean(document.querySelector('.tv-scope-notice')?.textContent.includes('Показаны все каналы')
    && document.querySelector('#tvScope [data-s="all"][aria-pressed="true"]')
    && document.querySelector('#tvGrid [data-guide-ch="failed"], #tvGrid [data-ch="failed"]'))`)),
    'An unavailable Rutube list should display playable channels from All channels');
  assert.equal(await js("state.tvPrefs.scope"), 'rutube');
  rutubeAvailable = true;
  await js('document.querySelector(\'#tvScope [data-s="rutube"]\').click()');
  assert.ok(await until(() => js(`Boolean(document.querySelector('#tvScope [data-s="rutube"][aria-pressed="true"]')
    && !document.querySelector('.tv-scope-notice'))`)), 'Clicking Rutube must retry an explicitly opened Rutube route');
  await js('document.querySelector("#tvRefresh").click()');
  assert.ok(await until(() => channelLoads.some(load => load.scope === 'rutube' && load.force === true) && epgRefreshes === 1),
    'Manual refresh must request fresh playlists and EPG for the active list');
  assert.ok(await until(() => js('Boolean(document.querySelector("#tvGrid"))')));

  await js('go({name:"tv",scope:"stable",ch:"failed"})');
  const tvState = () => js(`(() => {
    const video = document.querySelector('#tvVideo');
    return { id: TVS.cur?.id, source: TVS.srcIdx, playing: TVS.started, time: video?.currentTime, status: document.querySelector('#tvStatus')?.className };
  })()`);

  assert.ok(await until(async () => {
    const state = await tvState();
    return state.id === 'failed' && state.source === 1 && state.playing && state.time > 0.2;
  }), 'A failed native stream should immediately start its backup');

  await js('tvSwitch("exhausted")');
  assert.ok(await until(async () => {
    const state = await tvState();
    return state.id === 'exhausted' && state.status?.includes('error');
  }), 'Exhausted TV sources should immediately offer retry');
  assert.ok(await js('Boolean(document.querySelector("#tvRetryCh"))'));
  assert.ok(await js('document.querySelector("#tvSource").hidden'), 'A single-source channel should hide the source control');

  await js('tvSwitch("manual")');
  assert.ok(await until(async () => (await tvState()).playing));
  assert.equal(await js('document.querySelector("#tvSource").textContent'), 'Источник 1 из 2');
  const requestsBeforeManualSwitch = brokenRequests;
  await js('document.querySelector("#tvSource").click()');
  assert.ok(await until(async () => {
    const state = await tvState();
    return brokenRequests > requestsBeforeManualSwitch && state.id === 'manual' && state.source === 0 && state.playing;
  }), 'If the manually selected last source fails, playback should wrap to the first without looping');

  await js('tvSwitch("stalled")');
  assert.ok(await until(async () => (await tvState()).playing));
  await js('document.querySelector("#tvSource").click()');
  assert.ok(await until(async () => {
    const state = await tvState();
    return state.source === 1 && state.playing;
  }), 'The next-source button should switch to the other working source');
  assert.equal(await js('document.querySelector("#tvSource").textContent'), 'Источник 2 из 2');
  await js('document.querySelector("#tvSource").click()');
  assert.ok(await until(async () => {
    const state = await tvState();
    return state.source === 0 && state.playing;
  }));
  await js(`(() => {
    const v = document.querySelector('#tvVideo');
    const standardTimeout = window.setTimeout;
    window.realPlaybackTimeout = standardTimeout;
    window.setTimeout = (callback, ms, ...args) => standardTimeout(callback, ms === 20000 ? 150 : ms, ...args);
    v.dispatchEvent(new Event('waiting'));
    v.dispatchEvent(new Event('canplay'));
  })()`);
  await sleep(350);
  assert.equal((await tvState()).source, 0, 'Recovered buffering should leave the current source in place');
  await js('document.querySelector("#tvVideo").dispatchEvent(new Event("waiting"))');
  assert.ok(await until(async () => {
    const state = await tvState();
    return state.id === 'stalled' && state.source === 1 && state.playing;
  }), 'A stalled stream should start the next source');
  await js('tvStop()');
  await js('window.setTimeout = window.realPlaybackTimeout; void 0');

  const rutubeId = 'a'.repeat(32);
  const show = { id: 'rutube:' + rutubeId, name: 'Rutube test', type: 4, info: {} };
  await js(`playItem(${JSON.stringify(show)}, [], null, null, { rutubeVideo: { id: '${rutubeId}' } })`);
  assert.ok(await until(() => js('playing?.rutubeFallback && document.querySelector("#plFrame").src.includes("rutube-player.html")')),
    'A native media error should open Rutube’s embed fallback');
  assert.equal(await js('state.history.some(item => item.id === ' + JSON.stringify(show.id) + ')'), false);
  await js('closePlayer()');

  let finishOldProbe;
  ipcMain.removeHandler('player:time');
  ipcMain.handle('player:time', () => finishOldProbe ? null : new Promise(resolve => { finishOldProbe = resolve; }));
  ipcMain.removeHandler('vk:stream');
  ipcMain.handle('vk:stream', () => audioUrl);
  await js(`(() => {
    playing = { d: { id: 'old' }, key: 'old', seasons: [], watch: { id: 'old', source: 'luma' } };
    PL.open(0);
    window.__oldClose = closePlayer();
  })()`);
  assert.ok(await until(() => Boolean(finishOldProbe)), 'The previous player should be waiting for its final time');
  await js(`playItem({ id: 'new', name: 'New playback', type: 4, info: {} }, [], null, null, { vkVideo: { id: '-1_1' } })`);
  finishOldProbe(null);
  await js('window.__oldClose');
  assert.ok(await js('playing?.watch?.source === "vk" && document.querySelector("#plFrame").src.includes("stream-player.html")'),
    'Finishing the previous close must leave the new source playing');
  await js('closePlayer()');

  const kodikEmbed = 'https://kodikplayer.com/seria/1/test/720p';
  const kodikManifest = 'https://cloud2.solodcdn.com/useruploads/test/720.mp4:hls:manifest.m3u8';
  ipcMain.removeHandler('player:kodik-qualities');
  ipcMain.handle('player:kodik-qualities', () => []);
  win.webContents.session.webRequest.onBeforeRequest({ urls: [kodikEmbed] }, (_request, callback) => callback({ cancel: true }));
  win.webContents.setAudioMuted(true);
  await js(`(() => {
    playing = { kodikPending: true, watch: { source: 'external' } };
    document.querySelector('.pl-loader').classList.remove('done');
    const frame = document.querySelector('#plFrame');
    frame.src = ${JSON.stringify(kodikEmbed)};
    window.kodikTestState = (state, origin = 'https://kodikplayer.com') => window.dispatchEvent(new MessageEvent('message', {
      source: frame.contentWindow, origin, data: { luma: 'state', st: state }
    }));
  })()`);
  const playable = { t: 1, d: 1424, wait: false, err: false };
  await js(`window.kodikTestState(${JSON.stringify(playable)})`);
  assert.equal(await js('playing.kodikPending'), true, 'An unverified embed may not expose playback');
  await js(`window.kodikTestState(${JSON.stringify({ ...playable, wait: true })})`);
  win.webContents.send('player:kodik-manifest', { url: kodikManifest, frameUrl: kodikEmbed });
  assert.ok(await until(() => js('playing.kodikQualityFailed && playing.kodikPending')), 'Wait for playback if the quality probe fails while buffering');
  await js(`window.kodikTestState(${JSON.stringify(playable)}, 'https://example.test')`);
  assert.equal(await js('playing.kodikPending'), true, 'Ignore state on another origin');
  await js(`window.kodikTestState(${JSON.stringify(playable)})`);
  assert.ok(await until(async () => !win.webContents.isAudioMuted() && await js('!playing.kodikPending && document.querySelector(".pl-loader").classList.contains("done")')));
  assert.equal(await js('document.querySelector("#plFrame").src'), kodikEmbed, 'Preserve the verified embedded video');

  await js('playing = null; closePlayer()');
  let officialRequests = 0;
  let finishOfficial;
  ipcMain.removeHandler('animeon:resolve');
  ipcMain.handle('animeon:resolve', (_event, request) => {
    officialRequests++;
    if (officialRequests === 1 || officialRequests === 3) return new Promise(resolve => { finishOfficial = resolve; });
    if (request.translation === 'Primary only') return { error: 'RESOLVE_FAILED' };
    return { url: broken };
  });
  const lumaEmbed = 'https://embed.liftw.ws/embed/movie/10';
  win.webContents.session.webRequest.onBeforeRequest({ urls: [kodikEmbed, lumaEmbed + '*'] }, (_request, callback) => callback({ cancel: true }));
  const anime = {
    id: 'ao:reserve-fixture', name: 'AnimeOn fallback', type: 7, info: {}, _aoSrc: { mode: 'auto', voice: 'Fixture' },
    _ao: { slug: 'reserve-fixture', animeId: 'fixture', episodes: [2], voiceNames: ['Fixture'], voices: { Fixture: { 2: kodikEmbed } },
      selfHosted: { available: true, translations: { 2: ['Fixture'] } } }
  };
  const episode = [{ season: 1, episodes: [2] }];
  await js(`(() => {
    window.setTimeout = (callback, ms, ...args) => window.realPlaybackTimeout(callback, [5000, 7500].includes(ms) ? 150 : ms, ...args);
    window.animeLookups = [];
    lumaReserveForAnime = async (record, number) => {
      window.animeLookups.push([record.slug, number]);
      return { url: ${JSON.stringify(lumaEmbed)}, season: 1, catalogId: 10 };
    };
    window.startFixtureAnime = (mode = 'auto', voice = 'Fixture') => {
      const anime = ${JSON.stringify(anime)};
      anime._aoSrc = { mode, voice };
      if (voice === 'Primary only') anime._ao.selfHosted.translations[2] = [voice];
      return playItem(anime, ${JSON.stringify(episode)}, 1, 2);
    };
    window.startFixtureAnime();
  })()`);
  assert.ok(await until(() => js('playing?.watch?.source === "external"')), 'Auto should open the exact reserve when AnimeOn 2.0 is slow');
  assert.equal(officialRequests, 1);
  finishOfficial({ url: audioUrl });
  assert.deepEqual(await js('window.animeLookups'), []);
  assert.equal(await js('playing.watch.source'), 'external', 'The late primary result may not replace the current player');
  await js('closePlayer()');

  await js('window.startFixtureAnime()');
  assert.ok(await until(() => js('playing?.watch?.source === "external" && Number(playing.episode) === 2')), 'An unreadable primary stream should open the exact episode in reserve');
  assert.equal(officialRequests, 2, 'Fallback should not retry the failed AnimeOn 2.0 stream');
  assert.deepEqual(await js('window.animeLookups'), []);
  await js(`window.dispatchEvent(new MessageEvent('message', { source: document.querySelector('#plFrame').contentWindow, data: { event: 'playerError' } }))`);
  assert.equal(await js('playing.watch.source'), 'external', 'An unfinished Kodik startup should keep resolving');

  await js(`(() => {
    playing.kodikPending = false;
    window.dispatchEvent(new MessageEvent('message', { source: document.querySelector('#plFrame').contentWindow, data: { event: 'playerError' } }));
  })()`);
  assert.ok(await until(() => js('playing?.watch?.source === "luma"')), 'A failed reserve stream should use the verified Luma match');
  assert.deepEqual(await js('window.animeLookups'), [['reserve-fixture', 2]]);
  assert.equal(await js('new URL(document.querySelector("#plFrame").src).searchParams.get("episode")'), '2');
  await js('closePlayer()');

  await js('window.startFixtureAnime("animeon2")');
  assert.equal(await js('playing?.watch?.source'), 'external', 'Explicit 2.0 must time out when the same voice is available in reserve');
  assert.equal(await js('playing?.watch?.voice'), 'Fixture');
  finishOfficial({ url: audioUrl });
  await js('closePlayer()');
  await js('window.startFixtureAnime("animeon2", "Primary only")');
  assert.equal(await js('playing'), null, 'An explicit 2.0 voice unavailable in reserve must not switch voices');
  assert.equal(officialRequests, 4);

  assert.equal(win.isVisible(), false);
  console.log('TV source fallback, Rutube and AnimeOn recovery, and delayed player close passed');
  clearTimeout(deadline);
  server.close();
  app.exit(0);
})().catch(error => {
  console.error(error);
  clearTimeout(deadline);
  server.close();
  app.exit(1);
});

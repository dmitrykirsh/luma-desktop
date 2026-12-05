'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const initAnimeon = require('../animeon');

test('keeps the advertised AnimeOn frames and adds only exact legacy alternatives', async t => {
  const handlers = new Map();
  const store = {};
  const title = {
    id: '69a8106ff44266de3e1005ba',
    shikimori_id: '59088',
    anime_url: 'anime-fixture',
    episode_screenshots: {
      1: ['/media/vst/59088/1/token/01.webp', '/media/vst/59088/1/token/03.webp'],
      2: ['/media/vst/59088/3/token/01.webp', '/media/vst/30000/2/token/01.webp', '/media/anime/screenshot/59088/2_4.jpg'],
      3: []
    }
  };
  t.mock.method(globalThis, 'fetch', async () => ({ ok: true, json: async () => title }));
  initAnimeon({ ipcMain: { handle: (name, handler) => handlers.set(name, handler) }, getStore: () => store, saveStore: () => {} });
  const result = await handlers.get('animeon:info')(null, title.anime_url);
  const host = 'https://api.animeon.cloud';
  assert.deepEqual(result.episodeStillAlternatives, {
    1: [
      `${host}/media/vst/59088/1/token/01.webp`, `${host}/media/anime/screenshot/59088/1_0.jpg`,
      `${host}/media/vst/59088/1/token/03.webp`, `${host}/media/anime/screenshot/59088/1_2.jpg`
    ],
    2: title.episode_screenshots[2].map(path => host + path)
  });
  assert.equal(result.episodeStills[1], result.episodeStillAlternatives[1][0]);
});

'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const initAnimeon = require('../animeon');

test('uses the AnimeOn screenshot CDN first and keeps exact legacy alternatives', async t => {
  const handlers = new Map();
  const store = {};
  const title = {
    id: '69a8106ff44266de3e1005ba',
    shikimori_id: '59088',
    anime_url: 'anime-fixture',
    episode_screenshots: {
      1: ['/media/vst/59088/1/token/01.webp', '/media/vst/59088/1/token/03.webp'],
      2: ['/media/vst/59088/3/token/01.webp', '/media/vst/30000/2/token/01.webp', '/media/anime/screenshot/59088/2_4.jpg'],
      3: [],
      4: ['https://ab18cf62-4b99-4613-a8c1-c801eda74545.selcdn.net/vst/59088/4/token/01.webp']
    }
  };
  t.mock.method(globalThis, 'fetch', async () => ({ ok: true, json: async () => title }));
  initAnimeon({ ipcMain: { handle: (name, handler) => handlers.set(name, handler) }, getStore: () => store, saveStore: () => {} });
  const result = await handlers.get('animeon:info')(null, title.anime_url);
  const host = 'https://api.animeon.cloud';
  const cdn = 'https://ab18cf62-4b99-4613-a8c1-c801eda74545.selcdn.net';
  assert.deepEqual(result.episodeStillAlternatives, {
    1: [
      `${cdn}/vst/59088/1/token/01.webp`, `${host}/media/anime/screenshot/59088/1_0.jpg`, `${host}/media/vst/59088/1/token/01.webp`,
      `${cdn}/vst/59088/1/token/03.webp`, `${host}/media/anime/screenshot/59088/1_2.jpg`, `${host}/media/vst/59088/1/token/03.webp`
    ],
    2: [`${host}/media/anime/screenshot/59088/2_4.jpg`],
    4: [`${cdn}/vst/59088/4/token/01.webp`, `${host}/media/anime/screenshot/59088/4_0.jpg`]
  });
  assert.deepEqual(result.episodeStills, {
    1: `${cdn}/vst/59088/1/token/01.webp`,
    2: `${host}/media/anime/screenshot/59088/2_4.jpg`,
    4: `${cdn}/vst/59088/4/token/01.webp`
  });
  assert.deepEqual(result.stills, [
    `${cdn}/vst/59088/1/token/01.webp`, `${cdn}/vst/59088/1/token/03.webp`,
    `${host}/media/anime/screenshot/59088/2_4.jpg`, `${cdn}/vst/59088/4/token/01.webp`
  ]);
});

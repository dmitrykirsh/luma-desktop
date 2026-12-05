'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const initAnimeon = require('../animeon');

test('exact AnimeOn lookup verifies the detail alias and rejects close or ambiguous titles', async t => {
  const series = { anime_url: 'naruto-uragannye-hroniki-1735', title: 'Наруто: Ураганные хроники', kind: 'tv', year: 2007 };
  const film = { ...series, anime_url: 'shippuden-film-2', title: series.title + ' — Связи', kind: 'movie', year: 2008 };
  const detail = {
    ...series, title: 'Наруто [ТВ-2]', other_title: series.title, kind: 'anime-serial',
    genres: [], material_data: { anime_genres: [' Сёнен ', 'Фэнтези', 'Сёнен', null] },
    franchise: { current_id: 1735, nodes: [
      { id: 1735, name: series.title, kind_key: 'tv' },
      { id: 4437, name: film.title, kind_key: 'movie' }
    ] }
  };
  let items = [film, { ...series, anime_url: 'same-name-film', kind: 'movie' }, series];
  let response = detail;
  const lookups = [];
  t.mock.method(globalThis, 'fetch', async value => {
    const url = new URL(value);
    lookups.push(url.pathname);
    return Response.json(url.searchParams.has('search') ? { items } : response);
  });
  const match = () => {
    const handlers = new Map();
    initAnimeon({ ipcMain: { handle: (name, handler) => handlers.set(name, handler) }, getStore: () => ({}) });
    return handlers.get('animeon:match');
  };
  const query = { exact: true, name: series.title, year: 2007, type: 7 };
  const result = await match()(null, query);
  assert.equal(result.slug, series.anime_url);
  assert.deepEqual(result.genres, ['Сёнен', 'Фэнтези']);
  assert.deepEqual(result.franchise.nodes.map(node => node.kind), ['tv', 'movie']);

  lookups.length = 0;
  items = [...items, { ...series, anime_url: 'same-name-series' }];
  assert.equal(await match()(null, query), null);
  assert.deepEqual(lookups, ['/api/anime'], 'do not load a candidate when separate titles cannot be distinguished');

  items = [series];
  response = { ...detail, other_title: '', franchise: null };
  assert.equal(await match()(null, query), null, 'reject a mismatched full provider record');
  assert.equal(await match()(null, { ...query, name: 'Наруто' }), null, 'do not use substring matches for continuity');
});

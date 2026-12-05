'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const initTmdb = require('../tmdb');

test('TMDB shelves render available titles before looking up exact Luma ratings', async t => {
  const handlers = new Map();
  const requests = [];
  const replies = {
    Exact: [{ id: 10, type: 1, name: 'Exact', year: 2020, kp_rating: 8.3, imdb_rating: 7.5, quality: '4K' },
      { id: 11, type: 1, name: 'Exact', year: 2019, kp_rating: 2.1 }],
    Ambiguous: [{ id: 20, type: 1, name: 'Ambiguous', year: 2020, kp_rating: 9.2 },
      { id: 21, type: 1, name: 'Ambiguous', year: 2020, kp_rating: 9 }],
    Partial: [{ id: 30, type: 1, name: 'Partial sequel', year: 2020, kp_rating: 8.2 }]
  };
  const record = (id, title, fields = {}) => ({
    id, title, original_title: title, release_date: '2020-01-01', poster_path: '/fixture.jpg', vote_average: 6.5, ...fields
  });
  t.mock.method(globalThis, 'fetch', async () => ({
    ok: true, status: 200, json: async () => ({ results: [
      record(1, 'Exact'), record(5, 'Future', { release_date: '2999-01-01' }),
      record(2, 'Ambiguous'), record(3, 'Partial'), record(4, 'Animation', { genre_ids: [16] }),
      record(6, 'No artwork', { poster_path: '' }), record(7, 'Backdrop only', { poster_path: '', backdrop_path: '/frame.jpg' })
    ] })
  }));
  initTmdb({ ipcMain: { handle: (name, handler) => handlers.set(name, handler) },
    safeStorage: { isEncryptionAvailable: () => false }, getStore: () => ({}), saveStore: () => {}, API: 'https://fixture',
    getJson: async (url, _ttl, deadline) => {
      const title = new URL(url).searchParams.get('q');
      requests.push(title);
      assert.ok(deadline > Date.now() && deadline <= Date.now() + 5000);
      return { items: replies[title] || [] };
    }
  });

  const base = await handlers.get('tmdb:curated')(null, 'movie', 'week');
  assert.deepEqual(requests, []);
  assert.deepEqual(base.items.map(({ kind, id }) => [kind, id]), [['movie', 1], ['movie', 2], ['movie', 3], ['movie', 7]]);
  assert.equal(base.items[0].rating, 6.5);
  assert.equal(base.items.at(-1).backdrop, '/frame.jpg');

  const matches = await handlers.get('tmdb:curated-ratings')(null, 'movie', 'week');
  assert.deepEqual(matches, [{ id: 1, kp_rating: 8.3, imdb_rating: 7.5, quality: '4K' }]);
  assert.equal(requests.length, 4);
  assert.deepEqual(await handlers.get('tmdb:curated-ratings')(null, 'movie', 'week'), matches);
  assert.equal(requests.length, 4, 'reopening one shelf reuses its recent match request');
  assert.equal((await handlers.get('tmdb:curated')(null, 'bad', 'week')).error, 'BAD_REQUEST');
});

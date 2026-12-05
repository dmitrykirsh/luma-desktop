'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const initTmdb = require('../tmdb');

function tmdbHandlers() {
  const handlers = new Map();
  initTmdb({ ipcMain: { handle: (name, handler) => handlers.set(name, handler) }, getStore: () => ({}) });
  return handlers;
}

test('TMDB matches old films by exact year and rejects conflicting localized titles', async t => {
  const requests = [];
  const film = {
    id: 337703, title: 'Красная черепаха', original_title: 'La Tortue rouge',
    release_date: '2016-03-27', poster_path: '/poster.jpg', overview: 'Мультфильм о выживании.'
  };
  t.mock.method(globalThis, 'fetch', async url => {
    requests.push(url);
    const query = url.searchParams.get('query');
    const sameTitle = { ...film, id: 17, release_date: '2017-01-01' };
    const results = query === 'Красная черепаха' ? [sameTitle, film]
      : query === 'La Tortue rouge' ? [film]
        : [{ ...film, id: 88, title: query, original_title: query }];
    return { ok: true, status: 200, json: async () => ({ results }) };
  });
  const match = tmdbHandlers().get('tmdb:google-ai-match');
  assert.deepEqual(await match(null, { title: film.title, original: film.original_title, year: 2016 }), {
    id: film.id, title: film.title, origin: film.original_title, date: film.release_date,
    poster: film.poster_path, overview: film.overview, backdrop: '', kind: 'movie', genres: [],
    originCountry: [], originalLanguage: '', rating: 0
  });
  assert.equal(await match(null, { title: film.title, original: film.original_title, year: 2015 }), null);
  assert.equal(await match(null, { title: film.title, original: 'Другое название', year: 2016 }), null);
  assert.ok(requests.every(url => url.pathname === '/3/search/movie' && url.searchParams.has('year') ||
    url.pathname === '/3/search/tv' && url.searchParams.has('first_air_date_year')));
  const count = requests.length;
  assert.equal(await match(null, { title: film.title, year: '2016' }), null);
  assert.equal(requests.length, count);
});

const swissFamily = {
  id: 18444, title: 'Швейцарская семья Робинзонов', original_title: 'Swiss Family Robinson',
  release_date: '1960-12-21', poster_path: '/swiss.jpg', overview: 'Приключения семьи на острове.'
};

test('matches a unique same-year movie when Google transliterates its original title', async t => {
  const movie = { id: 6488, title: 'Боязнь пауков', original_title: 'Arachnophobia', release_date: '1990-07-20' };
  let results = [movie, { ...movie, id: 22, release_date: '2018-08-12' }];
  t.mock.method(globalThis, 'fetch', async url => ({
    ok: true, status: 200, json: async () => ({ results: url.pathname.endsWith('/movie') ? results : [] })
  }));
  const match = tmdbHandlers().get('tmdb:google-ai-match');
  assert.equal((await match(null, { title: 'Арахнофобия', year: 1990 })).id, movie.id);
  assert.equal(await match(null, { title: 'Арахнофобия', original: 'Spider Phobia', year: 1990 }), null);
  assert.equal(await match(null, { title: 'Арахнофобия 2', year: 1990 }), null);

  results = [movie, { ...movie, id: 23 }];
  assert.equal(await tmdbHandlers().get('tmdb:google-ai-match')(null, { title: 'Арахнофобия', year: 1990 }), null);
});

test('accepts the shortened family surname only for a single exact-year TMDB result', async t => {
  let candidates = [swissFamily];
  t.mock.method(globalThis, 'fetch', async () => ({ ok: true, status: 200, json: async () => ({ results: candidates }) }));
  const film = { title: 'Швейцарская семья Робинзон', year: 1960 };
  const match = () => tmdbHandlers().get('tmdb:google-ai-match')(null, film);
  assert.equal((await match()).title, swissFamily.title);
  candidates = [swissFamily, { ...swissFamily, id: 41 }];
  assert.equal(await match(), null);
  candidates = [{ ...swissFamily, release_date: '1961-01-01' }];
  assert.equal(await match(), null);
  candidates = [{ ...swissFamily, title: 'Швейцарская семья Робинзонов и пираты' }];
  assert.equal(await match(), null);
});

test('searches and opens TMDB movies without a Luma catalogue item', async t => {
  const actor = { id: 4, name: 'John Mills', character: 'Father Robinson', profile_path: '/mills.jpg' };
  const movie = {
    ...swissFamily, runtime: 126, budget: 4_000_000, tagline: 'Семья на острове',
    genres: [{ name: 'приключения' }], production_countries: [{ iso_3166_1: 'US' }],
    external_ids: { imdb_id: 'tt0054357' }, vote_average: 6.8, vote_count: 300,
    credits: { cast: [actor, actor], crew: [{ id: 5, name: 'Ken Annakin', job: 'Director' }, { id: 6, name: 'Lowell S. Hawley', job: 'Screenplay' }] },
    images: { logos: [{ iso_639_1: 'en', file_path: '/logo.png' }, { iso_639_1: 'ru', file_path: '/russian.png' }], backdrops: [{ file_path: '/frame.jpg', vote_average: 3 }] },
    recommendations: { results: [swissFamily, { ...swissFamily, id: 780 }] },
    similar: { results: [{ ...swissFamily, id: 780 }, { ...swissFamily, id: 810 }] },
    videos: { results: [{ site: 'YouTube', key: 'abcdefghijk', type: 'Trailer' }, { site: 'Invalid', key: 'other' }] }
  };
  const requests = [];
  t.mock.method(globalThis, 'fetch', async url => {
    requests.push(url);
    const data = url.pathname.endsWith('/18444') ? movie : { results: [swissFamily], total_pages: 700, total_results: 700 };
    return { ok: true, status: 200, json: async () => data };
  });
  const handlers = tmdbHandlers();
  const search = handlers.get('tmdb:movie-search');
  const details = handlers.get('tmdb:movie-details');
  assert.equal((await search(null, swissFamily.title, 1)).items[0].id, 18444);
  const popular = await search(null, '', 2);
  assert.equal(popular.page, 2);
  assert.equal(popular.totalPages, 500);
  assert.deepEqual(await search(null, '', 501), { error: 'BAD_PAGE' });
  assert.deepEqual(await details(null, 0), { error: 'BAD_ID' });

  const film = await details(null, 18444);
  assert.equal(film.imdb, 'tt0054357');
  assert.equal(film.runtime, 126);
  assert.equal(film.budget, 4_000_000);
  assert.deepEqual(film.actors, [{ id: 4, name: 'John Mills', role: 'Father Robinson', photo: '/mills.jpg' }]);
  assert.equal(film.directors[0].name, 'Ken Annakin');
  assert.equal(film.writers[0].name, 'Lowell S. Hawley');
  assert.equal(film.logo, '/russian.png');
  assert.equal(film.backdrop, '/frame.jpg');
  assert.deepEqual(film.related.map(item => item.id), [780, 810]);
  assert.deepEqual(film.videos.map(video => video.key), ['abcdefghijk']);
  assert.deepEqual(requests.map(url => url.pathname), ['/3/search/movie', '/3/movie/popular', '/3/movie/18444']);
});

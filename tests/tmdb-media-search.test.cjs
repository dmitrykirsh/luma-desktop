'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const initTmdb = require('../tmdb');

function setup(t, fixtures, options = {}) {
  const handlers = new Map();
  const requests = [];
  t.mock.method(globalThis, 'fetch', async input => {
    const url = new URL(input);
    requests.push(url);
    const fixture = fixtures[url.pathname];
    const data = typeof fixture === 'function' ? fixture(url) : fixture;
    assert.ok(data, `Unexpected TMDB path ${url.pathname}`);
    return { ok: true, status: 200, json: async () => data };
  });
  initTmdb({
    ipcMain: { handle: (name, handler) => handlers.set(name, handler) },
    API: 'https://catalog.example',
    getStore: options.getStore || (() => ({})),
    saveStore() {},
    getJson: options.getJson || (async () => { throw new Error('TMDB search and credits must not require a Luma lookup'); })
  });
  return { ipc: (name, ...args) => handlers.get(name)(null, ...args), requests };
}

const movie = {
  id: 19, media_type: 'movie', title: 'Фильм', original_title: 'A movie', release_date: '2000-03-07',
  poster_path: '/movie.jpg', backdrop_path: '/backdrop.jpg', overview: 'Описание фильма', genre_ids: [18]
};
const series = {
  id: 19, media_type: 'tv', name: 'Сериал', original_name: 'A series', first_air_date: '2001-07-16',
  poster_path: '/series.jpg', overview: 'Описание сериала', genre_ids: [18], origin_country: ['GB']
};

test('a TMDB card never borrows the identity of a shorter Luma title from the same year', async t => {
  const pick = { ...movie, id: 1137888, title: 'Человек с мешком', original_title: 'The Man with the Bag', release_date: '2026-12-02' };
  const wrong = { id: 50, type: 1, name: 'Человек', origin_name: 'Human', year: 2026 };
  const correct = { id: 51, type: 1, name: pick.title, origin_name: pick.original_title, year: 2026 };
  const store = { matches: { [`movie:${pick.id}`]: wrong } };
  const { ipc } = setup(t, { '/3/trending/movie/week': { results: [pick] } }, {
    getStore: () => store,
    getJson: async url => ({ items: new URL(url).searchParams.get('q') === pick.original_title ? [wrong, correct] : [wrong] })
  });
  const result = await ipc('tmdb:list', '/trending/movie/week', {}, 'movie');
  assert.deepEqual(result.items.map(row => [row.tmdb, row.item.id]), [[pick.id, correct.id]]);
});

test('missing localized overview falls back only to the same TMDB title', async t => {
  const current = { ...movie, id: 621304, overview: '' };
  const { ipc } = setup(t, { '/3/movie/621304': url => url.searchParams.get('language') === 'en-US'
    ? { ...current, overview: 'English overview' } : current });
  assert.equal((await ipc('tmdb:media-details', 'movie', 621304)).overview, 'English overview');
});

test('a different TMDB id cannot provide a fallback overview', async t => {
  const current = { ...movie, id: 621304, overview: '' };
  const { ipc } = setup(t, { '/3/movie/621304': url => url.searchParams.get('language') === 'en-US'
    ? { ...current, id: 10, overview: 'Wrong title' } : current });
  assert.equal((await ipc('tmdb:media-details', 'movie', 621304)).overview, '');
});

test('movie collection requires exact movie membership and returns its typed parts in release order', async t => {
  const current = { ...movie, id: 969681, title: 'Человек-паук: Новый день', release_date: '2026-07-29' };
  const first = { ...movie, id: 315635, title: 'Человек-паук: Возвращение домой', release_date: '2017-07-05' };
  const second = { ...movie, id: 429617, title: 'Человек-паук: Вдали от дома', release_date: '2019-06-28' };
  const third = { ...movie, id: 634649, title: 'Человек-паук: Нет пути домой', release_date: '2021-12-15' };
  const { ipc, requests } = setup(t, {
    '/3/search/movie': { results: [current] },
    '/3/movie/969681': { ...current, belongs_to_collection: { id: 531241, name: 'Человек-паук [КВМ]' } },
    '/3/collection/531241': { id: 531241, name: 'Человек-паук [КВМ]', parts: [
      { ...series, id: 315635 }, third, { ...movie, id: 1110, title: 'Без даты', release_date: '' }, second, current, first, second
    ] }
  });
  assert.deepEqual(await ipc('tmdb:movie-collection', 'tmdb:tv:969681'), { error: 'BAD_ID' });
  const result = await ipc('tmdb:movie-collection', 969681);
  assert.equal(result.id, 531241);
  assert.equal(result.name, 'Человек-паук [КВМ]');
  assert.deepEqual(result.items.map(part => [part.kind, part.id]), [
    ['movie', first.id], ['movie', second.id], ['movie', third.id], ['movie', current.id], ['movie', 1110]
  ]);
  assert.deepEqual(requests.map(url => url.pathname), ['/3/movie/969681', '/3/collection/531241']);
  assert.equal((await ipc('tmdb:media-details', 'movie', current.id)).collectionId, 531241);
  assert.equal((await ipc('tmdb:find', { name: current.title, year: 2026, type: 1 })).collectionId, 531241);
});

test('movie collection rejects an unverified parent collection or a current id found only as TV', async t => {
  const { ipc, requests } = setup(t, {
    '/3/movie/19': { ...movie, belongs_to_collection: { id: 11 } },
    '/3/movie/20': { ...movie, id: 20, belongs_to_collection: { id: 12 } },
    '/3/movie/21': { ...movie, id: 21 },
    '/3/movie/22': { ...movie, id: 19, belongs_to_collection: { id: 11 } },
    '/3/collection/11': { id: 11, parts: [series, { ...movie, id: 17 }] },
    '/3/collection/12': { id: 13, parts: [{ ...movie, id: 20 }] }
  });
  assert.deepEqual(await ipc('tmdb:movie-collection', '19'), { items: [] });
  assert.deepEqual(await ipc('tmdb:movie-collection', 20), { items: [] });
  assert.deepEqual(await ipc('tmdb:movie-collection', 21), { items: [] });
  assert.deepEqual(await ipc('tmdb:movie-collection', 22), { error: 'NOT_FOUND' });
  assert.deepEqual(requests.map(url => url.pathname), ['/3/movie/19', '/3/collection/11', '/3/movie/20', '/3/collection/12', '/3/movie/21', '/3/movie/22']);
});

test('other collections use verified Wikidata membership and exclude duplicate continuities', async t => {
  const value = value => ({ rank: 'normal', mainsnak: { snaktype: 'value', datavalue: { value } } });
  const entity = id => value({ id });
  const entities = {
    Q880001: { claims: { P179: [entity('Q880002')] } },
    Q880002: { claims: { P527: ['Q880003', 'Q880004', 'Q880005'].map(entity) } },
    Q880003: { claims: { P11805: [value('5020')] } },
    Q880004: { claims: { P11805: [value('5021')] }, labels: { ru: { value: 'Другая версия' } } },
    Q880005: { claims: { P11805: [value('5022')] }, labels: { ru: { value: 'Пересекающаяся версия' } } }
  };
  const earlier = { ...movie, id: 17, release_date: '1999-01-01' };
  const { ipc, requests } = setup(t, {
    '/3/movie/19': { ...movie, belongs_to_collection: { id: 5020 } },
    '/3/movie/19/external_ids': { id: 19, wikidata_id: null },
    '/3/movie/17/external_ids': { id: 17, wikidata_id: 'Q880001' },
    '/3/collection/5020': { id: 5020, parts: [movie, earlier] },
    '/3/collection/5021': { id: 5021, name: 'Другая версия', parts: [{ ...movie, id: 20 }] },
    '/3/collection/5022': { id: 5022, parts: [earlier] },
    '/w/api.php': url => ({ entities: Object.fromEntries(url.searchParams.get('ids').split('|').map(id => [id, entities[id]])) })
  });
  const result = await ipc('tmdb:parallel-collections', 19);
  assert.deepEqual(result.groups.map(group => [group.id, group.name, group.items.map(item => item.id)]), [[5021, 'Другая версия', [20]]]);
  assert.ok(requests.some(url => url.pathname === '/3/movie/17/external_ids'));
});

test('other parts group confirmed franchise films by their TMDB collection and link standalone films both ways', async t => {
  const value = value => ({ rank: 'normal', mainsnak: { snaktype: 'value', datavalue: { value } } });
  const qid = id => value({ id: `Q${id}` });
  const work = id => ({ claims: { P31: [qid(11424)], P4947: [value(String(id))], P8345: [qid(881000)] } });
  const entities = {
    Q881000: { claims: { P31: [qid(196600)], P527: [880019, 880017, 880020, 880021, 880022, 880023].map(qid) } },
    Q880019: work(19), Q880017: work(17), Q880020: work(20), Q880021: work(21), Q880022: work(22), Q880023: work(23)
  };
  const entry = (id, date) => ({ ...movie, id, release_date: date });
  const first = entry(17, '1999-01-01');
  const older = entry(20, '1967-01-01');
  const standalone = { ...entry(21, '2001-01-01'), vote_average: 6.3 };
  const { ipc } = setup(t, {
    '/w/api.php': url => ({ entities: Object.fromEntries(url.searchParams.get('ids').split('|').map(id => [id, entities[id]])) }),
    '/3/movie/19': { ...movie, belongs_to_collection: { id: 5020 }, external_ids: { wikidata_id: 'Q880019' } },
    '/3/movie/17': { ...first, belongs_to_collection: { id: 5020 }, external_ids: { wikidata_id: 'Q880017' } },
    '/3/movie/20': { ...older, belongs_to_collection: { id: 5021 } },
    '/3/movie/21': standalone,
    '/3/movie/22': { ...entry(22, '2003-01-01'), belongs_to_collection: { id: 5022 } },
    '/3/movie/23': { ...entry(23, '2003-01-01'), external_ids: { wikidata_id: 'Q1234' } },
    '/3/movie/19/external_ids': { id: 19, wikidata_id: 'Q880019' },
    '/3/movie/21/external_ids': { id: 21, wikidata_id: 'Q880021' },
    '/3/collection/5020': { id: 5020, name: 'Современная серия', parts: [movie, first] },
    '/3/collection/5021': { id: 5021, name: 'Классическая серия', parts: [entry(30, '1970-01-01'), older] },
    '/3/collection/5022': { id: 5022, parts: [entry(31, '2003-01-01')] }
  });
  const core = await ipc('tmdb:parallel-collections', 19);
  assert.deepEqual(core.groups.map(group => [group.id, group.items.map(item => item.id)]), [[5021, [20, 30]]]);
  assert.deepEqual(core.standalone.map(media => [media.kind, media.id, media.rating]), [['movie', 21, 6.3]]);
  const movieOnly = await ipc('tmdb:parallel-collections', 21);
  assert.deepEqual(movieOnly.groups.map(group => [group.id, group.items.map(item => item.id)]), [[5021, [20, 30]], [5020, [17, 19]]]);
  assert.deepEqual(movieOnly.standalone, []);
});

test('matches an AnimeOn arc inside an aggregate TMDB season by the exact airing window', async t => {
  const id = 105009;
  const { ipc, requests } = setup(t, {
    '/3/search/tv': { results: [{ id, name: 'Токийские мстители', original_name: '東京リベンジャーズ', first_air_date: '2021-04-11', genre_ids: [16] }] },
    [`/3/tv/${id}`]: { id, poster_path: '/older-poster.jpg', backdrop_path: '/older-art.jpg', images: { logos: [{ iso_639_1: 'ru', file_path: '/franchise.png' }] },
      seasons: [{ season_number: 1, air_date: '2021-04-11' }] },
    [`/3/tv/${id}/season/1`]: { season_number: 1, episodes: [
      { episode_number: 50, air_date: '2023-12-26', still_path: '/previous.jpg' },
      { episode_number: 51, air_date: '2026-10-03', still_path: '/first.jpg' },
      { episode_number: 52, air_date: '2026-10-10', still_path: '/second.jpg' },
      { episode_number: 53, air_date: '2026-12-20', still_path: '/outside.jpg' }
    ] }
  });
  const input = { name: 'Токийские мстители: Битва трёх небожителей', year: 2026, type: 7,
    animeSeasonStart: Date.parse('2026-10-02T21:00:00Z') / 1000, animeEpisodeCount: 2 };
  const arc = await ipc('tmdb:find', input);
  assert.deepEqual(arc, {
    animeArc: true, tmdb: id, kind: 'tv', logo: '', franchiseLogo: '/franchise.png',
    poster: '', imdb: '', related: [], backdrop: '/first.jpg', backdrops: ['/first.jpg', '/second.jpg'],
    episodeStills: { 1: '/first.jpg', 2: '/second.jpg' }
  });
  assert.equal(requests.filter(url => url.pathname.includes('/season/')).length, 1);
  assert.deepEqual(await ipc('tmdb:find', { ...input, animeSeasonStart: Date.parse('2026-10-05') / 1000 }), { none: true });
});

test('finds a numbered AnimeOn sequel by its base series and verifies its airing date', async t => {
  const id = 108465;
  const { ipc } = setup(t, {
    '/3/search/tv': { results: [{ id, name: 'Mushoku Tensei', original_name: 'Mushoku Tensei', first_air_date: '2021-01-11', genre_ids: [16] }] },
    [`/3/tv/${id}`]: { id, images: { logos: [{ iso_639_1: 'en', file_path: '/logo.png' }] }, seasons: [{ season_number: 3, air_date: '2026-04-01' }] },
    [`/3/tv/${id}/season/3`]: { season_number: 3, episodes: [{ episode_number: 1, air_date: '2026-04-01', still_path: '/episode.jpg' }] }
  });
  const input = { name: 'Реинкарнация безработного [ТВ-3]', origin_name: 'Mushoku Tensei III: Isekai Ittara Honki Dasu',
    year: 2026, type: 7, animeSeasonStart: Date.parse('2026-04-01') / 1000, animeEpisodeCount: 1 };
  const result = await ipc('tmdb:find', input);
  assert.equal(result.tmdb, id);
  assert.equal(result.franchiseLogo, '/logo.png');
  assert.equal(result.backdrop, '/episode.jpg');
  assert.deepEqual(await ipc('tmdb:find', { ...input, animeSeasonStart: Date.parse('2026-05-01') / 1000 }), { none: true });
});

test('resolves numbered localized series with differing premiere dates and a double premiere', async t => {
  const id = 94664;
  const title = 'Реинкарнация безработного: История о приключениях в другом мире';
  const { ipc } = setup(t, {
    '/3/search/tv': { results: [{ id, name: title, original_name: '無職転生', first_air_date: '2021-01-11', genre_ids: [16] }] },
    [`/3/tv/${id}`]: { id, images: { logos: [{ iso_639_1: 'en', file_path: '/logo.png' }] }, seasons: [{ season_number: 3, air_date: '2026-07-04' }] },
    [`/3/tv/${id}/season/3`]: { season_number: 3, episodes: [
      { episode_number: 1, air_date: '2026-07-04', still_path: '/one.jpg' },
      { episode_number: 2, air_date: '2026-07-04', still_path: '/two.jpg' }
    ] }
  });
  const result = await ipc('tmdb:find', { name: 'Реинкарнация безработного [ТВ-3]', origin_name: 'Mushoku Tensei III: Isekai Ittara Honki Dasu',
    aliases: [title + ' 3'], year: 2026, type: 7, animeSeasonStart: Date.parse('2026-07-06') / 1000, animeEpisodeCount: 2 });
  assert.equal(result.tmdb, id);
  assert.equal(result.franchiseLogo, '/logo.png');
  assert.deepEqual(result.episodeStills, { 1: '/one.jpg', 2: '/two.jpg' });
});

test('only uses a split TMDB season whose episode start verifies the AnimeOn arc', async t => {
  const id = 85937;
  const { ipc, requests } = setup(t, {
    '/3/search/tv': { results: [{ id, name: 'Клинок, рассекающий демонов', first_air_date: '2019-04-06', genre_ids: [16] }] },
    [`/3/tv/${id}`]: { id, seasons: [
      { season_number: 1, air_date: '2019-04-06' },
      { season_number: 2, air_date: '2021-10-10' },
      { season_number: 3, air_date: '2021-12-05' },
      { season_number: 4, air_date: '2023-04-09' }
    ] },
    [`/3/tv/${id}/season/3`]: { season_number: 3, episodes: [
      { episode_number: 1, air_date: '2021-12-05', still_path: '/arc-start.jpg' },
      { episode_number: 3, air_date: '2021-12-19', still_path: '/gap.jpg' }
    ] }
  });
  const result = await ipc('tmdb:find', { name: 'Клинок, рассекающий демонов: Квартал красных фонарей', year: 2021, type: 7,
    animeSeasonStart: Date.parse('2021-12-05') / 1000, animeEpisodeCount: 3 });
  assert.equal(result.animeArc, true);
  assert.equal(result.tmdb, id);
  assert.deepEqual(result.backdrops, ['/arc-start.jpg']);
  assert.deepEqual(result.episodeStills, {});
  assert.deepEqual(requests.filter(url => url.pathname.includes('/season/')).map(url => url.pathname), [`/3/tv/${id}/season/3`]);
});

test('global media search uses the TMDB order and preserves overlapping movie and series IDs', async t => {
  const { ipc, requests } = setup(t, {
    '/3/search/multi': { results: [series, { id: 111, media_type: 'person', name: 'Актёр' }, movie, series], total_pages: 12, total_results: 57 }
  });
  const result = await ipc('tmdb:media-search', '  название  ', { page: 2 });
  assert.deepEqual(result.items.map(({ id, kind, title }) => [id, kind, title]), [[19, 'tv', 'Сериал'], [19, 'movie', 'Фильм']]);
  assert.equal(result.items[0].poster, '/series.jpg');
  assert.equal(result.items[0].date, '2001-07-16');
  assert.equal(result.page, 2);
  assert.equal(result.totalPages, 12);
  assert.equal(requests[0].searchParams.get('query'), 'название');
  assert.deepEqual(await ipc('tmdb:media-search', '', { page: 501 }), { error: 'BAD_PAGE' });
  assert.deepEqual(await ipc('tmdb:media-search', '', { section: 'constructor' }), { error: 'BAD_SECTION' });
});

test('film and series catalogue lanes filter by TMDB genre, year, and platform', async t => {
  const { ipc, requests } = setup(t, {
    '/3/discover/tv': { results: [series, { ...series, id: 26, genre_ids: [16] }], total_pages: 9, total_results: 180 },
    '/3/search/movie': { results: [movie, { ...movie, id: 4, release_date: '1999-01-01' }], total_pages: 1, total_results: 2 }
  });
  const result = await ipc('tmdb:media-search', '', { section: 'series', page: 3, genre: 'Драма', year: 2001, network: 111, feed: 'top' });
  assert.deepEqual(result.items.map(item => item.id), [19]);
  assert.equal(result.totalPages, 9);
  const params = requests[0].searchParams;
  assert.equal(params.get('with_genres'), '18');
  assert.match(params.get('without_genres'), /\b16\b/);
  assert.equal(params.get('with_networks'), '111');
  assert.equal(params.get('first_air_date_year'), '2001');
  assert.equal(params.get('sort_by'), 'vote_average.desc');
  assert.equal(params.get('vote_count.gte'), '500');
  const identified = await ipc('tmdb:media-search', movie.title, { section: 'movie', year: 2000 });
  assert.deepEqual(identified.items.map(item => item.id), [19]);
  assert.equal(requests[1].searchParams.get('year'), '2000');
});

test('mixed genres skip unsupported media kinds and retain supported AND filters', async t => {
  const matchingMovie = { ...movie, genre_ids: [16, 27, 28, 18] };
  const missingPlatformGenre = { ...matchingMovie, id: 26, genre_ids: [16, 27, 28] };
  const { ipc, requests } = setup(t, {
    '/3/discover/movie': { results: [matchingMovie, missingPlatformGenre], total_pages: 5, total_results: 82 },
    '/3/search/multi': { results: [{ ...series, genre_ids: [10759] }, matchingMovie] }
  });

  const cartoons = await ipc('tmdb:media-search', '', { section: 'cartoons', genre: 'Ужасы, Экшен, ', genreId: '18' });
  assert.deepEqual(cartoons.items.map(item => item.id), [19]);
  assert.equal(cartoons.totalPages, 5);
  assert.equal(cartoons.partial, undefined);
  assert.equal(requests[0].searchParams.get('with_genres'), '16,27,28,18');

  const allHorror = await ipc('tmdb:media-search', 'Название', { section: 'all', genre: 'Ужасы' });
  assert.deepEqual(allHorror.items.map(item => item.kind), ['movie']);
  const allAction = await ipc('tmdb:media-search', 'Название', { section: 'all', genre: 'Экшен' });
  assert.deepEqual(allAction.items.map(item => item.kind), ['tv', 'movie']);

  const empty = { items: [], page: 1, totalPages: 0, totalResults: 0 };
  assert.deepEqual(await ipc('tmdb:media-search', '', { section: 'series', genre: 'Ужасы' }), empty);
  assert.deepEqual(await ipc('tmdb:media-search', '', { section: 'cartoons', genre: 'Ужасы, Неизвестный жанр' }), empty);
  assert.deepEqual(requests.map(url => url.pathname), ['/3/discover/movie', '/3/search/multi']);
});

function calendarDayFromToday(days) {
  const today = new Date();
  today.setUTCDate(today.getUTCDate() + days);
  return today.toISOString().slice(0, 10);
}

test('current browse hides unannounced and unreleased titles, with optional artwork for curated rails', async t => {
  const future = { ...series, id: 20, first_air_date: calendarDayFromToday(100) };
  const missingCover = { ...series, id: 21, poster_path: '', backdrop_path: '/backdrop.jpg' };
  const missingArtwork = { ...series, id: 22, poster_path: '', backdrop_path: '' };
  const undated = { ...series, id: 23, first_air_date: '' };
  const impossibleDate = { ...series, id: 24, first_air_date: '2002-02-30' };
  const results = [future, missingCover, missingArtwork, undated, impossibleDate, series];
  const { ipc, requests } = setup(t, {
    '/3/discover/tv': { results }, '/3/trending/tv/week': { results }, '/3/search/tv': { results }
  });

  const news = await ipc('tmdb:media-search', '', { section: 'series', sort: 'new' });
  assert.deepEqual(news.items.map(item => item.id), [21, 22, 19]);
  assert.equal(requests[0].searchParams.get('sort_by'), 'first_air_date.desc');
  assert.equal(requests[0].searchParams.get('first_air_date.lte'), calendarDayFromToday(0));

  const weekly = await ipc('tmdb:media-search', '', { section: 'series', feed: 'week', requireArtwork: true });
  assert.deepEqual(weekly.items.map(item => item.id), [21, 19]);
  assert.equal(weekly.items[0].backdrop, '/backdrop.jpg');

  const explicit = await ipc('tmdb:media-search', 'Название', { section: 'series', requireArtwork: true });
  assert.deepEqual(explicit.items.map(item => item.id), [20, 21, 22, 23, 24, 19]);
  assert.equal(explicit.items.find(item => item.id === 24).date, '');
});

test('upcoming premieres show near releases in ascending order', async t => {
  const films = [181, 9, -1, 2, 180, 0].map((day, index) => ({ ...movie, id: index + 1, release_date: calendarDayFromToday(day) }));
  const { ipc, requests } = setup(t, { '/3/discover/movie': { results: films } });
  const upcoming = await ipc('tmdb:media-search', '', { section: 'films', feed: 'upcoming', sort: 'rating' });
  assert.deepEqual(upcoming.items.map(item => item.id), [4, 2, 5]);
  const params = requests[0].searchParams;
  assert.equal(params.get('sort_by'), 'popularity.desc');
  assert.equal(params.get('primary_release_date.gte'), calendarDayFromToday(1));
  assert.equal(params.get('primary_release_date.lte'), calendarDayFromToday(180));
  assert.equal(params.has('vote_count.gte'), false);
});

test('recent film rail uses popularity among recent releases', async t => {
  const films = [-61, -9, 1, -2, -60, 0].map((day, index) => ({ ...movie, id: index + 1, release_date: calendarDayFromToday(day) }));
  const { ipc, requests } = setup(t, { '/3/discover/movie': { results: films } });
  const recent = await ipc('tmdb:media-search', '', { section: 'films', feed: 'recent' });
  assert.deepEqual(recent.items.map(item => item.id), [2, 4, 5, 6]);
  const params = requests[0].searchParams;
  assert.equal(params.get('sort_by'), 'popularity.desc');
  assert.equal(params.get('vote_count.gte'), '5');
  assert.equal(params.get('primary_release_date.gte'), calendarDayFromToday(-60));
  assert.equal(params.get('primary_release_date.lte'), calendarDayFromToday(0));
});

test('person credits contain ready-to-open movie and series summaries with their roles', async t => {
  const { ipc, requests } = setup(t, {
    '/3/person/7': {
      id: 7, name: 'Мэйси Уильямс', biography: '', translations: { translations: [
        { iso_639_1: 'ru', data: { biography: '' } }, { iso_639_1: 'en', data: { biography: 'An English biography.' } }
      ] },
      combined_credits: {
        cast: [{ ...movie, character: 'Роль в фильме' }, { ...series, character: 'Роль в сериале' }, { ...series, id: 22, character: 'Herself' }],
        crew: [{ ...series, job: 'Director' }]
      }
    }
  });
  const details = await ipc('person:get', { tmdb: 7 });
  assert.equal(details.person.name, 'Мэйси Уильямс');
  assert.equal(details.person.bio, 'An English biography.');
  assert.deepEqual(details.credits.actor.map(({ kind, title, role }) => ({ kind, title, role })), [
    { kind: 'movie', title: 'Фильм', role: 'Роль в фильме' }, { kind: 'tv', title: 'Сериал', role: 'Роль в сериале' }
  ]);
  assert.equal(details.credits.director[0].overview, 'Описание сериала');
  assert.equal(details.credits.director[0].role, 'Director');
  assert.deepEqual(requests.map(url => url.pathname), ['/3/person/7']);
  assert.match(requests[0].searchParams.get('append_to_response'), /translations/);
});

test('series details normalize aggregate credits, seasons, and direct TMDB recommendations', async t => {
  const { ipc, requests } = setup(t, {
    '/3/tv/19': {
      ...series, seasons: [
        { season_number: 0, episode_count: 1 },
        { season_number: 2, name: 'Продолжение', air_date: '2002-08-04', poster_path: '/arc.jpg', episode_count: 3 },
        { season_number: 1, name: 'Начало', air_date: '2001-07-16', episode_count: 2 },
        { season_number: 3, name: 'Без эпизодов', episode_count: 0 }
      ],
      genres: [{ id: 18, name: 'драма' }],
      aggregate_credits: {
        cast: [{ id: 1, name: 'Актёр', roles: [{ character: 'Первая роль' }] }],
        crew: [{ id: 2, name: 'Режиссёр', jobs: [{ job: 'Director' }, { job: 'Director' }] }]
      },
      recommendations: { results: [{ ...series, id: 123 }] }
    }
  });
  const details = await ipc('tmdb:media-details', 'tv', 19);
  assert.deepEqual(details.seasons, [{ season: 2, episodes: [1, 2, 3] }, { season: 1, episodes: [1, 2] }]);
  assert.deepEqual(details.seasonEntries, [
    { season: 1, title: 'Начало', date: '2001-07-16', poster: '', episodeCount: 2 },
    { season: 2, title: 'Продолжение', date: '2002-08-04', poster: '/arc.jpg', episodeCount: 3 }
  ]);
  assert.deepEqual(details.actors.map(person => person.role), ['Первая роль']);
  assert.deepEqual(details.directors.map(person => person.name), ['Режиссёр']);
  assert.deepEqual(details.related.map(({ id, kind }) => [id, kind]), [[123, 'tv']]);
  assert.deepEqual(details.genreIds, [18]);
  assert.match(requests[0].searchParams.get('append_to_response'), /aggregate_credits/);
});

test('Google suggestions try a series only when there is no exact movie candidate', async t => {
  const television = { ...series, first_air_date: '2000-07-16' };
  const { ipc, requests } = setup(t, {
    '/3/search/movie': { results: [movie] },
    '/3/search/tv': { results: [television, { ...television, id: 20, first_air_date: '2001-01-01' }] }
  });
  const film = await ipc('tmdb:google-ai-match', { title: movie.title, year: 2000 });
  assert.equal(film.kind, 'movie');
  assert.deepEqual(requests.map(url => url.pathname), ['/3/search/movie']);
  const show = await ipc('tmdb:google-ai-match', { title: series.name, year: 2000 });
  assert.equal(show.kind, 'tv');
  assert.equal(show.id, 19);
  assert.equal(requests.at(-1).searchParams.get('first_air_date_year'), '2000');
});

test('a Luma detail lookup returns recommendations without filtering them through the Luma catalogue', async t => {
  const suggested = { ...series, id: 140, name: 'Другой сериал' };
  const { ipc, requests } = setup(t, {
    '/3/search/tv': { results: [series] },
    '/3/tv/19': { ...series, recommendations: { results: [suggested] }, seasons: [{ season_number: 1, name: 'Сезон 1', air_date: '2001-07-16', episode_count: 3 }] }
  });
  const result = await ipc('tmdb:find', { name: series.name, type: 3, year: 2001 });
  assert.deepEqual(result.seasonEntries, [{ season: 1, title: 'Сезон 1', date: '2001-07-16', poster: '', episodeCount: 3 }]);
  assert.deepEqual(result.related.map(({ id, kind, title }) => [id, kind, title]), [[140, 'tv', 'Другой сериал']]);
  assert.deepEqual(requests.map(url => url.pathname), ['/3/search/tv', '/3/tv/19']);
});

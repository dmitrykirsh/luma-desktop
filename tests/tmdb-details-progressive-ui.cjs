'use strict';

// Desktop film details regression. Run with Electron.
const assert = require('node:assert/strict');
const { mkdtempSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { app, BrowserWindow, ipcMain, net } = require('electron');

process.env.LUMA_TEST_USER_DATA = mkdtempSync(path.join(tmpdir(), 'luma-tmdb-details-'));
process.env.LUMA_HEADLESS_TEST = '1';
app.setPath('sessionData', process.env.LUMA_TEST_USER_DATA);
app.commandLine.appendSwitch('disable-background-networking');
app.commandLine.appendSwitch('no-proxy-server');
app.commandLine.appendSwitch('host-resolver-rules', 'MAP * ~NOTFOUND');

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const defer = () => {
  let release;
  const promise = new Promise(resolve => { release = resolve; });
  return { promise, release };
};
async function until(check, message, timeout = 7500) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    const value = await check();
    if (value) return value;
    await wait(50);
  }
  throw new Error('Timed out: ' + message);
}

const fullDetails = defer(), nativeDetails = defer(), poster = defer(), ratings = defer(), cinemeta = defer();
const staleDetails = defer(), staleArt = defer(), staleRatings = defer();
const odysseyInitialCheck = defer();
const animeDetailsResponse = defer();
const imageResponses = new Set();
const artwork = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="16"><path d="M0 0h24v16H0z" fill="#364658"/></svg>';
const artFiles = new Map([
  ['/fixture-street-poster.svg', poster], ['/fixture-street-backdrop.svg', poster],
  ['/fixture-luma-studio-art.svg', null],
  ['/fixture-street-cinemeta-logo.svg', null], ['/fixture-street-still.svg', null],
  ['/fixture-retry-legacy-logo.svg', null], ['/fixture-odyssey-poster.svg', null], ['/fixture-stale-poster.svg', staleArt],
  ['/fixture-stale-backdrop.svg', staleArt], ['/fixture-stale-logo.svg', staleArt], ['/fixture-whalefall.svg', null]
]);
const offline = async input => {
  const url = new URL(input.url || input);
  const file = '/' + url.pathname.split('/').at(-1);
  if (url.hostname !== 'image.tmdb.org') throw new Error('External networking is disabled in this test.');
  if (!artFiles.has(file)) return new Response('', { status: 404 });
  await artFiles.get(file)?.promise;
  imageResponses.add(file);
  return new Response(artwork, { headers: { 'Content-Type': 'image/svg+xml' } });
};
global.fetch = offline;
net.fetch = offline;
require('../bypass');
require.cache[require.resolve('../bypass')].exports = () => ({ start: async () => {}, ready: () => false });
require('../main');

const title = 'Уличный боец';
const summary = {
  id: 405800, kind: 'movie', title, origin: 'Street Fighter', date: '2026-10-16',
  poster: '/fixture-street-poster.svg', backdrop: '/fixture-street-backdrop.svg',
  overview: '', rating: 6.2, voteCount: 12
};
const streets = {
  ...summary, imdb: 'tt1234567', collectionId: 56, genres: [], countries: [], runtime: 0,
  actors: [], directors: [],
  backdrops: ['/fixture-street-backdrop.svg', '/fixture-street-still.svg']
};
const nativeFilm = {
  id: 81225, type: 1, name: title, origin_name: 'Street Fighter', year: 2026,
  poster: 'tmdbimg://image/t/p/original/fixture-luma-studio-art.svg',
  quality: '4K', kp_rating: 8.1, imdb_rating: 7.8, views: 1234,
  iframe_uri: 'https://fixture.invalid/player',
  info: {
    description: 'Описание из каталога Luma для нужной версии фильма.',
    time: '121 мин.', country: ['Япония'], genre: ['Боевик'], director: ['Режиссёр из Luma']
  },
  people: {
    directors: [{ id: 81001, name: 'Режиссёр из Luma' }],
    actors: [{ id: 81002, name: 'Актёр из Luma', characters: ['Рю'] }]
  }
};
const retrySummary = { id: 405801, kind: 'movie', title: 'Проверка повторной загрузки', date: '2021-01-01' };
const staleSummary = {
  id: 405802, kind: 'movie', title: 'Карточка, которую закрыли', date: '2024-05-01',
  poster: '/fixture-stale-poster.svg', backdrop: '/fixture-stale-backdrop.svg'
};
const odyssey = {
  id: 1291234, kind: 'movie', title: 'Одиссея', origin: 'The Odyssey', date: '2026-07-15',
  poster: '/fixture-odyssey-poster.svg'
};
const nativeOdyssey = {
  id: 87624, type: 1, name: odyssey.title, origin_name: odyssey.origin, year: 2026,
  iframe_uri: 'https://fixture.invalid/odyssey'
};
const whalefall = {
  id: 1255833, kind: 'movie', title: 'Кит: Во тьме глубин', origin: 'Whalefall', date: '2026-10-16',
  poster: '/fixture-whalefall.svg', backdrop: '/fixture-whalefall.svg'
};
const manWithBag = {
  ...whalefall, id: 1137888, title: 'Человек с мешком', origin: 'The Man with the Bag', date: '2026-12-04'
};
const unrelatedHuman = {
  id: 87627, type: 1, name: 'Человек', origin_name: 'Human', year: 2026,
  iframe_uri: 'https://fixture.invalid/human'
};
const odysseyCandidates = [
  { ...nativeOdyssey, id: 87621, name: 'Путешествие Одиссея' },
  { ...nativeOdyssey, id: 87622, name: 'Дорога на Итаку' },
  { ...nativeOdyssey, id: 87623, year: 1997 },
  { ...nativeOdyssey, id: 87625, type: 3 },
  { ...nativeOdyssey, id: 87626, origin_name: 'Ulysses' },
  nativeOdyssey
];
let retryLoads = 0;
let odysseyOnline = false;
const odysseySearches = [], heroSearches = new Map([[whalefall.id, []], [manWithBag.id, []]]);
const detailsRequests = [], nativeInfoRequests = [], ratingRequests = [], cinemetaRequests = [], legacyFindRequests = [];
const anime = {
  id: 31910, kind: 'tv', title: 'Наруто: Ураганные хроники', origin: 'ナルト 疾風伝',
  date: '2007-02-15', genreIds: [16], originalLanguage: 'ja',
  genres: ['Мультфильм', 'Боевик и Приключения', 'НФ и Фэнтези'],
  seasons: [{ season: 1, episodes: [1, 2] }, { season: 2, episodes: [1, 2] }]
};
const unconfirmedAnime = { ...anime, id: 99103, title: 'Аниме без точного совпадения' };
const normalSeries = { ...anime, id: 99104, title: 'Обычный сериал', genreIds: [18], genres: ['Драма'], originalLanguage: 'en' };
const animeSlug = 'naruto-uragannye-hroniki-1735';
const filmSlug = 'naruto-uragannye-hroniki-2-svyazi-4437';
const animeGenres = ['Боевые искусства', 'Приключения', 'Сёнен', 'Фэнтези', 'Экшен'];
const animeFranchise = { slug: animeSlug, genres: animeGenres, franchise: { currentId: 1735, links: [], nodes: [
  { id: 1735, name: anime.title, kind: 'tv', year: 2007, slug: animeSlug, inBase: true },
  { id: 4437, name: 'Наруто: Ураганные хроники 2 — Связи', kind: 'movie', year: 2008, slug: filmSlug, inBase: true },
  { id: 491, name: 'Наруто: Спецвыпуск', kind: 'special', year: 2008, slug: 'naruto-special-491', inBase: true }
] } };
const animeMatches = [];
const animeCatalogFilters = [];
function replace(channel, handler) {
  ipcMain.removeHandler(channel);
  ipcMain.handle(channel, handler);
}
replace('tmdb:media-details', async (_event, kind, id) => {
  detailsRequests.push({ kind, id });
  if (id === summary.id) { await fullDetails.promise; return streets; }
  if (id === retrySummary.id) {
    if (++retryLoads === 1) return { error: 'NETWORK' };
    return {
      ...retrySummary, overview: 'Подробности получены при повторной загрузке.',
      actors: [{ id: 88001, name: 'Актёр из TMDB', role: 'Рю' }]
    };
  }
  if (id === staleSummary.id) { await staleDetails.promise; return { ...staleSummary, logo: '/fixture-stale-logo.svg' }; }
  if (id === odyssey.id) return odyssey;
  if (id === whalefall.id) return whalefall;
  if (id === manWithBag.id) return manWithBag;
  if (id === anime.id) return anime;
  if (id === unconfirmedAnime.id) return unconfirmedAnime;
  if (id === normalSeries.id) return normalSeries;
  return { error: 'NOT_FOUND' };
});
replace('animeon:match', async (_event, args) => {
  animeMatches.push(args);
  if (!args.exact || args.name !== anime.title || args.year !== 2007 || args.type !== 7) return null;
  await animeDetailsResponse.promise;
  return animeFranchise;
});
replace('animeon:info', (_event, slug) => slug === filmSlug ? {
  slug, title: animeFranchise.franchise.nodes[1].name, year: 2008, type: 6, episodes: [], voiceNames: [], genres: ['Экшен', 'Фэнтези'], franchise: null
} : null);
replace('animeon:catalog', (_event, query) => { animeCatalogFilters.push(query.genre); return { items: [], total: 0 }; });
replace('tmdb:media-search', (_event, _query, filters) => ({
  items: filters.section === 'films' && filters.feed === 'recent' ? [manWithBag, whalefall, odyssey]
    : filters.section === 'films' && filters.feed === 'week' ? [manWithBag, whalefall] : [], totalPages: 1
}));
replace('tmdb:movie-collection', () => ({ id: 56, name: 'Антология [КВМ] (Коллекция)', items: [
  { ...summary, id: 405799, title: 'Первая часть', date: '2010-06-01' }, summary
] }));
replace('tmdb:parallel-collections', () => ({ groups: [
  { id: 57, name: 'Антология (Перезапуск) | (Коллекция)', items: [{ ...summary, id: 405798 }] },
  { id: 58, name: '(500) дней лета (Коллекция)', items: [{ ...summary, id: 405797 }] }
] }));
replace('tmdb:find', (_event, args) => {
  legacyFindRequests.push(args);
  return args.name === retrySummary.title
    ? { tmdb: retrySummary.id, kind: 'movie', logo: '/fixture-retry-legacy-logo.svg' }
    : { none: true };
});
replace('ratings:get', async (_event, args) => {
  ratingRequests.push(args);
  if (args.tmdb === summary.id) {
    await ratings.promise;
    return { rt: 81, mc: 62 };
  }
  if (args.tmdb === staleSummary.id) { await staleRatings.promise; return { rt: 92 }; }
  return null;
});
replace('cinemeta:art', async (_event, args) => {
  cinemetaRequests.push(args);
  if (args.imdb !== streets.imdb) return null;
  await cinemeta.promise;
  return { logo: 'tmdbimg://image/t/p/original/fixture-street-cinemeta-logo.svg' };
});
replace('api', async (_event, route, ttl) => {
  const url = new URL(route, 'https://fixture.invalid');
  if (url.pathname === '/search' && [title, summary.origin].includes(url.searchParams.get('q'))) {
    return { items: [{ ...nativeFilm, id: 81224, year: 1994 }, nativeFilm] };
  }
  if (url.pathname === '/search' && [odyssey.title, odyssey.origin].includes(url.searchParams.get('q'))) {
    odysseySearches.push({ title: url.searchParams.get('q'), online: odysseyOnline, ttl });
    if (!odysseyOnline) {
      await odysseyInitialCheck.promise;
      return { error: 'NETWORK', items: [] };
    }
    return { items: odysseyCandidates };
  }
  const hero = [whalefall, manWithBag].find(item => [item.title, item.origin].includes(url.searchParams.get('q')));
  if (url.pathname === '/search' && hero) {
    heroSearches.get(hero.id).push(url.searchParams.get('q'));
    return { items: hero.id === manWithBag.id ? [unrelatedHuman] : [] };
  }
  if (url.pathname === '/info/' + nativeFilm.id) {
    nativeInfoRequests.push(nativeFilm.id);
    await nativeDetails.promise;
    return nativeFilm;
  }
  if (url.pathname === '/info/' + nativeOdyssey.id) {
    nativeInfoRequests.push(nativeOdyssey.id);
    return nativeOdyssey;
  }
  if (url.pathname.startsWith('/info/')) nativeInfoRequests.push(url.pathname.slice('/info/'.length));
  return { items: [] };
});

async function run() {
  await app.whenReady();
  const win = await until(() => BrowserWindow.getAllWindows()[0], 'main window');
  win.setSize(1100, 740);
  const js = code => win.webContents.executeJavaScript(code);
  const state = async (fn, ...args) => js('(' + fn.toString() + ')(' + args.map(value => JSON.stringify(value)).join(',') + ')');
  const open = item => state(movie => go({ name: 'details', id: 'tmdb:' + movie.id, movie, lookupLuma: true }), item);
  const heading = () => js("document.querySelector('.det-info h1 img')?.alt || document.querySelector('.det-info h1')?.textContent");
  const isVisible = selector => state(value => Boolean(document.querySelector(value)?.checkVisibility({ opacityProperty: true, visibilityProperty: true })), selector);
  const detailVisible = () => isVisible('#view .det');
  const loaderVisible = () => isVisible('#detailLoading .spin');
  await until(() => js('Boolean(document.querySelector("#splash.gone"))'), 'startup');
  await js("localStorage.setItem('luma.backgroundTrailers','0')");

  await open(summary);
  await until(loaderVisible, 'show the loading indicator while details are incomplete', 2200);
  assert.equal(await detailVisible(), false, 'base TMDB summary cannot reveal a partial film page');
  await until(() => detailsRequests.some(call => call.id === summary.id && call.kind === 'movie'), 'begin loading full TMDB data');
  await until(() => nativeInfoRequests.includes(nativeFilm.id), 'verify exact Luma match during loading');
  assert.deepEqual(nativeInfoRequests, [nativeFilm.id], 'same-name earlier film cannot become the playback source');
  fullDetails.release();
  nativeDetails.release();
  await until(() => ratingRequests.some(call => call.tmdb === summary.id), 'begin loading ratings');
  await until(() => cinemetaRequests.some(call => call.imdb === streets.imdb), 'find the fallback logo');
  assert.equal(await detailVisible(), false, 'film stays hidden while artwork and ratings are pending');
  poster.release();
  cinemeta.release();
  await until(() => ['/fixture-street-poster.svg', '/fixture-street-backdrop.svg', '/fixture-street-cinemeta-logo.svg'].every(file => imageResponses.has(file)), 'primary artwork responses complete');
  assert.equal(await detailVisible(), false, 'ratings still pending');
  ratings.release();
  await until(async () => await detailVisible() && await heading() === title, 'reveal the prepared film');
  assert.equal(await js("Boolean(document.querySelector('#bRutube') && document.querySelector('#bVk') && document.querySelector('#bTorr'))"), true);
  assert.equal(await js("Boolean(document.querySelector('#bWatch:not(:disabled)'))"), true, 'native Watch is ready when visible');
  assert.equal(await js("Boolean(document.querySelector('#dPoster img')?.naturalWidth && document.querySelector('.det-bg .cine-frame')?.naturalWidth && document.querySelector('.det-logo')?.naturalWidth)"), true);
  assert.match(await js("document.querySelector('#dPoster img').src"), /\/fixture-street-poster\.svg$/, 'exact title artwork stays ahead of the playback catalogue poster');
  assert.match(await js("document.querySelector('.det-rates .rate.rt')?.textContent"), /81%/);
  await until(() => js("document.querySelector('#tabBody .desc')?.textContent.includes('Описание из каталога Luma')"), 'complete native description');
  const updated = await js("document.querySelector('.det-info').innerText");
  for (const value of ['121 мин.', 'Япония', 'Боевик', '4K', '8.1', '7.8']) assert.ok(updated.includes(value), value + ' from exact Luma entry');
  assert.match(await state(() => document.querySelector('.det-rates .views')?.textContent.replace(/\s/g, '')), /^1234просмотр/);
  assert.equal(await js('currentRoute.id'), 'tmdb:' + summary.id);
  await js("document.querySelector('#tabs [data-k=cast]').click()");
  await until(() => js("document.querySelector('.cast-actors')?.textContent.includes('Актёр из Luma')"), 'native actors are visible');
  assert.match(await js("document.querySelector('.cast-directors').textContent"), /Режиссёр из Luma/);
  assert.equal(await js("document.querySelector('.cast-actors .person[data-pid]')?.dataset.pid"), '81002', 'native cast retains its person route');

  assert.equal(await js("Boolean(document.querySelector('#tabs [data-k=shots]'))"), true, 'prepared film includes the frames tab');
  await js("document.querySelector('#tabs [data-k=shots]').click()");
  await until(() => js("Boolean(document.querySelector('#tabBody .shot'))"), 'frames are available');
  await js("document.querySelector('#tabBody .shot').click()");
  await until(() => js("Boolean(document.querySelector('#lightbox[open] #lbImg')?.naturalWidth)"), 'gallery shows the selected frame');
  assert.equal(await js("document.activeElement.id"), 'lbClose');
  const firstFrame = await js("document.querySelector('#lbImg').src");
  await js("document.querySelector('#lbNext').click()");
  await until(() => state(first => document.querySelector('#lbImg').src !== first, firstFrame), 'gallery arrow advances to the next frame');
  await js("document.querySelector('#lbClose').click()");
  assert.equal(await js("document.querySelector('#lightbox').open"), false);
  assert.equal(await js("document.body.classList.contains('playing')"), false);
  await js("document.querySelector('#tabs [data-k=franchise]').click()");
  await until(() => js("document.querySelectorAll('.franchise-projects h3').length === 2"), 'parallel collection groups');
  const franchise = await state(() => ({
    title: document.querySelector('.franchise-film h2').textContent,
    context: document.querySelector('.franchise-film .franchise-context').textContent,
    parallelTitles: [...document.querySelectorAll('.franchise-projects h3')].map(node => node.textContent),
    parallelContext: document.querySelector('.franchise-projects .franchise-context').textContent,
    current: document.querySelector('.franchise-film .fcard.current b').textContent
  }));
  assert.deepEqual(franchise, { title: 'Антология', context: 'Киновселенная Marvel',
    parallelTitles: ['Антология', '(500) дней лета'], parallelContext: 'Перезапуск', current: title });
  assert.deepEqual(await state(() => franchiseCollectionLabel('Антология (Перезапуск) I (Коллекция)')),
    { title: 'Антология', context: 'Перезапуск I' });

  await open(retrySummary);
  await until(async () => await detailVisible() && await heading() === retrySummary.title, 'retain the title after detail failure');
  const retryButton = '#tmdbDetailRetry';
  await until(() => state(selector => Boolean(document.querySelector(selector)), retryButton), 'detail retry');
  await until(() => js("Boolean(document.querySelector('.det-logo')?.naturalWidth)"), 'exact legacy TMDB fallback logo');
  assert.ok(legacyFindRequests.some(args => args.name === retrySummary.title));
  await state(selector => document.querySelector(selector).click(), retryButton);
  await until(() => js("document.querySelector('#tabBody').textContent.includes('Подробности получены при повторной загрузке.')"), 'retry updates the same title');
  assert.equal(retryLoads, 2);
  await js("document.querySelector('#tabs [data-k=cast]').click()");
  await until(() => js("document.querySelector('.cast-actors .person[data-tmdb-person]')?.dataset.tmdbPerson === '88001'"), 'TMDB cast uses its own person ID');

  await open(staleSummary);
  await until(loaderVisible, 'stale fixture is preparing the page');
  assert.equal(await detailVisible(), false);
  await js("go({name:'favs'})");
  staleDetails.release();
  staleArt.release();
  staleRatings.release();
  await wait(350);
  assert.equal(await js('currentRoute.name'), 'favs');
  assert.equal(await js('document.querySelector("#view h1").textContent'), 'Избранное');
  assert.equal(await js('Boolean(document.querySelector("#view .det"))'), false);
  assert.ok(ratingRequests.some(call => call.tmdb === summary.id));

  await js("go({name:'home'})");
  const homeCard = '#rNewFilms [data-id="tmdb:' + odyssey.id + '"]';
  await until(() => state(selector => Boolean(document.querySelector(selector)), homeCard), 'Odyssey recommendation on Home');
  await state(selector => document.querySelector(selector).click(), homeCard);
  await until(() => odysseySearches.some(call => !call.online), 'start checking the Odyssey source');
  await until(loaderVisible, 'Odyssey stays in loading state while source lookup is pending');
  assert.equal(await detailVisible(), false);
  odysseyInitialCheck.release();
  await until(async () => await detailVisible() && await heading() === odyssey.title, 'Odyssey details opened from Home');
  await until(() => js("document.querySelector('#bWatchSources')?.textContent.includes('Смотреть')"), 'Watch remains after two failed lookup attempts');
  for (const name of [odyssey.title, odyssey.origin]) {
    assert.equal(odysseySearches.filter(call => !call.online && call.title === name).length, 2, 'initial attempt and one automatic retry');
  }
  assert.ok(odysseySearches.some(call => !call.online && call.ttl === 0), 'automatic retry bypasses the search cache');
  assert.deepEqual(nativeInfoRequests, [nativeFilm.id], 'network errors do not play a guessed source');
  await js("document.querySelector('#bWatchSources').click()");
  await until(() => js("document.querySelector('#watchSources')?.open"), 'source dialog remains available after failure');
  for (const key of ['rutube', 'vk', 'torrents']) {
    assert.equal(await isVisible('#watchSources [data-watch-provider="' + key + '"]'), true);
  }
  await js("window.fixtureNativeCalls = []; window.fixtureOriginalPlay = playItem; playItem = item => { window.fixtureNativeCalls.push({ id: item.id, iframeUri: item.iframe_uri }); }; void 0");
  odysseyOnline = true;
  await js("document.querySelector('#watchSources [data-watch-retry]').click()");
  await until(() => js("Boolean(document.querySelector('#bWatch') && !document.querySelector('#watchSources [data-watch-provider=luma]').hidden)"), 'fresh retry enables the verified Luma action');
  assert.ok(odysseySearches.some(call => call.online && call.ttl === 0), 'manual retry bypasses the search cache');
  assert.deepEqual(nativeInfoRequests, [nativeFilm.id, nativeOdyssey.id], 'matching both titles selects only the right 2026 movie');
  assert.deepEqual(await js('window.fixtureNativeCalls'), [], 'checking the source does not start playback');
  await js("document.querySelector('#watchSources [data-watch-provider=luma]').click()");
  assert.deepEqual(await js('window.fixtureNativeCalls'), [{ id: nativeOdyssey.id, iframeUri: nativeOdyssey.iframe_uri }]);

  const activateHero = async id => {
    const slide = '#heroWrap .hero-slide[data-id="tmdb:' + id + '"]';
    await until(() => state(selector => Boolean(document.querySelector(selector)), slide), 'Home slide ' + id);
    await state(selector => {
      const slides = [...document.querySelectorAll('#heroWrap .hero-slide')];
      const index = slides.findIndex(item => item.matches(selector));
      if (!slides[index].classList.contains('on')) document.querySelectorAll('#heroWrap .hero-dot')[index].click();
    }, slide);
    await until(() => isVisible(slide + '.on [data-act="watch"]'), 'Watch on the active Home slide');
    return slide + '.on';
  };
  const heroAction = (selector, action) => state((slide, value) => {
    document.querySelector(`${slide} [data-act="${value}"]`).click();
    return { id: currentRoute.id, name: currentRoute.name, from: currentRoute.from,
      lookupLuma: currentRoute.lookupLuma, autoplay: currentRoute.autoplay };
  }, selector, action);
  for (const film of [whalefall, manWithBag]) {
    await js("go({name:'home'})");
    const slide = await activateHero(film.id);
    assert.equal(await state(selector => document.querySelector(selector + ' h1').textContent.trim(), slide), film.title);
    assert.deepEqual(await state(selector => [...document.querySelectorAll(selector + ' .row-btns button')]
      .map(button => [button.dataset.act, button.textContent.trim(), button.disabled]), slide),
    [['watch', 'Смотреть', false], ['open', 'Подробнее', false]]);
    const expectedRoute = { id: 'tmdb:' + film.id, name: 'details', from: 'home', lookupLuma: true };
    assert.deepEqual(await heroAction(slide, 'watch'), { ...expectedRoute, autoplay: true });
    await until(() => js("document.querySelector('#watchSources')?.open"), 'Home Watch opens the source dialog after a genuine Luma miss');
    assert.equal(await heading(), film.title);
    assert.deepEqual([...new Set(heroSearches.get(film.id))].sort(), [film.title, film.origin].sort());
    assert.deepEqual(await state(() => [...document.querySelectorAll('#watchSources [data-watch-provider]:not([hidden])')]
      .map(button => button.dataset.watchProvider)), ['rutube', 'vk', 'torrents']);
    assert.deepEqual(await js('window.fixtureNativeCalls'), [{ id: nativeOdyssey.id, iframeUri: nativeOdyssey.iframe_uri }]);
    await js("document.querySelector('#watchSources').close(); back()");
    assert.deepEqual(await heroAction(await activateHero(film.id), 'open'), { ...expectedRoute, autoplay: false });
    await until(async () => await detailVisible() && await heading() === film.title, 'Home details open the same film without choosing a source');
    assert.equal(await js("Boolean(document.querySelector('#watchSources[open]'))"), false);
  }
  await js("go({name:'home'})");
  await activateHero(whalefall.id);
  // A control activated as the carousel advances still belongs to its own slide.
  const outgoingSlide = '#heroWrap .hero-slide[data-id="tmdb:' + manWithBag.id + '"]:not(.on)';
  assert.deepEqual(await heroAction(outgoingSlide, 'open'), {
    id: 'tmdb:' + manWithBag.id, name: 'details', from: 'home', lookupLuma: true, autoplay: false
  });
  await until(async () => await detailVisible() && await heading() === manWithBag.title, 'the clicked slide owns the details route');
  await js('void (playItem = window.fixtureOriginalPlay)');

  const openSeriesFranchise = item => state(id => go({
    name: 'details', id: 'tmdb:tv:' + id, lookupLuma: false, detailTab: 'franchise'
  }), item.id);
  await openSeriesFranchise(anime);
  await until(detailVisible, 'AnimeOn metadata does not hold the TMDB details loader');
  const detailGenres = () => js("[...document.querySelectorAll('#detailGenres [data-genre]')].map(button => button.dataset.genre)");
  assert.deepEqual(await detailGenres(), [], 'TMDB genre labels are hidden while AnimeOn is resolving');
  animeDetailsResponse.release();
  await until(() => js(`!!document.querySelector('#tabBody [data-slug="${filmSlug}"]')`), 'TMDB anime displays exact AnimeOn linked films');
  assert.deepEqual(await detailGenres(), animeGenres);
  assert.equal(await js("document.querySelectorAll('#tabBody [data-franchise-season]').length"), 0);
  assert.ok(await js("document.querySelector('#tabBody').textContent.includes('Наруто: Спецвыпуск')"));
  assert.equal(await js("document.querySelector('#tabs [data-k=eps]').textContent"), 'Серии');
  assert.ok(await js("!!document.querySelector('#bWatchSources')"), 'AnimeOn graph should not replace the TMDB playback path');
  assert.equal(animeMatches.filter(match => match.exact === true && match.type === 7 && match.year === 2007).length, 1,
    'AnimeOn tags and franchise reuse the same exact match request');
  await js(`document.querySelector('#detailGenres [data-genre="Сёнен"]').click()`);
  await until(() => animeCatalogFilters.includes('Сёнен'), 'AnimeOn genre button opens AnimeOn with that exact filter');
  assert.ok(await js("!!document.querySelector('[data-anime-provider].on')"));
  await js('back()');
  await until(() => js(`!!document.querySelector('#tabBody [data-slug="${filmSlug}"]')`), 'returning restores the anime franchise');
  await js(`document.querySelector('#tabBody [data-slug="${filmSlug}"]').click()`);
  await until(async () => await detailVisible() && await heading() === animeFranchise.franchise.nodes[1].name, 'franchise film opens the native AnimeOn detail');
  assert.equal(await js('currentRoute.id'), 'ao:' + filmSlug);
  assert.deepEqual(await detailGenres(), ['Экшен', 'Фэнтези']);

  await openSeriesFranchise(unconfirmedAnime);
  await until(() => js("document.querySelector('#tabBody')?.textContent.includes('Связанные части в AnimeOn не найдены')"), 'unmatched anime does not invent a franchise from seasons');
  assert.equal(await js("document.querySelectorAll('#tabBody [data-franchise-season]').length"), 0);
  assert.deepEqual(await detailGenres(), [], 'an unmatched anime does not borrow TMDB labels');
  await openSeriesFranchise(normalSeries);
  await until(() => js("document.querySelectorAll('#tabBody [data-franchise-season]').length === 2"), 'non-anime TV still displays its season order');
  assert.deepEqual(await detailGenres(), ['Драма']);
  console.log('Prepared TMDB details, artwork, navigation, source selection, Home actions and AnimeOn tags and franchise passed');
}

run().then(() => app.exit(0), error => { console.error(error); app.exit(1); });

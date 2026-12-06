'use strict';

const assert = require('node:assert/strict');
const { mkdtempSync } = require('node:fs');
const { createServer } = require('node:http');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { app, BrowserWindow, clipboard, ipcMain, net, session, shell } = require('electron');

process.env.LUMA_TEST_USER_DATA = mkdtempSync(path.join(tmpdir(), 'luma-google-overview-test-'));
process.env.LUMA_HEADLESS_TEST = '1';
delete process.env.LUMA_GEMINI_API_KEY;
delete process.env.LIFT_SHOT;
app.setPath('sessionData', process.env.LUMA_TEST_USER_DATA);
app.commandLine.appendSwitch('disable-background-networking');
app.commandLine.appendSwitch('no-proxy-server');
app.commandLine.appendSwitch('host-resolver-rules', 'MAP * ~NOTFOUND, EXCLUDE 127.0.0.1');
const configureHostResolver = app.configureHostResolver.bind(app);
app.configureHostResolver = () => configureHostResolver({ secureDnsMode: 'off' });
app.on('browser-window-created', (_event, window) => {
  window.show = () => {};
  window.focus = () => {};
});

let browserOpens = 0;
let clipboardReads = 0;
shell.openExternal = async () => { browserOpens++; };
clipboard.readText = () => { clipboardReads++; return ''; };

const query = 'подбери мне фильм на вечер';
const answerOnlyQuery = 'что посмотреть в спокойный вечер';
const answerOnly = 'Для спокойного вечера подойдут камерные драмы о дружбе и путешествиях.';
const ordinaryFilm = { id: 80, type: 1, name: 'Остров', origin_name: 'The Island', year: 2005 };
const castAway = { id: 81, type: 1, name: 'Изгой', origin_name: 'Cast Away', year: 2000 };
const lighthouse = { id: 85, type: 1, name: 'Маяк', origin_name: 'The Lighthouse', year: 2019 };
const outOfCatalog = {
  id: 82, kind: 'movie', title: 'Швейцарская семья Робинзонов', origin: 'Swiss Family Robinson', date: '1960-12-21',
  poster: '/fixture-poster.svg', overview: 'После кораблекрушения семья строит новый дом на острове.'
};
const tmdbMovie = {
  ...outOfCatalog,
  backdrop: '/fixture-backdrop.svg', runtime: 126, tagline: '', genres: ['Приключения'], countries: ['США'],
  imdb: 'tt0054357', rating: 7.2, voteCount: 120,
  actors: [{ id: 501, name: 'Джон Миллс', role: 'Отец', photo: '/fixture-cast.svg' }],
  directors: [{ id: 502, name: 'Кен Эннакин', role: 'Режиссёр', photo: '' }],
  backdrops: ['/fixture-backdrop.svg', '/fixture-shot.svg'], videos: [], related: []
};
const tmdbDuplicate = { id: 99, kind: 'movie', title: ordinaryFilm.name, origin: ordinaryFilm.origin_name, date: '2005-07-21' };
const differentYear = { ...tmdbDuplicate, id: 100, date: '1980-06-13' };
const tvCredit = {
  ...outOfCatalog, kind: 'tv', title: 'Игра Престолов', origin: 'Game of Thrones', date: '2011-04-17', role: 'Arya Stark'
};
const tmdbSeries = { ...tmdbMovie, ...tvCredit, seasons: [{ season: 1, episodes: [1, 2] }, { season: 2, episodes: [1, 2, 3] }] };
const animeQuery = 'клинок королевы';
const staleAnimeQuery = 'клинок королев';
const animeTmdb = {
  id: 42629, kind: 'tv', title: 'Клинок королевы', origin: "Queen's Blade",
  date: '2009-04-02', genres: [16, 10759], originalLanguage: 'ja', originCountry: ['JP'], poster: '/fixture-poster.svg'
};
const animeSeasons = [
  { slug: 'klinok-korolevy-stranstvuyuschaya-voitelnica-4719', title: 'Клинок королевы: Странствующая воительница', titleOrig: "Queen's Blade: Rurou no Senshi" },
  { slug: 'klinok-korolevy-2-naslednica-prestola-6633', title: 'Клинок королевы 2: Наследница престола', titleOrig: "Queen's Blade: Gyokuza o Tsugu Mono" }
].map(season => ({ ...season, year: 2009, type: 7, poster: '' }));
const personName = 'Мэйси Уильямс';
const personId = 1181313;
const personBio = 'Биография актрисы. '.repeat(30).trim();
const recommendations = {
  provider: 'Google Search',
  answer: 'Несколько историй о выживании вдали от цивилизации.',
  films: [
    { title: castAway.name, original: castAway.origin_name, year: castAway.year, description: 'Герой оказывается на необитаемом острове после авиакатастрофы.' },
    { title: lighthouse.name, original: lighthouse.origin_name, year: lighthouse.year, description: 'Два смотрителя маяка остаются одни на отдалённом острове.' },
    { title: outOfCatalog.title, original: outOfCatalog.origin, year: 1960, description: 'Семья обустраивает остров и защищается от пиратов.' },
    { title: 'Остров', original: 'The Island', year: 1980, description: 'Эта одноимённая версия отсутствует в каталоге.' },
    { title: 'Эдем', original: 'Eden', year: 2024, description: 'У этого названия два неразличимых совпадения.' }
  ]
};

let reply;
let fixtureFailure;
const overviewRequests = [];
const server = createServer(async (request, response) => {
  response.setHeader('Content-Type', 'application/json');
  try {
    assert.equal(request.method, 'POST');
    assert.equal(request.url, '/v1/film-recommendations');
    let body = '';
    for await (const chunk of request) body += chunk;
    const { query: prompt } = JSON.parse(body);
    overviewRequests.push(prompt);
    if (prompt === answerOnlyQuery) {
      response.end(JSON.stringify({ provider: 'Google Search', answer: answerOnly, films: [] }));
      return;
    }
    if (prompt !== query) {
      response.writeHead(503);
      response.end(JSON.stringify({ error: 'NOT_CONFIGURED' }));
      return;
    }
    reply = () => response.end(JSON.stringify(recommendations));
  } catch (error) {
    fixtureFailure = error;
    response.writeHead(500);
    response.end('{}');
  }
});

async function until(check, label) {
  const deadline = Date.now() + 10000;
  while (Date.now() < deadline) {
    if (fixtureFailure) throw fixtureFailure;
    const result = await check();
    if (result) return result;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw new Error('Timed out: ' + label);
}

async function run() {
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const testOrigin = 'http://127.0.0.1:' + server.address().port;
  process.env.LUMA_GOOGLE_SEARCH_ENDPOINT = testOrigin + '/v1/film-recommendations';
  const fixtureArtwork = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="16"><rect width="24" height="16" fill="#364658"/></svg>';
  const allowFixtureFetch = fetch => (input, init) => {
    const url = new URL(input.url || input);
    if (url.hostname === 'image.tmdb.org' && /\/fixture-(?:poster|backdrop|cast|shot)\.svg$/u.test(url.pathname)) {
      return Promise.resolve(new Response(fixtureArtwork, { headers: { 'Content-Type': 'image/svg+xml' } }));
    }
    if (url.origin !== testOrigin) {
      return Promise.reject(new Error('External networking is disabled in this test.'));
    }
    return fetch(input, init);
  };
  net.fetch = allowFixtureFetch(net.fetch.bind(net));
  globalThis.fetch = allowFixtureFetch(globalThis.fetch);
  // The catalog fixtures avoid the TMDB proxy and the startup DNS it can use.
  require('../bypass');
  require.cache[require.resolve('../bypass')].exports = () => ({ start: async () => {}, ready: () => false });
  require('../main');

  const tmdbLookups = [];
  const tmdbSearches = [];
  const identityLookups = [];
  let showDifferentYear = false;
  const tmdbDetails = [];
  const sourceSearches = [];
  const animeSearches = [];
  const animeDetails = [];
  let releaseAnime, releaseStaleAnime;
  let staleAnimeResponded = false;
  const animeReady = new Promise(resolve => { releaseAnime = resolve; });
  const staleAnimeReady = new Promise(resolve => { releaseStaleAnime = resolve; });
  let releaseTmdb;
  const tmdbReady = new Promise(resolve => { releaseTmdb = resolve; });
  ipcMain.removeHandler('tmdb:google-ai-match');
  ipcMain.handle('tmdb:google-ai-match', async (_event, { title, year }) => {
    tmdbLookups.push({ title, year });
    identityLookups.push({ source: 'tmdb', title });
    if (title !== outOfCatalog.title || year !== 1960) return null;
    await tmdbReady;
    return outOfCatalog;
  });
  ipcMain.removeHandler('tmdb:media-details');
  ipcMain.handle('tmdb:media-details', (_event, kind, id) => {
    tmdbDetails.push({ kind, id });
    if (id === outOfCatalog.id) return kind === 'tv' ? tmdbSeries : tmdbMovie;
    return { error: 'HTTP' };
  });
  ipcMain.removeHandler('tmdb:media-search');
  const filmsFromQuery = new Map([
    [outOfCatalog.title, outOfCatalog], [tvCredit.title, tvCredit],
    [query, tmdbDuplicate], [answerOnlyQuery, tmdbDuplicate], [ordinaryFilm.name, tmdbDuplicate],
    [animeQuery, animeTmdb], [staleAnimeQuery, animeTmdb]
  ]);
  ipcMain.handle('tmdb:media-search', (_event, term, { page = 1, section = 'all' } = {}) => {
    tmdbSearches.push({ term, page, section });
    const first = term ? filmsFromQuery.get(term) : outOfCatalog;
    const items = first ? [first] : [];
    if (term === ordinaryFilm.name && showDifferentYear) items.push(differentYear);
    return { items, page, totalPages: 1, totalResults: items.length };
  });
  ipcMain.removeHandler('tmdb:find');
  ipcMain.handle('tmdb:find', () => ({ none: true }));
  ipcMain.removeHandler('ratings:get');
  ipcMain.handle('ratings:get', () => null);
  ipcMain.removeHandler('cinemeta:art');
  ipcMain.handle('cinemeta:art', () => ({}));
  for (const source of ['rutube', 'vk']) {
    ipcMain.removeHandler(`${source}:search`);
    ipcMain.handle(`${source}:search`, (_event, { title }) => {
      sourceSearches.push({ source, title });
      return { items: [] };
    });
  }
  ipcMain.removeHandler('torr:state');
  ipcMain.handle('torr:state', () => ({ installed: true, running: true }));
  ipcMain.removeHandler('torr:search');
  ipcMain.handle('torr:search', (_event, title) => {
    sourceSearches.push({ source: 'torrents', title });
    return { results: [] };
  });
  ipcMain.removeHandler('people:search');
  ipcMain.handle('people:search', (_event, term) => ({ people: term === personName ? [{ tmdb: personId, name: personName, dept: 'Acting', known: [tvCredit.title] }] : [] }));
  ipcMain.removeHandler('person:get');
  ipcMain.handle('person:get', (_event, target) => target.tmdb === personId ? {
    person: { name: personName, bio: personBio, birthday: '1997-04-15', place: 'Бристоль', roles: ['Acting'] },
    credits: { actor: [{ ...outOfCatalog, backdrop: tmdbMovie.backdrop, role: 'Кинороль' }, tvCredit], director: [] }
  } : { error: 'NOT_FOUND' });
  ipcMain.removeHandler('animeon:search');
  ipcMain.handle('animeon:search', async (_event, term) => {
    animeSearches.push(term);
    if (term === animeQuery) {
      await animeReady;
      return animeSeasons;
    }
    if (term === staleAnimeQuery) {
      await staleAnimeReady;
      staleAnimeResponded = true;
      return animeSeasons;
    }
    return term === ordinaryFilm.name ? [animeSeasons[1]] : [];
  });
  ipcMain.removeHandler('animeon:info');
  ipcMain.handle('animeon:info', (_event, slug) => {
    animeDetails.push(slug);
    const season = animeSeasons.find(item => item.slug === slug);
    return season ? { ...season, description: 'Описание сезона AnimeOn', episodes: [1, 2], voices: {}, voiceNames: [] } : null;
  });
  const catalogSearches = [];
  const catalogDetails = [];
  let releaseAlias;
  const slowAlias = new Promise(resolve => { releaseAlias = resolve; });
  let releasePlayback;
  const slowPlayback = new Promise(resolve => { releasePlayback = resolve; });
  const iframeUri = 'https://fixture.invalid/native-film';
  const fixtures = new Map([
    ['Остров', [{ ...ordinaryFilm, id: 98, year: 1981 }, ordinaryFilm]],
    ['Изгой', [{ ...castAway, id: 91, year: 2001 }, castAway]],
    ['Cast Away', [{ ...castAway, id: 91, year: 2001 }, castAway]],
    ['Маяк', [lighthouse]],
    ['Эдем', [83, 84].map(id => ({ id, type: 1, name: 'Эдем', origin_name: 'Eden', year: 2024 }))]
  ]);
  ipcMain.removeHandler('api');
  ipcMain.handle('api', async (_event, route) => {
    const url = new URL(route, 'https://fixture.invalid');
    if (url.pathname.startsWith('/info/')) {
      const id = url.pathname.slice('/info/'.length);
      catalogDetails.push(id);
      const movie = [ordinaryFilm, castAway, lighthouse].find(item => String(item.id) === id);
      return movie ? { ...movie, iframe_uri: iframeUri, info: { description: 'Описание фильма в каталоге Luma.' } } : {};
    }
    if (url.pathname !== '/search') return { items: [] };
    const searchTerm = url.searchParams.get('q');
    catalogSearches.push(searchTerm);
    identityLookups.push({ source: 'luma', title: searchTerm });
    if (searchTerm === 'Cast Away') await slowAlias;
    if (searchTerm === ordinaryFilm.name) await slowPlayback;
    return { items: fixtures.get(searchTerm) || [] };
  });

  await app.whenReady();
  session.defaultSession.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*'] }, (details, done) => {
    done({ cancel: new URL(details.url).origin !== testOrigin });
  });
  const main = await until(() => BrowserWindow.getAllWindows()[0], 'main window');
  if (main.webContents.isLoading()) await new Promise(resolve => main.webContents.once('did-finish-load', resolve));
  const render = async (fn, ...args) => {
    try {
      return await main.webContents.executeJavaScript('(' + fn + ')(' + args.map(arg => JSON.stringify(arg)).join(',') + ')');
    } catch (error) {
      throw new Error(`Renderer check failed: ${fn} (${args.join(', ')})`, { cause: error });
    }
  };
  const click = async selector => {
    await until(() => render(selector => Boolean(document.querySelector(selector)), selector), `click target ${selector}`);
    await render(selector => document.querySelector(selector).click(), selector);
  };

  await until(() => render(() => Boolean(document.querySelector('[data-nav=settings]'))), 'settings button');
  await click('[data-nav=settings]');
  await until(() => render(() => Boolean(document.querySelector('#setNav [data-g=keys]'))), 'settings page');
  await click('#setNav [data-g=keys]');
  assert.equal(await render(() => Boolean(document.querySelector('#view #googleAiKey, #view #googleAiAuthForm'))), false);
  assert.ok(!/Gemini/i.test(await render(() => document.querySelector('#view').innerText)));
  assert.equal(await render(() => typeof window.lift.googleAiMode), 'undefined');
  assert.equal(await render(() => typeof window.lift.onGoogleDesktopOverview), 'undefined');

  const openSearch = async () => {
    await render(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true })));
    await until(() => render(() => {
      const palette = document.querySelector('#palette');
      const button = palette.querySelector('#palAiSubmit');
      return !palette.classList.contains('hidden') && button && !button.hidden && getComputedStyle(button).display !== 'none';
    }), 'search palette with a visible AI button');
  };
  const enterQuery = prompt => render(prompt => {
    const field = document.querySelector('#palInput');
    field.value = prompt;
    field.dispatchEvent(new Event('input', { bubbles: true }));
  }, prompt);
  const pressEnter = () => render(() => document.querySelector('#palInput').dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
  ));
  const getRoute = () => render(() => ({ name: currentRoute.name, id: currentRoute.id }));
  const clickAi = () => click('#palAiSubmit');
  const getRegularCard = () => render(() => [...document.querySelectorAll('#palette .pr')]
    .some(row => row.querySelector('b')?.textContent === 'Остров' && !row.querySelector('.pal-ai-description')));
  const nativeTitle = () => render(() => {
    const heading = document.querySelector('#view .det-top h1');
    return heading?.textContent.trim() || heading?.querySelector('img')?.alt;
  });
  const resultTitles = () => render(() => [...document.querySelectorAll('#palResults .pr')].map(row => row.querySelector('b')?.textContent));
  const watchSource = () => render(() => {
    const original = playItem;
    let source;
    playItem = item => { source = { id: item.id, iframeUri: item.iframe_uri }; };
    try {
      document.querySelector('#view #bWatch').click();
      return source;
    } finally {
      playItem = original;
    }
  });

  await openSearch();
  assert.deepEqual(await render(() => {
    const button = document.querySelector('#palAiSubmit');
    return { label: button.getAttribute('aria-label'), icon: Boolean(button.querySelector('svg')), text: button.textContent.trim() };
  }), { label: 'Рекомендации ИИ', icon: true, text: '' }, 'the AI button must be icon-only and have an accessible name');
  await clickAi();
  await until(() => render(() => !document.querySelector('#palAiFeedback').hidden), 'empty query feedback');
  assert.deepEqual(overviewRequests, [], 'an empty query must never trigger a desktop import or a provider request');
  await enterQuery(query);
  await until(getRegularCard, 'TMDB result for the natural-language query');
  assert.deepEqual(catalogSearches, [], 'typing does not query the Luma playback catalogue');
  assert.deepEqual(overviewRequests, [], 'typing and normal results must not request an overview');
  await pressEnter();
  await until(() => render(() => Boolean(document.querySelector('#detailLoading .spin') && document.querySelector('.det.hidden'))), 'the detail page waits for source lookup');
  assert.deepEqual(await getRoute(), { name: 'details', id: `tmdb:${tmdbDuplicate.id}` });
  await new Promise(resolve => setTimeout(resolve, 2300));
  assert.equal(await render(() => Boolean(document.querySelector('#detailLoading .spin') && document.querySelector('.det.hidden'))), true, 'a slow native lookup keeps the opening indicator visible');
  releasePlayback();
  await until(() => render(() => Boolean(document.querySelector('#view .det:not(.hidden) #bWatch'))), 'exact Luma source is visible on the same TMDB page');
  assert.deepEqual(await watchSource(), { id: ordinaryFilm.id, iframeUri });
  assert.deepEqual(overviewRequests, [], 'Enter must open an ordinary result, not an overview');

  await openSearch();
  await enterQuery(query);
  await until(getRegularCard, 'catalog result before pressing AI');
  await clickAi();
  await until(() => Boolean(reply), 'the loopback provider received the query');
  assert.deepEqual(overviewRequests, [query], 'the explicit button forwards exactly the entered query');
  assert.equal(await getRegularCard(), true, 'pending overview must leave the existing catalog result available');
  reply();
  await until(async () => tmdbLookups.some(({ title }) => title === outOfCatalog.title) && await render(() => {
    const googleComment = document.querySelector('#palResults .pal-ai-description');
    return googleComment?.getClientRects().length > 0;
  }), 'visible recommendation while TMDB is still resolving a title');
  releaseTmdb();
  const readOverview = () => render(() => {
    const palette = document.querySelector('#palette');
    const readCard = card => ({
      title: card.querySelector('b').textContent,
      description: card.querySelector('.pal-ai-description').textContent,
      interactive: card.matches('button, a[href], [role="button"], [tabindex], [data-i]')
    });
    const button = palette.querySelector('#palAiSubmit');
    const cards = [...palette.querySelectorAll('.pal-ai-card')];
    if (button.disabled || !cards.length) return null;
    const buttonBox = button.getBoundingClientRect();
    const inputBox = palette.querySelector('.pal-input').getBoundingClientRect();
    return {
      buttonSize: [buttonBox.width, buttonBox.height],
      buttonPadding: Math.min(buttonBox.top - inputBox.top, inputBox.bottom - buttonBox.bottom),
      hasExtraSections: Boolean(palette.querySelector('.pal-ai-intro, .pal-ai-section, .pal-ai-closing, #palResults details')),
      lists: new Set(cards.map(card => card.parentElement)).size,
      cards: cards.map(readCard),
      text: palette.textContent
    };
  });
  const overview = await until(readOverview, 'flat Google recommendation list');
  releaseAlias();
  const expectedCards = recommendations.films.map(({ title, description }, index) =>
    ({ title, description, interactive: index < 3 }));
  assert.equal(overview.hasExtraSections, false, 'the list should contain no overview sections or expanders');
  assert.ok(!overview.text.includes(recommendations.answer), 'the full source text should not appear alongside the comments');
  assert.equal(overview.lists, 1, 'every recommendation should appear in the same list');
  assert.deepEqual(overview.buttonSize, [32, 32]);
  assert.ok(overview.buttonPadding >= 8, 'the search bar must leave vertical room around the AI button even when the results are long');
  assert.deepEqual(overview.cards, expectedCards,
    'retain recommendations and comments in provider order and make only exact matches interactive');
  assert.deepEqual(tmdbLookups, recommendations.films.map(({ title, year }) => ({ title, year })),
    'every Google recommendation tries TMDB first');
  for (const film of recommendations.films.filter(film => film.title !== outOfCatalog.title && film.title !== ordinaryFilm.name)) {
    assert.deepEqual(identityLookups.filter(({ title }) => title === film.title).map(({ source }) => source), ['tmdb', 'luma']);
  }
  assert.ok(!catalogSearches.includes(outOfCatalog.title), 'a resolved TMDB row waits until selection to check Luma playback');
  await render(() => document.querySelectorAll('#palResults button.pal-ai-card')[2].click());
  assert.deepEqual(await getRoute(), { name: 'details', id: `tmdb:${outOfCatalog.id}` }, 'a TMDB match must open its in-app film page');
  await until(async () => await nativeTitle() === outOfCatalog.title, 'native details for Swiss Family Robinson');
  await until(() => render(description => {
    const view = document.querySelector('#view');
    const art = ['.det-poster img', '.det-bg img'].map(selector => view.querySelector(selector));
    return art.every(img => img?.complete && img.naturalWidth > 0) &&
      view.querySelector('#tabBody .desc')?.textContent.includes(description) &&
      Boolean(view.querySelector('#tabs [data-k="cast"]'));
  }, tmdbMovie.overview), 'shared about tab, poster, backdrop and cast tab');
  assert.ok(tmdbDetails.some(title => title.kind === 'movie' && title.id === outOfCatalog.id), 'native details must load full TMDB metadata by typed ID');
  const pageHeader = await render(() => {
    const hero = document.querySelector('#view .det-top');
    return {
      text: hero.textContent,
      sources: ['bRutube', 'bVk', 'bTorr'].filter(id => hero.querySelector(`#${id}`)),
      hasLumaPlayer: Boolean(hero.querySelector('#bWatch, #bStart:not(.hidden), #aoSrcSeg'))
    };
  });
  for (const text of ['1960', 'Приключения', 'США']) assert.ok(pageHeader.text.includes(text), `expected ${text} in the native metadata`);
  assert.match(pageHeader.text, /(?:126\s*мин|2\s*ч\s*6\s*мин)/u);
  assert.deepEqual(pageHeader.sources, ['bRutube', 'bVk', 'bTorr']);
  assert.equal(pageHeader.hasLumaPlayer, false, 'TMDB-only title must not offer Luma playback');
  await click('#tabs [data-k="cast"]');
  await until(() => render(() => {
    const actor = document.querySelector('#tabBody .cast-actors .person[data-tmdb-person="501"]');
    const director = document.querySelector('#tabBody .cast-directors .person[data-tmdb-person="502"]');
    return actor?.textContent.includes('Джон Миллс') && actor.textContent.includes('Отец') &&
      director?.textContent.includes('Кен Эннакин');
  }), 'native cast tab separates TMDB actors and directors');
  await click('#tabs [data-k="shots"]');
  await until(() => render(() => document.querySelectorAll('#tabBody .shot').length === 2), 'native film stills');
  for (const [button, source] of [['#bRutube', 'rutube'], ['#bVk', 'vk']]) {
    await click(button);
    await until(() => sourceSearches.some(item => item.source === source && item.title === outOfCatalog.title), `${source} source lookup`);
    await click('#sourceChooser [data-close]');
  }
  await click('#bTorr');
  assert.deepEqual(await getRoute(), { name: 'torrents', id: `tmdb:${outOfCatalog.id}` });
  await until(() => sourceSearches.some(item => item.source === 'torrents' && item.title === `${outOfCatalog.title} 1960`),
    'search for torrents by exact title and year');

  await openSearch();
  await enterQuery(query);
  await until(getRegularCard, 'catalog result before repeating the AI query');
  reply = null;
  await clickAi();
  await until(() => Boolean(reply), 'the loopback provider received the repeated query');
  reply();
  await until(readOverview, 'repeated recommendation list');
  await render(() => document.querySelectorAll('#palResults button.pal-ai-card')[1].click());
  assert.deepEqual(await getRoute(), { name: 'details', id: lighthouse.id }, 'the selected recommendation must open its own catalog entry');

  await openSearch();
  await enterQuery(answerOnlyQuery);
  await until(getRegularCard, 'catalog result before overview without films');
  await clickAi();
  await until(() => render(() => /не удалось надёжно сопоставить/i.test(document.querySelector('#palAiFeedback').textContent)),
    'overview without film rows is reported');
  assert.equal(await getRegularCard(), true, 'an overview without films must preserve ordinary search results');
  assert.ok(!await render(value => document.querySelector('#palResults').textContent.includes(value), answerOnly));
  await render(() => document.querySelector('#palette .pal-back').click());

  await openSearch();
  await enterQuery(ordinaryFilm.name);
  await until(getRegularCard, 'catalog result before provider error');
  await clickAi();
  await until(() => overviewRequests.length === 4, 'failed query reached the provider');
  assert.match(overviewRequests[3], /похожие на «Остров» \(2005\)/, 'a unique movie title requests similar movies with the correct year');
  await until(() => render(() => /недоступ|не удалось|попробуй/i.test(document.querySelector('#palette').textContent)),
    'provider failure is reported inside the palette');
  assert.equal(await getRegularCard(), true, 'provider failure must preserve ordinary search results');
  process.env.LUMA_GOOGLE_SEARCH_ENDPOINT = testOrigin + '/not-configured';
  await clickAi();
  await until(() => render(() => !document.querySelector('#palAiSubmit').disabled &&
    /недоступ|не удалось|попробуй/i.test(document.querySelector('#palAiFeedback').textContent)), 'unconfigured endpoint feedback');
  assert.equal(overviewRequests.length, 4, 'an unconfigured endpoint must not attempt a provider request');
  assert.equal(await getRegularCard(), true, 'unconfigured mode must preserve ordinary search results');
  assert.ok(!catalogSearches.includes(query) && !catalogSearches.includes(answerOnlyQuery), 'ordinary typing does not use the Luma catalogue');

  await click('#palette .pal-back');
  await openSearch();
  await enterQuery(outOfCatalog.title);
  await until(() => render(title => [...document.querySelectorAll('#palResults .pr')]
    .some(row => row.querySelector('b')?.textContent === title), outOfCatalog.title), 'Swiss Family Robinson in plain search');
  await pressEnter();
  assert.deepEqual(await getRoute(), { name: 'details', id: `tmdb:${outOfCatalog.id}` });
  await until(async () => await nativeTitle() === outOfCatalog.title, 'plain search opens the same native TMDB details');
  assert.ok(tmdbSearches.some(({ term }) => term === outOfCatalog.title));
  assert.ok(!catalogDetails.some(id => id.startsWith('tmdb:')), 'TMDB details must never call the Luma title endpoint');

  showDifferentYear = true;
  await openSearch();
  const searchesBeforeTyping = catalogSearches.length;
  await enterQuery(ordinaryFilm.name);
  const plainRows = await until(() => render(title => {
    const rows = [...document.querySelectorAll('#palResults .pr')]
      .filter(row => row.querySelector('b')?.textContent === title).map(row => row.textContent);
    return rows.some(text => text.includes('1980')) ? rows : null;
  }, ordinaryFilm.name), 'same-title movies in ordinary search');
  assert.equal(plainRows.length, 2, 'preserve both separate TMDB releases');
  assert.equal(catalogSearches.length, searchesBeforeTyping, 'searching a title with a Luma entry also stays on TMDB');
  assert.match(plainRows[0], /2005/u, 'preserve the first TMDB result');
  assert.match(plainRows[1], /1980/u);
  await pressEnter();
  assert.deepEqual(await getRoute(), { name: 'details', id: `tmdb:${tmdbDuplicate.id}` });
  await until(() => render(() => Boolean(document.querySelector('#view .det-top #bWatch'))), 'ordinary search still offers native playback');
  assert.deepEqual(await watchSource(), { id: ordinaryFilm.id, iframeUri }, 'the exact 2005 film wins against a same-name release');
  assert.equal(overviewRequests.length, 4, 'ordinary search never calls Google');

  await render(() => go({ name: 'section', key: 'films' }));
  await render(title => {
    const form = document.querySelector('#tmdbCatalogSearch');
    form.elements.query.value = title;
    form.requestSubmit();
  }, outOfCatalog.title);
  const browseCard = `#tmdbCatalogGrid .card[data-id="tmdb:${outOfCatalog.id}"]`;
  await until(() => render(selector => Boolean(document.querySelector(selector)), browseCard), 'TMDB title in the section search');
  assert.ok(tmdbSearches.some(({ term, page, section }) => term === outOfCatalog.title && page === 1 && section === 'films'), 'searching from the Luma catalog queries TMDB films');
  await click(browseCard);
  assert.deepEqual(await getRoute(), { name: 'details', id: `tmdb:${outOfCatalog.id}` });
  await until(async () => await nativeTitle() === outOfCatalog.title, 'catalog opens the same native TMDB film page');

  await openSearch();
  await enterQuery(personName);
  await click('#palResults .person-row');
  const filmographyMovie = `#pGrid .card[data-id="tmdb:${outOfCatalog.id}"]`;
  const filmographySeries = `#pGrid .card[data-id="tmdb:tv:${tvCredit.id}"]`;
  const searchesBeforeCredits = catalogSearches.length;
  await until(() => render((movie, tv) => Boolean(document.querySelector(movie)) && Boolean(document.querySelector(tv)), filmographyMovie, filmographySeries),
    'filmography shows a movie and a series immediately, even with the same TMDB numerical ID');
  assert.equal(catalogSearches.length, searchesBeforeCredits, 'filmography does not filter credits through Luma');
  await until(() => render(() => document.querySelector('.person-hero-art')?.naturalWidth > 0 && !document.querySelector('#pBioMore').hidden), 'profile displays the cinematic still and an expandable biography');
  assert.equal(await render(() => document.querySelector('#pBio').textContent), personBio);
  await click('#pBioMore');
  assert.equal(await render(() => document.querySelector('#pBioMore').getAttribute('aria-expanded')), 'true');
  await click('.person-layout [data-layout="list"]');
  assert.equal(await render(() => document.querySelector('.person-credits').dataset.layout), 'list');
  await click('#pKind');
  await until(() => render(() => document.activeElement === document.querySelector('#pKindMenu [aria-selected="true"]')), 'work type opens and focuses the selected option');
  const filterPosition = await render(() => {
    const trigger = document.querySelector('#pKind').getBoundingClientRect();
    const menu = document.querySelector('#pKindMenu');
    const box = menu.getBoundingClientRect();
    return { aligned: Math.abs(box.left - trigger.left) < 1 && box.top > trigger.bottom, background: getComputedStyle(menu).backgroundColor };
  });
  assert.deepEqual(filterPosition, { aligned: true, background: 'rgb(24, 26, 32)' });
  const filterKey = key => render(value => {
    document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: value, bubbles: true, cancelable: true }));
  }, key);
  await filterKey('End');
  assert.equal(await render(() => document.activeElement.dataset.value), 'tv');
  await filterKey('Escape');
  assert.equal(await render(() => document.activeElement.id), 'pKind');
  assert.equal(await render(() => document.querySelector('#pKindMenu').matches(':popover-open')), false);
  assert.equal((await getRoute()).name, 'person');

  await click('#pSort');
  await until(() => render(() => document.activeElement === document.querySelector('#pSortMenu [aria-selected="true"]')), 'sort opens and focuses the selected option');
  await filterKey('ArrowDown');
  assert.equal(await render(() => document.activeElement.dataset.value), 'new');
  await filterKey('Enter');
  assert.equal(await render(() => document.querySelector('#pGrid .card').dataset.id), `tmdb:tv:${tvCredit.id}`);
  assert.equal(await render(() => document.activeElement.id), 'pSort');
  const input = main.webContents.debugger;
  input.attach('1.3');
  const pointerClick = async selector => {
    const point = await until(() => render(target => {
      const bounds = document.querySelector(target)?.getBoundingClientRect();
      if (!bounds) return null;
      const x = bounds.left + bounds.width / 2;
      const y = bounds.top + bounds.height / 2;
      return document.elementFromPoint(x, y)?.closest(target) ? { x, y } : null;
    }, selector), `pointer hit target ${selector}`);
    await input.sendCommand('Input.dispatchMouseEvent', { type: 'mouseMoved', ...point });
    await input.sendCommand('Input.dispatchMouseEvent', { type: 'mousePressed', ...point, button: 'left', buttons: 1, clickCount: 1 });
    await input.sendCommand('Input.dispatchMouseEvent', { type: 'mouseReleased', ...point, button: 'left', buttons: 0, clickCount: 1 });
  };
  await render(() => document.querySelector('#pSort').scrollIntoView({ block: 'center' }));
  await pointerClick('#pSort');
  await until(() => render(() => document.activeElement === document.querySelector('#pSortMenu [aria-selected="true"]')), 'mouse opens sort menu');
  await pointerClick('#pSortMenu [data-value="old"]');
  assert.equal(await render(() => document.querySelector('#pGrid .card').dataset.id), `tmdb:${outOfCatalog.id}`);

  await pointerClick('#pKind');
  await until(() => render(() => document.activeElement === document.querySelector('#pKindMenu [aria-selected="true"]')), 'mouse opens type menu');
  await pointerClick('#pKindMenu [data-value="tv"]');
  assert.equal(await render(() => document.querySelector('#pKind').textContent.trim()), 'Сериалы');
  assert.equal(await render(() => document.querySelector('#pKind').getAttribute('aria-expanded')), 'false');
  assert.equal(await render(selector => Boolean(document.querySelector(selector)), filmographyMovie), false);
  input.detach();
  await click(filmographySeries);
  assert.deepEqual(await getRoute(), { name: 'details', id: `tmdb:tv:${tvCredit.id}` });
  await until(async () => await nativeTitle() === tvCredit.title, 'filmography opens native TV detail by its typed ID');
  assert.ok(tmdbDetails.some(title => title.kind === 'tv' && title.id === tvCredit.id));
  await click('#tabs [data-k="eps"]');
  await until(() => render(() => document.querySelectorAll('#tabBody .episode-card').length === 2), 'the TV filmography title shows episodes');
  await click('#tabs [data-k="franchise"]');
  assert.equal(await render(() => document.querySelectorAll('[data-franchise-season]').length), 2);
  await click('[data-franchise-season="2"]');
  assert.equal(await render(() => document.querySelector('.seasons .on').dataset.s), '2');
  await render(id => { go({ name: 'person', tmdb: id }); back(); }, personId);
  await until(() => render(() => {
    const details = document.querySelector('.det:not(.hidden)');
    return details?.querySelector('.seasons .on')?.dataset.s === '2' && details.querySelectorAll('.episode-card').length === 3;
  }), 'returning to a series restores the selected season');

  const beforeAnimeSearch = catalogSearches.length;
  const beforeAnimeDetails = catalogDetails.length;
  await openSearch();
  await enterQuery(animeQuery);
  await until(() => animeSearches.includes(animeQuery), 'ordinary title search requests AnimeOn');
  await until(async () => (await resultTitles())[0] === animeTmdb.title, 'TMDB remains usable while AnimeOn is delayed');
  releaseAnime();
  const seasonTitles = animeSeasons.map(season => season.title);
  const completeAnimeRows = () => until(async () => {
    const titles = await resultTitles();
    return seasonTitles.every(title => titles.includes(title)) ? titles : null;
  }, 'both AnimeOn seasons appear as separate results');
  assert.deepEqual(await completeAnimeRows(), [...seasonTitles, animeTmdb.title], 'native seasons precede the generic TMDB anime');
  await pressEnter();
  assert.deepEqual(await getRoute(), { name: 'details', id: `ao:${animeSeasons[0].slug}` });
  await until(async () => await nativeTitle() === animeSeasons[0].title, 'Enter opens the first AnimeOn season');

  await openSearch();
  await enterQuery(animeQuery);
  assert.deepEqual(await completeAnimeRows(), [...seasonTitles, animeTmdb.title]);
  await render(() => document.querySelector('#palInput').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true })));
  await pressEnter();
  assert.deepEqual(await getRoute(), { name: 'details', id: `ao:${animeSeasons[1].slug}` });
  await until(async () => await nativeTitle() === animeSeasons[1].title, 'the second result opens the other AnimeOn season');
  assert.deepEqual(animeDetails.slice(-2), animeSeasons.map(season => season.slug));

  await openSearch();
  await enterQuery(staleAnimeQuery);
  await until(() => animeSearches.includes(staleAnimeQuery), 'start another delayed AnimeOn query');
  await enterQuery(outOfCatalog.title);
  await until(async () => (await resultTitles())[0] === outOfCatalog.title, 'the newer TMDB query is visible before the stale response');
  releaseStaleAnime();
  await until(() => staleAnimeResponded, 'deliver the stale AnimeOn response');
  await render(() => new Promise(resolve => setTimeout(resolve, 60)));
  assert.deepEqual(await resultTitles(), [outOfCatalog.title], 'late AnimeOn results cannot replace a newer query');
  assert.equal(catalogSearches.length, beforeAnimeSearch, 'searching and opening AnimeOn seasons never queries the Luma playback catalogue');
  assert.equal(catalogDetails.length, beforeAnimeDetails, 'AnimeOn uses its own native details endpoint');
  assert.equal(overviewRequests.length, 4, 'ordinary anime search never calls Google');

  assert.equal(await render(() => document.querySelectorAll('#palette webview, #palette textarea').length), 0);
  assert.equal(browserOpens, 0, 'AI search must stay inside Luma');
  assert.equal(clipboardReads, 0, 'AI search must not read the clipboard');
  assert.equal(BrowserWindow.getAllWindows().length, 1, 'AI search must not open another window');
  console.log('Google lists, TMDB and AnimeOn search, exact source lookups, browse and filmography passed');
}

run().then(() => app.exit(0)).catch(error => { console.error(error); app.exit(1); });

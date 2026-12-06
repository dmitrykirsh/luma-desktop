// Интеграция с TMDB: ключ пользователя, подборки, кадры и рекомендации.
const { chooseExact, chooseTransliterated } = require('./google-ai-resolver');
const { wikidataLinks, wikidataParallelCollections, wikidataFranchiseMembers } = require('./media-continuity');
const TMDB_API = 'https://api.themoviedb.org/3';
// Общий тестовый ключ: лежит в секрете Worker на Cloudflare, а не в приложении. Используется, пока пользователь не ввёл свой ключ.
const SHARED = 'https://luma-tmdb-shared.dimakirsch.workers.dev';
const TV_TYPES = [3, 4, 5, 7];
const MOVIE_TYPES = [1, 2, 6];
const MOVIE_PAGE_LIMIT = 500;
const RECENT_WINDOW_DAYS = 60;
const UPCOMING_WINDOW_DAYS = 180;
const RU_REGIONS = new Intl.DisplayNames('ru', { type: 'region', fallback: 'none' });
const MEDIA_SECTIONS = {
  all: { kinds: ['movie', 'tv'] }, movie: { kinds: ['movie'] }, tv: { kinds: ['tv'] },
  films: { kinds: ['movie'], exclude: [16] }, series: { kinds: ['tv'], exclude: [16, 10763, 10764, 10767] },
  cartoons: { kinds: ['movie', 'tv'], include: [16] }, anime: { kinds: ['movie', 'tv'], include: [16], japanese: true },
  tvshows: { kinds: ['tv'], include: [10764, 10767] }
};
const MOVIE_GENRES = {
  боевик: 28, экшен: 28, приключения: 12, анимация: 16, мультфильмы: 16, комедия: 35, криминал: 80,
  документальный: 99, документальные: 99, драма: 18, семейный: 10751, детский: 10751, фэнтези: 14,
  история: 36, ужасы: 27, музыка: 10402, детектив: 9648, мелодрама: 10749, романтика: 10749,
  фантастика: 878, триллер: 53, военный: 10752, вестерн: 37, телевизионный: 10770
};
const TV_GENRES = {
  ...MOVIE_GENRES, боевик: 10759, экшен: 10759, приключения: 10759, фэнтези: 10765, фантастика: 10765,
  семейный: 10751, детский: 10762, военный: 10768, триллер: null, ужасы: null, история: null,
  мелодрама: 10766, романтика: 10766, реалити: 10764, 'ток-шоу': 10767, новости: 10763
};

const rows = value => Array.isArray(value) ? value : [];
const usableId = id => Number.isSafeInteger(id) && id > 0;
const parseId = value => typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value;
const wikidataId = value => typeof value === 'string' && /^Q[1-9]\d{0,11}$/.test(value) ? value : '';
const imagePath = value => typeof value === 'string' && /^\/[a-z\d_-]+\.(?:jpe?g|png|webp|svg)$/i.test(value) ? value : '';
function releaseDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return '';
  const parsed = new Date(value);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value ? value : '';
}
function logoPath(logos) {
  return (logos.find(logo => logo?.iso_639_1 === 'ru') || logos.find(logo => logo?.iso_639_1 === 'en') || logos[0])?.file_path || '';
}
function movieCollectionId(movie) {
  const id = movie?.belongs_to_collection?.id;
  return usableId(id) ? id : null;
}
const regularTvSeason = season => usableId(season?.season_number) && usableId(season.episode_count);
function tvSeasonEntries(seasons) {
  return rows(seasons).filter(regularTvSeason).map(season => ({
    season: season.season_number, title: typeof season.name === 'string' ? season.name.trim() : '',
    date: releaseDate(season.air_date), poster: imagePath(season.poster_path), episodeCount: season.episode_count
  })).sort((a, b) => a.season - b.season);
}
function movieSummary(movie) {
  return {
    id: movie.id, title: movie.title || movie.original_title || '', origin: movie.original_title || '',
    date: releaseDate(movie.release_date), poster: imagePath(movie.poster_path), overview: movie.overview || '',
    backdrop: imagePath(movie.backdrop_path)
  };
}
function moviesFrom(results, excludeId) {
  const items = new Map();
  for (const movie of rows(results)) {
    if (!usableId(movie?.id) || movie.id === excludeId || !(movie.title || movie.original_title) || items.has(movie.id)) continue;
    items.set(movie.id, movieSummary(movie));
  }
  return [...items.values()];
}
function mediaSummary(item, kind) {
  const isTv = kind === 'tv';
  const summary = isTv ? {
    id: item.id, title: item.name || item.original_name || '', origin: item.original_name || '',
    date: releaseDate(item.first_air_date), poster: imagePath(item.poster_path), overview: item.overview || '',
    backdrop: imagePath(item.backdrop_path)
  } : movieSummary(item);
  return {
    ...summary, kind, genres: rows(item.genre_ids || item.genres?.map(genre => genre?.id)).filter(Number.isInteger),
    originCountry: rows(item.origin_country).filter(country => /^[A-Z]{2}$/.test(country)),
    originalLanguage: item.original_language || '', rating: Number(item.vote_average) || 0
  };
}
function mediaFrom(results, fallbackKind, excludeId) {
  const items = new Map();
  for (const item of rows(results)) {
    const kind = item?.media_type || fallbackKind;
    if (!['movie', 'tv'].includes(kind) || !usableId(item?.id) || item.id === excludeId) continue;
    const key = `${kind}:${item.id}`;
    const summary = mediaSummary(item, kind);
    if (summary.title && !items.has(key) && item.adult !== true) items.set(key, summary);
  }
  return [...items.values()];
}
function mediaDetails(movie, kind = 'movie') {
  const aggregate = movie.aggregate_credits;
  const credits = rows(aggregate?.crew).length
    ? aggregate.crew.flatMap(person => rows(person?.jobs).map(job => ({ ...person, job: job.job })))
    : rows(movie.credits?.crew);
  const cast = rows(aggregate?.cast).length
    ? aggregate.cast.filter(Boolean).map(person => ({ ...person, character: person.roles?.[0]?.character || '' }))
    : rows(movie.credits?.cast);
  const people = (list, role) => {
    const entries = new Map();
    for (const person of list) {
      if (!usableId(person?.id) || !person.name || entries.has(person.id)) continue;
      entries.set(person.id, { id: person.id, name: person.name, role: person[role] || '', photo: imagePath(person.profile_path) });
    }
    return [...entries.values()];
  };
  const byJob = jobs => people(credits.filter(person => jobs.includes(person?.job)), 'job');
  const backdrops = rows(movie.images?.backdrops).filter(image => imagePath(image?.file_path))
    .sort((a, b) => b.vote_average - a.vote_average).slice(0, 24).map(image => image.file_path);
  const videos = rows(movie.videos?.results)
    .filter(video => (video?.site === 'YouTube' && /^[\w-]{11}$/.test(video.key)) || (video?.site === 'Vimeo' && /^\d+$/.test(video.key)))
    .map(video => ({ key: video.key, site: video.site, kind: video.type || '', name: video.name || '', official: video.official === true }))
    .slice(0, 20);
  const imdb = movie.external_ids?.imdb_id || movie.imdb_id || '';
  return {
    ...mediaSummary(movie, kind),
    wikidataId: wikidataId(movie.external_ids?.wikidata_id),
    backdrop: imagePath(movie.backdrop_path) || backdrops[0] || '', logo: imagePath(logoPath(rows(movie.images?.logos))),
    runtime: Number(movie.runtime || movie.episode_run_time?.[0]) || 0, budget: Number(movie.budget) || 0, tagline: movie.tagline || '',
    genres: rows(movie.genres).map(genre => genre?.name).filter(Boolean),
    genreIds: rows(movie.genres).map(genre => genre?.id).filter(Number.isInteger),
    countries: rows(movie.production_countries).map(country => {
      const code = country?.iso_3166_1;
      return (/^[A-Z]{2}$/.test(code) && RU_REGIONS.of(code)) || country?.name;
    }).filter(Boolean),
    imdb: /^tt\d{5,12}$/.test(imdb) ? imdb : '', rating: Number(movie.vote_average) || 0, voteCount: Number(movie.vote_count) || 0,
    actors: people(cast, 'character'), directors: byJob(['Director']),
    writers: byJob(['Screenplay', 'Writer', 'Story', 'Novel', 'Author', 'Original Story']),
    producers: byJob(['Producer', 'Executive Producer', 'Co-Producer']),
    cinematographers: byJob(['Director of Photography', 'Cinematography']),
    composers: byJob(['Original Music Composer', 'Music']),
    backdrops, videos,
    related: mediaFrom([...rows(movie.recommendations?.results), ...rows(movie.similar?.results)], kind, movie.id).slice(0, 16),
    seasons: rows(movie.seasons).filter(regularTvSeason)
      .map(season => ({ season: season.season_number, episodes: Array.from({ length: Math.min(season.episode_count, 2000) }, (_, index) => index + 1) })),
    ...(kind === 'movie' ? { collectionId: movieCollectionId(movie) } : { seasonEntries: tvSeasonEntries(movie.seasons) }),
    nextEpisode: movie.next_episode_to_air?.air_date ? {
      date: movie.next_episode_to_air.air_date, season: movie.next_episode_to_air.season_number,
      episode: movie.next_episode_to_air.episode_number, name: movie.next_episode_to_air.name || ''
    } : null
  };
}

function mediaFilters(kind, options) {
  const genreIds = kind === 'tv' ? TV_GENRES : MOVIE_GENRES;
  const names = typeof options.genre === 'string' ? options.genre.toLocaleLowerCase('ru').split(',').map(name => name.trim()).filter(Boolean) : [];
  const selected = names.map(name => genreIds[name]);
  if (selected.some(id => !usableId(id))) return null;
  const platformGenre = Number(options.genreId);
  if (usableId(platformGenre)) selected.push(platformGenre);
  return [...new Set(selected)];
}

function catalogueDates(feed) {
  const today = new Date();
  const day = offset => {
    const date = new Date(today);
    date.setUTCDate(today.getUTCDate() + offset);
    return date.toISOString().slice(0, 10);
  };
  if (feed === 'upcoming') return { from: day(1), to: day(UPCOMING_WINDOW_DAYS) };
  return { from: feed === 'recent' ? day(-RECENT_WINDOW_DAYS) : '', to: day(0) };
}

function discoverMedia(kind, section, options, page, year, requestedGenres, dates) {
  const rated = options.feed === 'top' || ['rating', 'kp', 'imdb'].includes(options.sort);
  const recent = ['new', 'year', 'latest', 'recent'].includes(options.sort);
  const date = kind === 'tv' ? 'first_air_date' : 'primary_release_date';
  const curatedDates = options.feed === 'recent' || options.feed === 'upcoming';
  const sort = curatedDates ? 'popularity.desc' : rated ? 'vote_average.desc' : recent ? `${date}.desc` : 'popularity.desc';
  const params = { page, include_adult: false, sort_by: sort, [`${date}.lte`]: dates.to };
  if (dates.from) params[`${date}.gte`] = dates.from;
  if (sort === 'vote_average.desc') params['vote_count.gte'] = options.feed === 'top' ? (kind === 'tv' ? 500 : 1000) : 100;
  if (options.feed === 'recent') params['vote_count.gte'] = 5;
  if (year) params[kind === 'tv' ? 'first_air_date_year' : 'primary_release_year'] = year;
  if (section.japanese) params.with_origin_country = 'JP';
  if (section.exclude) params.without_genres = section.exclude.join(',');
  const genres = [...(section.include ? [section.include.join('|')] : []), ...requestedGenres];
  if (genres.length) params.with_genres = genres.join(',');
  if (usableId(Number(options.company))) params.with_companies = Number(options.company);
  if (kind === 'tv' && usableId(Number(options.network))) params.with_networks = Number(options.network);
  return params;
}

// Avoid assigning artwork or trailers to a similarly named remake.
function tmdbSelectMatch(results, {names, year, kind, anime}) {
  const norm=x=>String(x||'').toLowerCase().replace(/ё/g,'е').normalize('NFKC').replace(/(\p{L})(\d)/gu,'$1 $2').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const inputs=[...new Set((names||[]).map(norm).filter(Boolean))];
  if(!inputs.length)return null;
  const requestedYear=Number(year)||0,scored=[];
  for(const r of Array.isArray(results)?results:[]){
    if(!Number.isSafeInteger(Number(r?.id))||Number(r.id)<=0)continue;
    if(anime&&(!Array.isArray(r.genre_ids)||!r.genre_ids.includes(16)))continue;
    const titles=[r.title,r.name,r.original_title,r.original_name].map(norm).filter(Boolean);
    const exact=inputs.some(x=>titles.includes(x));
    if(!exact)continue;
    const candidateYear=Number(String(r.release_date||r.first_air_date||'').slice(0,4))||0;
    const checkYear=requestedYear&&!(anime&&kind==='tv');
    if(checkYear&&(!candidateYear||Math.abs(candidateYear-requestedYear)>1))continue;
    const distance=requestedYear&&candidateYear?Math.abs(requestedYear-candidateYear):null;
    const score=(exact?1000:0)+(distance===null?0:Math.max(0,100-distance));
    scored.push({r,score});
  }
  scored.sort((a,b)=>b.score-a.score);
  if(!scored.length||scored.some(x=>x.score===scored[0].score&&Number(x.r.id)!==Number(scored[0].r.id)))return null;
  return scored[0].r;
}

module.exports = function initTmdb({ ipcMain, safeStorage, getStore, saveStore, getJson, API }) {
  const mem = new Map();
  let directBadUntil = 0;   // до этого времени прямой путь к TMDB считаем неработающим
  const missed = new Map(); // кэш «не нашли в Luma» (только на время сессии)

  /* ---------- ключ ---------- */
  function getKey() {
    if (process.env.LIFT_TMDB) return process.env.LIFT_TMDB;
    const s = getStore();
    try { if (s.tmdbKeyEnc && safeStorage.isEncryptionAvailable()) return safeStorage.decryptString(Buffer.from(s.tmdbKeyEnc, 'base64')); } catch {}
    return s.tmdbKey || '';
  }
  function setKey(k) {
    const s = getStore();
    delete s.tmdbKey; delete s.tmdbKeyEnc;
    if (k) {
      if (safeStorage.isEncryptionAvailable()) s.tmdbKeyEnc = safeStorage.encryptString(k).toString('base64');
      else s.tmdbKey = k;
    }
    saveStore(); mem.clear();
  }

  /* ---------- запросы ---------- */
  async function tmdb(path, params = {}, ttl = 3600000, keyOverride) {
    const key = keyOverride || getKey();
    const shared = !key;   // своего ключа нет: идём через общий посредник
    const px = String(getStore().tmdbProxy || '').replace(/\/+$/, '');
    const params2 = { language: 'ru-RU', ...params };
    const build = (base) => { const u = new URL(base + path); for (const [k, v] of Object.entries(params2)) u.searchParams.set(k, v); return u; };
    const headers = { Accept: 'application/json' };
    const bearer = !!key && key.startsWith('eyJ');
    if (bearer) headers.Authorization = 'Bearer ' + key;
    const keyed = (u) => { if (key && !bearer) u.searchParams.set('api_key', key); return u; };
    const ck = build(TMDB_API).toString() + (bearer ? '#b' : '') + (shared ? '#s' : '');
    const hit = mem.get(ck);
    if (hit && Date.now() - hit.t < ttl) return hit.v;
    // Прямой путь быстрее, поэтому идём сначала им. Посредник (если задан) — запасной: к нему переключаемся,
    // когда напрямую не отвечает, и на 10 минут запоминаем, что напрямую недоступно.
    const routes = [{ u: () => keyed(build(TMDB_API)), ms: px ? 6000 : 12000, direct: true }];
    if (px) routes.push({ u: () => keyed(build(px + '/3')), ms: 15000, direct: false });
    if (px && Date.now() < directBadUntil) routes.reverse();
    if (shared) { routes.length = 0; routes.push({ u: () => build(SHARED + '/3'), ms: 15000, direct: false }); }
    let r, lastErr;
    for (const rt of routes) {
      try {
        r = await fetch(rt.u(), { headers, signal: AbortSignal.timeout(rt.ms) });
        if (r.status >= 500) { lastErr = new Error('HTTP ' + r.status); r = null; continue; }
        if (rt.direct) directBadUntil = 0; else if (routes[0].direct === false) { /* посредник был первым */ } else directBadUntil = Date.now() + 600000;
        break;
      } catch (e) { lastErr = e; r = null; if (rt.direct) directBadUntil = Date.now() + 600000; }
    }
    if (!r) throw lastErr;
    if (r.status === 401 || r.status === 403) throw Object.assign(new Error(shared ? 'SHARED' : 'BAD_KEY'), { code: shared ? 'SHARED' : 'BAD_KEY' });
    if (!r.ok) throw Object.assign(new Error('HTTP ' + r.status), { code: 'HTTP' });
    const v = await r.json();
    mem.set(ck, { t: Date.now(), v });
    return v;
  }
  const errCode = (e) => ({ error: e.code || (e.name === 'TimeoutError' ? 'TIMEOUT' : 'NETWORK') });

  /* ---------- сопоставление с каталогом Luma ---------- */
  const nrm = (s) => String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9]+/g, ' ').trim();
  const nameOk = (a, b) => {
    a = nrm(a); b = nrm(b);
    if (!a || !b) return false;
    return a === b || (a.length >= 5 && b.length >= 5 && (a.includes(b) || b.includes(a)));
  };
  async function pool(list, n, fn) {
    const out = new Array(list.length);
    let i = 0;
    await Promise.all(Array.from({ length: Math.min(n, list.length) }, async () => {
      while (i < list.length) { const k = i++; out[k] = await fn(list[k]).catch(() => null); }
    }));
    return out;
  }
  async function matchOne(t, kind) {
    const matches = (getStore().matches ||= {});
    const ck = 'exact:' + kind + ':' + t.id;
    if (matches[ck]) return matches[ck];
    if (missed.has(ck)) return null;
    const title = t.title || t.name, orig = t.original_title || t.original_name;
    const year = Number(String(t.release_date || t.first_air_date || '').slice(0, 4)) || 0;
    if (!year) return null;
    const types = kind === 'tv' ? TV_TYPES : MOVIE_TYPES;
    const names = [...new Set([title, orig].filter(Boolean))];
    const lists = await Promise.all(names.map(query => getJson(API + '/search?q=' + encodeURIComponent(query), 900000)));
    const candidates = lists.flatMap(result => rows(result?.items)).filter(item => types.includes(Number(item?.type)));
    const hit = chooseExact({ title, original: orig, year }, candidates);
    if (hit) {
      matches[ck] = hit;
      if (Object.keys(matches).length > 4000) delete matches[Object.keys(matches)[0]];
      saveStore();
      return hit;
    }
    missed.set(ck, 1);
    return null;
  }
  const kindOf = (t, def) => (t.media_type === 'tv' || (t.name && !t.title && t.media_type !== 'movie') ? 'tv' : t.media_type === 'movie' ? 'movie' : def);
  async function matchList(results, def) {
    const res = await pool(results, 8, async (t) => {
      const item = await matchOne(t, kindOf(t, def));
      return item ? { item, backdrop: t.backdrop_path || '', overview: t.overview || '', tmdb: t.id, poster: t.poster_path || '' } : null;
    });
    return res.filter(Boolean);
  }

  /* ---------- IPC ---------- */
  ipcMain.handle('tmdb:status', () => ({ has: true, shared: !getKey() }));
  ipcMain.handle('tmdb:set', async (_e, raw) => {
    const key = String(raw || '').trim();
    if (!/^[\w.-]{20,}$/.test(key)) return { error: 'FORMAT' };
    try { await tmdb('/configuration', {}, 0, key); } catch (e) { return errCode(e); }
    setKey(key);
    return { ok: true };
  });
  // свой адрес-посредник (Cloudflare Worker) для сетей, где TMDB заблокирован
  ipcMain.handle('tmdb:proxy-get', () => ({ url: getStore().tmdbProxy || '' }));
  ipcMain.handle('tmdb:proxy-set', async (_e, raw) => {
    let url = String(raw || '').trim().replace(/\/+$/, '');
    if (!url) { delete getStore().tmdbProxy; saveStore(); mem.clear(); return { ok: true, url: '' }; }
    if (!/^https:\/\/[\w.-]+(:\d+)?$/i.test(url)) return { error: 'FORMAT' };
    try {
      const r = await fetch(url + '/ping', { signal: AbortSignal.timeout(10000) });
      const j = await r.json();
      if (!j || j.app !== 'luma-tmdb-proxy') return { error: 'NOT_PROXY' };
    } catch { return { error: 'NETWORK' }; }
    getStore().tmdbProxy = url; saveStore(); mem.clear();
    return { ok: true, url };
  });
  ipcMain.handle('tmdb:clear', () => { setKey(''); return { ok: true }; });

  // подборка TMDB → только то, что есть в каталоге Luma
  ipcMain.handle('tmdb:list', async (_e, path, params, kind) => {
    try {
      const j = await tmdb(path, params || {}, 1800000);
      return { items: await matchList((j.results || []).slice(0, 20), kind || 'movie') };
    } catch (e) { return errCode(e); }
  });
  const validCurated = (kind, feed) => ['movie', 'tv'].includes(kind) && ['week', 'top'].includes(feed);
  const curatedRatings = new Map();
  async function curatedTitles(kind, feed) {
    const path = feed === 'week' ? `/trending/${kind}/week` : `/${kind}/top_rated`;
    const listing = await tmdb(path, {}, 1800000);
    if (!Array.isArray(listing.results)) throw new Error('TMDB selection unavailable');
    const today = catalogueDates(feed).to;
    const excluded = MEDIA_SECTIONS[kind === 'movie' ? 'films' : 'series'].exclude;
    return mediaFrom(listing.results, kind).filter(item => item.kind === kind && item.date && item.date <= today &&
      (item.poster || item.backdrop) && !excluded.some(id => item.genres.includes(id))).slice(0, 20);
  }
  ipcMain.handle('tmdb:curated', async (_e, kind, feed) => {
    if (!validCurated(kind, feed)) return { error: 'BAD_REQUEST', items: [] };
    try { return { items: await curatedTitles(kind, feed) }; }
    catch (error) { return { ...errCode(error), items: [] }; }
  });

  async function matchCuratedRatings(titles, kind) {
    const deadline = Date.now() + 5000;
    const type = kind === 'movie' ? 1 : 3;
    const matched = await pool(titles, 4, async title => {
      if (Date.now() >= deadline) return null;
      const queries = [...new Set([title.title, title.origin].filter(Boolean))];
      const names = queries.map(nrm).filter(Boolean);
      const year = Number(title.date.slice(0, 4));
      const distance = item => Math.abs(Number(item.year) - year);
      const found = new Map();
      const results = await Promise.all(queries.map(query =>
        getJson(API + '/search?q=' + encodeURIComponent(query), 900000, deadline)));
      for (const { items } of results) for (const item of rows(items)) {
        if (Number(item.type) !== type || !Number(item.year) || distance(item) > 1) continue;
        if ([item.name, item.origin_name].map(nrm).some(name => names.includes(name))) found.set(String(item.id), item);
      }
      const [best, alternative] = [...found.values()].sort((a, b) => distance(a) - distance(b));
      if (!best || (alternative && distance(best) === distance(alternative))) return null;
      const kp_rating = Number(best.kp_rating) || 0, imdb_rating = Number(best.imdb_rating) || 0;
      const quality = typeof best.quality === 'string' ? best.quality : '';
      return kp_rating || imdb_rating || quality ? { id: title.id, kp_rating, imdb_rating, quality } : null;
    });
    return matched.filter(Boolean);
  }
  ipcMain.handle('tmdb:curated-ratings', async (_e, kind, feed) => {
    if (!validCurated(kind, feed)) return [];
    const key = `${kind}:${feed}`;
    const existing = curatedRatings.get(key);
    if (existing && Date.now() < existing.until) return existing.request;
    const request = curatedTitles(kind, feed).then(titles => matchCuratedRatings(titles, kind)).catch(() => []);
    curatedRatings.set(key, { until: Date.now() + 60000, request });
    return request;
  });

  // A schedule must belong to the same title, not merely a similar name.
  // Keep this request light: no artwork or recommendation matching is needed.
  ipcMain.handle('tmdb:season-episodes', async (_e, arg) => {
    const id=Number(arg?.id), season=Number(arg?.season);
    if(!Number.isSafeInteger(id)||id<1||!Number.isInteger(season)||season<0||season>1000)return [];
    try {const data=await tmdb(`/tv/${id}/season/${season}`,{},3600000);return (data.episodes||[]).map(e=>({number:e.episode_number,name:String(e.name||''),date:String(e.air_date||''),runtime:Number(e.runtime)||0,still:String(e.still_path||'')}));} catch {return [];}
  });
  ipcMain.handle('tmdb:episode-detail', async (_e, arg) => {
    const id=Number(arg?.id), season=Number(arg?.season), episode=Number(arg?.episode);
    if(!Number.isInteger(id)||id<1||!Number.isInteger(season)||season<0||!Number.isInteger(episode)||episode<1)return null;
    try {const e=await tmdb(`/tv/${id}/season/${season}/episode/${episode}`,{},3600000);return {name:String(e.name||''),overview:String(e.overview||''),runtime:Number(e.runtime)||0};} catch {return null;}
  });
  ipcMain.handle('tmdb:schedule', async (_e, item) => {
    try {
      const type = Number(item?.type), kind = [3,4,5].includes(type) ? 'tv' : [1,2].includes(type) ? 'movie' : '';
      if (!kind) return { none:true };
      const names = [...new Set([item.name, item.origin_name].map(x => String(x || '').trim()).filter(Boolean))];
      const year = Number(item.year) || 0, hits = new Map();
      for (const name of names) {
        const result = await tmdb('/search/' + kind, { query:name }, 3600000);
        for (const x of result.results || []) {
          if (!names.some(n => nrm(n) && (nrm(x.title || x.name) === nrm(n) || nrm(x.original_title || x.original_name) === nrm(n)))) continue;
          const y = Number(String(x.release_date || x.first_air_date || '').slice(0,4)) || 0;
          if (year && (!y || Math.abs(y-year)>1)) continue;
          hits.set(x.id, x);
        }
      }
      if (hits.size !== 1) return { none:true, reason:'unmatched' };
      const id = [...hits.keys()][0], details = await tmdb('/' + kind + '/' + id, {}, item.fresh ? 0 : 1800000);
      const next = kind === 'tv' ? details.next_episode_to_air : null;
      const date = kind === 'tv' ? next?.air_date : details.release_date;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date || ''))) return { none:true, reason:'not_scheduled' };
      if (kind === 'tv' && (!Number.isInteger(next.season_number) || !Number.isInteger(next.episode_number))) return { none:true, reason:'unmatched' };
      return { kind, date, season:kind === 'tv' ? next.season_number : null, episode:kind === 'tv' ? next.episode_number : null };
    } catch(e) { return errCode(e); }
  });

  const premiere = x => ({ id:Number(x.id), title:String(x.title || x.original_title || ''), origin:String(x.original_title || ''), date:String(x.release_date || ''), poster:String(x.poster_path || ''), overview:String(x.overview || '') });
  ipcMain.handle('tmdb:google-ai-match', async (_e, film) => {
    const title = typeof film?.title === 'string' ? film.title.trim().slice(0, 160) : '';
    const original = typeof film?.original === 'string' ? film.original.trim().slice(0, 160) : '';
    const year = film?.year;
    if (!title || !Number.isInteger(year) || year < 1888 || year > 2100) return null;
    const queries = [...new Set([title, original].filter(Boolean))];
    const findCandidates = async kind => {
      const params = kind === 'tv' ? { first_air_date_year: year } : { year };
      const results = await Promise.all(queries.map(query => tmdb(`/search/${kind}`, { query, ...params }, 1800000)));
      return results.flatMap(result => rows(result.results)).filter(item => usableId(item?.id) &&
        String((kind === 'tv' ? item.first_air_date : item.release_date) || '').startsWith(`${year}-`));
    };
    try {
      const recommendation = { title, original, year };
      const candidates = await findCandidates('movie');
      const match = chooseExact(recommendation, candidates);
      if (match) return mediaSummary(match, 'movie');
      if (candidates.some(candidate => chooseExact(recommendation, [candidate]))) return null;
      const transliterated = chooseTransliterated(recommendation, candidates);
      if (transliterated) return mediaSummary(transliterated, 'movie');

      // A Russian title can use an uninflected family surname. Require the same
      // title stem and exactly one result for this release year.
      const titleStem = nrm(title);
      if (!original && /^(?:[а-я]+ ){1,4}семья [а-я]{5,}$/u.test(titleStem)) {
        const byId = new Map(candidates.map(item => [item.id, item]));
        if (byId.size === 1) {
          const candidate = byId.values().next().value;
          const localized = nrm(candidate.title);
          if (localized === titleStem + 'ов' || localized === titleStem + 'ев') return mediaSummary(candidate, 'movie');
        }
      }
      const tvCandidates = await findCandidates('tv');
      const series = chooseExact(recommendation, tvCandidates) ||
        (!tvCandidates.some(candidate => chooseExact(recommendation, [candidate])) && chooseTransliterated(recommendation, tvCandidates));
      return series ? mediaSummary(series, 'tv') : null;
    } catch {
      return null;
    }
  });
  ipcMain.handle('tmdb:movie-search', async (_e, raw, rawPage = 1) => {
    const query = typeof raw === 'string' ? raw.trim().slice(0, 160) : '';
    const page = Number(rawPage);
    if (!Number.isInteger(page) || page < 1 || page > MOVIE_PAGE_LIMIT) return { error: 'BAD_PAGE' };
    try {
      const result = query
        ? await tmdb('/search/movie', { query, page, include_adult: false }, 1800000)
        : await tmdb('/movie/popular', { page }, 1800000);
      return {
        items: moviesFrom(result.results), page,
        totalPages: Math.min(MOVIE_PAGE_LIMIT, Number(result.total_pages) || 0),
        totalResults: Number(result.total_results) || 0
      };
    } catch (error) { return errCode(error); }
  });
  ipcMain.handle('tmdb:media-search', async (_e, raw, options = {}) => {
    const query = typeof raw === 'string' ? raw.trim().slice(0, 160) : '';
    options = options && typeof options === 'object' ? options : {};
    const sectionKey = options.section || 'all';
    const section = Object.hasOwn(MEDIA_SECTIONS, sectionKey) ? MEDIA_SECTIONS[sectionKey] : null;
    const page = Number(options.page ?? 1), requestedYear = Number(options.year);
    const year = Number.isInteger(requestedYear) && requestedYear >= 1880 && requestedYear <= 2100 ? requestedYear : 0;
    if (!section) return { error: 'BAD_SECTION' };
    if (!Number.isInteger(page) || page < 1 || page > MOVIE_PAGE_LIMIT) return { error: 'BAD_PAGE' };
    const params = { page, include_adult: false };
    const dates = query ? null : catalogueDates(options.feed);
    const genresByKind = { movie: mediaFilters('movie', options), tv: mediaFilters('tv', options) };
    const kinds = section.kinds.filter(kind => genresByKind[kind] !== null);
    if (!kinds.length) return { items: [], page, totalPages: 0, totalResults: 0 };
    const lanes = query && sectionKey === 'all' ? ['multi'] : kinds;
    const requests = lanes.map(async kind => {
      const lookup = { ...params, query };
      if (year && kind !== 'multi') lookup[kind === 'tv' ? 'first_air_date_year' : 'year'] = year;
      let result;
      if (query) {
        result = await tmdb(`/search/${kind}`, lookup, 1800000);
      } else if (options.feed === 'week') {
        result = await tmdb(`/trending/${kind}/week`, { page }, 1800000);
      } else if (options.feed === 'now') {
        result = await tmdb(kind === 'tv' ? '/tv/on_the_air' : '/movie/now_playing', params, 1800000);
      } else {
        result = await tmdb(`/discover/${kind}`, discoverMedia(kind, section, options, page, year, genresByKind[kind], dates), 1800000);
      }
      const filtered = rows(result.results).filter(item => {
        if (!item) return false;
        const itemKind = kind === 'multi' ? item.media_type : kind;
        if (!kinds.includes(itemKind)) return false;
        const genres = genresByKind[itemKind];
        const tags = rows(item.genre_ids);
        if (section.include && !section.include.some(tag => tags.includes(tag))) return false;
        if (!query && section.exclude?.some(tag => tags.includes(tag))) return false;
        if (section.japanese && item.original_language !== 'ja' && !rows(item.origin_country).includes('JP')) return false;
        if (!genres.every(tag => tags.includes(tag))) return false;
        const date = releaseDate(item.release_date || item.first_air_date);
        if (year && Number(date.slice(0, 4)) !== year) return false;
        if (dates && (!date || date > dates.to || (dates.from && date < dates.from))) return false;
        if (dates && options.requireArtwork === true && !imagePath(item.poster_path) && !imagePath(item.backdrop_path)) return false;
        return true;
      });
      return { items: mediaFrom(filtered, kind), totalPages: Number(result.total_pages) || 0, totalResults: Number(result.total_results) || 0 };
    });
    const settled = await Promise.allSettled(requests);
    const succeeded = settled.filter(result => result.status === 'fulfilled').map(result => result.value);
    if (!succeeded.length) return errCode(settled[0].reason);
    const items = succeeded.flatMap(result => result.items);
    if (dates && options.feed === 'upcoming') items.sort((a, b) => a.date.localeCompare(b.date));
    return {
      items, page,
      totalPages: Math.min(MOVIE_PAGE_LIMIT, Math.max(...succeeded.map(result => result.totalPages))),
      totalResults: succeeded.reduce((total, result) => total + result.totalResults, 0),
      ...(succeeded.length < settled.length ? { partial: true } : {})
    };
  });
  const getMediaDetails = async (_e, kind, raw) => {
    if (!['movie', 'tv'].includes(kind)) return { error: 'BAD_KIND' };
    const id = parseId(raw);
    if (!usableId(id)) return { error: 'BAD_ID' };
    try {
      const media = await tmdb(`/${kind}/${id}`, {
        append_to_response: `${kind === 'tv' ? 'aggregate_credits,' : ''}credits,external_ids,images,videos,recommendations,similar`,
        include_image_language: 'ru,en,null', include_video_language: 'ru,en'
      });
      if (media?.id !== id || !mediaSummary(media, kind).title) return { error: 'NOT_FOUND' };
      if (!String(media.overview || '').trim()) {
        try { const fallback = await tmdb(`/${kind}/${id}`, { language:'en-US' });
          if (fallback?.id === id && String(fallback.overview || '').trim()) return mediaDetails({ ...media, overview:fallback.overview }, kind);
        } catch {}
      }
      return mediaDetails(media, kind);
    } catch (error) { return errCode(error); }
  };
  ipcMain.handle('tmdb:media-details', getMediaDetails);
  ipcMain.handle('tmdb:movie-details', (event, raw) => getMediaDetails(event, 'movie', raw));
  const byRelease = (a, b) => (a.date || '9999-12-31').localeCompare(b.date || '9999-12-31') || a.id - b.id;
  async function readMovieCollection(id) {
    const result = await tmdb(`/collection/${id}`);
    if (result?.id !== id) return null;
    const items = mediaFrom(rows(result.parts).filter(part => !part?.media_type || part.media_type === 'movie'), 'movie').sort(byRelease);
    return { id, name: result.name || '', items };
  }
  async function getMovieCollection(raw) {
    const id = parseId(raw);
    if (!usableId(id)) return { error: 'BAD_ID' };
    try {
      const movie = await tmdb(`/movie/${id}`);
      if (movie?.id !== id) return { error: 'NOT_FOUND' };
      const collectionId = movieCollectionId(movie);
      if (!collectionId) return { items: [] };
      const collection = await readMovieCollection(collectionId);
      if (!collection?.items.some(part => part.id === id)) return { items: [] };
      return { ...collection, name: collection.name || movie.belongs_to_collection.name || '' };
    } catch (error) { return errCode(error); }
  }
  ipcMain.handle('tmdb:movie-collection', (_e, id) => getMovieCollection(id));
  ipcMain.handle('tmdb:parallel-collections', async (_e, raw) => {
    const core = await getMovieCollection(raw);
    if (core.error) return core;
    const current = parseId(raw);
    const coreIds = new Set([current, ...core.items.map(item => item.id)]);
    const hasDatedPeer = core.items.some(item => item.id !== current && item.date);
    // A newer release may have no franchise entry yet. Use its exact collection's first work as another anchor.
    const anchors = [...new Set([current, core.items[0]?.id].filter(usableId))];
    const discoveries = await Promise.all(anchors.map(async id => {
      const external = await tmdb(`/movie/${id}/external_ids`).catch(() => null);
      const entity = external?.id === id && wikidataId(external.wikidata_id);
      if (!entity) return { collections: [], members: [] };
      const [collections, works] = await Promise.all([
        wikidataParallelCollections(entity, core.id),
        wikidataFranchiseMembers(entity)
      ]);
      const corroborated = new Set(works.filter(work => work.id !== id && coreIds.has(work.id)).map(work => work.franchiseId));
      const roots = new Set(works.filter(work => work.id === id && work.wikidataId === entity
        && (corroborated.has(work.franchiseId) || (!hasDatedPeer && work.listed))).map(work => work.franchiseId));
      return { collections, members: works.filter(work => roots.has(work.franchiseId) && !coreIds.has(work.id)) };
    }));
    const relations = discoveries.flatMap(discovery => discovery.collections);
    const members = discoveries.flatMap(discovery => discovery.members);
    const refs = new Map();
    for (const member of members) {
      if (!refs.has(member.id)) refs.set(member.id, member);
      else if (refs.get(member.id)?.wikidataId !== member.wikidataId) refs.set(member.id, null);
    }
    const related = (await pool([...refs.values()].filter(Boolean), 4, async ref => {
      const movie = await tmdb(`/movie/${ref.id}`, { append_to_response: 'external_ids' });
      if (movie?.id !== ref.id || movie.adult === true) return null;
      const linkedEntity = wikidataId(movie.external_ids?.wikidata_id);
      if (linkedEntity && linkedEntity !== ref.wikidataId) return null;
      const media = mediaSummary(movie, 'movie');
      return media.title ? { media, collectionId: movieCollectionId(movie) } : null;
    })).filter(Boolean);
    const proposed = new Map(relations.map(link => [link.id, { ...link, explicit: true, members: [] }]));
    for (const row of related) {
      if (!row.collectionId || row.collectionId === core.id) continue;
      if (!proposed.has(row.collectionId)) proposed.set(row.collectionId, { id: row.collectionId, name: '', members: [] });
      proposed.get(row.collectionId).members.push(row.media.id);
    }
    const results = await pool([...proposed.values()], 4, async link => {
      const collection = await readMovieCollection(link.id);
      if (!collection?.items.length || collection.items.some(item => coreIds.has(item.id))) return null;
      if (!link.explicit && !collection.items.some(item => link.members.includes(item.id))) return null;
      return { ...collection, name: collection.name || link.name };
    });
    return {
      groups: results.filter(Boolean).sort((a, b) => byRelease(a.items[0], b.items[0])),
      standalone: related.filter(row => !row.collectionId).map(row => row.media).sort(byRelease)
    };
  });
  ipcMain.handle('tmdb:franchise-links', async (_e, raw) => {
    const entity = wikidataId(raw);
    if (!entity) return { items: [] };
    const refs = await wikidataLinks(entity).catch(() => []);
    const items = await pool(refs, 4, async ref => {
      const work = await tmdb(`/${ref.kind}/${ref.id}`, { append_to_response: 'external_ids' });
      if (work?.id !== ref.id || work.adult === true) return null;
      const linkedEntity = wikidataId(work.external_ids?.wikidata_id);
      if (linkedEntity && linkedEntity !== ref.wikidataId) return null;
      const media = mediaSummary(work, ref.kind);
      return media.title ? { media, relation: ref.relation } : null;
    });
    return { items: items.filter(Boolean).sort((a, b) => byRelease(a.media, b.media)) };
  });
  ipcMain.handle('tmdb:premiere-search', async (_e, raw) => {
    const q=String(raw || '').trim().slice(0,120);
    if(q.length<2)return {items:[]};
    try {
      const result=await tmdb('/search/movie',{query:q},1800000);
      const now=new Date(),today=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
      return {items:(result.results || []).map(premiere).filter(x=>Number.isInteger(x.id) && x.id>0 && x.title && /^\d{4}-\d{2}-\d{2}$/.test(x.date) && x.date>=today).slice(0,12)};
    } catch(e){return errCode(e);}
  });
  ipcMain.handle('tmdb:premiere', async (_e, raw, fresh=false) => {
    const id=Number(raw);
    if(!Number.isSafeInteger(id)||id<=0)return {error:'BAD_ID'};
    try {return premiere(await tmdb('/movie/'+id,{},fresh?0:1800000));}
    catch(e){return errCode(e);}
  });

  async function animeArcArtwork(it, names) {
    const start = Number(it.animeSeasonStart) * 1000;
    const day = 86400000;
    const year = Number(it.year);
    if (!Number.isSafeInteger(start) || start <= 0 || !Number.isInteger(year) ||
        ![new Date(start - day), new Date(start + day)].some(date => date.getUTCFullYear() === year)) return null;

    // AnimeOn often gives each season its own name; TMDB may group them into one series.
    // Search both complete titles and their base, but accept only a uniquely dated episode.
    const baseNames = [...new Set(names.flatMap(raw => {
      const name = String(raw || '').trim();
      if (!name) return [];
      const prefix = name.split(/[:：]/u)[0].trim();
      const stripNumber = value => value.replace(/\s+(?:(?:season|сезон)\s*)?(?:[2-9]\d*|[IVX]{1,5})(?:\s*(?:part|часть)\s*\d+)?\s*$/i, '').trim();
      return [name, stripNumber(name), prefix, stripNumber(prefix)];
    }).filter(name => name.length >= 3))];
    let base, series, episodes, anchors;
    const checked = new Set();
    for (const query of baseNames) {
      const result = await tmdb('/search/tv', { query });
      const candidate = tmdbSelectMatch(result.results, { names: [query], kind: 'tv', anime: true });
      if (!candidate || checked.has(candidate.id)) continue;
      checked.add(candidate.id);
      const details = await tmdb(`/tv/${candidate.id}`, { append_to_response: 'images', include_image_language: 'ru,en,ja,null' });
      if (details?.id !== Number(candidate.id)) continue;
      const season = rows(details.seasons).filter(item => usableId(item?.season_number) && releaseDate(item.air_date) && Date.parse(item.air_date) <= start + day)
        .sort((a, b) => b.air_date.localeCompare(a.air_date))[0];
      if (!season) continue;
      const detail = await tmdb(`/tv/${candidate.id}/season/${season.season_number}`);
      if (detail?.season_number !== season.season_number) continue;
      const candidateEpisodes = rows(detail.episodes).filter(episode => usableId(episode?.episode_number));
      // Providers can record a premiere a few days apart, or release two episodes together.
      const dated = candidateEpisodes.filter(episode => releaseDate(episode.air_date) && Math.abs(Date.parse(episode.air_date) - start) <= (episode.episode_number === 1 ? 3 : 1) * day)
        .sort((a, b) => Math.abs(Date.parse(a.air_date) - start) - Math.abs(Date.parse(b.air_date) - start) || a.episode_number - b.episode_number);
      if (!dated.length || (dated[1] && dated[1].air_date !== dated[0].air_date &&
          Math.abs(Date.parse(dated[1].air_date) - start) === Math.abs(Date.parse(dated[0].air_date) - start))) continue;
      base = candidate; series = details; episodes = candidateEpisodes; anchors = dated;
      break;
    }
    if (!base) return null;

    const anchor = anchors[0];
    const requestedCount = Number(it.animeEpisodeCount);
    const count = usableId(requestedCount) ? Math.min(requestedCount, 24) : 1;
    const slice = episodes.filter(episode => episode.episode_number >= anchor.episode_number && episode.episode_number < anchor.episode_number + count)
      .sort((a, b) => a.episode_number - b.episode_number);
    const continuous = slice.length === count && slice.every((episode, index) => episode.episode_number === anchor.episode_number + index &&
      releaseDate(episode.air_date) && (!index || episode.air_date >= slice[index - 1].air_date));
    const confirmed = continuous ? slice : [anchor];
    const stills = confirmed.map((episode, index) => [index + 1, imagePath(episode.still_path)]).filter(([, path]) => path);
    const backdrops = [...new Set(stills.map(([, path]) => path))];
    const franchiseLogo = imagePath(logoPath(rows(series.images?.logos)));
    if (!backdrops.length && !franchiseLogo) return null;
    return {
      animeArc: true, tmdb: Number(base.id), kind: 'tv', logo: '', franchiseLogo,
      poster: '', imdb: '', related: [], backdrop: backdrops[0] || '', backdrops,
      episodeStills: continuous ? Object.fromEntries(stills) : {}
    };
  }

  // кадры, логотип и рекомендации для конкретного фильма Luma
  ipcMain.handle('tmdb:find', async (_e, it) => {
    try {
      const kind = TV_TYPES.includes(Number(it.type)) ? 'tv' : 'movie';
      const anime = [6, 7].includes(Number(it.type));
      const clean = (s) => anime ? String(s || '').replace(/\s*\[(?:ТВ|TV)[-\s]*\d+(?:[^\]]*)\]/gi, '').replace(/(\((?:19|20)\d{2}\))\s+\d+\s*$/, '$1').replace(/\s+(?:(?:season|сезон)\s*\d+(?:\s*(?:part|часть)\s*\d+)?|\d+(?:st|nd|rd|th)\s+season)\s*$/i, '').replace(/\s*\((?:19|20)\d{2}\)\s*$/g, '').trim() : String(s || '').trim();
      const name = clean(it.name), origin = clean(it.origin_name);
      const aliases=(Array.isArray(it.aliases)?it.aliases:[]).map(clean);const queries = [...new Set([origin, origin.replace(/uu/gi, 'u'), name, ...aliases].filter(Boolean))];
      let found = null;
      for (const q of queries) {
        const p = { query: q };
        if (it.year) p[kind === 'tv' ? 'first_air_date_year' : 'year'] = it.year;
        let j = await tmdb('/search/' + kind, p, 3600000);
        const pick = results => tmdbSelectMatch(results,{names:[name,origin,q,...aliases],year:it.year,kind,anime});
        found = pick(j.results);
        if (!found && it.year) { delete p.year; delete p.first_air_date_year; j = await tmdb('/search/' + kind, p, 3600000); found = pick(j.results); }
        if (found) break;
      }
      if (!found) {
        if (anime && kind === 'tv') {
          const arc = await animeArcArtwork(it, [name, origin, ...aliases]);
          if (arc) return arc;
        }
        return { none: true };
      }
      const d = await tmdb('/' + kind + '/' + found.id, { append_to_response: 'images,recommendations,external_ids', include_image_language: anime ? 'ru,en,ja,null' : 'ru,en,null' }, 3600000);
      const bds = (d.images?.backdrops || []).slice().sort((a, b) => b.vote_average - a.vote_average).slice(0, 30).map((b) => b.file_path);
      const logos = d.images?.logos || [];
      const logo = logoPath(logos);
      const related = mediaFrom(d.recommendations?.results, kind, d.id).slice(0, 20);
      const next = kind === 'tv' && d.next_episode_to_air ? d.next_episode_to_air : null;
      const part = anime && kind === 'tv' ? /\[(?:ТВ|TV)[-\s]*(\d+)[^\]]*\]/i.exec(String(it.name || '')) : null;
      const firstYear = Number(String(d.first_air_date || '').slice(0, 4));
      const seasonPoster = part && Number(it.year) && firstYear && Math.abs(firstYear - Number(it.year)) > 1
        ? (d.seasons || []).find(s => s.season_number === Number(part[1]) && Math.abs(Number(String(s.air_date || '').slice(0, 4)) - Number(it.year)) <= 1)?.poster_path : '';
      const verified = d.id === Number(found.id);
      const requestedYear = Number(it.year);
      const releaseYear = Number(String(d.first_air_date || d.release_date || '').slice(0, 4));
      const sameTitle = [name, origin].some(n => nrm(n) && [d.name, d.original_name, d.title, d.original_title].some(v => nrm(v) === nrm(n)));
      let safeOverview = !anime && verified && requestedYear && Math.abs(requestedYear - releaseYear) <= 1 && sameTitle ? String(d.overview || '').trim() : '';
      if (!safeOverview && !anime && verified && requestedYear && Math.abs(requestedYear - releaseYear) <= 1 && sameTitle) {
        try { const fallback = await tmdb('/' + kind + '/' + found.id, { language:'en-US' }, 3600000);
          if (fallback?.id === Number(found.id)) safeOverview = String(fallback.overview || '').trim();
        } catch {}
      }
      return {
        overview: safeOverview, tmdb: found.id, backdrop: d.backdrop_path || bds[0] || '', backdrops: bds,
        logo, related, poster: imagePath(seasonPoster || d.poster_path), seasonPoster: !!seasonPoster,
        exactTitlePoster: verified && !anime && requestedYear > 0 && releaseYear === requestedYear && sameTitle,
        wikidataId: verified ? wikidataId(d.external_ids?.wikidata_id) : '',
        vote: d.vote_average, kind, imdb: d.external_ids?.imdb_id || d.imdb_id || '',
        nextEpisode: next?.air_date ? { date: next.air_date, season: next.season_number, episode: next.episode_number, name: next.name || '' } : null,
        ...(kind === 'movie' ? { collectionId: verified ? movieCollectionId(d) : null } : { seasonEntries: verified ? tvSeasonEntries(d.seasons) : [] })
      };
    } catch (e) { return errCode(e); }
  });
  /* ---------- люди: страница актёра ---------- */
  const SLIM = (x) => ({
    ...mediaSummary(x, x.media_type), media_type: x.media_type, name: x.name,
    original_title: x.original_title, original_name: x.original_name, release_date: x.release_date,
    first_air_date: x.first_air_date, poster_path: x.poster_path, backdrop_path: x.backdrop_path,
    character: x.character || '', job: x.job || '', role: x.character || x.job || ''
  });
  const uniqCredits = (arr) => { const m = new Map(); for (const x of arr) { const k = x.media_type + ':' + x.id; if (!m.has(k)) m.set(k, x); } return [...m.values()]; };
  const knownCredit = item => usableId(item?.id) && ['movie', 'tv'].includes(item.media_type) && item.adult !== true;
  // ток-шоу, новости, реалити и «играет самого себя» в фильмографию не берём
  const noise = (x) => (x.genre_ids || []).some((g) => [10767, 10763, 10764].includes(g)) || /self|himself|herself|archive|uncredited/i.test(x.character || '');

  // lift: id человека на Lift (из карточки фильма), tmdb: id человека в TMDB (из поиска). Нужен хотя бы один.
  ipcMain.handle('person:get', async (_e, arg) => {
    try {
      const { lift, tmdb: tid } = arg || {};
      let meta = null, tmdbId = Number(tid) || 0;
      if (lift) {
        const p = await getJson(API + '/person/' + encodeURIComponent(lift), 3600000);
        if (!p || !p.id) return { error: 'NOT_FOUND' };
        meta = { name: p.name, photo: p.photo_url || p.profile_url || '', photoTmdb: '', bio: p.biography || '', birthday: p.birthday || '', deathday: p.deathday || '', place: p.place_of_birth || '', roles: p.roles || [], counts: p.filmography && p.filmography.status === 'ready' ? { actor: p.filmography.actor || 0, director: p.filmography.director || 0 } : null };
        tmdbId = Number(p.external_ids?.tmdb) || tmdbId;
      }
      if (!usableId(tmdbId) && meta?.name) {
        const result = await tmdb('/search/person', { query: meta.name }, 600000).catch(() => null);
        const matches = rows(result?.results).filter(person => usableId(person?.id) && nrm(person.name) === nrm(meta.name));
        if (matches.length === 1) tmdbId = matches[0].id;
      }
      let credits = null;
      let creditsError;
      if (usableId(tmdbId)) {
        const d = await tmdb('/person/' + tmdbId, { append_to_response: 'combined_credits,translations' }, 3600000).catch(error => {
          if (!meta) throw error;
          creditsError = errCode(error).error;
          return null;
        });
        if (!d) return { person: meta, credits, hasKey: true, creditsError };
        if (!meta) meta = { name: d.name, photo: '', photoTmdb: d.profile_path || '', bio: '', birthday: d.birthday || '', deathday: d.deathday || '', place: d.place_of_birth || '', roles: [d.known_for_department], counts: null };
        if (typeof meta.bio !== 'string' || !meta.bio.trim()) {
          const translations = rows(d.translations?.translations);
          const bio = entry => typeof entry === 'string' ? entry.trim() : '';
          const translated = language => translations.filter(entry => entry?.iso_639_1 === language)
            .map(entry => bio(entry.data?.biography)).find(Boolean);
          meta.bio = bio(d.biography) || translated('ru') || translated('en') || '';
        }
        const cc = d.combined_credits || {};
        const byPop = (arr) => arr.sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
        credits = {
          actor: byPop(uniqCredits(rows(cc.cast).filter(x => knownCredit(x) && !noise(x)))).map(SLIM),
          director: byPop(uniqCredits(rows(cc.crew).filter(x => knownCredit(x) && x.job === 'Director'))).map(SLIM)
        };
      }
      if (!meta) return { error: 'NOT_FOUND' };
      return { person: meta, credits, hasKey: true };
    } catch (e) { return errCode(e); }
  });

  // сопоставить кусок фильмографии (до 24 записей) с каталогом
  ipcMain.handle('tmdb:match', async (_e, list, def) => {
    try { return { items: await matchList((list || []).slice(0, 24), def || 'movie') }; } catch (e) { return errCode(e); }
  });

  // поиск людей по имени (для общего поиска)
  ipcMain.handle('people:search', async (_e, q) => {
    try {
      const j = await tmdb('/search/person', { query: String(q || '').trim() }, 600000);
      return { people: (j.results || []).filter((p) => p.profile_path || (p.known_for || []).length).slice(0, 3).map((p) => ({ tmdb: p.id, name: p.name, photo: p.profile_path || '', dept: p.known_for_department || '', known: (p.known_for || []).map((k) => k.title || k.name).filter(Boolean).slice(0, 2) })) };
    } catch (e) { return errCode(e); }
  });

  return { tmdb, getKey, setKey, hasAccess: () => true, SHARED, nameOk, pool };
};

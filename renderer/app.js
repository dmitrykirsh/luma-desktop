'use strict';
/* ================= утилиты ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

const ICONS = {
  home: '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  film: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/>',
  tv: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8M12 17v4"/>',
  cartoon: '<circle cx="12" cy="12" r="9"/><path d="M8 14s1.5 2.5 4 2.5S16 14 16 14M9 9.5h.01M15 9.5h.01"/>',
  anime: '<path d="M4.2 12.2V10a7.8 7.8 0 0 1 15.6 0v2.2M4.2 10.8c1.7-.1 3-1.4 3.8-3.6 1.1 2.1 3 3.2 5.3 3.4-1-1-1.5-2.1-1.6-3.5 1.2 2.4 3.8 3.7 8.1 3.7M5.3 10.6v3.5c0 3 2.6 5.5 6.7 7 4.1-1.5 6.7-4 6.7-7v-3.5M4.3 12.4c-1.2 1.8-1.1 4 .2 5.7M19.7 12.4c1.2 1.8 1.1 4-.2 5.7M8 12.6c.7-.7 1.8-.7 2.5 0M13.5 12.6c.7-.7 1.8-.7 2.5 0M9.2 13.4v.7M14.8 13.4v.7M10.5 17c1 .5 2 .5 3 0"/>',
  show: '<path d="M4 8h16v11H4zM8 4l4 4 4-4"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  heart: '<path d="M12 20s-7-4.4-9-9.2C1.8 7.4 4 4 7.3 4c1.9 0 3.4 1 4.7 2.8C13.300 5 14.800 4 16.700 4 20 4 22.200 7.400 21 10.800 19 15.600 12 20 12 20z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.500 2"/>',
  play: '<path d="M7 4.500v15l13-7.500z"/>',
  chev: '<path d="M9 5l7 7-7 7"/>', chevl: '<path d="M15 5l-7 7 7 7"/>',
  trailer: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9.500v5l4.500-2.500z"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  grid: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>',
  user: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20v-1a7 7 0 0 1 14 0v1"/>',
  calendar: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4m8-4v4M4 10h16"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 6-2 7-2 9h16c0-2-2-3-2-9m-8 12h4"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  pin: '<path d="M20 10c0 5-8 10-8 10S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  live: '<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M8 3l4 3.5L16 3"/><circle cx="12" cy="13.500" r="2.200"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>', dice: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.500 8.500h.01M15.500 8.500h.01M12 12h.01M8.500 15.500h.01M15.500 15.500h.01"/>',
  magnet: '<path d="M5 4h5v8a2 2 0 0 0 4 0V4h5v8a7 7 0 0 1-14 0zM5 4v4h5V4zM14 4v4h5V4z"/>'
};
const ico = (n, cls = '') => ICONS[n] ? `<svg viewBox="0 0 24 24" class="${cls}" data-icon="${n}" aria-hidden="true">${ICONS[n]}</svg>` : '';

const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
// id карточек Luma — числа; у тайтлов Animeon — строка «ao:slug»
const idOf = (raw) => /^-?\d+$/.test(String(raw)) ? Number(raw) : String(raw);
const SEC_BY_TYPE = { 1: 'films', 2: 'cartoons', 3: 'series', 4: 'tvshows', 5: 'cartoons', 6: 'anime', 7: 'anime' };
const TYPES = { 1: 'Фильм', 2: 'Мультфильм', 3: 'Сериал', 4: 'ТВ-шоу', 5: 'Мультсериал', 6: 'Аниме-фильм', 7: 'Аниме-сериал' };
const SECTIONS = {
  home: { title: 'Главное', icon: 'home' },
  films: { title: 'Фильмы', icon: 'film', cat: 'films' },
  series: { title: 'Сериалы', icon: 'tv', cat: 'series' },
  cartoons: { title: 'Мультфильмы', icon: 'cartoon', cat: 'cartoons,cartoon_series' },
  anime: { title: 'Аниме', icon: 'anime', cat: 'anime_series,anime_films' },
  tvshows: { title: 'ТВ-шоу', icon: 'show', cat: 'tvshows' }
};

/* ================= состояние ================= */
const state = { favs: [], history: [], seen: {}, lists: [], lbRecent: [], progress: {}, done: {}, watchPrefs: {}, sourceHistory: {}, playerVoicePrefs: {}, trackedPremieres: [], tvFav: [], tvFavMeta: {}, tvStats: {}, tvEpgLinks: {}, tvPrefs: { scope: 'stable', vol: 1, muted: false }, tvLast: '', updSkip: '' };
let store = {};
async function initStore() {
  store = (await window.lift.getStore()) || {};
  state.favs = Array.isArray(store.favs) ? store.favs.filter(item => item?.id != null) : [];
  state.history = Array.isArray(store.history) ? store.history.filter(item => item?.id != null) : [];
  state.gone = store.gone || {};
  state.seen = store.seen || {};
  state.lists = Array.isArray(store.lists) ? store.lists.filter(item => typeof item?.url === 'string' && item.url) : [];
  state.lbRecent = store.lbRecent || [];
  state.progress = store.progress || {};
  state.torrRecent = store.torrRecent || {};
  state.done = store.done || {};
  state.watchPrefs = store.watchPrefs || {};
  state.sourceHistory = store.sourceHistory || {};
  state.trackedPremieres = Array.isArray(store.trackedPremieres) ? store.trackedPremieres.filter(x=>Number.isSafeInteger(Number(x?.id))&&Number(x.id)>0&&x.title) : [];
  state.playerVoicePrefs = store.playerVoicePrefs && typeof store.playerVoicePrefs === 'object' && !Array.isArray(store.playerVoicePrefs) ? store.playerVoicePrefs : {};
  migrateDone();
  state.tvFav = store.tvFav || [];
  state.tvFavMeta = store.tvFavMeta && typeof store.tvFavMeta === 'object' && !Array.isArray(store.tvFavMeta) ? store.tvFavMeta : {};
  state.tvStats = store.tvStats || {};
  state.tvEpgLinks = store.tvEpgLinks || {};
  state.tvPrefs = Object.assign({ scope: 'stable', vol: 1, muted: false }, store.tvPrefs || {});
  state.tvLast = store.tvLast || '';
  state.updSkip = store.updSkip || '';
  for (const k of Object.keys(state.tvStats)) if (!state.tvStats[k].last) delete state.tvStats[k];   // пустые записи статистики не храним
  if (!notificationsChecking) {
    loadStoredNotifications(store.lumaNotifications);
    notificationSnapshot = store.animeNotificationSnapshot && typeof store.animeNotificationSnapshot === 'object' && !Array.isArray(store.animeNotificationSnapshot) ? store.animeNotificationSnapshot : {};
  }
}
const persist = (k) => window.lift.setStore(k, state[k]);
/* «досмотрено»: серии, которые просмотрены до конца (в отличие от просто открытых); хранится по ключу «фильм:сезон» */
const isDone = (id, season, episode) => (state.done[id + ':' + season] || []).includes(String(episode));
// Each AnimeOn part owns its own episode numbers. Older history may still use
// a Luma id and a different season number; only reuse that exact history link.
function animeFranchiseProgress(node, done, history) {
  if (!node.slug) return { started: false, completed: 0, total: 0, finished: false };
  const id = `ao:${node.slug}`;
  const total = Math.max(0, Math.floor(Number(node.eps) || 0));
  const entries = [done[`${id}:1`]];
  const linked = history.filter(h => h.aoSlug === node.slug || String(h.id) === id);
  for (const h of linked) if (h.id != null && h.season) entries.push(done[`${h.id}:${h.season}`]);
  const episodes = new Set(entries.flatMap(a => Array.isArray(a) ? a : []).map(Number).filter(n => Number.isInteger(n) && n > 0 && (!total || n <= total)));
  const completed = episodes.size;
  return { started: linked.length > 0 || completed > 0, completed, total, finished: total > 0 && completed >= total };
}
function animeSequelIds(franchise) {
  const current = String(franchise?.currentId);
  const ids = new Set();
  for (const link of franchise?.links || []) {
    if (link.relation === 'sequel' && String(link.sourceId) === current) ids.add(String(link.targetId));
    if (link.relation === 'prequel' && String(link.targetId) === current) ids.add(String(link.sourceId));
  }
  return ids;
}
function markDone(id, season, episode) {
  const k = id + ':' + season, a = (state.done[k] = state.done[k] || []);
  if (!a.includes(String(episode))) { a.push(String(episode)); persist('done'); }
}
// один раз: раньше серия, которую плеер переключал сам, не засчитывалась. Если сейчас смотрим серию N, то открытые ранее серии до N считаем досмотренными, а их застрявшие полоски убираем
function migrateDone() {
  if (store.doneMigrated) return;
  const latest = {};
  for (const h of state.history) if (h.season && !latest[h.id]) latest[h.id] = h;
  for (const h of Object.values(latest)) {
    const seen = state.seen[h.id + ':' + h.season] || [];
    for (const e of seen) if (+e < +h.episode) { markDone(h.id, h.season, e); delete state.progress[progKey(h.id, h.season, e)]; }
  }
  persist('progress'); window.lift.setStore('doneMigrated', true); store.doneMigrated = true;
}
// Запись просмотра обязана иметь стабильный идентификатор источника. Для
// Animeon это slug, для Luma — их числовой id: так «Продолжить» не склеивает
// разные релизы и возвращает к выбранной озвучке.
const watchIdFor = (it, source = 'luma', ao = null) => it._aoCanonicalSlug ? `ao:${it._aoCanonicalSlug}` : ao?.slug ? `ao:${ao.slug}` : (String(it.id).startsWith('ao:') ? String(it.id) : (it._sourceTitleId ?? it.id));
const brief = (it, watch = null) => ({ id: watch?.id ?? it.id, routeId: it._sourceTitleId ?? it.id, source: watch?.source || 'luma', voice: watch?.voice || '', aoSlug: watch?.aoSlug || '', rutubeId:watch?.rutubeId || '', vkId:watch?.vkId || '', rutubeDuration:watch?.rutubeDuration || 0, type: it.type, name: it.name, origin_name: it.origin_name, poster: it.poster, year: it.year, kp: it.kp_rating, imdb: it.imdb_rating, shikimori_rating:it.shikimori_rating, quality: it.quality });
const voiceKey = v => String(v || '').trim().replace(/\s+/g, ' ').toLocaleLowerCase('ru-RU');
const findVoice = (available, requested) => (available || []).find(v => voiceKey(v) === voiceKey(requested));
// Torrent track labels often include additional descriptions, so accept a
// whole-name match only when it identifies exactly one track.
function preferredPlayerVoice(available, favorites) {
  for (const favorite of favorites || []) {
    const key = voiceKey(favorite); if (!key) continue;
    const exact = available.filter(v => voiceKey(v) === key);
    if (exact.length === 1) return exact[0];
    if (exact.length > 1) continue;
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const pattern = new RegExp('(?:^|[^\\p{L}\\p{N}])' + escaped + '(?=$|[^\\p{L}\\p{N}])', 'u');
    const matches = available.filter(v => pattern.test(voiceKey(v)));
    if (matches.length === 1) return matches[0];
  }
  return '';
}
// Настройки просмотра принадлежат конкретному тайтлу. Режим «Авто» предпочитает
// собственный AnimeOn 2.0, но сохраняет Luma/внешний плеер как резерв.
function animeonEpisodeSources(ao, episode, requestedVoice, wants2) {
  const ep=String(episode || ao?.episodes?.[0] || 1);
  const reserve=(ao?.voiceNames || []).filter(v=>ao?.voices?.[v]?.[ep]);
  const hosted=Array.isArray(ao?.selfHosted?.translations?.[ep]) ? ao.selfHosted.translations[ep].filter(v=>typeof v==='string'&&v.trim()) : [];
  const nativeVoice=wants2?(findVoice(hosted,requestedVoice)||hosted.find(v=>v!=='jap')||hosted[0]||''):'';
  const reserveVoice=findVoice(reserve,requestedVoice)||reserve[0]||'';
  return {ep,hosted,reserve,nativeVoice,reserveVoice};
}
function getWatchPref(it, ao, native = false) {
  const key = ao?.slug ? `ao:${ao.slug}` : String(it.id);
  const saved = state.watchPrefs[key] || {};
  const first = String(ao?.episodes?.[0] ?? ao?.selfHosted?.episodes?.[0] ?? 1);
  const legacyVoice = (() => { try { return localStorage.getItem('ao.voice') || ''; } catch { return ''; } })();
  const sources=animeonEpisodeSources(ao,first,saved.voice||legacyVoice,true);
  const options=[...new Set([...sources.hosted,...sources.reserve])];
  const voice=findVoice(options,saved.voice)||findVoice(options,legacyVoice)||sources.nativeVoice||sources.reserveVoice||'';
  const mode = ['auto', 'animeon2', 'reserve'].includes(saved.mode) ? saved.mode
    : saved.src === 'animeon' ? 'animeon2' : saved.src === 'luma' ? 'reserve' : 'auto';
  return { mode, voice };
}
function saveWatchPref(it, ao, pref) {
  if (!ao?.slug) return;
  const key = `ao:${ao.slug}`;
  state.watchPrefs[key] = { mode: ['auto', 'animeon2', 'reserve'].includes(pref.mode) ? pref.mode : 'auto', voice: pref.voice || '', ts: Date.now() };
  const keys = Object.keys(state.watchPrefs);
  if (keys.length > 500) keys.sort((a, b) => (state.watchPrefs[a].ts || 0) - (state.watchPrefs[b].ts || 0)).slice(0, keys.length - 500).forEach((k) => delete state.watchPrefs[k]);
  persist('watchPrefs');
}
function markRemoved(kind, entries) {
  if (!entries.length) return;
  state.gone ||= {};
  const now = Date.now();
  const progress = kind === 'h' ? Object.entries(state.progress || {}).map(([key, value]) => [key.replace(/^(?:vk|rutube)~[^~]+~/,''), Number(value?.ts) || 0]) : [];
  for (const entry of entries) {
    const id = String(entry.id), key = `${kind}:${id}`;
    let last = Number(entry.at || entry.ts) || 0;
    for (const [title, ts] of progress) if (title === id || title.startsWith(id + ':')) last = Math.max(last,ts);
    state.gone[key] = Math.max(now, last + 1, Number(state.gone[key]) || 0);
  }
  persist('gone');
}
function removeLibraryEntry(field, kind, id) {
  const removed = state[field].filter(item => String(item.id) === String(id));
  markRemoved(kind, removed);
  state[field] = state[field].filter(item => String(item.id) !== String(id));
  persist(field);
}
const animeLegacyAliases = new Map();
function wasOpened(item) {
  if (!item) return false;
  const ids = [item.id, item.routeId].filter(x => x != null).map(String);
  const slug = item.slug || item.aoSlug || ids.find(id => id.startsWith('ao:'))?.slice(3) || '';
  return state.history.some(h => {
    // Older combined-season records may carry the first part's id while the
    // actual viewed part is identified by aoSlug.
    if (slug && h.aoSlug) return h.aoSlug === slug;
    const historyIds = [h.id, h.routeId].filter(x => x != null).map(String);
    return ids.some(id => historyIds.includes(id)) || !!(slug && (h.aoSlug === slug || historyIds.includes(`ao:${slug}`)));
  });
}
const isFav = (id) => state.favs.some((f) => String(f.id) === String(id) || (String(id).startsWith('ao:') && (`ao:${f.aoSlug}` === String(id) || String(f.id) === String(animeLegacyAliases.get(String(id))))));
function toggleFav(it) {
  if (isFav(it.id)) {
    const id = String(it.id), alias = animeLegacyAliases.get(id);
    const removed = state.favs.filter(f => String(f.id) === id || (alias && String(f.id) === String(alias)) || (f.aoSlug && `ao:${f.aoSlug}` === id));
    markRemoved('f', [{ id }, ...(alias ? [{ id: alias }] : []), ...removed]);
    state.favs = state.favs.filter(f => !removed.includes(f));
    toast('Удалено из избранного');
  } else {
    const at = Math.max(Date.now(), Number(state.gone?.[`f:${it.id}`] || 0) + 1);
    state.favs.unshift({ ...brief(it), at });
    toast('Добавлено в избранное');
  }
  persist('favs'); updateBadges();
  return isFav(it.id);
}
function addHistory(it, season, episode, watch = null) {
  const item = brief(it, watch);
  // Preserve history written by the former combined-season model before an
  // entry for the first AnimeOn title can overwrite another title's progress.
  for (const h of state.history) {
    if (h.id !== item.id || !h.aoSlug || h.aoSlug === item.aoSlug || !h.season) continue;
    const oldId = h.id, oldSeason = h.season, newId = `ao:${h.aoSlug}`;
    for (const [key, value] of Object.entries(state.progress)) {
      const prefix = `${oldId}:${oldSeason}:`;
      if (key.startsWith(prefix)) state.progress[`${newId}:1:${key.slice(prefix.length)}`] ||= value;
    }
    for (const bucket of [state.seen, state.done]) {
      const old = bucket[`${oldId}:${oldSeason}`];
      if (Array.isArray(old)) bucket[`${newId}:1`] = [...new Set([...(bucket[`${newId}:1`] || []), ...old])];
    }
    h.id = newId; h.routeId = newId; h.season = '1';
    persist('progress'); persist('seen'); persist('done');
  }
  state.history = state.history.filter((h) => String(h.id) !== String(item.id));
  const ts = Math.max(Date.now(), Number(state.gone?.[`h:${item.id}`] || 0) + 1);
  state.history.unshift({ ...item, season, episode, ts });
  state.history = state.history.slice(0, 60);
  persist('history');
  if (season) {
    const k = item.id + ':' + season;
    (state.seen[k] = state.seen[k] || []);
    if (!state.seen[k].includes(String(episode))) state.seen[k].push(String(episode));
    persist('seen');
  }
}

/* ================= TMDB ================= */
const tm = { has: false };
const TMG = (p, s = 'w1280') => 'tmdbimg://image/t/p/' + (/\.svg(?:$|\?)/i.test(p || '') ? 'original' : s) + p; // через прокси в main.js: очередь, повторы, кэш
async function refreshTmdb() { try { const st = await window.lift.tmdbStatus(); tm.has = !!st.has; tm.shared = !!st.shared; } catch { tm.has = false; tm.shared = false; } try { tm.slow = !!(await window.lift.tmdbProxyGet()).url; } catch { tm.slow = false; } }

/* ================= API ================= */
const api = (p, ttl) => window.lift.api(p, ttl);
function tmdbIdentity(raw) {
  const match = /^tmdb:(?:(movie|tv):)?([1-9]\d*)$/.exec(String(raw));
  const id = Number(match?.[2]);
  return Number.isSafeInteger(id) ? { kind: match[1] || 'movie', id } : null;
}
function isTmdbAnime(media) {
  return (media?.genreIds || media?.genres)?.includes(16) && (media.originalLanguage === 'ja' || media.originCountry?.includes('JP'));
}
function tmdbMediaCard(media) {
  const tv = media.kind === 'tv';
  const genres = media.genreIds || media.genres || [];
  const animated = genres.includes(16);
  const type = isTmdbAnime(media) ? (tv ? 7 : 6) : tv ? (animated ? 5 : genres.some(genre => [10764, 10767].includes(genre)) ? 4 : 3) : (animated ? 2 : 1);
  return {
    id: tv ? `tmdb:tv:${media.id}` : `tmdb:${media.id}`, type,
    name: media.title, origin_name: media.origin,
    year: Number(media.date?.slice(0, 4)) || '',
    poster: media.poster ? TMG(media.poster, 'w342') : (media.backdrop ? TMG(media.backdrop, 'w780') : ''),
    tmdb_rating: media.rating, _tmdbSummary: media
  };
}
function tmdbTitle(media, identity) {
  const record = { ...media, kind: identity.kind };
  const names = people => (people || []).map(person => person.name);
  const credit = person => ({
    id: person.id, name: person.name, characters: [person.role],
    avatar_url: person.photo ? TMG(person.photo, 'w185') : ''
  });
  return {
    ...tmdbMediaCard(record), _tmdb: record,
    episodes: Object.fromEntries((record.seasons || []).filter(season => season.episodes?.length).map(season => [season.season, season.episodes])),
    info: {
      time: record.runtime ? `${record.runtime} мин.` : '',
      country: record.countries || [], genre: (record.genres || []).filter(genre => typeof genre === 'string'), slogan: record.tagline,
      premier: record.date?.split('-').reverse().join('.'),
      director: names(record.directors), screenwriter: names(record.writers), producer: names(record.producers),
      operator: names(record.cinematographers), composer: names(record.composers),
      budget: record.budget > 0 ? new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(record.budget) : ''
    },
    people: { actors: (record.actors || []).map(credit), directors: (record.directors || []).map(credit) }
  };
}
async function info(id, summary) {
  if (String(id).startsWith('ao:')) return aoDetails(String(id).slice(3));
  const identity = tmdbIdentity(id);
  if (!identity) {
    const item = await api('/info/' + id, 600000);
    if (item?.id == null || Array.isArray(item)) throw new Error('Invalid title details');
    return item;
  }
  const details = await window.lift.tmdbMediaDetails(identity.kind, identity.id).catch(() => null);
  const media = details?.id === identity.id && details.title ? details : summary;
  if (media?.id !== identity.id || !media.title) throw new Error('TMDB title unavailable');
  return tmdbTitle(media, identity);
}
const search = async (q) => { const r = await api('/search?q=' + encodeURIComponent(q), 60000); return r.items || []; };

/* ================= AnimeOn: единый видеопуть аниме ================= */
// карточка animeon → формат каталога Luma, чтобы работали карточка тайтла, история и плеер
function aoToLuma(c) {
  const serial = c.episodes.length > 1 || c.type === 7;
  const v0 = c.voiceNames[0];
  const firstLink = v0 ? (c.voices[v0][String(c.episodes[0] ?? 1)] || Object.values(c.voices[v0])[0]) : '';
  const canonical=/\[(?:ТВ|TV)[-\s]*1\]/i.test(c.title||'')?c.franchise?.nodes?.find(x=>String(x.id)===String(c.franchise.currentId))?.name:'';
  return {
    id: 'ao:' + c.slug, type: c.type, name: canonical||c.title, origin_name: c.titleOrig,
    poster: c.poster, year: c.year, kp_rating: c.kpRating || 0, imdb_rating: c.imdbRating, shikimori_rating:c.rating || 0,
    episodes: serial && c.episodes.length ? { 1: c.episodes } : {},
    iframe_uri: firstLink || '',
    parts: [], people: {}, views: 0,
    info: { description: c.description, genre: c.genres, time: c.duration ? c.duration + ' мин.' : '', name_eng: c.titleOrig },
    _ao: c
  };
}
async function aoDetails(slug) {
  const c = await window.lift.aoInfo(slug);
  if (!c) throw new Error('animeon: нет данных');
  return aoToLuma(c);
}
function aoListToLuma(c) {
  return { id: 'ao:' + c.slug, type: c.type, name: c.title, origin_name: c.titleOrig, poster: c.poster, year: c.year,
    kp_rating: c.kpRating || 0, imdb_rating: c.imdbRating || 0, shikimori_rating:c.rating || 0, quality: '', episodes: {}, parts: [], people: {}, views: 0,
    info: { genre: c.genres || [], name_eng: c.titleOrig }, _ao: null };
}
const isAnimeTitle = d => [6, 7].includes(Number(d.type)) || Boolean(isTmdbAnime(d._tmdb));
const isAnime = d => [6, 7].includes(d.type) && !tmdbIdentity(d.id);
// Старое глобальное `ao.voice` читается один раз при миграции в getWatchPref;
// дальше выбор хранится у конкретного тайтла в state.watchPrefs.

/* ================= UI-хелперы ================= */
function toast(msg) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
  $('#toasts').append(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 400); }, 2200);
}
// тосты завершения синхронизации не перебивают просмотр
function syncToast(msg) { if (document.body.classList.contains('playing')) return; toast(msg); }
function rateClass(n) { return n >= 7 ? 'hi' : n >= 5.5 ? 'mid' : 'lo'; }
const rating = (it) => Number(it.kp_rating || it.kp) || Number(it.imdb_rating || it.imdb) || Number(it.shikimori_rating) || Number(it.tmdb_rating) || 0;
function ambient(url) {
  const el = $('.bg-img');
  if (!url) { el.classList.remove('on'); return; }
  el.style.backgroundImage = `url("${url}")`;
  el.classList.add('on');
}

const CARD_ACTIONS = new Map();
function playDirectSourceCard(item) {
  const id=String(item?.id||'');
  if (/^vk:-?\d+_\d+$/.test(id)) { playItem({...item,info:{}},[],null,null,{vkVideo:{id:id.slice(3)}}); return true; }
  if (/^rutube:[a-f\d]{32}$/i.test(id)) { playItem({...item,info:{}},[],null,null,{rutubeVideo:{id:id.slice(7),duration:item.rutubeDuration||0}}); return true; }
  return false;
}
function cardBadges(it, opts = {}) {
  const r = opts.imdbFirst ? (Number(it.imdb_rating) || rating(it)) : rating(it);
  const q = it.quality;
  const label = opts.ratingLabel ? ` title="${esc(opts.ratingLabel)}"` : '';
  return `${r ? `<span class="badge r ${rateClass(r)}"${label}>${r.toFixed(1)}</span>` : ''}
      ${q && q !== 'FHD' && q !== 'HD' ? `<span class="badge q">${esc(q)}</span>` : ''}`;
}
function cardHTML(it, i = 0, opts = {}) {
  const prog = opts.progress ? `<div class="bar"><i style="width:${opts.progress}%"></i></div>` : '';
  const sub = opts.sub || [it.year, TYPES[it.type]].filter(Boolean).join(' · ');
  const routeId = isAnime(it) && it.aoSlug ? `ao:${it.aoSlug}` : it.id;
  const playLabel = tmdbIdentity(routeId) ? 'Открыть' : 'Смотреть';
  const backdrop = it._tmdbSummary?.backdrop;
  const alternate = opts.artwork ? it.poster : it.alt ? TMG(it.alt, 'w342') : (backdrop ? TMG(backdrop, 'w780') : '');
  const image = opts.artwork || it.poster || alternate;
  const noArtwork = !image && !/^\d+$/.test(String(routeId));
  CARD_ACTIONS.set(String(routeId),{...it,id:routeId}); if(CARD_ACTIONS.size>3000)CARD_ACTIONS.delete(CARD_ACTIONS.keys().next().value);
  return `<div class="card${/^(?:vk|rutube):/.test(String(routeId)) ? ' video-thumb' : ''}" data-id="${esc(routeId)}" style="--i:${i}">
    <div class="poster${noArtwork ? ' nopic' : ''}">
      ${cardBadges(it, opts)}
      <button class="play card-play" data-card-play aria-label="${playLabel} ${esc(it.name)}" title="${playLabel}">${ico('play')}</button>
      ${opts.del ? '' : `<button class="card-fav ${isFav(routeId) ? 'on' : ''}" data-card-fav aria-pressed="${isFav(routeId)}" aria-label="${isFav(routeId) ? 'Убрать из избранного' : 'В избранное'}" title="Избранное">${ico('heart')}</button>`}
      <span class="poster-mark">${ico([3, 4, 5, 7].includes(Number(it.type)) ? 'tv' : 'film')}</span>
      ${noArtwork ? '' : `<img loading="lazy" src="${esc(image)}"${alternate && alternate !== image ? ` data-alt="${esc(alternate)}"` : ''} alt="">`}
      ${opts.del ? `<button class="del" data-del="${it.id}" title="Убрать">${ico('x')}</button>` : ''}
      ${prog}
    </div>
    <button type="button" class="t">${esc(it.name)}</button>${it.origin_name && it.origin_name.trim().toLowerCase() !== String(it.name).trim().toLowerCase() ? `<div class="o">${esc(it.origin_name)}</div>` : ''}<div class="s"${opts.sub ? ' data-fixed="1"' : ''}>${esc(sub)}</div>
  </div>`;
}
const skelCards = (n) => Array.from({ length: n }, () => '<div class="card skel"><div class="poster"></div><div class="t"></div></div>').join('');

// Жанры и страны в карточках каталога: список от Lift их не содержит, поэтому добираем пачкой (до 50 фильмов за запрос)
const CARD_INFO = new Map(); let enrichT = null;
function enrichCards() {
  clearTimeout(enrichT);
  enrichT = setTimeout(async () => {
    const pending = () => $$('.card[data-id]:not(.skel)').filter((c) => /^\d+$/.test(c.dataset.id) && !c.dataset.e && !$('.s[data-fixed]', c));
    const fill = () => pending().forEach((c) => { const m = CARD_INFO.get(c.dataset.id); if (m != null) { c.dataset.e = '1'; const s = $('.s', c); if (m && s) s.textContent = m; } });
    fill();
    const ids = [...new Set(pending().map((c) => c.dataset.id))].slice(0, 50);
    if (!ids.length) return;
    try {
      const r = await window.lift.apiPost('/info/batch', { ids });
      for (const it of (r && r.items) || []) {
        const inf = it.info || {};
        CARD_INFO.set(String(it.id), [it.year || inf.year, (inf.country || []).slice(0, 2).join(', '), (inf.genre || []).slice(0, 2).join(', ')].filter(Boolean).join(' · '));
      }
    } catch {}
    for (const id of ids) if (!CARD_INFO.has(id)) CARD_INFO.set(id, '');   // чтобы не запрашивать повторно то, чего нет
    fill();
    if (pending().length) enrichCards();
  }, 90);
}
function wireCards(root) {
  enrichCards();
  $$('img', root).forEach((img) => {
    if (img.complete && img.naturalWidth) img.classList.add('ok');
    else img.onload = () => img.classList.add('ok');
  });
}
const railResizeObserver = new ResizeObserver(entries => {
  for (const { target } of entries) {
    if (target.isConnected) updateRailArrows(target);
    else railResizeObserver.unobserve(target);
  }
});
function updateRailArrows(track) {
  const section = track.closest('.section');
  const end = track.scrollWidth - track.clientWidth;
  for (const arrow of $$('.rail-arrow', section)) {
    const available = arrow.classList.contains('l') ? track.scrollLeft > 1 : track.scrollLeft < end - 1;
    const disabled = String(!available);
    if (arrow.getAttribute('aria-disabled') !== disabled) {
      arrow.setAttribute('aria-disabled', disabled);
      arrow.tabIndex = available ? 0 : -1;
    }
  }
}
function wireRail(rail) {
  const track = $('.rail-track', rail);
  const arrows = $$('.rail-arrow', rail.closest('.section'));
  for (const arrow of arrows) {
    arrow.onclick = event => {
      if (arrow.getAttribute('aria-disabled') === 'true') return;
      const step = Math.max(300, track.clientWidth * 0.8);
      const direction = arrow.classList.contains('l') ? -1 : 1;
      const motion = event.detail > 0 && !matchMedia('(prefers-reduced-motion: reduce)').matches;
      track.scrollBy({ left: direction * step, behavior: motion ? 'smooth' : 'instant' });
    };
  }
  track.addEventListener('scroll', onRailScroll, { passive: true });
  railResizeObserver.observe(track);
  requestAnimationFrame(() => { if (track.isConnected) updateRailArrows(track); });
}
function onRailScroll(event) {
  updateRailArrows(event.currentTarget);
}
// A non-passive wheel handler on every rail makes Chromium wait for the main
// thread before every ordinary vertical scroll. Install it only while Shift is
// held, when the user explicitly requests horizontal scrolling.
let railShiftWheelActive = false;
function railShiftWheel(e) {
  if (!e.shiftKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
  const track = e.target.closest?.('.rail-track, .cast-directors .people-row');
  if (!track || track.scrollWidth <= track.clientWidth) return;
  track.scrollLeft += e.deltaY;
  e.preventDefault();
}
function stopRailShiftWheel() {
  if (!railShiftWheelActive) return;
  document.removeEventListener('wheel', railShiftWheel, true);
  railShiftWheelActive = false;
}
document.addEventListener('keydown', e => {
  if (!e.shiftKey || railShiftWheelActive) return;
  railShiftWheelActive = true;
  document.addEventListener('wheel', railShiftWheel, { capture:true, passive:false });
}, true);
document.addEventListener('keyup', e => { if (!e.shiftKey) stopRailShiftWheel(); }, true);
window.addEventListener('blur', stopRailShiftWheel);
let homeScrollIdle;
$('#main').addEventListener('scroll', () => {
  const main = $('#main');
  if (currentRoute?.name !== 'home') { main.classList.remove('home-scrolling'); return; }
  main.classList.add('home-scrolling');
  clearTimeout(homeScrollIdle);
  homeScrollIdle = setTimeout(() => main.classList.remove('home-scrolling'), 160);
}, { passive:true });
function section(title, id, more) {
  return `<section class="section" id="${id}">
    <div class="sec-head"><h2>${esc(title)}</h2>
      <div class="rail-actions">
        ${more ? `<button type="button" class="rail-more" data-go="${more}" aria-label="Все: ${esc(title)}">Все ${ico('chev')}</button>` : ''}
        <button type="button" class="rail-arrow l" aria-label="${esc(title)}: прокрутить влево" aria-controls="${id}-track" aria-disabled="true" tabindex="-1">${ico('chevl')}</button>
        <button type="button" class="rail-arrow r" aria-label="${esc(title)}: прокрутить вправо" aria-controls="${id}-track" aria-disabled="true" tabindex="-1">${ico('chev')}</button>
      </div>
    </div>
    <div class="rail"><div class="rail-track" id="${id}-track">${skelCards(9)}</div></div></section>`;
}
function fillRail(id, items, opts = {}) {
  const sec = document.getElementById(id); if (!sec) return;
  const tr = $('.rail-track', sec);
  if (!items.length) { sec.remove(); return; }
  tr.innerHTML = items.map((it, i) => cardHTML(it, i, typeof opts === 'function' ? opts(it) : opts)).join('');
  wireCards(tr); wireRail($('.rail', sec));
}
// Take turns between saved lists so a large first list cannot hide every
// suggestion from the other lists.
function interleaveListItems(lists, limit) {
  const out=[], positions=lists.map(()=>0);
  while(out.length<limit){
    let found=false;
    for(let i=0;i<lists.length && out.length<limit;i++){
      if(positions[i]<(lists[i]?.length||0)){out.push(lists[i][positions[i]++]);found=true;}
    }
    if(!found)break;
  }
  return out;
}

/* ================= сломанные картинки ================= */
function alternateAnimeArtwork(src) {
  try {
    const url = new URL(src);
    if (!['api.animeon.cloud', 'api.animeon.co'].includes(url.hostname) || !url.pathname.startsWith('/media/')) return '';
    url.hostname = url.hostname === 'api.animeon.cloud' ? 'api.animeon.co' : 'api.animeon.cloud';
    return url.href;
  } catch { return ''; }
}
function animeEpisodeFrames(anime, episode) {
  return [...(anime?.episodeStillAlternatives?.[episode] || []), anime?.episodeStills?.[episode]]
    .filter(Boolean).flatMap(src => [src, alternateAnimeArtwork(src)].filter(Boolean));
}

function setEpisodeArtwork(container, candidates) {
  const sources = [...new Set(candidates.filter(Boolean))];
  if (!sources.length) return;
  container.querySelector('img')?.remove();
  const image = new Image();
  image.alt = '';
  image.loading = 'lazy';
  image.dataset.aoFallback = '1';
  image.dataset.retry = '2';
  let index = 0;
  image.onerror = () => {
    if (++index < sources.length) image.src = sources[index];
    else image.remove();
  };
  image.src = sources[0];
  container.prepend(image);
}
// У части фильмов на самом сайте нет постера (404): пробуем постер TMDB, затем рисуем плашку с названием
document.addEventListener('error', (e) => {
  const img = e.target;
  if (!img || img.tagName !== 'IMG') return;
  // Постеры AnimeOn обслуживаются обоими API-доменами. При сетевом сбое
  // пробуем второй хост прежде, чем заменять изображение заглушкой.
  const alternateAnime = !img.dataset.aoFallback && alternateAnimeArtwork(img.src);
  if (alternateAnime) { img.dataset.aoFallback = '1'; img.src = alternateAnime; return; }
  // картинки TMDB: если прокси не справился, пробуем ещё раз чуть позже
  if (img.src.startsWith('tmdbimg:') && (img.dataset.retry || 0) < 2) {
    // Keep the existing artwork placeholder visible between network retries.
    if (!img.dataset.retry) {
      img.style.visibility='hidden';
      img.addEventListener('load',()=>{img.style.removeProperty('visibility');delete img.dataset.retry;},{once:true});
    }
    const n = Number(img.dataset.retry || 0) + 1;
    img.dataset.retry = n;
    const failed = img.src;
    setTimeout(() => {
      if (img.isConnected && img.src===failed) img.src = failed.split('#')[0] + '#r' + n;
    },900*n);
    return;
  }
  const alt = img.dataset.alt;
  if (alt && !img.dataset.tried) { img.dataset.tried = '1'; img.src = alt; return; }
  const holder = img.closest('.poster, .det-poster');
  const card=img.closest('.card');
  if(card && /^\d+$/.test(card.dataset.id||'') && !img.dataset.detailPoster){
    img.dataset.detailPoster='1';const original=img.currentSrc||img.src;
    window.lift.api('/info/'+encodeURIComponent(card.dataset.id),600000).then(d=>{if(!img.isConnected)return;if(d?.poster&&d.poster!==original){img.src=d.poster;return;}img.src='data:image/png;base64,invalid';}).catch(()=>{if(img.isConnected)img.src='data:image/png;base64,invalid';});return;
  }
  if(card && /^\d+$/.test(card.dataset.id||'') && img.dataset.detailPoster && !img.dataset.tmdbPoster){
    img.dataset.tmdbPoster='1';const item=CARD_ACTIONS.get(String(card.dataset.id));
    if(item){window.lift.tmdbFind({name:item.name,origin_name:item.origin_name,year:item.year,type:item.type}).then(t=>{if(!img.isConnected)return;if(t?.poster){img.src=TMG(t.poster,'w342');return;}img.remove();holder?.classList.add('nopic');}).catch(()=>{if(!img.isConnected)return;img.remove();holder?.classList.add('nopic');});return;}
  }
  if (holder) {
    img.remove(); holder.classList.add('nopic');
  } else if (img.closest('.fposter')) {
    img.outerHTML = `<span class="franchise-empty-poster" aria-hidden="true">${ico('film')}</span>`;
  } else if (img.closest('.source-thumb')) {
    img.outerHTML = '<i aria-hidden="true">'+ico('play')+'</i>';
  } else if (img.closest('.pal-thumb, .pal-ai-poster, .premiere-detail-poster, .character-art, .character-dialog-art, .person .ph, .source-copy small')) img.remove();
}, true);

/* ================= роутер ================= */
const nav = { stack: [], idx: -1 };
let currentRoute = null;
let navToken = 0;
let heroBuildId = 0;
let episodeCountdownTimer = null;
let stopHomeRails = () => {};
let stopDetailTrailer = () => {};
let mediaCatalogObserver = null;

function go(route, { replace = false } = {}) {
  const currentEntry = nav.stack[nav.idx];
  if (currentEntry && JSON.stringify(currentEntry.route) === JSON.stringify(route)) return;
  const entry = { route, scrollTop: 0 };
  if (replace && currentEntry) nav.stack[nav.idx] = entry;
  else {
    if (currentEntry) currentEntry.scrollTop = $('#main').scrollTop;
    nav.stack.splice(nav.idx + 1, nav.stack.length, entry);
    nav.idx++;
  }
  showRoute(entry);
}
function showRoute({ route, scrollTop }) {
  currentRoute = route;
  $('#btnBack').disabled = nav.idx <= 0;
  $('#btnFwd').disabled = nav.idx >= nav.stack.length - 1;
  setActiveNav(route);
  render(route, scrollTop);
}
function stepHistory(offset) {
  const entry = nav.stack[nav.idx + offset];
  if (!entry) return;
  nav.stack[nav.idx].scrollTop = $('#main').scrollTop;
  nav.idx += offset;
  showRoute(entry);
}
const back = () => stepHistory(-1);
const fwd = () => stepHistory(1);

async function render(route, scrollTop = $('#main').scrollTop) {
  const token = ++navToken;
  heroBuildId++;
  clearInterval(episodeCountdownTimer); episodeCountdownTimer = null;
  const view = $('#view'), main = $('#main');
  stopHomeRails();
  mediaCatalogObserver?.disconnect();
  mediaCatalogObserver = null;
  stopHero();
  stopDetailTrailer();
  if (typeof tvStop === 'function' && !tvPreservePip()) tvStop();   // отдельное окно канала продолжает работать при навигации
  railResizeObserver.disconnect();
  clearTimeout(homeScrollIdle);
  main.classList.remove('home-scrolling');
  main.scrollTop = 0;
  view.innerHTML = '';
  view.onclick = null;
  view.className = route.name === 'home' ? 'home-view' : '';
  const r = { home: renderHome, section: renderSection, details: renderDetails, premiere: renderPremiere, favs: renderFavs, history: renderHistory, activity: renderActivity, notifications: renderNotifications, settings: renderSettings, platform: renderPlatform, lists: renderLists, list: renderList, person: renderPerson, tv: renderTv, torrents: renderTorrents }[route.name];
  ambient(null);
  const alive = () => token === navToken;
  if (!r) {
    view.innerHTML = '<div class="empty"><h3>Раздел недоступен</h3><button class="btn ghost" type="button">На главную</button></div>';
    $('button', view).onclick = () => go({ name: 'home' }, { replace: true });
    return;
  }
  try {
    const rendering = r(view, route, alive);
    if (scrollTop > 0) main.scrollTop = scrollTop;
    const restored = scrollTop > 0 ? main.scrollTop : 0;
    await rendering;
    // Some routes get their height once the initial data is in. Respect any
    // scroll the user has made since the page first appeared.
    if (alive() && scrollTop > restored && main.scrollTop === restored) main.scrollTop = scrollTop;
  } catch (error) {
    if (!alive()) return;
    console.error('Ошибка экрана Luma', route.name, error);
    view.onclick = null;
    view.innerHTML = '<div class="empty"><h3>Не удалось открыть экран</h3><button class="btn ghost" type="button">Повторить</button></div>';
    $('button', view).onclick = () => render(route, scrollTop);
  }
}

/* ================= сайдбар ================= */
function buildNav() {
  const mk = (key, title, icon, extra = '') => `<button type="button" class="nav" data-nav="${key}" aria-label="${esc(title)}">${ico(icon)}<span class="nav-label" aria-hidden="true">${esc(title)}${extra}</span></button>`;
  $('#navMain').innerHTML =
    mk('home', 'Главное', 'home') +
    Object.entries(SECTIONS).filter(([k]) => k !== 'home').map(([k, s]) => mk(k, s.title, s.icon)).join('') +
    mk('tv', 'Телевизор', 'live') +
    mk('lists', 'Подборки', 'list') +
    mk('search', 'Поиск', 'search');
  $('#navLib').innerHTML = mk('favs', 'Избранное', 'heart', '<b class="count" id="favCount"></b>') + mk('history', 'История', 'clock') + mk('settings', 'Настройки', 'gear');
  $$('.nav').forEach((b) => b.onclick = () => {
    const k = b.dataset.nav;
    if (k === 'search') openPalette();
    else if (k === 'home') go({ name: 'home' });
    else if (k === 'favs' || k === 'history' || k === 'settings' || k === 'lists' || k === 'tv') go({ name: k });
    else go({ name: 'section', key: k });
  });
  updateBadges();
}
function updateBadges() {
  const count = $('#favCount');
  if (!count) return;
  count.textContent = state.favs.length || '';
  count.closest('.nav').setAttribute('aria-label', state.favs.length ? `Избранное: ${state.favs.length}` : 'Избранное');
}
function activityEntries() {
  const entries = [
    ...state.history.filter(h => h.ts).map(h => ({time:new Date(h.ts).getTime(),title:h.name,poster:h.poster,label:h.season && h.episode ? `Открыта серия ${h.aoSlug ? h.episode : h.season+'×'+h.episode}` : 'Открыт для просмотра',id:h.aoSlug ? `ao:${h.aoSlug}` : h.routeId || h.id})),
    ...state.favs.filter(f => f.at).map(f => ({time:new Date(f.at).getTime(),title:f.name,poster:f.poster,label:'Добавлено в избранное',id:f.aoSlug ? `ao:${f.aoSlug}` : f.routeId || f.id}))
  ];
  return entries.filter(x=>Number.isFinite(x.time) && x.title && x.id != null).sort((a,b)=>b.time-a.time);
}
function libraryHeader(title, action = '') {
  return `<header class="utility-header library-intro"><h1>${esc(title)}</h1>${action}</header>`;
}
const UTILITY_ICONS = {
  refresh: '<path d="M20 7v5h-5M20 12a8 8 0 1 0-2.3 5.7"/>',
  check: '<path d="m5 12 4 4 10-10"/>',
  external: '<path d="M13 5h6v6m0-6-8 8m5 0v5H6V8h5"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v6m4-6v6"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/>',
  download: '<path d="M12 4v11m-4-4 4 4 4-4M5 17v3h14v-3"/>',
  upload: '<path d="M12 15V4m-4 4 4-4 4 4M5 17v3h14v-3"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 8-3 8h18s-3-1-3-8M10 20h4"/>'
};
function utilityIcon(name) {
  return `<svg class="utility-icon" viewBox="0 0 24 24" aria-hidden="true">${UTILITY_ICONS[name] || ICONS[name]}</svg>`;
}
function libraryEmpty(title, message, icon, action = '<button class="btn ghost" type="button" data-library-catalog>Открыть каталог</button>') {
  return `<div class="library-empty"><span class="library-empty-icon">${utilityIcon(icon)}</span><div><h2>${esc(title)}</h2><p>${esc(message)}</p></div>${action}</div>`;
}
function wireLibraryCatalog(view) { view.querySelector('[data-library-catalog]')?.addEventListener('click',()=>go({name:'section',key:'films'})); }
function wireLibraryCards(container, removeLabel) {
  wireCards(container);
  for (const button of $$('[data-del]', container)) {
    const title = $('.t', button.closest('.card'))?.textContent.trim();
    button.title = removeLabel;
    button.setAttribute('aria-label', title ? `${removeLabel}: ${title}` : removeLabel);
    button.innerHTML = utilityIcon('trash');
  }
}
function renderActivity(view) {
  const entries=activityEntries(), groups=new Map();
  for(const item of entries){const date=new Date(item.time),key=[date.getFullYear(),date.getMonth(),date.getDate()].join('-');if(!groups.has(key))groups.set(key,{date,items:[]});groups.get(key).items.push(item);}
  const today=new Date(),start=new Date(today.getFullYear(),today.getMonth(),today.getDate()),yesterday=new Date(today.getFullYear(),today.getMonth(),today.getDate()-1);
  const dateLabel=date=>{const day=new Date(date.getFullYear(),date.getMonth(),date.getDate()).getTime();return day===start.getTime()?'Сегодня':day===yesterday.getTime()?'Вчера':date.toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:date.getFullYear()===today.getFullYear()?undefined:'numeric'});};
  const card=x=>`<button class="activity-card" data-activity-entry="${esc(x.id)}"><span class="activity-art"><span class="activity-art-fallback">${utilityIcon('film')}</span>${x.poster?`<img loading="lazy" src="${esc(x.poster)}" alt="" onerror="this.remove()">`:''}</span><span class="activity-card-main"><b class="activity-card-title">${esc(x.title)}</b><span class="activity-card-label">${esc(x.label)}</span></span><span class="activity-card-side"><time datetime="${new Date(x.time).toISOString()}">${esc(new Date(x.time).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'}))}</time>${utilityIcon('chev')}</span></button>`;
  view.innerHTML=`${libraryHeader('Недавняя активность')}${entries.length?`<div class="activity-groups">${[...groups.values()].map(group=>`<section class="activity-group"><div class="activity-group-heading"><h2>${esc(dateLabel(group.date))}</h2><span>${group.items.length}</span></div><div class="activity-cards">${group.items.map(card).join('')}</div></section>`).join('')}</div>`:libraryEmpty('Нет недавних действий','Здесь появятся фильмы и сериалы, которые вы открывали или сохраняли.','clock')}`;
  wireLibraryCatalog(view);
  view.onclick=e=>{const item=e.target.closest('[data-activity-entry]');if(item){const id=item.dataset.activityEntry,entry=state.history.find(h=>String(h.routeId||h.id)===id)||state.favs.find(f=>String(f.routeId||f.id)===id);if(!playDirectSourceCard(entry))go({name:'details',id:idOf(id)});}};
}

let notifications = [], notificationSnapshot = {}, notificationsChecking = false, markingNotifications = false;
function loadStoredNotifications(items) {
  if (Array.isArray(items)) notifications = items.filter(notice => notice?.id && !notice.sportReminder);
  else notifications = [];
  updateNotificationBadge();
}
function updateNotificationBadge() {
  const count = notifications.filter((n) => !n.read).length;
  const badge = $('#notificationsCount');
  if (badge) { badge.textContent = count > 99 ? '99+' : String(count); badge.classList.toggle('hidden', !count); }
}
function addNotification(notice) {
  if (!notifications.some(item => item.id === notice.id)) notifications.unshift(notice);
}
async function markNotificationsRead(ids) {
  const marked = notifications.filter(notice => ids.has(notice.id) && !notice.read).map(notice => ({ ...notice, read: true }));
  if (!marked.length) return;
  const saved = await window.lift.setStore('lumaNotifications', marked).catch(() => null);
  if (!saved?.ok) { toast('Не удалось сохранить отметки о прочтении'); return; }
  for (const notice of notifications) if (ids.has(notice.id)) notice.read = true;
  updateNotificationBadge();
}
function recordNotificationEpisodes(key, episodes) {
  const previous = notificationSnapshot[key];
  const known = new Set(Array.isArray(previous) ? previous : []);
  const added = [...new Set(episodes)].filter(episode => !known.has(episode));
  notificationSnapshot[key] = [...known, ...added];
  return Array.isArray(previous) ? added : [];
}
function localReleaseDay(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ''))) return null;
  const [y,m,d]=value.split('-').map(Number), date=new Date(y,m-1,d);
  return date.getFullYear()===y && date.getMonth()===m-1 && date.getDate()===d ? date.getTime() : null;
}
function trackPremiere(movie) {
  const id=Number(movie?.id), day=localReleaseDay(movie?.date), today=new Date();today.setHours(0,0,0,0);
  if(!Number.isSafeInteger(id)||id<=0||!movie?.title||day===null||day<today.getTime())return false;
  if(state.trackedPremieres.some(x=>Number(x.id)===id))return true;
  if(state.trackedPremieres.length>=100){toast('Можно отслеживать до 100 премьер');return false;}
  state.trackedPremieres.unshift({id,title:String(movie.title),origin:String(movie.origin||''),date:movie.date,poster:String(movie.poster||''),overview:String(movie.overview||'')});
  notificationSnapshot[`premiere:tmdb:${id}`]={date:movie.date,checkedAt:Date.now()};
  persist('trackedPremieres');window.lift.setStore('animeNotificationSnapshot',notificationSnapshot);
  return true;
}
async function checkEpisodeNotifications(force = false) {
  if (notificationsChecking) return;
  notificationsChecking = true;
  if (currentRoute?.name === 'notifications') renderNotifications($('#view'));
  try {
  const titles = new Map();
  for (const it of [...state.favs, ...state.history]) {
    const slug = it.aoSlug || (String(it.id).startsWith('ao:') ? String(it.id).slice(3) : '');
    if (slug && !titles.has(slug)) titles.set(slug, it);
  }
  // Ограничиваем одновременные запросы и не считаем первый снимок новой серией.
  for (const [slug, item] of titles) {
    const ao = await window.lift.aoInfo(slug, true).catch(() => null);
    if (!ao || !Array.isArray(ao.episodes)) continue;
    const airKey = `air:${slug}`, previousAir = notificationSnapshot[airKey];
    const reportedAir = Date.parse(ao.nextEpisodeAt || ''), previousTime = Date.parse(previousAir || ''), now = Date.now();
    // If the source has moved the episode to a later date, the old date is no
    // longer evidence that an episode aired. Keep the updated date instead.
    const postponed = Number.isFinite(reportedAir) && reportedAir > now && reportedAir > previousTime;
    if (typeof previousAir === 'string' && Number.isFinite(previousTime) && previousTime <= now && !postponed) {
      addNotification({ id: `${airKey}:${previousAir}`, slug, title: ao.title || item.name, poster: ao.poster || item.poster, text: 'Наступила дата эфира следующей серии. Появление озвучки может занять время.', at: Date.now(), read: false });
    }
    notificationSnapshot[airKey] = ao.nextEpisodeAt && Date.parse(ao.nextEpisodeAt) > Date.now() ? ao.nextEpisodeAt : (previousAir && Date.parse(previousAir) > Date.now() ? previousAir : '');
    const episodes = [...new Set(ao.episodes.map(Number).filter(Number.isFinite))].sort((a, b) => a - b);
    const added = recordNotificationEpisodes(slug, episodes);
    if (added.length) addNotification({ id: `episodes:ao:${slug}:${added.map(String).sort().join(',')}`, slug, title: ao.title || item.name, poster: ao.poster || item.poster, text: `На AnimeOn появились серии: ${added.join(', ')}`, at: Date.now(), read: false });

  }
  const series = new Map();
  for (const item of [...state.favs, ...state.history]) {
    const id = item.routeId || item.id;
    if (![3, 4, 5].includes(Number(item.type)) || !Number.isFinite(Number(id)) || Number(id) <= 0) continue;
    if (!series.has(String(id))) series.set(String(id), item);
  }
  for (const [id, item] of series) {
    const data = await api('/info/' + Number(id), 0).catch(() => null);
    if (!data?.episodes || typeof data.episodes !== 'object' || Array.isArray(data.episodes)) continue;
    const episodes = Object.entries(data.episodes).flatMap(([season, list]) => Array.isArray(list) ? list.map((episode) => `${season}:${episode}`) : []);
    const added = recordNotificationEpisodes(`luma:${id}`, episodes);
    if (added.length) addNotification({ id: `episodes:luma:${id}:${[...added].sort().join(',')}`, routeId: Number(id), title: data.name || item.name, poster: data.poster || item.poster, text: `Новые серии: ${added.map((s) => s.replace(':', '×')).join(', ')}`, at: Date.now(), read: false });
  }
  // TMDB provides calendar dates rather than a release time. Check only when
  // the application is open and do not invent an exact hour or availability.
  const scheduled = new Map();
  for (const item of [...state.favs, ...state.history]) {
    const id=item.routeId || item.id, type=Number(item.type);
    if (![1,2,3,4,5].includes(type) || !Number.isInteger(Number(id)) || Number(id)<=0 || !item.name) continue;
    if (!scheduled.has(String(id))) scheduled.set(String(id), item);
  }
  const queue=[...scheduled], today=new Date();today.setHours(0,0,0,0);
  let cursor=0;
  await Promise.all(Array.from({length:Math.min(3,queue.length)},async()=>{
    while(cursor<queue.length){
      const [id,item]=queue[cursor++], key=`schedule:luma:${id}`;
      const cached=notificationSnapshot[key], cachedDay=localReleaseDay(cached?.date);
      if(!force && cached?.checkedAt && Date.now()-cached.checkedAt<6*3600e3 && (cached.none || (cachedDay!==null && cachedDay>today.getTime())))continue;
      const announce = previous => {
        const ep=previous.kind==='tv' ? ` ${previous.season}×${previous.episode}` : '';
        const text=previous.kind==='tv' ? `Наступил запланированный день эфира серии${ep} по TMDB. Время и наличие озвучки могут отличаться.` : 'Наступила дата премьеры по TMDB. Доступность для просмотра может отличаться.';
        const noticeId=`${key}:${previous.date}:${previous.season ?? ''}:${previous.episode ?? ''}`;
        addNotification({id:noticeId,routeId:Number(id),title:item.name,poster:item.poster,text,at:Date.now(),read:false});
      };
      const next=await window.lift.tmdbSchedule({name:item.name,origin_name:item.origin_name,year:item.year,type:Number(item.type),fresh:!!force}).catch(()=>({error:'NETWORK'}));
      if (next?.error) continue;
      if (!next || next.none) {
        // Once a series has aired, TMDB may stop reporting a next episode.
        // A failed/ambiguous match must not be treated as that confirmation.
        if(next?.reason==='not_scheduled' && cachedDay!==null && cachedDay<=today.getTime())announce(cached);
        if(next?.reason==='not_scheduled' || !cached)notificationSnapshot[key]={none:true,checkedAt:Date.now()};
        continue;
      }
      const time=localReleaseDay(next.date);
      if(time===null || !['tv','movie'].includes(next.kind))continue;
      const previous=notificationSnapshot[key], prevTime=localReleaseDay(previous?.date);
      const sameEvent=previous?.kind===next.kind && (next.kind==='movie' || (String(previous.season)===String(next.season) && String(previous.episode)===String(next.episode)));
      const moved=sameEvent && time>prevTime;
      if(prevTime!==null && prevTime<=today.getTime() && !moved)announce(previous);
      notificationSnapshot[key]=time>=today.getTime() ? {kind:next.kind,date:next.date,season:next.season,episode:next.episode,checkedAt:Date.now()} : {none:true,checkedAt:Date.now()};
    }
  }));
  let premieresChanged=false;
  const premiereQueue=state.trackedPremieres.slice();let premiereCursor=0;
  await Promise.all(Array.from({length:Math.min(3,premiereQueue.length)},async()=>{
    while(premiereCursor<premiereQueue.length){
      const item=premiereQueue[premiereCursor++], key=`premiere:tmdb:${item.id}`, previous=notificationSnapshot[key];
      const previousDay=localReleaseDay(previous?.date), nowDay=today.getTime();
      if(!force && previous?.checkedAt && Date.now()-previous.checkedAt<6*3600e3 && previousDay!==null && previousDay>nowDay)continue;
      const next=await window.lift.tmdbPremiere(item.id,!!force).catch(()=>null);
      if(!state.trackedPremieres.some(x=>Number(x.id)===Number(item.id)))continue;
      const nextDay=localReleaseDay(next?.date);
      if(!next || next.error || nextDay===null)continue;
      if(previousDay!==null && previousDay<=nowDay && nextDay<=previousDay){
        const noticeId=`${key}:${previous.date}`;
        addNotification({id:noticeId,premiereId:Number(item.id),title:item.title,poster:item.poster ? TMG(item.poster,'w342') : '',text:'Наступила дата премьеры по TMDB. Доступность для просмотра может отличаться.',at:Date.now(),read:false});
      }
      notificationSnapshot[key]={date:next.date,checkedAt:Date.now()};
      if(item.date!==next.date){item.date=next.date;premieresChanged=true;}
    }
  }));
  notifications = notifications.slice(0, 200);
  const [, saved] = await Promise.all([window.lift.setStore('animeNotificationSnapshot', notificationSnapshot), window.lift.setStore('lumaNotifications', notifications), ...(premieresChanged ? [persist('trackedPremieres')] : [])]);
  if (saved?.ok && Array.isArray(saved.notifications)) loadStoredNotifications(saved.notifications);
  else updateNotificationBadge();
  } finally {
    notificationsChecking = false;
    if (currentRoute?.name === 'notifications') renderNotifications($('#view'));
  }
}
function renderNotifications(view) {
  const upcoming = new Map();
  for (const item of [...state.favs, ...state.history]) {
    const slug = item.aoSlug || (String(item.id).startsWith('ao:') ? String(item.id).slice(3) : '');
    const at = slug && Date.parse(notificationSnapshot[`air:${slug}`] || '');
    if (slug && Number.isFinite(at) && at > Date.now() && !upcoming.has(`ao:${slug}`)) upcoming.set(`ao:${slug}`, { slug, at, title:item.name, poster:item.poster, source:'AnimeOn' });
    const id=item.routeId || item.id, schedule=notificationSnapshot[`schedule:luma:${id}`], day=localReleaseDay(schedule?.date);
    const today=new Date();today.setHours(0,0,0,0);
    if(Number.isInteger(Number(id)) && Number(id)>0 && day!==null && day>=today.getTime() && !upcoming.has(`luma:${id}`)){
      upcoming.set(`luma:${id}`,{routeId:Number(id),at:day,title:item.name,poster:item.poster,source:'TMDB',dateOnly:true,kind:schedule.kind,season:schedule.season,episode:schedule.episode});
    }
  }
  const today=new Date();today.setHours(0,0,0,0);
  for(const item of state.trackedPremieres){
    const day=localReleaseDay(item.date);
    if(day!==null && day>=today.getTime())upcoming.set(`premiere:${item.id}`,{premiereId:Number(item.id),at:day,title:item.title,poster:item.poster ? TMG(item.poster,'w342') : '',source:'TMDB',dateOnly:true,kind:'movie'});
  }
  const airings = [...upcoming.values()].sort((a, b) => a.at - b.at);
  const pastPremieres=state.trackedPremieres.filter(item=>{const day=localReleaseDay(item.date);return day===null||day<today.getTime();});
  const tvReminders=tvActiveReminders();
  const unread=notifications.filter(n=>!n.read).length;
  const dateLabel = n => new Date(n.at).toLocaleString('ru-RU',n.dateOnly ? {day:'numeric',month:'long'} : {day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'});
  const image = (url,title) => url ? `<img src="${esc(url)}" alt="" loading="lazy">` : `<span class="nc-poster-placeholder">${esc(String(title||'?').slice(0,1))}</span>`;
  view.innerHTML = `<div class="nc-page">
    <header class="nc-header utility-header"><h1>Уведомления</h1><div class="nc-header-actions">${unread ? `<button class="btn ghost" id="noticeReadAll" ${markingNotifications ? 'disabled' : ''}>${utilityIcon('check')}Прочитать все</button>` : ''}<button class="btn ghost nc-refresh" id="noticeRefresh" ${notificationsChecking?'disabled':''}>${utilityIcon('refresh')}${notificationsChecking?'Проверяем…':'Обновить'}</button></div></header>
    <div class="nc-layout"><main class="nc-main">
      <section class="nc-section"><div class="nc-section-head"><h2>Скоро выйдут</h2>${airings.length ? `<span class="nc-count">${airings.length}</span>` : ''}</div>
      ${airings.length ? `<div class="nc-airings">${airings.map(n=>`<button class="nc-airing" ${n.slug?`data-upcoming="${esc(n.slug)}"`:n.premiereId?`data-premiere="${n.premiereId}"`:`data-upcoming-route="${n.routeId}"`}><span class="nc-poster">${image(n.poster,n.title)}</span><span class="nc-airing-content"><span class="nc-date">${esc(dateLabel(n))}</span><b>${esc(n.title)}</b><small>${n.dateOnly ? (n.kind==='movie'?'Премьера':`${esc(n.season)} сезон · ${esc(n.episode)} серия`) : 'Следующая серия'}</small><span class="nc-source">${esc(n.source)}</span></span><span class="nc-arrow">${utilityIcon('chev')}</span></button>`).join('')}</div><p class="nc-footnote">Дата эфира может отличаться от появления озвучки.</p>` : '<div class="nc-empty-small"><b>Нет ближайших дат</b><span>Добавьте сериал в избранное или отметьте премьеру.</span></div>'}</section>
      ${tvReminders.length?`<section class="nc-section"><div class="nc-section-head"><h2>Напоминания о передачах</h2></div><div class="nc-feed">${tvReminders.map((item,i)=>`<button class="nc-event" data-tv-reminder-remove="${i}" aria-label="Отменить напоминание: ${esc(item.title)}"><span class="nc-event-poster">${image('',item.channelName)}</span><span class="nc-event-content"><b>${esc(item.title)}</b><span>${esc(item.channelName)} · ${esc(new Date(item.startsAt).toLocaleString('ru-RU',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}))}</span><small>Отменить напоминание</small></span></button>`).join('')}</div></section>`:''}
      <section class="nc-section"><div class="nc-section-head"><h2>Лента</h2>${unread?`<span class="nc-unread">${unread} ${plural(unread, 'новое', 'новых', 'новых')}</span>`:''}</div>
      ${notifications.length ? `<div class="nc-feed">${notifications.map(n=>`<button class="nc-event ${n.read?'':'is-new'}" data-notice="${esc(n.id)}"><span class="nc-event-poster">${image(n.poster,n.title)}</span><span class="nc-event-content"><b>${esc(n.title)}</b><span>${esc(n.text)}</span><small>${esc(new Date(n.at).toLocaleString('ru-RU',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}))}</small></span>${n.read?'':'<i class="nc-dot" aria-label="Новое"></i>'}</button>`).join('')}</div>` : `<div class="nc-empty-small nc-empty-feed">${utilityIcon('bell')}<div><b>Нет уведомлений</b><span>Здесь появятся новости о сериях и премьерах.</span></div></div>`}</section>
      ${pastPremieres.length ? `<section class="nc-section"><div class="nc-section-head"><h2>Отслеживаемые премьеры</h2></div><div class="nc-feed">${pastPremieres.map(item=>`<button class="nc-event" data-premiere="${Number(item.id)}"><span class="nc-event-poster">${image(item.poster?TMG(item.poster,'w342'):'',item.title)}</span><span class="nc-event-content"><b>${esc(item.title)}</b><small>Дата премьеры: ${esc(item.date||'неизвестна')} · TMDB</small></span></button>`).join('')}</div></section>` : ''}
    </main><aside class="nc-aside"><div class="nc-aside-card"><h2>Отследить премьеру</h2><p>Выберите фильм, чтобы получить уведомление о дате выхода.</p><details class="premiere-search"><summary>Найти фильм ${utilityIcon('chev')}</summary><div class="nc-search-body"><div class="key-row"><input id="premiereQuery" placeholder="Название фильма" aria-label="Название фильма"><button class="btn primary" id="premiereFind">${utilityIcon('search')}Найти</button></div><div id="premiereResults"></div></div></details></div><p class="nc-footnote">Luma проверяет даты при запуске и по кнопке «Обновить».</p></aside></div></div>`;
  $('#noticeRefresh', view).onclick = () => checkEpisodeNotifications(true).catch(() => toast('Не удалось выполнить проверку'));
  let premiereResults=[], searchGeneration=0;
  const searchPremieres=async()=>{
    const input=$('#premiereQuery',view),out=$('#premiereResults',view),button=$('#premiereFind',view),query=input.value.trim();
    const generation=++searchGeneration;
    if(query.length<2){button.disabled=false;out.innerHTML='<p class="hint">Введите хотя бы две буквы.</p>';return;}
    button.disabled=true;out.innerHTML='<div class="more"><div class="spin"></div></div>';
    const result=await window.lift.tmdbPremiereSearch(query).catch(()=>({error:'NETWORK'}));
    if(!out.isConnected||generation!==searchGeneration)return;
    button.disabled=false;premiereResults=result.items || [];
    out.innerHTML=result.error ? '<p class="hint bad">Не удалось загрузить фильмы TMDB. Попробуйте позже.</p>' : premiereResults.length ? `<div class="premiere-results">${premiereResults.map((m,i)=>`<div class="premiere-result"><span><b>${esc(m.title)}</b><small>${esc(m.date.split('-').reverse().join('.'))} · TMDB</small></span><button class="btn ghost" data-track-premiere="${i}" ${state.trackedPremieres.some(x=>Number(x.id)===Number(m.id)) ? 'disabled' : ''}>${state.trackedPremieres.some(x=>Number(x.id)===Number(m.id)) ? 'Отслеживается' : 'Отслеживать'}</button></div>`).join('')}</div>` : '<p class="hint">Будущих премьер по этому названию не найдено.</p>';
  };
  $('#premiereFind',view).onclick=searchPremieres;
  $('#premiereQuery',view).onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();searchPremieres();}};
  const readAll = $('#noticeReadAll', view);
  if (readAll) readAll.onclick = async () => {
    if (markingNotifications) return;
    const token = navToken;
    markingNotifications = true;
    readAll.disabled = true;
    try {
      await markNotificationsRead(new Set(notifications.filter(notice => !notice.read).map(notice => notice.id)));
    } finally {
      markingNotifications = false;
      if (token === navToken) renderNotifications(view);
    }
  };
  view.onclick = (e) => {
    const track=e.target.closest('[data-track-premiere]');
    if(track){const movie=premiereResults[Number(track.dataset.trackPremiere)];if(trackPremiere(movie)){toast('Премьера добавлена');renderNotifications(view);}return;}
    const premiereButton=e.target.closest('[data-premiere]');
    if(premiereButton){go({name:'premiere',id:Number(premiereButton.dataset.premiere)});return;}
    const upcomingButton = e.target.closest('[data-upcoming]');
    if (upcomingButton) { go({ name:'details', id:`ao:${upcomingButton.dataset.upcoming}` }); return; }
    const upcomingRoute = e.target.closest('[data-upcoming-route]');
    if (upcomingRoute) { go({name:'details',id:Number(upcomingRoute.dataset.upcomingRoute)}); return; }
    const tvReminderRemove=e.target.closest('[data-tv-reminder-remove]');if(tvReminderRemove){const item=tvReminders[Number(tvReminderRemove.dataset.tvReminderRemove)];if(item){tvRemoveReminder(item);renderNotifications(view);}return;}
    const button = e.target.closest('[data-notice]'); if (!button) return;
    const notice = notifications.find(item => item.id === button.dataset.notice); if (!notice) return;
    void markNotificationsRead(new Set([notice.id]));
    if(notice.tvReminder)go({name:'tv',scope:notice.tvReminder.scope||'all',ch:notice.tvReminder.channelId});
    else if(notice.premiereId)go({name:'premiere',id:Number(notice.premiereId)});
    else go({ name: 'details', id: notice.routeId || `ao:${notice.slug}` });
  };
}
async function renderPremiere(view,route,alive) {
  const id=Number(route.id), saved=()=>state.trackedPremieres.find(x=>Number(x.id)===id);
  view.innerHTML='<div class="empty"><div class="spin"></div></div>';
  const response=await window.lift.tmdbPremiere(id).catch(()=>null);
  if(!alive())return;
  const item=response&&!response.error ? response : saved();
  if(!item){view.innerHTML='<div class="empty"><h3>Не удалось загрузить фильм</h3>Попробуйте позже.</div>';return;}
  const day=localReleaseDay(item.date), today=new Date();today.setHours(0,0,0,0);
  const date=day===null?'Дата неизвестна':new Date(day).toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'});
  view.innerHTML = `<section class="premiere-detail">
    <div class="premiere-detail-poster">${ico('film')}${item.poster ? `<img src="${esc(TMG(item.poster, 'w500'))}" alt="">` : ''}</div>
    <div class="premiere-detail-copy">
      <div class="premiere-date">${ico('calendar')}<span>Премьера</span><strong>${esc(date)}</strong></div>
      <h1>${esc(item.title)}</h1>
      ${item.origin && item.origin !== item.title ? `<p class="premiere-original">${esc(item.origin)}</p>` : ''}
      ${item.overview ? `<p class="premiere-overview">${esc(item.overview)}</p>` : ''}
      <div class="row-btns">
        <button class="btn primary" type="button" id="premiereToggle"></button>
        <button class="btn ghost" type="button" id="premiereLookup">Открыть страницу фильма${ico('chev')}</button>
      </div>
      <p class="premiere-note">Доступность для просмотра может отличаться от даты премьеры.</p>
    </div>
  </section>`;
  const toggle=$('#premiereToggle',view);
  const updateToggle = () => {
    const tracking = Boolean(saved());
    toggle.innerHTML = `${ico(tracking ? 'check' : 'bell')}${tracking ? 'Не отслеживать' : 'Отслеживать'}`;
    toggle.disabled = !tracking && (day === null || day < today.getTime());
    toggle.classList.toggle('ghost', tracking);
    toggle.classList.toggle('primary', !tracking);
  };
  updateToggle();
  toggle.onclick=()=>{
    if(saved()){
      state.trackedPremieres=state.trackedPremieres.filter(x=>Number(x.id)!==id);
      delete notificationSnapshot[`premiere:tmdb:${id}`];
      persist('trackedPremieres');window.lift.setStore('animeNotificationSnapshot',notificationSnapshot);
      toast('Отслеживание отключено');
    }else if(trackPremiere(item))toast('Премьера добавлена');
    updateToggle();
  };
  $('#premiereLookup',view).onclick=()=>go({ name:'details', id:`tmdb:${id}`, movie:item, lookupLuma:true });
}
$('#notificationsButton').onclick = () => go({ name: 'notifications' });
function setActiveNav(route) {
  const key = route.name === 'section' ? route.key : route.name === 'details' ? route.from || '' : route.name === 'list' ? 'lists' : route.name;
  for (const button of $$('.nav')) {
    const active = button.dataset.nav === key;
    button.classList.toggle('active', active);
    if (active) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  }
}

/* ================= главная ================= */
let heroTimer = null, heroObserver = null, heroHls = null, heroVideo = null, heroVisibilityCleanup = null;
function stopHeroVideo() { if(heroHls){heroHls.destroy();heroHls=null;} if(heroVideo){heroVideo.pause();heroVideo.removeAttribute('src');heroVideo.remove();heroVideo=null;} }
function stopHero() { clearTimeout(heroTimer); heroTimer = null; heroObserver?.disconnect(); heroObserver = null; heroVisibilityCleanup?.(); heroVisibilityCleanup=null; stopHeroVideo(); }

// Подборки оригиналов используют списки платформ и данные TMDB.
const STREAM_PLATFORMS = [
  {id:8,name:'Netflix',brand:'NETFLIX',region:'US'}, {id:9,name:'Prime Video',brand:'prime video',region:'US'},
  {id:337,name:'Disney+',brand:'Disney+',region:'US'}, {id:1899,name:'HBO Max',brand:'HBO max',region:'US'},
  {id:15,name:'Hulu',brand:'hulu',region:'US'}, {id:531,name:'Paramount+',brand:'Paramount+',region:'US'},
  {id:350,name:'Apple TV+',brand:'tv+',region:'US'}, {id:283,name:'Crunchyroll',brand:'Crunchyroll',region:'US'},
  {id:117,name:'Кинопоиск',brand:'Кинопоиск',region:'RU'}, {id:115,name:'Okko',brand:'okko',region:'RU'}, {id:570,name:'PREMIER',brand:'PREMIER',region:'RU'}
];
const PLATFORM_LOGOS = {8:'netflix.svg',9:'primevideo.svg',337:'disneyplus.svg',15:'hulu.svg',1899:'hbo.svg',531:'paramountplus.svg',350:'appletv.svg',283:'crunchyroll.svg',117:'kinopoisk.svg',115:'okko.svg',570:'premier.png'};
const PLATFORM_ORIGINALS={8:{tv:213,movie:178464},9:{tv:1024,movie:210099},337:{tv:2739,movie:2},1899:{tv:49,movie:3268},15:{tv:453},531:{tv:4330},350:{tv:2552,movie:194232},283:{tv:1112,movie:198847},117:{tv:293648,movie:293648},115:{tv:175169,movie:175169},570:{tv:2859}};
async function platformRequest(p, kind='movie', extra={}) {
  const searchTitles = async title => {
    const result = await window.lift.tmdbMediaSearch(title, { section: kind });
    if (result.error) throw new Error(result.error);
    return (result.items || []).map(tmdbMediaCard);
  };
  const curated = await window.LumaOriginals.query(p.id, kind, extra, { search: searchTitles, info });
  if (curated) {
    if (curated.error) return curated;
    const items = curated.items.filter(entry => entry.item.poster || entry.poster);
    if (extra.sort_by === 'vote_average.desc') items.sort((a, b) => rating(b.item) - rating(a.item));
    return { ...curated, items };
  }
  const original = PLATFORM_ORIGINALS[p.id]?.[kind];
  if (!original) return { items: [], unsupported: true };
  const page = Number(extra.page) || 1;
  const filter = kind === 'tv' && ![117, 115].includes(p.id) ? { network: original } : { company: original };
  const sort = ({ 'vote_average.desc': 'rating', 'primary_release_date.desc': 'new', 'first_air_date.desc': 'new' })[extra.sort_by] || 'popular';
  const result = await window.lift.tmdbMediaSearch('', {
    section: kind, page, sort, requireArtwork: true, ...filter,
    genreId: Number(extra.with_genres) || undefined,
    year: Number(extra.primary_release_year || extra.first_air_date_year) || undefined
  });
  if (result.error) return result;
  return { items: (result.items || []).map(media => ({ item: tmdbMediaCard(media) })), hasMore: page < result.totalPages };
}
function platformStrip() {
  return `<section class="platform-strip" aria-label="Подборки платформ"><button type="button" class="platform-arrow platform-prev" aria-label="Прокрутить платформы влево" aria-controls="platformTrack">${ico('chevl')}</button><div class="platform-track" id="platformTrack">${STREAM_PLATFORMS.map(p=>`<button type="button" data-platform="${p.id}" aria-label="Подборка ${esc(p.name)}">${PLATFORM_LOGOS[p.id] ? `<img src="assets/platforms/${PLATFORM_LOGOS[p.id]}" alt="">` : `<span>${esc(p.brand)}</span>`}</button>`).join('')}</div><button type="button" class="platform-arrow platform-next" aria-label="Прокрутить платформы вправо" aria-controls="platformTrack">${ico('chev')}</button></section>`;
}
function wirePlatformStrip(root) {
  root.querySelectorAll('[data-platform]').forEach(b=>b.onclick=()=>go({name:'platform',id:Number(b.dataset.platform)}));
  const track=root.querySelector('.platform-track'), prev=root.querySelector('.platform-prev'), next=root.querySelector('.platform-next');
  const update=()=>{prev.disabled=track.scrollLeft<=1;next.disabled=track.scrollLeft+track.clientWidth>=track.scrollWidth-1;};
  const scroll = direction => track.scrollBy({ left: direction * Math.max(176, track.clientWidth * .75),
    behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  prev.onclick=()=>scroll(-1);next.onclick=()=>scroll(1);
  track.addEventListener('scroll',update,{passive:true});new ResizeObserver(update).observe(track);update();
}
const platformCatalogHistory = new Map();
const platformMovieGenres = [['', 'Все жанры'], ['28', 'Боевик'], ['35', 'Комедия'], ['18', 'Драма'],
  ['27', 'Ужасы'], ['10749', 'Мелодрама'], ['16', 'Мультфильмы']];
const platformGenres = {
  all: platformMovieGenres,
  movie: platformMovieGenres,
  tv: [['', 'Все жанры'], ['10759', 'Боевик и приключения'], ['35', 'Комедия'], ['18', 'Драма'], ['10765', 'Фантастика и фэнтези'], ['9648', 'Детектив'], ['16', 'Мультсериалы']]
};
async function renderPlatform(view, route, alive) {
  view.classList.add('catalog-view');
  const p=STREAM_PLATFORMS.find(x=>x.id===Number(route.id)); if(!p){view.innerHTML='<div class="empty">Подборка не найдена</div>';return;}
  const years = Array.from({ length: 30 }, (_, i) => new Date().getFullYear() - i);
  view.innerHTML = `<div class="platform-page" data-platform-brand="${p.id}">
    <section class="platform-hero">
      <div class="platform-art" aria-hidden="true"></div>
      <h1 class="platform-brand"><img src="assets/platforms/${esc(PLATFORM_LOGOS[p.id])}" alt="${esc(p.name)}"></h1>
    </section>
    <section class="platform-catalog">
      <div class="platform-catalog-head">
        <h2 id="platformTitle">В коллекции</h2>
        <div class="seg platform-types" aria-label="Тип контента">
          <button type="button" data-kind="all">Все</button>
          <button type="button" data-kind="movie">Фильмы</button>
          <button type="button" data-kind="tv">Сериалы</button>
        </div>
      </div>
      <div class="platform-filters">
        <select id="platformGenre" aria-label="Жанр"></select>
        <select id="platformYear" aria-label="Год"><option value="">Все годы</option>${years.map(year => `<option>${year}</option>`).join('')}</select>
        <select id="platformSort" aria-label="Сортировка">
          <option value="popularity.desc">Популярные</option>
          <option value="vote_average.desc">По рейтингу</option>
          <option value="primary_release_date.desc">Новинки</option>
        </select>
      </div>
      <div class="grid" id="platformGrid"></div>
      <div class="more platform-more" id="platformMore" role="status" aria-live="polite"></div>
      <p class="platform-source">Загружаем коллекцию…</p>
    </section>
  </div>`;
  const grid = $('#platformGrid', view), more = $('#platformMore', view), art = $('.platform-art', view);
  const genreSelect = $('#platformGenre', view), yearSelect = $('#platformYear', view), sortSelect = $('#platformSort', view);
  const typeButtons = $$('.platform-types [data-kind]', view);
  const catalogue = platformCatalogHistory.get(route) || {
    kind: 'all', genre: '', year: '', sort: 'popularity.desc', items: new Map(), loaded: false
  };
  platformCatalogHistory.delete(route);
  platformCatalogHistory.set(route, catalogue);
  if (platformCatalogHistory.size > 4) platformCatalogHistory.delete(platformCatalogHistory.keys().next().value);

  let generation = 0, busy = false;
  const kinds = () => catalogue.kind === 'all' ? ['movie', 'tv'] : [catalogue.kind];
  function paintFilters() {
    for (const button of typeButtons) {
      const active = button.dataset.kind === catalogue.kind;
      button.classList.toggle('on', active);
      button.setAttribute('aria-pressed', String(active));
    }
    genreSelect.innerHTML = platformGenres[catalogue.kind].map(([id, label]) => `<option value="${id}">${label}</option>`).join('');
    genreSelect.value = catalogue.genre;
    yearSelect.value = catalogue.year;
    sortSelect.value = catalogue.sort;
  }
  function append(items) {
    if (!art.childElementCount) art.innerHTML = items.filter(item => item.poster).slice(0, 5)
      .map(item => `<img src="${esc(item.poster)}" alt="" onerror="this.remove()">`).join('');
    const batch = document.createElement('template');
    batch.innerHTML = items.map((item, i) => cardHTML(item, i)).join('');
    wireCards(batch.content);
    grid.append(batch.content);
  }
  const observer = new IntersectionObserver(entries => {
    if (!alive()) { observer.disconnect(); return; }
    if (entries.some(entry => entry.isIntersecting) && !more.hidden && !$('button', more)) load();
  }, { root: $('#main'), rootMargin: '600px 0px' });
  function paintStatus() {
    const done = kinds().every(kind => catalogue.pages[kind].done);
    $('.platform-source', view).textContent = 'Источники · TMDB и открытые каталоги оригиналов';
    more.hidden = catalogue.failed || done;
    more.replaceChildren();
    if (catalogue.failed) {
      const message = catalogue.items.size ? 'Не удалось загрузить часть коллекции' : 'Не удалось загрузить коллекцию';
      grid.insertAdjacentHTML('beforeend', `<div class="empty platform-load-error" style="grid-column:1/-1"><h3>${message}</h3><p>Проверьте соединение и повторите попытку.</p><button type="button" class="btn ghost" data-platform-retry>Повторить</button></div>`);
    } else if (done && !catalogue.items.size) {
      grid.innerHTML = '<div class="empty" style="grid-column:1/-1"><h3>Совпадения не найдены</h3>Попробуйте изменить фильтры.</div>';
    } else if (!done && catalogue.emptyPages >= 3) {
      more.innerHTML = '<button type="button" class="btn ghost" data-platform-continue>Продолжить поиск</button>';
      $('button', more).onclick = () => { catalogue.emptyPages = 0; load(); };
    } else if (!done) {
      observer.observe(more);
    }
  }
  async function load(reset = false) {
    if (!alive() || (busy && !reset)) return;
    const token = ++generation;
    if (reset) {
      catalogue.pages = { movie: { page: 0, done: false }, tv: { page: 0, done: false } };
      catalogue.items.clear();
      catalogue.emptyPages = 0;
      catalogue.loaded = false;
      catalogue.failed = false;
      grid.replaceChildren();
    } else {
      $('.platform-load-error', grid)?.remove();
    }
    observer.unobserve(more);
    busy = true;
    more.hidden = false;
    more.innerHTML = '<div class="spin" role="status" aria-label="Загружаем"></div>';
    const { genre, year, sort } = catalogue;
    const results = await Promise.all(kinds().map(async kind => {
      const entry = catalogue.pages[kind];
      if (entry.done) return { kind, skipped: true };
      const params = { page: String(entry.page + 1), sort_by: kind === 'tv' && sort === 'primary_release_date.desc' ? 'first_air_date.desc' : sort };
      if (genre) params.with_genres = genre;
      if (year) params[kind === 'movie' ? 'primary_release_year' : 'first_air_date_year'] = year;
      if (sort === 'vote_average.desc') params['vote_count.gte'] = '100';
      let result;
      for (let attempt = 0; attempt < 4; attempt++) {
        result = await platformRequest(p, kind, params).catch(() => ({ error: 'NETWORK' }));
        if (result.error || result.items?.length || !result.hasMore || attempt === 3 || !alive() || token !== generation) break;
        params.page = String(Number(params.page) + 1);
      }
      return { kind, ...result, page: Number(params.page) };
    }));
    if (!alive() || token !== generation) return;
    busy = false;
    for (const result of results) {
      if (result.error || result.skipped) continue;
      catalogue.pages[result.kind] = { page: result.page,
        done: Boolean(result.unsupported || result.hasMore === false || (result.hasMore === undefined && result.page >= 20)) };
    }
    const lists = results.map(result => result.items || []);
    const items = [];
    for (let i = 0; i < Math.max(...lists.map(list => list.length)); i++) {
      for (const list of lists) {
        const record = list[i];
        if (!record?.item || catalogue.items.has(String(record.item.id))) continue;
        const item = { ...record.item, alt: record.poster };
        catalogue.items.set(String(item.id), item);
        items.push(item);
      }
    }
    if (items.length) append(items);
    catalogue.loaded = true;
    catalogue.failed = results.some(result => result.error);
    catalogue.emptyPages = items.length ? 0 : catalogue.emptyPages + Number(!catalogue.failed);
    paintStatus();
  }
  for (const button of typeButtons) button.onclick = () => {
    if (catalogue.kind === button.dataset.kind) return;
    catalogue.kind = button.dataset.kind;
    catalogue.genre = '';
    paintFilters();
    load(true);
  };
  for (const field of [genreSelect, yearSelect, sortSelect]) field.onchange = () => {
    catalogue.genre = genreSelect.value;
    catalogue.year = yearSelect.value;
    catalogue.sort = sortSelect.value;
    load(true);
  };
  grid.addEventListener('click', event => { if (event.target.closest('[data-platform-retry]')) load(); });
  paintFilters();
  if (catalogue.loaded) {
    if (catalogue.items.size) append([...catalogue.items.values()]);
    paintStatus();
  } else {
    await load(true);
  }
}

async function renderHome(view, _r, alive) {
  // Keep the height of every row, but create poster cards only near the
  // viewport. Completed rows remain mounted so scrolling back is instant.
  const pendingRails = new Map();
  const railObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting || !alive()) continue;
      const payload = pendingRails.get(entry.target);
      if (!payload) continue;
      pendingRails.delete(entry.target); railObserver.unobserve(entry.target);
      entry.target.dataset.homeRendered = '1';
      fillRail(entry.target.id, payload.items, payload.opts);
    }
  }, { root: $('#main'), rootMargin: '1000px 0px' });
  stopHomeRails = () => { railObserver.disconnect(); pendingRails.clear(); stopHomeRails = () => {}; };
  const homeFillRail = (id, items, opts = {}) => {
    const sec = document.getElementById(id);
    if (!sec) return;
    if (!items.length) { pendingRails.delete(sec); railObserver.unobserve(sec); sec.remove(); return; }
    if (sec.dataset.homeRendered) { fillRail(id, items, opts); return; }
    pendingRails.set(sec, { items, opts });
    railObserver.observe(sec);
  };
  // History, franchise suggestions and upcoming episodes often refer to the
  // same titles. Share their in-flight requests for this render only.
  const animeInfoRequests = new Map();
  const homeAnimeInfo = slug => {
    if (!animeInfoRequests.has(slug)) animeInfoRequests.set(slug, window.lift.aoInfo(slug).catch(() => null));
    return animeInfoRequests.get(slug);
  };
  view.innerHTML = `<div id="heroWrap"></div>
    <div id="platformWrap"></div>
    <div id="histWrap"></div>
    <div id="personalWrap"></div>
    <div id="followupWrap"></div>
    <div id="collectionSuggestionsWrap"></div>
    <div id="filmCollectionSuggestionsWrap"></div>
    <div id="upcomingAnimeWrap"></div>
    <div id="tmWrap"></div>
    ${section('Новые фильмы', 'rNewFilms', 'films')}
    ${section('Сейчас смотрят сериалы', 'rSeries', 'series')}
    ${section('Высокий рейтинг TMDB', 'rTop', 'films')}
    ${section('Мультфильмы', 'rCartoons', 'cartoons')}
    ${section('Аниме', 'rAnime', 'anime')}`;
  $('#heroWrap').innerHTML = '<div class="hero" aria-busy="true"></div>';
  $('#platformWrap').innerHTML=platformStrip();wirePlatformStrip($('#platformWrap'));

  if (state.history.length) {
    $('#histWrap').innerHTML = section('Продолжить просмотр', 'rHist');
    const historyLink = document.createElement('button'); historyLink.className = 'rail-more'; historyLink.innerHTML = `Вся активность ${ico('chev')}`; historyLink.onclick = () => go({name:'activity'}); $('#rHist .rail-actions').prepend(historyLink);
    homeFillRail('rHist', state.history.slice(0, 14), (h) => ({ del: true, progress: historyProgressPct(h), sub: h.season ? (h.aoSlug || String(h.id).startsWith('ao:') ? `${h.episode} серия` : `${h.season} сезон · ${h.episode} серия`) : 'Продолжить' }));
    animeHistoryCards(state.history.slice(0, 14), homeAnimeInfo).then(items => { if (alive() && $('#rHist')) homeFillRail('rHist', items, h => ({ del:true, progress:historyProgressPct(h), sub:h.season ? (h.aoSlug ? `${h.episode} серия` : `${h.season} сезон · ${h.episode} серия`) : 'Продолжить' })); });
  }
  const notStarted = state.favs.filter((it) => !wasOpened(it)).slice(0, 20);
  if (optGet('luma.personalHome','0') === '1' && notStarted.length) {
    $('#personalWrap').innerHTML = section('Что посмотреть: ещё не открывали из избранного', 'rPersonal');
    homeFillRail('rPersonal', notStarted);
  }

  let heroDone = false;
  const browseHome = async (section, filters = {}) => {
    const result = await window.lift.tmdbMediaSearch('', { section, requireArtwork: true, ...filters }).catch(() => ({ error: 'NETWORK' }));
    return { ...result, items: (result.items || []).filter(item => item.poster || item.backdrop) };
  };
  const recentFilms = browseHome('films', { feed: 'recent' });
  const tmdbRail = (section, filters, id) => browseHome(section, filters).then(result => {
    if (alive()) homeFillRail(id, (result.items || []).map(tmdbMediaCard));
  });
  const tasks = [
    recentFilms.then(result => { if (alive()) homeFillRail('rNewFilms', (result.items || []).map(tmdbMediaCard)); }),
    tmdbRail('series', { feed: 'week' }, 'rSeries'),
    tmdbRail('films', { feed: 'top' }, 'rTop'),
    tmdbRail('cartoons', {}, 'rCartoons'),
    (async () => {
      const anime = await window.lift.aoCatalog({ page: 1, limit: 20, sort: 'votes' }).catch(() => null);
      if (!alive()) return;
      const items = (anime?.items || []).filter(item => item.slug && item.poster).map(aoListToLuma);
      if (items.length) homeFillRail('rAnime', items);
      else await tmdbRail('anime', {}, 'rAnime');
    })()
  ];
  const savedAoLists = state.lists.filter((l) => String(l.url || '').startsWith('animeon:')).slice(0, 3);
  if (savedAoLists.length) tasks.push((async () => {
    const lists = await Promise.all(savedAoLists.map((l) => window.lift.aoCollection(l.url.slice(8)).catch(() => null)));
    if (!alive()) return;
    const suggestions = [], seen = new Set();
    const pool=interleaveListItems(lists.map(c=>c?.items || []), 300);
    for (const item of pool) {
      if (suggestions.length >= 20 || !item.slug || seen.has(item.slug) || wasOpened(item)) continue;
      seen.add(item.slug); suggestions.push(aoListToLuma(item));
      if (suggestions.length >= 20) break;
    }
    if (suggestions.length && alive()) {
      $('#collectionSuggestionsWrap').innerHTML = section('Ещё не смотрели в сохранённых подборках', 'rCollectionSuggestions');
      homeFillRail('rCollectionSuggestions', suggestions, { sub: 'Из ваших подборок AnimeOn' });
    }
  })());
  const savedFilmLists = state.lists.filter((l) => !String(l.url || '').startsWith('animeon:')).slice(0, 2);
  if (savedFilmLists.length) tasks.push((async () => {
    const lists = await Promise.all(savedFilmLists.map((l) => window.lift.listsGet(l.url).catch(() => null)));
    if (!alive()) return;
    const films = interleaveListItems(lists.map(r => r?.list?.films || []), 40);
    if (!films.length) return;
    const matches = [];
    for (let i = 0; i < films.length && matches.length < 20; i += 8) {
      matches.push(...(await resolveTmdbListTitles(films.slice(i, i + 8))).filter(Boolean));
      if (!alive()) return;
    }
    const seen = new Set(), items = matches.filter((it) => {
      if (!it || seen.has(String(it.id)) || wasOpened(it)) return false;
      seen.add(String(it.id)); return true;
    }).slice(0,20);
    if (items.length) {
      $('#filmCollectionSuggestionsWrap').innerHTML = section('Из сохранённых подборок', 'rFilmCollectionSuggestions');
      homeFillRail('rFilmCollectionSuggestions', items, { sub: 'Ещё не открывали' });
    }
  })());
  // Предлагаем продолжение только по явной связи AnimeOn и только когда
  // последняя серия предыдущей части отмечена как досмотренная.
  const candidates = state.history.filter((h) => h.aoSlug && h.season).slice(0, 8);
  if (candidates.length) tasks.push((async () => {
    const titles = await Promise.all(candidates.map((h) => homeAnimeInfo(h.aoSlug)));
    if (!alive()) return;
    const suggestions = [];
    titles.forEach((ao, i) => {
      if (!ao?.franchise || !ao.episodes?.length || !['released', 'finished'].includes(String(ao.status || '').toLowerCase())) return;
      const history = candidates[i];
      const finalEpisode = Math.max(...ao.episodes);
      if (ao.episodesTotal && finalEpisode < ao.episodesTotal) return;
      if (!isDone(history.id, history.season, finalEpisode)) return;
      const nextIds = animeSequelIds(ao.franchise);
      for (const n of ao.franchise.nodes) {
        if (!nextIds.has(String(n.id)) || !n.slug || !n.inBase || !n.eps || state.history.some((h) => h.aoSlug === n.slug || String(h.id) === `ao:${n.slug}`) || suggestions.some((x) => x.id === `ao:${n.slug}`)) continue;
        suggestions.push({ id: `ao:${n.slug}`, name: n.name, poster: n.poster, year: n.year, type: 7, kp_rating: n.score });
      }
    });
    if (suggestions.length && alive()) {
      $('#followupWrap').innerHTML = section('Продолжения после просмотренного', 'rFollowup');
      homeFillRail('rFollowup', suggestions, { sub: 'Продолжение франшизы' });
    }
  })());
  // Даты эфира и доступность перевода — разные события: здесь показываем
  // только указанную источником дату эфира, без обещания готовой озвучки.
  const upcomingSlugs = [...new Set([...state.favs, ...state.history].map((x) => x.aoSlug || (String(x.id).startsWith('ao:') ? String(x.id).slice(3) : '')).filter(Boolean))].slice(0, 20);
  if (optGet('luma.personalHome','0') === '1') tasks.push((async () => {
    const data = await Promise.all(upcomingSlugs.map(homeAnimeInfo));
    if (!alive()) return;
    const upcoming = data.filter(x => x?.nextEpisodeAt && Date.parse(x.nextEpisodeAt) > Date.now()).map(x => ({item:aoListToLuma(x), at:Date.parse(x.nextEpisodeAt), source:'AnimeOn'}));
    const today = new Date(); today.setHours(0,0,0,0);
    const seen = new Set();
    for (const item of [...state.favs, ...state.history]) {
      const id = item.routeId || item.id, key = String(id), schedule = notificationSnapshot[`schedule:luma:${id}`];
      const day = localReleaseDay(schedule?.date);
      if (seen.has(key) || schedule?.kind !== 'tv' || day === null || day < today.getTime()) continue;
      seen.add(key); upcoming.push({item, at:day, source:'TMDB', dateOnly:true});
    }
    upcoming.sort((a,b)=>a.at-b.at);
    if (!upcoming.length) return;
    $('#upcomingAnimeWrap').innerHTML = section('Скоро: новые серии из вашей библиотеки', 'rUpcomingAnime');
    homeFillRail('rUpcomingAnime', upcoming.map(x=>x.item), item => {
      const source = upcoming.find(x=>String(x.item.id)===String(item.id));
      return { sub: `Эфир · ${new Date(source.at).toLocaleString('ru-RU', source.dateOnly ? {day:'numeric',month:'long'} : {day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})} · ${source.source}` };
    });
  })());

  async function fallbackHero() {
    if (heroDone) return; heroDone = true;
    const result = await recentFilms;
    if (alive()) buildHero((result.items || []).map(item => ({ ...tmdbMediaCard(item), backdrop: item.backdrop, overview: item.overview })), alive);
  }
  if (tm.has) {
    const rows = [
      ['В тренде на этой неделе', 'films', 'week', 'tm0'],
      ['Лучшие сериалы всех времён', 'series', 'top', 'tm4'],
      ['Скоро выйдут', 'films', 'upcoming', 'tm5']
    ];
    $('#tmWrap').innerHTML = rows.map(([title, , , id]) => section(title, id)).join('');
    rows.forEach(([, key, feed, id]) => tasks.push(browseHome(key, { feed }).then(res => {
      if (!alive()) return;
      if (res.error) { document.getElementById(id)?.remove(); if (id === 'tm0') { tmError(res.error); fallbackHero(); } return; }
      if (id === 'tm0') {
        const picks = (res.items || []).filter(item => item.backdrop).slice(0, 6).map(item => ({ ...tmdbMediaCard(item), backdrop: item.backdrop, overview: item.overview }));
        if (picks.length) { heroDone = true; buildHero(picks, alive); } else fallbackHero();
      }
      homeFillRail(id, res.items.map(tmdbMediaCard));
    })));
  } else {
    tasks.push(fallbackHero());
    $('#tmWrap').innerHTML = `<div class="promo"><div><b>Больше кино с ключом TMDB</b><span>Подключите бесплатный ключ — и здесь появятся тренды и подборки, а у фильмов настоящие кадры и рекомендации.</span></div><button class="btn primary" data-go-settings>Подключить</button></div>`;
  }
  // праздничная вкладка главного баннера: если сейчас праздничное окно, наверху появляются вкладки «Праздник / В тренде»
  HSETS = {}; heroTabs = []; heroUserPick = false;
  tasks.push(window.lift.aoSlider().then(slides => {
    if (!alive() || !slides?.length) return;
    HSETS.anime = slides.map(s => ({ ...aoListToLuma(s), heroImage:s.background, heroVideo:s.video, overview:s.description }));
    updateHeroTabs();
  }).catch(() => {}));
  if (window.lumaHoliday) window.lumaHoliday.load(alive, (set) => {
    HSETS.holi = set; updateHeroTabs();
    if (!HSETS.trend) return;   // баннер ещё не готов: вкладки появятся вместе с ним
    heroSwitch(heroUserPick ? (heroActive || 'trend') : 'holi');
  }, resolveTmdbListTitles);
  await Promise.allSettled(tasks);
}
function tmError(code) {
  const t = { BAD_KEY: 'Ключ TMDB не подошёл — проверьте его в настройках', SHARED: 'Общий тестовый ключ TMDB сейчас не работает: получите свой в настройках', NETWORK: 'TMDB недоступен (возможно, нужен VPN)', TIMEOUT: 'TMDB отвечает слишком долго', HTTP: 'TMDB вернул ошибку' }[code];
  if (t) toast(t);
}

// наборы слайдов главного баннера: «В тренде» и праздничный (если сейчас праздничное окно)
let HSETS = {}, heroTabs = [], heroActive = 'trend', heroUserPick = false, heroAlive = null;
function updateHeroTabs() {
  heroTabs = [...(HSETS.holi ? [{ k:'holi', label:HSETS.holi.name }] : []), {k:'trend',label:'В тренде'}, ...(HSETS.anime?.length ? [{k:'anime',label:'AnimeOn'}] : [])];
  const hero=$('.hero'); if(!hero || !hero.querySelector('.hero-slide'))return;
  let tabs=$('.hero-tabs',hero);
  if(heroTabs.length<2){tabs?.remove();return;}
  if(!tabs){tabs=document.createElement('div');tabs.className='hero-tabs';hero.append(tabs);}
  const focused = tabs.contains(document.activeElement) ? document.activeElement.dataset.tab : '';
  tabs.innerHTML=heroTabs.map(t=>`<button type="button" class="hero-tab ${t.k===heroActive?'on':''}" data-tab="${t.k}" aria-pressed="${t.k===heroActive}">${esc(t.label)}</button>`).join('');
  if (focused) [...tabs.children].find(button => button.dataset.tab === focused)?.focus({ preventScroll:true });
}
function heroSwitch(k) {
  const set = HSETS[k]; if (!set || !heroAlive) return;
  heroActive = k;
  stopHero();
  if (k === 'holi') buildHero(set.items, heroAlive, { key: 'holi', max: 24, tag: `${set.name} · ${window.lumaHoliday.when(set.diff).toLowerCase()}` });
  else if (k === 'anime') buildHero(set, heroAlive, { key:'anime', tag:'AnimeOn' });
  else buildHero(set, heroAlive, { key: 'trend' });
}
async function buildHero(items, alive, opts = {}) {
  const buildId=++heroBuildId;
  heroAlive = alive;
  if (!opts.key) {   // обычный вызов: это набор «В тренде»
    HSETS.trend = items;
    if(heroUserPick && heroActive !== 'trend'){updateHeroTabs();return;}
    heroActive = 'trend';
    if (HSETS.holi && !heroUserPick) { heroSwitch('holi'); return; }
  }
  const picks = items.filter((i) => i.poster).slice(0, opts.max || 6);
  const infos = await Promise.all(picks.map(p => opts.key === 'anime' || tmdbIdentity(p.id) ? null : info(p.id).catch(() => null)));
  if (!alive() || buildId !== heroBuildId) return;
  const hero = $('.hero'); if (!hero) return;
  stopHero();
  hero.removeAttribute('aria-busy');
  hero.hidden = !picks.length;
  if (!picks.length) {
    hero.replaceChildren();
    return;
  }
  const slides = picks.map((it, i) => {
    const bd = it.heroImage || (it.backdrop ? TMG(it.backdrop, 'w1280') : '');
    const inf = infos[i]?.info || {};
    const r = rating(it);
    const isTmdb = Boolean(tmdbIdentity(it.id));
    const rateSource = Number(it.kp_rating || it.kp) > 0 ? 'Кинопоиск' : Number(it.imdb_rating || it.imdb) > 0 ? 'IMDb' : isTmdb ? 'TMDB' : 'Shikimori';
    const rateIcon = ({ 'Кинопоиск': 'kp', IMDb: 'imdb', TMDB: 'tmdb', Shikimori: 'shikimori' })[rateSource];
    const label = opts.tag || (it.backdrop ? 'В тренде' : 'Новинка');
    const showLabel = heroTabs.length < 2 || !heroTabs.some(tab => tab.k === heroActive && tab.label === label);
    return `<div class="hero-slide${bd ? ' has-bd' : ''}" data-id="${it.id}">
      <div class="hero-bgimg" data-src="${esc(bd || it.poster)}"></div><div class="hero-shade"></div>
      <div class="hero-poster"><img data-src="${esc(it.poster)}" alt=""></div>
      <div class="hero-info">
        ${showLabel ? `<div class="hero-tag">${esc(label)}</div>` : ''}
        <h1>${esc(it.name)}</h1>
        <div class="meta">
          ${r ? `<span class="rate ${rateClass(r)}" title="${rateSource}">${rateIcon ? brandIcon(rateIcon) : ''}<b>${r.toFixed(1)}</b></span>` : ''}
          <span>${it.year || ''}</span>${inf.time ? `<span>${esc(inf.time)}</span>` : ''}
          ${inf.age ? `<span class="chip">${inf.age}+</span>` : ''}
          ${(inf.genre || []).slice(0, 3).map((g) => `<span class="chip">${esc(g)}</span>`).join('')}
        </div>
        <p class="hero-desc">${esc(inf.description || it.overview || '')}</p>
        <div class="row-btns">
          <button class="btn primary" type="button" data-act="watch">${ico('play')}Смотреть</button>
          <button class="btn ghost" type="button" data-act="open">Подробнее</button>
        </div></div></div>`;
  }).join('');
  const focusedTab = hero.contains(document.activeElement) && document.activeElement.hasAttribute('data-tab');
  hero.innerHTML = slides + `<div class="hero-dots" role="group" aria-label="Фильмы и сериалы в баннере">${picks.map((it, index) => `<button type="button" class="hero-dot" aria-label="${index + 1}. ${esc(it.name)}"><i aria-hidden="true"></i></button>`).join('')}</div><div class="hero-count"></div>
    <button type="button" class="hero-nav l" aria-label="Предыдущий слайд">${ico('chevl')}</button><button type="button" class="hero-nav r" aria-label="Следующий слайд">${ico('chev')}</button>
    ${heroTabs.length > 1 ? `<div class="hero-tabs">${heroTabs.map((t) => `<button type="button" class="hero-tab ${t.k === heroActive ? 'on' : ''}" data-tab="${t.k}" aria-pressed="${t.k === heroActive}">${esc(t.label)}</button>`).join('')}</div>` : ''}`;
  if (focusedTab) $('.hero-tab.on', hero)?.focus({ preventScroll:true });
  hero.classList.toggle('paused', hero.matches(':hover') || Boolean(hero.querySelector(':focus-visible')));
  hero.classList.toggle('many', picks.length > 10);
  const sl = $$('.hero-slide', hero), dots = $$('.hero-dot', hero);
  if (!sl.length) return;
  let cur = -1;
  let inView = true;
  const DUR = 8000;
  const preload = (index) => {
    const slide=sl[(index+sl.length)%sl.length], bg=$('.hero-bgimg',slide), img=$('.hero-poster img',slide);
    if(bg?.dataset.src){bg.style.backgroundImage=`url("${bg.dataset.src.replace(/["\\\n\r]/g,'')}")`;delete bg.dataset.src;}
    if(img?.dataset.src){img.src=img.dataset.src;delete img.dataset.src;}
  };
  const schedule = delay => { clearTimeout(heroTimer); heroTimer = inView && !document.hidden && !hero.classList.contains('paused') ? setTimeout(() => show(cur + 1), delay) : null; };
  const startVideo = () => {
    stopHeroVideo();
    const src=picks[cur]?.heroVideo;
    if (!inView || !src || document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches || !window.Hls || !Hls.isSupported()) return;
    const video=document.createElement('video'); video.className='hero-video';video.muted=true;video.loop=true;video.playsInline=true;
    sl[cur].insertBefore(video,$('.hero-shade',sl[cur])); heroVideo=video;
    const h=new Hls({maxBufferLength:8,maxMaxBufferLength:15,enableWorker:true});heroHls=h;
    h.on(Hls.Events.MANIFEST_PARSED,()=>{ if(heroHls!==h)return; const levels=h.levels.map((l,i)=>({i,height:l.height})).filter(x=>x.height && x.height<=720).sort((a,b)=>b.height-a.height); if(levels.length)h.autoLevelCapping=levels[0].i; video.play().catch(()=>{}); });
    h.on(Hls.Events.ERROR,(_e,d)=>{if(d.fatal && heroHls===h)stopHeroVideo();});
    video.addEventListener('playing',()=>video.classList.add('on'),{once:true});
    h.loadSource(tvUrl({url:src}));h.attachMedia(video);
  };
  const show = (n) => {
    cur = (n + sl.length) % sl.length;
    preload(cur); preload(cur+1);
    sl.forEach((s, i) => s.classList.toggle('on', i === cur));
    const cnt = $('.hero-count', hero); if (cnt) cnt.textContent = `${cur + 1} / ${sl.length}`;
    dots.forEach((d, i) => {
      d.classList.remove('on');
      if (i === cur) { void d.offsetWidth; d.style.setProperty('--dur', DUR + 'ms'); d.classList.add('on'); }
      d.setAttribute('aria-current', String(i === cur));
    });
    ambient(picks[cur].backdrop ? TMG(picks[cur].backdrop, 'w780') : picks[cur].poster);
    startVideo();
    schedule(DUR);
  };
  const pause = () => { hero.classList.add('paused'); clearTimeout(heroTimer); };
  const resume = () => { hero.classList.remove('paused'); schedule(3000); };
  const listeners = new AbortController();
  heroVisibilityCleanup = () => listeners.abort();
  hero.onmouseenter = pause;
  hero.onmouseleave = () => { if (!hero.querySelector(':focus-visible')) resume(); };
  hero.addEventListener('focusin', pause, { signal:listeners.signal });
  hero.addEventListener('focusout', event => {
    if (!hero.contains(event.relatedTarget) && !hero.matches(':hover')) resume();
  }, { signal:listeners.signal });
  dots.forEach((d, i) => d.onclick = () => show(i));
  $('.hero-nav.l', hero).onclick = (e) => { e.stopPropagation(); show(cur - 1); };
  $('.hero-nav.r', hero).onclick = (e) => { e.stopPropagation(); show(cur + 1); };
  hero.onclick = (e) => {
    const tab = e.target.closest('[data-tab]');
    if (tab) { heroUserPick = true; heroSwitch(tab.dataset.tab); return; }
    const b = e.target.closest('[data-act]'); if (!b) return;
    const it = picks[sl.indexOf(b.closest('.hero-slide'))];
    if (!it) return;
    const watch = b.dataset.act === 'watch';
    if (tmdbIdentity(it.id)) go({ name: 'details', id: it.id, from: 'home', movie: it._tmdbSummary, lookupLuma: true, autoplay: watch });
    else if (watch) openDetailsAndPlay(it);
    else go({ name: 'details', id: it.id, from: 'home' });
  };
  show(0);
  heroObserver = new IntersectionObserver(([entry]) => {
    inView = !!entry?.isIntersecting;
    if (inView) { schedule(DUR); if(picks[cur]?.heroVideo && !heroVideo)startVideo(); }
    else { clearTimeout(heroTimer); heroTimer=null; stopHeroVideo(); }
  }, { root:$('#main'), threshold:0.05 });
  heroObserver.observe(hero);
  const onVisibility = () => {
    if(document.hidden){clearTimeout(heroTimer);heroTimer=null;stopHeroVideo();}
    else if(inView){schedule(DUR);if(picks[cur]?.heroVideo && !heroVideo)startVideo();}
  };
  document.addEventListener('visibilitychange', onVisibility, { signal:listeners.signal });
}

/* ================= каталог ================= */
const LUMA_GENRES = ['Боевик', 'Комедия', 'Драма', 'Триллер', 'Фантастика', 'Ужасы', 'Детектив', 'Фэнтези', 'Мелодрама', 'Приключения', 'Криминал', 'Семейный', 'Биография', 'Военный', 'История', 'Документальный', 'Музыка', 'Мюзикл', 'Вестерн', 'Детский', 'Мультфильм'];
const TMDB_MOVIE_GENRES = ['Боевик', 'Комедия', 'Драма', 'Триллер', 'Фантастика', 'Ужасы', 'Детектив', 'Фэнтези', 'Мелодрама', 'Приключения', 'Криминал', 'Семейный', 'Военный', 'История', 'Документальный', 'Музыка', 'Вестерн'];
const TMDB_TV_GENRES = ['Боевик', 'Комедия', 'Драма', 'Фантастика', 'Детектив', 'Фэнтези', 'Приключения', 'Криминал', 'Семейный', 'Военный', 'Документальный', 'Вестерн'];
const genreSummary=s=>{const parts=String(s||'').split(',').filter(Boolean);return parts.slice(0,2).join(' + ')+(parts.length>2?' +'+(parts.length-2):'');};
async function openAnimeGenres(selected,onApply,kind='animeon'){
 const previous=document.activeElement,overlay=document.createElement('div');overlay.className='genre-dialog-overlay';overlay.innerHTML='<div class="genre-dialog" role="dialog" aria-modal="true" aria-labelledby="genreTitle"><h2 id="genreTitle">Жанры аниме</h2><p class="hint">Можно выбрать несколько жанров одновременно.</p><input aria-label="Найти жанр" placeholder="Найти жанр"><div class="genre-options"><p class="hint">Загружаем жанры…</p></div><div class="genre-actions"><button class="btn ghost" data-reset>Сбросить</button><button class="btn ghost" data-cancel>Отмена</button><button class="btn primary" data-apply>Показать</button></div></div>';document.body.append(overlay);const chosen=new Set(selected),list=overlay.querySelector('.genre-options'),input=overlay.querySelector('input');let genres=[];
 overlay.querySelector('#genreTitle').textContent=kind==='animeon'||kind==='anime'?'Жанры аниме':'Жанры';
 const close=()=>{document.removeEventListener('keydown',key,true);overlay.remove();previous?.focus({preventScroll:true});},key=e=>{if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close();return;}if(e.key==='Tab'){const controls=[...overlay.querySelectorAll('input,button')].filter(x=>!x.disabled&&x.getClientRects().length),i=controls.indexOf(document.activeElement);if(controls.length&&((e.shiftKey&&i<=0)||(!e.shiftKey&&(i<0||i===controls.length-1)))){e.preventDefault();controls[e.shiftKey?controls.length-1:0].focus();}}};document.addEventListener('keydown',key,true);overlay.querySelector('[data-cancel]').onclick=close;overlay.onclick=e=>{if(e.target===overlay)close();};
 const paint=()=>{const q=input.value.trim().toLocaleLowerCase('ru-RU');list.innerHTML=genres.filter(g=>g.toLocaleLowerCase('ru-RU').includes(q)).map(g=>`<button type="button" class="genre-option ${chosen.has(g)?'on':''}" data-genre="${esc(g)}" aria-pressed="${chosen.has(g)}">${esc(g)}</button>`).join('')||'<p class="hint">Жанры не найдены.</p>';};
 list.onclick=e=>{const b=e.target.closest('[data-genre]');if(!b)return;const g=b.dataset.genre;chosen.has(g)?chosen.delete(g):chosen.add(g);b.classList.toggle('on',chosen.has(g));b.setAttribute('aria-pressed',String(chosen.has(g)));};input.oninput=paint;overlay.querySelector('[data-reset]').onclick=()=>{chosen.clear();paint();};overlay.querySelector('[data-apply]').onclick=()=>{const result=[...chosen];close();onApply(result);};input.focus();const r=kind==='animeon'?await window.lift.aoGenres().catch(()=>({error:'NETWORK'})):{items:kind==='luma-media'?LUMA_GENRES:kind==='tvshows'?['Реалити','Ток-шоу',...TMDB_TV_GENRES]:kind==='series'?TMDB_TV_GENRES:TMDB_MOVIE_GENRES};if(!overlay.isConnected)return;if(r.error||!r.items?.length){list.innerHTML='<p class="hint">Не удалось загрузить жанры. Закройте окно и попробуйте ещё раз.</p>';return;}genres=[...new Set([...selected,...r.items])];paint();
}
function animeProviders(active) {
  return `<div class="seg" data-anime-sources aria-label="Каталог аниме"><span class="ind"></span>
    <button type="button" data-anime-provider class="${active === 'animeon' ? 'on' : ''}" aria-pressed="${active === 'animeon'}">AnimeOn</button>
    <button type="button" data-tmdb-provider class="${active === 'tmdb' ? 'on' : ''}" aria-pressed="${active === 'tmdb'}">TMDB</button></div>`;
}
function wireAnimeProviders(view) {
  const sources = $('[data-anime-sources]', view);
  requestAnimationFrame(() => { if (sources.isConnected) segIndicator(sources); });
  sources.onclick = event => {
    const source = event.target.closest('button');
    if (source && !source.classList.contains('on')) go({ name: 'section', key: 'anime', source: source.hasAttribute('data-tmdb-provider') ? 'tmdb' : 'animeon' });
  };
}
async function renderAnimeHome(view, alive) {
  view.innerHTML = `<header class="catalog-intro catalog-intro-library"><h1>Аниме</h1></header>
    <div class="filters catalog-toolbar catalog-browse-toolbar anime-home-genres">
      ${animeProviders('animeon')}
      <button type="button" class="anime-catalog-button" data-anime-all>Весь каталог ${ico('chev')}</button>
      <button type="button" class="pill catalog-genre-trigger" data-anime-genres aria-label="Выбрать жанры"><span class="catalog-genre-value">Все жанры</span><span class="catalog-genre-arrow" aria-hidden="true"></span></button>
    </div><div id="animeSpotlight"></div>
    ${section('Онгоинги','aoOngoing')}${section('Популярные новинки','aoNew')}${section('Новые серии','aoRecent')}${section('Популярное на AnimeOn','aoPopular')}${section('Топ-100 AnimeOn','aoTop100')}`;
  wireAnimeProviders(view);
  window.lift.aoSlider().then(slides=>{const slide=slides?.find(x=>x.slug && x.background);if(!alive()||!slide)return;const el=view.querySelector('#animeSpotlight');if(!el)return;el.innerHTML=`<button type="button" class="anime-spotlight" data-slide><img src="${esc(slide.background)}" alt=""><span class="anime-spotlight-copy"><small>Выбор AnimeOn</small><b>${esc(slide.title)}</b><span class="anime-spotlight-link">Смотреть подробнее ${ico('chev')}</span></span></button>`;el.querySelector('button').onclick=()=>go({name:'details',id:'ao:'+slide.slug,from:'anime'});}).catch(()=>{});
  view.querySelector('[data-anime-all]').onclick=()=>go({name:'section',key:'anime',source:'animeon',browse:true});
  view.querySelector('[data-anime-genres]').onclick=()=>openAnimeGenres([],genres=>go({name:'section',key:'anime',source:'animeon',browse:true,genre:genres.join(',')}));
  const rows=[
    ['aoOngoing',{feed:'ongoingCurrent'}], ['aoNew',{feed:'new'}], ['aoRecent',{feed:'recent'}],
    ['aoPopular',{feed:'alltime'}], ['aoTop100',{feed:'top100',sort:'rating'}]
  ];
  await Promise.all(rows.map(async ([id,params])=>{
    const sec=view.querySelector('#'+id), link=document.createElement('button'); link.className='rail-more'; link.innerHTML=`Все ${ico('chev')}`;
    link.setAttribute('aria-label', 'Все: ' + sec.querySelector('h2').textContent);
    link.onclick=()=>go({name:'section',key:'anime',source:'animeon',browse:true,...params}); sec.querySelector('.rail-actions').prepend(link);
    try {
      const items=((await window.lift.aoCatalog({...params,page:1,limit:20})).items || []).map(aoListToLuma);
      if(alive()) { if(items.length) fillRail(id,items,{}); else sec.querySelector('.rail-track').innerHTML='<p class="hint">Подборка сейчас недоступна.</p>'; }
    } catch { if(alive()) sec.querySelector('.rail-track').innerHTML='<p class="hint">Не удалось загрузить подборку.</p>'; }
  }));
}

function mountShowSearch(view,provider,alive){
 const host=document.createElement('section');host.className='show-search';host.innerHTML='<form><label>Поиск выпусков <input aria-label="Поиск шоу" placeholder="Название шоу или выпуска" maxlength="160"></label><button class="btn ghost" type="submit">Найти</button><button class="btn ghost" type="button" data-clear>Очистить</button></form><div data-results></div>';view.querySelector(provider==='vk'?'#vkShowsContent':'#showsContent').before(host);
 const form=host.querySelector('form'),input=host.querySelector('input'),out=host.querySelector('[data-results]');let seq=0,items=[];
 form.onsubmit=async e=>{e.preventDefault();const q=input.value.trim(),n=++seq;if(!q){out.innerHTML='';return;}out.innerHTML='<p class="hint">Ищем выпуски…</p>';const result=await (provider==='vk'?window.lift.vkShowsSearch(q):window.lift.rutubeShowsSearch(q)).catch(()=>({error:'NETWORK'}));if(!alive()||!host.isConnected||n!==seq)return;items=result.items||[];out.innerHTML=result.error?'<p class="hint">Поиск временно недоступен. Попробуйте ещё раз.</p>':items.length?'<p class="hint">Результаты поиска видео — проверьте название выпуска.</p><div class="show-video-grid">'+items.map((x,i)=>`<button class="show-video" data-found="${i}"><span>${x.image?`<img loading="lazy" src="${esc(x.image)}" alt="">`:''}</span><b>${esc(x.title)}</b><small>${esc([x.channel,x.duration?fmtTime(x.duration):''].filter(Boolean).join(' · '))}</small></button>`).join('')+'</div>':'<p class="hint">Ничего не найдено. Попробуйте другой запрос.</p>';};
 host.querySelector('[data-clear]').onclick=()=>{seq++;input.value='';out.innerHTML='';input.focus();};out.onclick=e=>{const b=e.target.closest('[data-found]'),x=b&&items[Number(b.dataset.found)];if(x)playItem({id:provider+':'+x.id,name:x.title,type:4,poster:x.image,info:{}},[],null,null,provider==='vk'?{vkVideo:x}:{rutubeVideo:x});};
}
async function renderRutubeShows(view,route,alive){
  const show=route.show;
  view.innerHTML = `<div class="rutube-shows-page">
    <header class="catalog-intro catalog-intro-library catalog-source-intro"><h1>${esc(show?.name || 'Шоу Rutube')}</h1>
      <button type="button" class="catalog-back" id="showsBack">${ico('chevl')} ${show ? 'Подборки Rutube' : 'Все ТВ-шоу'}</button>
    </header><div id="showsContent"><div class="spin"></div></div>
  </div>`;
  $('#showsBack').onclick=()=>go(show?{name:'section',key:'tvshows',source:'rutube'}:{name:'section',key:'tvshows'});
  if(!show)mountShowSearch(view,'rutube',alive);
  const target=$('#showsContent');
  if(!show){const data=await window.lift.rutubeShowGroups();if(!alive())return;if(data.error){target.innerHTML='<div class="empty"><h3>Подборки Rutube временно недоступны</h3><p>Попробуйте ещё раз.</p><button class="btn ghost" data-shows-retry>Повторить</button></div>';target.querySelector('[data-shows-retry]').onclick=()=>renderRutubeShows(view,route,alive);return;}target.innerHTML=data.groups.map((g,k)=>`<section class="show-collection"><h2>${esc(g.title)}</h2><div class="show-track">${g.items.map((x,i)=>`<button class="show-tile" data-group="${k}" data-item="${i}">${x.poster?`<img loading="lazy" src="${esc(x.poster)}" alt="">`:''}<b>${esc(x.name)}</b></button>`).join('')}</div></section>`).join('');target.onclick=e=>{const b=e.target.closest('[data-group]');if(!b)return;const x=data.groups[+b.dataset.group]?.items[+b.dataset.item];if(x)go({name:'section',key:'tvshows',source:'rutube',show:x});};return;}
  const page=Math.max(1,Number(route.page)||1),result=await window.lift.rutubeShowVideos(show.id,page);if(!alive())return;if(result.error){target.innerHTML='<div class="empty"><h3>Не удалось загрузить выпуски</h3><button class="btn ghost" data-shows-retry>Повторить</button></div>';target.querySelector('[data-shows-retry]').onclick=()=>renderRutubeShows(view,route,alive);return;}let items=result.items;target.innerHTML=items.length?`<div class="show-video-grid">${items.map((x,i)=>`<button class="show-video" data-video="${i}"><span>${x.image?`<img loading="lazy" src="${esc(x.image)}" alt="">`:''}</span><b>${esc(x.title)}</b><small>${x.duration?esc(fmtTime(x.duration)):''}</small></button>`).join('')}</div><div class="show-pagination">${page>1?'<button class="btn ghost" data-show-page="'+(page-1)+'">← Предыдущие</button>':''}${result.hasMore?'<button class="btn ghost" data-show-page="'+(page+1)+'">Следующие выпуски →</button>':''}</div>`:'<div class="empty"><h3>Бесплатных выпусков пока нет</h3></div>';target.onclick=e=>{const next=e.target.closest('[data-show-page]');if(next){go({name:'section',key:'tvshows',source:'rutube',show,page:Number(next.dataset.showPage)});return;}const b=e.target.closest('[data-video]');if(!b)return;const x=items[+b.dataset.video];if(x)playItem({id:'rutube:'+x.id,name:x.title,type:4,poster:x.image,info:{}},[],null,null,{rutubeVideo:x});};
}
async function renderVkShows(view,alive){
  view.innerHTML = `<div class="vk-shows-page">
    <header class="catalog-intro catalog-intro-library catalog-source-intro"><h1>Шоу VK Видео</h1>
      <button type="button" class="catalog-back" id="vkShowsBack">${ico('chevl')} Все ТВ-шоу</button>
    </header><div id="vkShowsContent"><div class="spin"></div></div>
  </div>`;
  $('#vkShowsBack').onclick=()=>go({name:'section',key:'tvshows'});mountShowSearch(view,'vk',alive);const target=$('#vkShowsContent');const data=await window.lift.vkShows().catch(()=>({groups:[]}));if(!alive())return;target.innerHTML=data.groups.length?data.groups.map((g,k)=>`<section class="show-collection"><h2>${esc(g.title)}</h2><div class="show-track">${g.items.map((x,i)=>`<button class="show-video" data-vkg="${k}" data-vki="${i}"><span>${x.image?`<img loading="lazy" src="${esc(x.image)}" alt="">`:''}</span><b>${esc(x.title)}</b><small>${esc([x.channel,x.duration?fmtTime(x.duration):''].filter(Boolean).join(' · '))}</small></button>`).join('')}</div></section>`).join(''):'<div class="empty"><h3>Шоу VK Видео временно недоступны</h3><button class="btn ghost" data-vkshows-retry>Повторить</button></div>';target.onclick=e=>{if(e.target.closest('[data-vkshows-retry]')){renderVkShows(view,alive);return;}const b=e.target.closest('[data-vkg]');if(!b)return;const x=data.groups[+b.dataset.vkg]?.items[+b.dataset.vki];if(x)playItem({id:'vk:'+x.id,name:x.title,type:4,poster:x.image,info:{}},[],null,null,{vkVideo:x});};
}
function mountSectionHighlights(view, key, alive, catalogueReady) {
  const host = $('#sectionHighlights', view);
  if (!host) return;
  const kind = key === 'films' ? 'movie' : 'tv';
  host.innerHTML = '<p class="hint section-highlight-source">Подборки TMDB</p>' +
    section('На этой неделе', 'sectionWeek') + section('Высокий рейтинг', 'sectionTop');
  for (const [id, feed] of [['sectionWeek', 'week'], ['sectionTop', 'top']]) {
    const node = $('#' + id, host);
    const track = $('.rail-track', node);
    const load = async () => {
      track.innerHTML = skelCards(8);
      const result = await window.lift.tmdbCurated(kind, feed).catch(() => ({ error: 'NETWORK' }));
      if (!alive() || !node.isConnected) return;
      const media = result?.items || [];
      const items = media.map(tmdbMediaCard);
      if (items.length) {
        fillRail(id, items, { ratingLabel: 'TMDB' });
        await catalogueReady?.catch(() => {});
        if (!alive() || !node.isConnected) return;
        const ratings = await window.lift.tmdbCuratedRatings(kind, feed).catch(() => []);
        if (!alive() || !node.isConnected || !ratings?.length) return;
        const byId = new Map(ratings.map(item => [item.id, item]));
        const cards = $$('.card', track);
        for (const [index, title] of media.entries()) {
          const match = byId.get(title.id), card = cards[index];
          if (!match || card?.dataset.id !== items[index].id) continue;
          const { kp_rating, imdb_rating, quality } = match;
          const item = { ...items[index], kp_rating, imdb_rating, quality };
          const poster = $('.poster', card);
          $$('.badge', poster).forEach(badge => badge.remove());
          poster.insertAdjacentHTML('afterbegin', cardBadges(item, { ratingLabel: kp_rating ? 'Кинопоиск' : imdb_rating ? 'IMDb' : 'TMDB' }));
          CARD_ACTIONS.set(item.id, item);
        }
      } else if (result?.error || !result) {
        track.innerHTML = '<div class="catalog-shelf-error"><span>Не удалось загрузить подборку</span><button type="button" class="btn ghost" data-retry>Повторить</button></div>';
        $('[data-retry]', track).onclick = load;
      } else {
        node.remove();
        if (!$('section', host)) host.replaceChildren();
      }
    };
    load();
  }
}

const tmdbCatalogSort = value => ({ kp: 'rating', imdb: 'rating', year: 'new', rating: 'rating', new: 'new' }[value] || 'popular');
const lumaCatalogSort = value => value === 'kp' || value === 'imdb' ? value : 'popular';
const mediaCatalogHistory = new Map();

async function loadLumaCatalogPage(key, page, sort, genre) {
  const limit = 30;
  const params = new URLSearchParams({ category: SECTIONS[key].cat, page: String(page), limit: String(limit), sort });
  const genres = genre.split(',').map(item => item.trim()).filter(Boolean);
  const normalize = value => String(value).trim().toLocaleLowerCase('ru-RU').replace(/ё/g, 'е');
  const serverGenre = genres.find(item => !['биография', 'история'].includes(normalize(item)));
  if (serverGenre) params.set('genre', serverGenre);
  if (sort === 'imdb') params.set('kpMin', '6');
  const response = await api('/list/categories?' + params);
  const rows = Array.isArray(response) ? response : response?.items;
  if (response?.error || !Array.isArray(rows)) throw new Error('Luma catalogue unavailable');
  const year = new Date().getFullYear();
  const ratingField = sort === 'imdb' ? 'imdb_rating' : 'kp_rating';
  const minViews = sort === 'imdb' ? 30 : 5;
  let items = rows.filter(item => Number(item?.id) > 0 && typeof item.poster === 'string' && item.poster.trim() && !(Number(item.year) > year) &&
    (sort === 'popular' || (Number(item[ratingField]) > 0 && Number(item.views) >= minViews)));
  if (items.length && (genres.length > 1 || (genres.length && !serverGenre))) {
    const ids = items.map(item => String(item.id));
    const details = await window.lift.apiPost('/info/batch', { ids });
    if (details?.error || !Array.isArray(details?.items)) throw new Error('Luma genres unavailable');
    const byId = new Map(details.items.map(item => [String(item.id), item.info?.genre]));
    if (ids.some(id => !Array.isArray(byId.get(id)))) throw new Error('Luma genres unavailable');
    const selected = genres.map(normalize);
    items = items.filter(item => {
      const available = byId.get(String(item.id)).map(normalize);
      return selected.every(value => available.includes(value));
    });
  }
  const total = Number(response?.totalPages);
  const totalPages = !rows.length ? page : Number.isInteger(total) && total > 0 ? total : page + Number(rows.length >= limit);
  return { items, totalPages };
}

async function renderMediaCatalog(view, route, alive) {
  const key = route.key;
  const query = route.query || '';
  const genre = route.genre || '';
  const lumaSection = ['films', 'series'].includes(key) && route.source !== 'tmdb';
  const lumaBrowse = lumaSection && !query;
  const sort = lumaSection ? lumaCatalogSort(route.sort) : tmdbCatalogSort(route.sort);
  const sorts = lumaSection ? [['popular', 'Популярные'], ['kp', 'Кинопоиск'], ['imdb', 'IMDb']]
    : [['popular', 'Популярные'], ['rating', 'По рейтингу'], ['new', 'Новинки']];
  const title = SECTIONS[key].title;
  const showHighlights = lumaBrowse && !genre;
  const searchLabel = { films: 'Название фильма', series: 'Название сериала', cartoons: 'Название мультфильма или мультсериала', anime: 'Название аниме' }[key];
  const searchForm = `<form class="key-row" id="tmdbCatalogSearch"><input name="query" value="${esc(query)}" maxlength="160" placeholder="${esc(searchLabel)}" aria-label="${esc(searchLabel + ' в TMDB')}"><button class="btn ghost" type="submit">Найти</button></form>`;
  const sorting = lumaSection && query ? '' : `<div class="seg" id="sortSeg" aria-label="Сортировка каталога"><span class="ind"></span>${sorts.map(([value, label]) => `<button type="button" data-s="${value}" class="${sort === value ? 'on' : ''}" aria-pressed="${sort === value}">${label}</button>`).join('')}</div>`;
  view.innerHTML = `<header class="catalog-intro catalog-intro-library"><h1>${esc(title)}</h1></header>
    <div class="filters catalog-toolbar catalog-browse-toolbar${lumaBrowse ? ' luma-media-toolbar' : ''}" id="filters">
      ${key === 'anime' ? animeProviders('tmdb') : ''}
      ${lumaBrowse ? sorting + searchForm : searchForm + sorting}
      <button type="button" class="pill catalog-genre-trigger${genre ? ' on' : ''}" data-anime-genres aria-label="Выбрать жанры"><span class="catalog-genre-value">${esc(genre ? genreSummary(genre) : 'Все жанры')}</span><span class="catalog-genre-arrow" aria-hidden="true"></span></button>
    </div>
    ${showHighlights ? '<div id="sectionHighlights"></div>' : ''}
    ${lumaBrowse ? '<div class="sec-head catalog-grid-heading"><h2>Каталог</h2></div>' : ''}
    <div id="grid"><div class="grid" id="tmdbCatalogGrid"></div></div><div class="more" id="tmdbCatalogMore" aria-live="polite"></div>`;

  const change = (filters, replace = true) => go({ name: 'section', key, source: lumaSection ? 'luma' : 'tmdb', query, genre, sort, ...filters }, { replace });
  const form = $('#tmdbCatalogSearch', view);
  form.onsubmit = event => {
    event.preventDefault();
    const next = String(new FormData(form).get('query') || '').trim();
    if (next !== query) change({ query: next }, false);
  };
  const sortSeg = $('#sortSeg', view);
  if (sortSeg) {
    requestAnimationFrame(() => { if (alive()) segIndicator(sortSeg); });
    sortSeg.onclick = event => {
      const button = event.target.closest('[data-s]');
      if (button && button.dataset.s !== sort) change({ sort: button.dataset.s });
    };
  }
  $('[data-anime-genres]', view).onclick = () => openAnimeGenres(genre.split(',').filter(Boolean), selected => change({ genre: selected.join(',') }), lumaBrowse ? 'luma-media' : key);
  if (key === 'anime') wireAnimeProviders(view);
  const grid = $('#tmdbCatalogGrid', view), footer = $('#tmdbCatalogMore', view);
  const catalogue = mediaCatalogHistory.get(route) || { items: new Map(), page: 1, totalPages: 1 };
  mediaCatalogHistory.delete(route);
  mediaCatalogHistory.set(route, catalogue);
  if (mediaCatalogHistory.size > 4) mediaCatalogHistory.delete(mediaCatalogHistory.keys().next().value);

  const feed = !query && sort === 'new' ? 'recent' : undefined;
  let busy = false;
  const observer = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) load();
  }, { root: $('#main'), rootMargin: '0px 0px 640px' });
  mediaCatalogObserver = observer;

  const appendCards = items => {
    const today = new Date().toISOString().slice(0, 10);
    const batch = document.createElement('template');
    batch.innerHTML = items.map(item => {
      const date = item._tmdbSummary?.date;
      const premiere = query && date > today ? date.split('-').reverse().join('.') : '';
      return cardHTML(item, 0, { imdbFirst: lumaBrowse && sort === 'imdb', ...(premiere ? { sub: `Премьера ${premiere}` } : {}) });
    }).join('');
    wireCards(batch.content);
    grid.append(batch.content);
  };
  const showNext = (manual = false) => {
    footer.hidden = catalogue.page > catalogue.totalPages;
    footer.innerHTML = '';
    if (footer.hidden) {
      if (!catalogue.items.size) grid.innerHTML = '<div class="empty"><h3>Ничего не найдено</h3>Попробуйте другое название или жанр.</div>';
    } else if (manual) {
      footer.innerHTML = '<button type="button" class="btn ghost">Загрузить ещё</button>';
      $('button', footer).onclick = load;
    } else {
      observer.observe(footer);
    }
  };
  const load = async () => {
    if (!alive() || busy || catalogue.page > catalogue.totalPages) return;
    busy = true;
    observer.unobserve(footer);
    if (!catalogue.items.size) grid.innerHTML = skelCards(12);
    footer.innerHTML = '<div class="spin" role="status" aria-label="Загрузка каталога"></div>';
    const added = [];
    // Local filters can exclude an entire page. Limit the
    // number of consecutive empty responses we follow without user input.
    for (let attempt = 0; attempt < 3 && catalogue.page <= catalogue.totalPages && !added.length; attempt++) {
      const page = catalogue.page;
      const request = lumaBrowse ? loadLumaCatalogPage(key, page, sort, genre)
        : window.lift.tmdbMediaSearch(query, { section: key, page, sort, genre, feed, requireArtwork: !query });
      const result = await request.catch(() => null);
      if (!alive()) return;
      if (!result || result.error) {
        busy = false;
        if (!catalogue.items.size) grid.innerHTML = `<div class="empty"><h3>Каталог ${lumaBrowse ? 'Luma' : 'TMDB'} временно недоступен</h3></div>`;
        footer.innerHTML = '<button type="button" class="btn ghost" id="tmdbCatalogRetry">Повторить загрузку</button>';
        $('#tmdbCatalogRetry', footer).onclick = load;
        return;
      }
      catalogue.totalPages = Math.max(0, Number(result.totalPages) || 0);
      catalogue.page++;
      for (const media of result.items || []) {
        const item = lumaBrowse ? media : tmdbMediaCard(media);
        const id = String(item.id);
        if (catalogue.items.has(id)) continue;
        catalogue.items.set(id, item);
        added.push(item);
      }
    }
    if (catalogue.items.size === added.length) grid.replaceChildren();
    if (added.length) appendCards(added);
    busy = false;
    showNext(!added.length);
  };

  const restored = catalogue.page > 1;
  if (restored) {
    if (catalogue.items.size) appendCards([...catalogue.items.values()]);
    showNext(!catalogue.items.size);
  }
  const first = restored ? null : load();
  mountSectionHighlights(view, key, alive, first);
  await first;
}

async function renderLumaShows(view, route, alive) {
  const sorts = [['popular', 'Популярные'], ['kp', 'Кинопоиск'], ['imdb', 'IMDb']];
  let sort = sorts.some(([value]) => value === route.sort) ? route.sort : 'popular';
  let genre = route.genre || '';
  const genres = [...new Set([genre, 'Боевик', 'Комедия', 'Драма', 'Триллер', 'Фантастика', 'Ужасы', 'Детектив', 'Фэнтези', 'Мелодрама', 'Приключения', 'Криминал', 'Семейный'].filter(Boolean))];
  view.innerHTML = `<header class="catalog-intro catalog-intro-library"><h1>ТВ-шоу</h1>
      <div class="catalog-sources" role="group" aria-label="Шоу по источникам">
        <button type="button" class="catalog-source" id="showsRutube"><img src="assets/rutube-icon.svg" alt="">Rutube</button>
        <button type="button" class="catalog-source" id="showsVk"><img src="assets/vk-video.svg" alt="">VK Видео</button>
      </div></header>
    <div class="filters catalog-toolbar catalog-browse-toolbar" id="filters"><div class="seg" id="sortSeg" aria-label="Сортировка"><span class="ind"></span>
      ${sorts.map(([value, title]) => `<button type="button" data-s="${value}">${title}</button>`).join('')}</div>
      <label class="catalog-genre"><select id="showGenre" aria-label="Жанр"><option value="">Все жанры</option>${genres.map(name => `<option value="${esc(name)}" ${name === genre ? 'selected' : ''}>${esc(name)}</option>`).join('')}</select></label></div>
    <div class="grid" id="grid"></div><div class="more" id="more" aria-live="polite"></div>`;
  $('#showsRutube', view).onclick = () => go({ name: 'section', key: 'tvshows', source: 'rutube' });
  $('#showsVk', view).onclick = () => go({ name: 'section', key: 'tvshows', source: 'vk' });
  const grid = $('#grid', view), more = $('#more', view), sortSeg = $('#sortSeg', view);
  const seen = new Set();
  let page = 1, generation = 0, busy = false, done = false;
  const paintSort = () => {
    $$('button', sortSeg).forEach(button => {
      const selected = button.dataset.s === sort;
      button.classList.toggle('on', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    segIndicator(sortSeg);
  };
  const observer = new IntersectionObserver(entries => {
    if (!alive()) { observer.disconnect(); return; }
    if (entries.some(entry => entry.isIntersecting)) {
      observer.unobserve(more);
      load();
    }
  }, { root: $('#main'), rootMargin: '900px' });
  async function load(reset = false) {
    if (!reset && (busy || done)) return;
    const token = ++generation;
    busy = true;
    observer.unobserve(more);
    if (reset) { seen.clear(); page = 1; done = false; grid.innerHTML = skelCards(16); }
    more.innerHTML = '<div class="spin"></div>';
    let added = 0;
    try {
      for (let guard = 0; !done && added < 24 && guard < 10; guard++) {
        const params = new URLSearchParams({ category: SECTIONS.tvshows.cat, page: String(page), limit: '30', sort });
        if (genre) params.set('genre', genre);
        if (sort === 'imdb') params.set('kpMin', '6');
        const result = await api('/list/categories?' + params);
        if (!alive() || token !== generation) return;
        const rows = Array.isArray(result) ? result : result?.items;
        if (result?.error || !Array.isArray(rows)) throw new Error('Luma catalogue unavailable');
        if (page === 1) grid.innerHTML = '';
        page++;
        const items = [];
        let newRows = 0;
        for (const item of rows) {
          if (seen.has(String(item.id))) continue;
          seen.add(String(item.id));
          newRows++;
          if (sort !== 'popular' && ((item.views || 0) < (sort === 'imdb' ? 30 : 5) || rating(item) <= 0)) continue;
          items.push(item);
        }
        done = newRows === 0;
        if (!items.length) continue;
        grid.insertAdjacentHTML('beforeend', items.map((item, i) => cardHTML(item, Math.min(i, 14), { imdbFirst: sort === 'imdb' })).join(''));
        wireCards(grid);
        added += items.length;
      }
    } catch {
      if (!alive() || token !== generation) return;
      if (!grid.querySelector('.card:not(.skel)')) grid.innerHTML = '<div class="empty" style="grid-column:1/-1"><h3>Каталог Luma временно недоступен</h3></div>';
      busy = false;
      more.innerHTML = '<button type="button" class="btn ghost" data-catalog-retry>Повторить загрузку</button>';
      $('[data-catalog-retry]', more).onclick = () => load(page === 1);
      return;
    }
    busy = false;
    if (!grid.childElementCount && done) grid.innerHTML = '<div class="empty" style="grid-column:1/-1"><h3>Ничего не найдено</h3>Попробуйте другой жанр.</div>';
    more.innerHTML = done ? '' : '<button type="button" class="btn ghost" data-catalog-continue>Загрузить ещё</button>';
    $('[data-catalog-continue]', more)?.addEventListener('click', () => load());
    if (!done && added) observer.observe(more);
  }
  sortSeg.onclick = event => {
    const button = event.target.closest('[data-s]');
    if (!button || button.dataset.s === sort) return;
    if (route.feed) { delete route.feed; view.querySelector('header h1').textContent = 'Аниме'; }
    route.sort = sort = button.dataset.s;
    paintSort();
    load(true);
  };
  $('#showGenre', view).onchange = event => { route.genre = genre = event.target.value; load(true); };
  paintSort();
  await load(true);
}

async function renderSection(view, route, alive) {
  view.classList.add('catalog-view');
  if (route.key === 'tvshows' && route.source === 'rutube') return renderRutubeShows(view, route, alive);
  if (route.key === 'tvshows' && route.source === 'vk') return renderVkShows(view, alive);
  if (route.key === 'tvshows') return renderLumaShows(view, route, alive);
  const animeon = route.key === 'anime' && route.source !== 'tmdb';
  if (!animeon) return renderMediaCatalog(view, route, alive);
  if (!route.browse && !route.genre && !route.sort && !route.feed && !route.status) return renderAnimeHome(view, alive);

  const title = route.feed === 'alltime' ? 'Популярное за всё время' : route.feed === 'top100' ? 'Топ-100 AnimeOn' : route.feed === 'ongoingCurrent' ? 'Онгоинги' : route.feed === 'recent' ? 'Новые серии' : route.feed === 'new' ? 'Популярные новинки' : route.status === 'ongoing' ? 'Онгоинги' : 'Аниме';
  let sort = ['rating', 'year'].includes(route.sort) ? route.sort : 'popular';
  let genre = route.genre || '';
  view.innerHTML = '<header class="catalog-intro catalog-intro-library"><h1>' + title + '</h1></header>' +
    '<div class="filters catalog-toolbar catalog-browse-toolbar">' + animeProviders('animeon') + '<div class="seg" id="sortSeg" aria-label="Сортировка"><span class="ind"></span><button type="button" data-s="popular">Популярные</button><button type="button" data-s="rating">Рейтинг</button><button type="button" data-s="year">Новинки</button></div>' +
    '<button type="button" class="pill catalog-genre-trigger" data-anime-genres aria-label="Выбрать жанры"><span class="catalog-genre-value"></span><span class="catalog-genre-arrow" aria-hidden="true"></span></button>' +
    '</div><div class="grid" id="grid"></div><div class="more" id="more"></div>';
  const grid = $('#grid', view), more = $('#more', view), sortSeg = $('#sortSeg', view), genreButton = $('[data-anime-genres]', view);
  let page = 1, generation = 0, busy = false, done = false;
  function paintFilters() {
    $$('button', sortSeg).forEach(button => {
      const selected = button.dataset.s === sort;
      button.classList.toggle('on', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    segIndicator(sortSeg);
    genreButton.classList.toggle('on', Boolean(genre));
    $('.catalog-genre-value', genreButton).textContent = genre ? genreSummary(genre) : 'Все жанры';
  }
  async function load(reset = false) {
    if (!reset && (busy || done)) return;
    const token = ++generation;
    busy = true;
    if (reset) { page = 1; done = false; grid.innerHTML = skelCards(12); }
    more.innerHTML = '<div class="spin"></div>';
    const result = await window.lift.aoCatalog({ page, limit: 30, sort, genre, status: route.status, feed: route.feed }).catch(() => ({ error: 'NETWORK' }));
    if (!alive() || token !== generation) return;
    busy = false;
    if (page === 1) grid.innerHTML = '';
    if (result.error) {
      more.innerHTML = '<button type="button" class="btn ghost" data-catalog-retry>Повторить загрузку</button>';
      $('[data-catalog-retry]', more).onclick = () => load(page === 1);
      return;
    }
    const items = result.items || [];
    grid.insertAdjacentHTML('beforeend', items.map((item, i) => cardHTML(aoListToLuma(item), Math.min(i, 14))).join(''));
    wireCards(grid);
    done = items.length < 30 || (Number(result.total) > 0 && page * 30 >= Number(result.total));
    page++;
    more.innerHTML = done ? '' : '<button type="button" class="btn ghost" data-catalog-continue>Загрузить ещё</button>';
    if (done && !grid.childElementCount) grid.innerHTML = '<div class="empty" style="grid-column:1/-1"><h3>Ничего не найдено</h3></div>';
    $('[data-catalog-continue]', more)?.addEventListener('click', () => load());
    if (!done) observer.observe(more);
  }
  const observer = new IntersectionObserver(entries => {
    if (!alive()) { observer.disconnect(); return; }
    if (entries.some(entry => entry.isIntersecting) && $('[data-catalog-continue]', more)) {
      observer.unobserve(more);
      load();
    }
  }, { root: $('#main'), rootMargin: '900px' });
  sortSeg.onclick = event => {
    const button = event.target.closest('[data-s]');
    if (!button || button.dataset.s === sort) return;
    if (route.feed) { delete route.feed; view.querySelector('header h1').textContent = 'Аниме'; }
    route.sort = sort = button.dataset.s;
    paintFilters();
    load(true);
  };
  genreButton.onclick = () => openAnimeGenres(genre.split(',').filter(Boolean), selected => {
    if (route.feed) { delete route.feed; view.querySelector('header h1').textContent = 'Аниме'; }
    route.genre = genre = selected.join(',');
    paintFilters();
    load(true);
  });
  wireAnimeProviders(view);
  paintFilters();
  await load(true);
}

/* ================= избранное / история ================= */
async function renderFavs(view) {
  view.innerHTML = libraryHeader('Избранное', state.favs.length ? `<span class="library-count">Сохранено <b>${state.favs.length}</b></span>` : '');
  view.innerHTML += `<div class="filters catalog-toolbar library-toolbar" role="group" aria-label="Случайный выбор">
    ${personFilter('randomScope', 'Источник случайного выбора', [['favorites', 'Из избранного'], ['catalog', 'Из каталога']])}
    ${personFilter('randomKind', 'Категория случайного выбора', [['all', 'Все категории'], ['films', 'Фильмы'], ['series', 'Сериалы'], ['cartoons', 'Мультфильмы'], ['anime', 'Аниме']])}
    <label class="utility-check library-check"><input type="checkbox" id="randomUnseen"> Только не открывавшиеся</label><button class="btn ghost" id="randomFavorite">${utilityIcon('dice')}Случайный выбор</button></div>`;
  view.innerHTML += state.favs.length ? `<div class="grid library-grid">${state.favs.map((it, i) => cardHTML(it, Math.min(i, 14), { del: true })).join('')}</div>` : libraryEmpty('Избранное пусто','Добавьте фильм или сериал в избранное на его странице.','heart');
  wireLibraryCatalog(view);
  wirePersonFilter($('#randomScope'), () => {});
  wirePersonFilter($('#randomKind'), () => {});
  $('#randomFavorite').onclick = async (e) => {
    const button = e.currentTarget, kind = $('#randomKind').dataset.value, unseen = $('#randomUnseen').checked, scope = $('#randomScope').dataset.value;
    const requestToken = navToken;
    const allowed = (it) => (kind === 'all' || SEC_BY_TYPE[it.type] === kind) && (!unseen || !wasOpened(it));
    let choices = state.favs.filter(allowed);
    if (scope === 'catalog') {
      button.disabled = true;
      try {
        const shuffle = list => { const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a; };
        const kinds = shuffle(kind === 'all' ? ['films', 'series', 'cartoons', 'anime', 'tvshows'] : [kind]);
        choices = [];
        for (const selectedKind of kinds) {
          if (requestToken !== navToken) return;
          for (const page of shuffle([1,2,3,4,5,6,7,8]).slice(0,3)) {
            const result = await window.lift.tmdbMediaSearch('', { section: selectedKind, page, requireArtwork: true }).catch(() => null);
            choices = (result?.items || []).map(tmdbMediaCard).filter(item => !unseen || !wasOpened(item));
            if (choices.length || requestToken !== navToken) break;
          }
          if(choices.length)break;
        }
      } catch { choices = []; }
      finally { button.disabled = false; }
    }
    if (requestToken !== navToken) return;
    if (!choices.length) { toast('Подходящих тайтлов не нашлось. Попробуйте ещё раз или измените фильтр.'); return; }
    const chosen = choices[Math.floor(Math.random() * choices.length)];
    go({ name: 'details', id: chosen.routeId || chosen.id, movie: chosen._tmdbSummary, lookupLuma: Boolean(chosen._tmdbSummary) });
  };
  wireLibraryCards(view, 'Убрать из избранного');
  view.onclick = (e) => {
    const d = e.target.closest('[data-del]');
    if (d) { e.stopPropagation(); removeLibraryEntry('favs', 'f', idOf(d.dataset.del)); updateBadges(); render(currentRoute); }
  };
}
async function animeHistoryCards(items, getAnimeInfo = slug => window.lift.aoInfo(slug).catch(() => null)) {
  return Promise.all(items.map(async item => {
    if (!item.aoSlug) return item;
    const ao = await getAnimeInfo(item.aoSlug);
    return ao ? { ...item, name:ao.title, origin_name:ao.titleOrig, poster:ao.poster, year:ao.year, type:ao.type } : item;
  }));
}
async function renderHistory(view, _route, alive) {
  view.innerHTML = libraryHeader('История', state.history.length ? `<button class="btn ghost" id="libraryActivity">Вся активность ${utilityIcon('chev')}</button>` : '');
  if (!state.history.length) { view.innerHTML += libraryEmpty('История пуста','Начните смотреть, и Luma запомнит, где вы остановились.','clock'); wireLibraryCatalog(view); return; }
  view.innerHTML += '<div class="grid library-grid" id="historyGrid"></div>';
  view.querySelector('#libraryActivity').onclick=()=>go({name:'activity'});
  const paint = items => { const grid = $('#historyGrid', view); if (!grid) return; grid.innerHTML = items.map((it, i) => cardHTML(it, Math.min(i, 14), { del: true, sub: it.season ? (it.aoSlug || String(it.id).startsWith('ao:') ? `${it.episode} серия` : `${it.season} сезон · ${it.episode} серия`) : '' })).join(''); wireLibraryCards(grid, 'Убрать из истории'); };
  const snapshot = state.history.slice(); paint(snapshot);
  animeHistoryCards(snapshot).then(items => { if (alive() && state.history.length === snapshot.length && state.history.every((h, i) => h === snapshot[i])) paint(items); });
  view.onclick = (e) => {
    const d = e.target.closest('[data-del]');
    if (d) { e.stopPropagation(); removeLibraryEntry('history', 'h', idOf(d.dataset.del)); render(currentRoute); }
  };
}

/* ================= страница фильма ================= */
function seasonsOf(d) {
  const e = d.episodes; if (!e || typeof e !== 'object') return [];
  return Object.keys(e).sort((a, b) => a - b).map((k) => ({ season: k, episodes: [...e[k]].sort((a, b) => a - b) }));   // источник иногда отдаёт серии вперемешку (у «Очень странных дел» 5-й сезон: 8,7,6,…,1,9)
}
// Episode zero is often a trailer or special. Keep it selectable and resumable.
function initialEpisode(d, episodes = []) {
  if (d._ao || isAnimeTitle(d)) return episodes[0];
  return episodes.find(e => Number(e) > 0) ?? episodes[0];
}
function franchiseCollectionLabel(value) {
  const raw = String(value || '').trim();
  const stem = raw.replace(/\s*\((?:коллекция|collection)\)$|\s+collection$/iu, '').trim();
  const title = stem === raw ? stem : stem.replace(/\s*\|+$/u, '').trim();
  const providerTag = title !== raw && /\s+\[([^\[\]]+)\]$/u.exec(title);
  const qualifier = /\s+\((квм|mcu|тв|tv|перезапуск|reboot)\)(?:\s+([ivx]+))?$/iu.exec(title);
  const suffix = providerTag || qualifier;
  const base = suffix ? title.slice(0, suffix.index).trim() : title;
  const labels = { квм: 'Киновселенная Marvel', mcu: 'Киновселенная Marvel', tv: 'ТВ', тв: 'ТВ', reboot: 'Перезапуск', перезапуск: 'Перезапуск' };
  const tag = suffix?.[1]?.trim() || '';
  const key = tag.toLowerCase();
  const context = tag ? [Object.hasOwn(labels, key) ? labels[key] : tag, suffix[2]?.toUpperCase()].filter(Boolean).join(' ') : '';
  return { title: base || 'Фильмы франшизы', context };
}
function animeonTvChain(ao) {
  const f = ao?.franchise;
  if (!f?.currentId || !f.nodes?.length) return [{ id: f?.currentId, slug: ao.slug }];
  const nodes = new Map(f.nodes.filter(n => n.slug && n.inBase && String(n.kind).toLowerCase() === 'tv').map(n => [String(n.id), n]));
  const id = String(f.currentId);
  if (!nodes.has(id)) return [{ id, slug: ao.slug }];
  const out = new Map(), incoming = new Map();
  const baseTitle = (name) => String(name || '').toLowerCase().replace(/ё/g, 'е').split(':')[0]
    .replace(/\s*\[(?:тв|tv)[-\s]*\d+\]/gi, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const sameSeries = (a, b) => a === b || (a.startsWith(b + ' ') && /^\d{1,2}$/.test(a.slice(b.length + 1))) || (b.startsWith(a + ' ') && /^\d{1,2}$/.test(b.slice(a.length + 1))) || (a.replace(/ \d{1,2}$/, '') === b.replace(/ \d{1,2}$/, '') && / \d{1,2}$/.test(a) && / \d{1,2}$/.test(b));
  for (const link of f.links || []) {
    let from = String(link.sourceId), to = String(link.targetId);
    if (link.relation === 'prequel') [from, to] = [to, from];
    else if (link.relation !== 'sequel') continue;
    if (!nodes.has(from) || !nodes.has(to) || from === to) continue;
    // A direct sequel can be a different series (e.g. Boruto after Naruto).
    // Only group titles whose series names agree; leave ambiguous links in the franchise.
    const a = baseTitle(nodes.get(from).name), b = baseTitle(nodes.get(to).name);
    if (!a || !b || !sameSeries(a, b)) continue;
    // Two independently long-running releases can be distinct series rather
    // than seasons; keep their relationship in the franchise instead of guessing.
    if (Number(nodes.get(from).eps) >= 100 && Number(nodes.get(to).eps) >= 100) continue;
    if (!out.has(from)) out.set(from, new Set()); out.get(from).add(to);
    if (!incoming.has(to)) incoming.set(to, new Set()); incoming.get(to).add(from);
  }
  let root = id; const seen = new Set([root]);
  while (incoming.get(root)?.size === 1) {
    const prev = [...incoming.get(root)][0];
    if (out.get(prev)?.size !== 1 || seen.has(prev)) break;
    root = prev; seen.add(root);
  }
  const chain = [], visited = new Set(); let current = root;
  while (!visited.has(current) && chain.length < 30) {
    visited.add(current); chain.push(nodes.get(current));
    if (out.get(current)?.size !== 1) break;
    const next = [...out.get(current)][0];
    if (incoming.get(next)?.size !== 1) break;
    current = next;
  }
  return chain.some(n => String(n.id) === id) ? chain : [nodes.get(id)];
}
// A season in Luma can correspond to a separate AnimeOn title. Follow only an
// unambiguous chain of TV sequels; films, recaps and branches are not seasons.
function animeonSeasonSlugs(ao, seasons) {
  const mapping = new Map();
  if (!ao?.slug || !seasons.length) return mapping;
  const chain = animeonTvChain(ao), start = chain.findIndex(n => n.slug === ao.slug);
  let cursor = start;
  for (let i = 0; i < seasons.length && start >= 0 && cursor < chain.length; i++) {
    if (Number(seasons[i].season) !== Number(seasons[0].season) + i) break;
    const count = seasons[i].episodes?.length || 0;
    // Different catalogues may omit a special or split an arc into a separate
    // title. Never map a season to an unrelated-length part just by position.
    if (count) {
      if (i === 0 && (!Number(chain[cursor].eps) || Math.abs(Number(chain[cursor].eps) - count) > 1)) break;
      while (cursor < chain.length && Number(chain[cursor].eps) > 0 && Math.abs(Number(chain[cursor].eps) - count) > 1) cursor++;
      if (cursor >= chain.length || !Number(chain[cursor].eps)) break;
    }
    mapping.set(String(seasons[i].season), chain[cursor++].slug);
  }
  return mapping;
}
async function animeonForSeason(d, seasons, season) {
  if (!d._ao) return null;
  if (!season || seasons.length <= 1) return d._ao;
  const slug = d._aoSeasonMap?.[String(season)] || animeonSeasonSlugs(d._ao, seasons).get(String(season));
  if (!slug) return null;
  if (slug === d._ao.slug) return d._ao;
  d._aoSeasonCache ||= {};
  if (!d._aoSeasonCache[slug]) d._aoSeasonCache[slug] = await window.lift.aoInfo(slug).catch(() => null);
  return d._aoSeasonCache[slug];
}
// Match a reserve player only when title, year and episode layout agree.
async function lumaReserveForAnime(ao, episode) {
  if (!ao?.slug) return null;
  const norm = s => String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/\s*\[(?:тв|tv)[-\s]*\d+\]/gi, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const chain = animeonTvChain(ao), rootNode = chain[0];
  const root = rootNode?.slug && rootNode.slug !== ao.slug ? await window.lift.aoInfo(rootNode.slug).catch(() => null) : ao;
  const candidates = [];
  for (const source of [ao, root]) {
    if (!source?.title) continue;
    const aliases = [source.title, source.titleOrig, chain.find(n => n.slug === source.slug)?.name].filter(Boolean);
    const queries = [...new Set(aliases.map(s => s.replace(/\s*\[(?:ТВ|TV)[-\s]*\d+\]/gi, '')))];
    const pages = await Promise.all(queries.map(query => search(query).catch(() => [])));
    for (const results of pages) {
      for (const hit of results) {
        if (!isAnime(hit) || !hit.year || !source.year || Math.abs(Number(hit.year) - Number(source.year)) > 1) continue;
        if (!aliases.some(alias => norm(alias) && (norm(hit.name) === norm(alias) || norm(hit.origin_name) === norm(alias)))) continue;
        if (!candidates.some(x => x.hit.id === hit.id)) candidates.push({ hit, source });
      }
    }
  }
  for (const { hit, source } of candidates) {
    const detail = await info(hit.id).catch(() => null);
    if (!detail?.iframe_uri) continue;
    if (ao.type === 6 && source.slug === ao.slug) return { url:detail.iframe_uri, season:null, catalogId:detail.id };
    const seasons = seasonsOf(detail);
    if (source.slug === ao.slug && seasons.length === 1 && Math.abs(seasons[0].episodes.length - ao.episodes.length) <= 1 && seasons[0].episodes.some(e => String(e) === String(episode))) return { url:detail.iframe_uri, season:seasons[0].season, catalogId:detail.id };
    if (root && source.slug === root.slug) {
      const mapping = animeonSeasonSlugs(root, seasons);
      const found = [...mapping.entries()].find(([, slug]) => slug === ao.slug);
      const target = found && seasons.find(s => String(s.season) === found[0]);
      if (target?.episodes.some(e => String(e) === String(episode))) return { url:detail.iframe_uri, season:target.season, catalogId:detail.id };
    }
  }
  return null;
}
// В первой карточке Animeon показывает один кадр тайтла. Не запускаем
// автосмену: на тяжёлых удалённых изображениях она вызывает фризы UI.
function startCinematic() {}
function startDetailTrailer(view, item, alive) {
  stopDetailTrailer();
  const bg=view.querySelector('.det-bg'), main=$('#main');
  if (!bg || !item.year || optGet('luma.backgroundTrailers','1') === '0' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let disposed=false, finished=false, frame=null, pending=false, generation=0, timer=null, videoId='', stopYoutube=null;
  const eligible=()=>!disposed&&alive()&&!document.hidden&&$('#player').classList.contains('hidden')&&$('#trailerModal').classList.contains('hidden');
  const remove=()=>{generation++;clearTimeout(timer);timer=null;pending=false;stopYoutube?.();stopYoutube=null;if(frame){frame.remove();frame=null;}};
  const youtubeBackground=async(attempt)=>{
    const list=await window.lift.trailers({name:item.name,origin:item.origin,year:item.year,anime:item.anime,tmdb:item.tmdb,kind:item.kind}).catch(()=>[]);
    const clip=(list||[]).find(t=>t.src==='youtube'&&/^[\w-]{11}$/.test(t.id||''));
    if(!eligible()||attempt!==generation)return;
    if(!clip){finished=true;return;}
    stopYoutube = window.playYoutubeTrailer({
      id: clip.id, background: true,
      usable: () => eligible() && attempt === generation,
      loading() {}, loaded() {},
      mount(guest) {
        frame = guest;
        guest.className = 'det-trailer';
        guest.tabIndex = -1;
        guest.setAttribute('aria-hidden', 'true');
        bg.append(guest);
      },
      started: guest => guest.classList.add('ready'),
      failed() { finished = true; frame = null; }
    });
  };
  const update=()=>{
    if(!eligible()){remove();return;}
    if(frame||pending||finished||timer||stopYoutube)return;
    timer=setTimeout(async()=>{
      timer=null;if(!eligible())return;
      pending=true;const attempt=++generation;
      try {
        if(!videoId){
          const list=await window.lift.rutubeTrailers({name:item.name,origin:item.origin,year:item.year,anime:item.anime}).catch(()=>[]);
          if(!eligible()||attempt!==generation)return;
          const candidate=(Array.isArray(list)?list:[]).find(t=>t.src==='rutube'&&/^[a-f0-9]{32}$/i.test(t.id||'')&&/(?:трейлер|trailer|тизер|teaser)/i.test(t.title||'')&&Number(t.duration)>=15&&Number(t.duration)<=420);
          if(!candidate){await youtubeBackground(attempt);return;}videoId=candidate.id;
        }
        const stream=await window.lift.rutubeStream(videoId).catch(()=>null);
        if(!eligible()||attempt!==generation)return;
        if(!stream){await youtubeBackground(attempt);return;}
        frame=document.createElement('iframe');frame.className='det-trailer';frame.tabIndex=-1;frame.setAttribute('aria-hidden','true');
        const page=new URL('background-trailer.html',location.href);page.hash=new URLSearchParams({src:stream}).toString();frame.src=page.href;bg.append(frame);
      } finally { if(attempt===generation)pending=false; }
    },1800);
  };
  update();
  const changes=new MutationObserver(update);changes.observe($('#player'),{attributes:true,attributeFilter:['class']});changes.observe($('#trailerModal'),{attributes:true,attributeFilter:['class']});
  const onMessage=e=>{if(!frame||e.source!==frame.contentWindow)return;if(e.data?.lumaBackground==='ready')frame.classList.add('ready');if(e.data?.lumaBackground==='end'){finished=true;remove();}else if(e.data?.lumaBackground==='error'){remove();if(eligible()){pending=true;const attempt=++generation;youtubeBackground(attempt).catch(()=>{}).finally(()=>{if(attempt===generation)pending=false;});}}};
  document.addEventListener('visibilitychange',update);window.addEventListener('message',onMessage);
  stopDetailTrailer=()=>{disposed=true;remove();changes.disconnect();document.removeEventListener('visibilitychange',update);window.removeEventListener('message',onMessage);stopDetailTrailer=()=>{};};
}
async function renderDetails(view, route, routeAlive) {
  let abandoned = false, opening = true;
  const alive = () => !abandoned && routeAlive();
  const loading = '<div class="empty" id="detailLoading" role="status"><div class="spin" style="margin:0 auto" aria-label="Загружаем карточку"></div></div>';
  const maxWait = tm.slow ? 24000 : 18000;
  const openingDeadline = Date.now() + maxWait;
  function withDeadline(promise, milliseconds) {
    let timer;
    const deadline = new Promise(resolve => { timer = setTimeout(() => resolve(null), milliseconds); });
    return Promise.race([promise, deadline]).finally(() => clearTimeout(timer));
  }
  function showOpeningError(message) {
    if (!alive()) return;
    const status = $('#detailLoading', view);
    if (!status) return;
    status.innerHTML = `<h3>${esc(message)}</h3><button class="btn ghost" type="button" data-detail-open-retry>Повторить</button>`;
    $('[data-detail-open-retry]', status).onclick = () => {
      abandoned = true;
      renderDetails(view, route, routeAlive);
    };
  }
  view.innerHTML = loading;
  const identity = tmdbIdentity(route.id);
  const hasSummary = identity && route.movie?.id === identity.id && route.movie.title && route.movie.date?.slice(0, 4);
  let d;
  try {
    d = hasSummary ? tmdbTitle(route.movie, identity) : await withDeadline(info(route.id, route.movie), maxWait);
  } catch {
    showOpeningError('Не удалось загрузить фильм');
    return;
  }
  if (!alive()) return;
  if (!d) { showOpeningError('Не удалось загрузить фильм вовремя'); return; }
  const tmdbPage = Boolean(d._tmdb);
  const fullRequest = hasSummary ? info(route.id).catch(() => null) : null;
  let playback = d;
  const canCheckLuma = tmdbPage && route.lookupLuma !== false && Boolean(d.year);
  const firstLumaLookup = canCheckLuma ? findLumaTitle(d) : null;
  // Старые избранные/история могут вести на числовую карточку Luma.
  // Перенаправляем только при точном совпадении названия и года.
  if (isAnime(d) && !String(d.id).startsWith('ao:')) {
    const remembered = state.history.find(h => String(h.routeId) === String(d.id) && h.aoSlug);
    const match = remembered ? { slug: remembered.aoSlug } : await window.lift.aoMatch({ name:d.name, origin:d.origin_name || d.info?.name_eng, year:d.year }).catch(() => null);
    if (!alive()) return;
    const norm = s => String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/\s*\[(?:тв|tv)[-\s]*\d+\]/gi, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    const matchNames = [match?.title, match?.titleOrig, ...(match?.aliases || [])].map(norm).filter(Boolean);
    const exact = remembered || (match && [norm(d.name), norm(d.origin_name || d.info?.name_eng)].some(name => matchNames.includes(name)) && (!match.year || !d.year || Math.abs(Number(match.year)-Number(d.year)) <= 1));
    if (match?.slug && exact) {
      const legacy = state.history.find(h => String(h.id) === String(d.id) || String(h.routeId) === String(d.id));
      const mapped = !remembered && legacy?.season ? animeonSeasonSlugs(match, seasonsOf(d)).get(String(legacy.season)) : '';
      if (!remembered && legacy?.season && seasonsOf(d).length > 1 && !mapped) {
        view.innerHTML = '<div class="empty"><h3>Не удалось определить часть AnimeOn</h3>История и сохранённое место остались на устройстве. Найдите нужный тайтл в поиске AnimeOn.</div>'; return;
      }
      const targetId = `ao:${mapped || match.slug}`;
      animeLegacyAliases.set(targetId, d.id);
      go({ ...route, id:targetId, legacyId:d.id }, { replace:true }); return;
    }
    if (route.tmdbFallback) {
      go({ name: 'details', ...route.tmdbFallback, detailTab: route.detailTab, lookupLuma: false }, { replace: true });
      return;
    }
    view.innerHTML = '<div class="empty"><h3>Аниме не найдено в AnimeOn</h3>Старая запись сохранена. Попробуйте найти тайтл по другому названию.</div>'; return;
  }
  if (route.legacyId) d._legacyId = route.legacyId;
  if (String(d.id).startsWith('ao:') && !animeLegacyAliases.has(String(d.id))) {
    const clean = s => String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/\s*\[(?:тв|tv)[-\s]*\d+\]/gi, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    const oldFavorite = state.favs.find(f => !String(f.id).startsWith('ao:') && isAnime(f) && f.year && d.year && Math.abs(Number(f.year)-Number(d.year)) <= 1 && clean(f.name) && clean(f.name) === clean(d.name));
    if (oldFavorite) animeLegacyAliases.set(String(d.id), oldFavorite.id);
  }
  let inf = d.info || {};
  const stillAlternatives = new Map(Object.values(d._ao?.episodeStillAlternatives || {})
    .map(urls => [urls[0], urls]));
  const animeStills = [...new Set([...Object.values(d._ao?.episodeStills || {}), ...(d._ao?.stills || [])])]
    .filter(src => /^https:\/\//i.test(src)).slice(0, 12);

  let T = tmdbPage ? { ...d._tmdb, tmdb: d._tmdb.id } : null;
  let R = null, bdSrc = '', logoSrc = '', tmRequest = null;
  if (!tmdbPage && tm.has) {
    const ao = d._ao, franchise = ao?.franchise;
    const entry = franchise?.nodes?.find(node => String(node.id) === String(franchise.currentId));
    const aliases = [ao?.title, ...(ao?.aliases || []), entry?.name].filter(Boolean);
    tmRequest = window.lift.tmdbFind({
      name: d.name, origin_name: d.origin_name || inf.name_eng, year: d.year, type: d.type, aliases,
      animeSeasonStart: entry?.date, animeEpisodeCount: ao?.episodesTotal || ao?.episodesAvailable
    }).catch(() => null);
  }
  const extraRates = () => R ? [
    R.lb ? `<span class="rate lb ${rateClass(R.lb.value * 2)}" data-ext="${esc(R.lb.url)}" style="cursor:pointer" title="Letterboxd · ${Number(R.lb.count).toLocaleString('ru')} оценок (из 5)">${brandIcon('lb')}<b>${R.lb.value.toFixed(1)}</b></span>` : '',
    R.rt != null ? `<span class="rate rt ${R.rt >= 60 ? 'hi' : 'lo'}" title="Rotten Tomatoes: рейтинг критиков">${brandIcon('rt')}<b>${R.rt}%</b></span>` : '',
    R.mc != null ? `<span class="rate mc ${R.mc >= 61 ? 'hi' : R.mc >= 40 ? 'mid' : 'lo'}" title="Metacritic: оценка критиков">${brandIcon('mc')}<b>${R.mc}</b></span>` : ''
  ].join('') : '';
  let metadataSeasons = seasonsOf(d);
  let seasons = metadataSeasons;
  const providerSeasons = () => metadataSeasons.length ? metadataSeasons : seasons;
  const seriesId = watchIdFor(d, 'auto', d._ao);
  const storedHistory = String(d.id).startsWith('ao:')
    ? state.history.find(h => h.aoSlug === d._ao?.slug || (h.id === seriesId && (!h.aoSlug || h.aoSlug === d._ao?.slug)))
    : state.history.find((h) => h.id === seriesId && (!d._aoCurrentSeason || d._aoCurrentSeason === '1' || String(h.season) === d._aoCurrentSeason));
  const lastH = storedHistory && String(d.id).startsWith('ao:') && seasons.length ? { ...storedHistory, _legacySeason: storedHistory.season, season: seasons[0].season } : storedHistory;
  const rsm = lastH ? historyResume(lastH) : resumeInfo(seriesId);
  const watchLabel = lastH && lastH.season ? `Продолжить · ${String(d.id).startsWith('ao:') ? 'серия ' + lastH.episode : lastH.season + '×' + lastH.episode}${rsm ? ' · ' + fmtTime(rsm.t) : ''}` : (rsm ? 'Продолжить · ' + fmtTime(rsm.t) : 'Смотреть');
  const isSerial = seasons.length > 0;
  const animeAir = Date.parse(d._ao?.nextEpisodeAt || '');
  const hasAnimeAir = Number.isFinite(animeAir) && animeAir > Date.now();
  let people = d.people || {};
  let nativeDetails = null;
  let matchedAnimeon = null;
  let tmdbInfo = inf, tmdbPeople = people;
  const last = lastH;
  const list = (a) => (Array.isArray(a) && a.length ? a.join(', ') : '');
  const fact = (k, v) => v ? `<div class="fact"><small>${k}</small><b>${esc(v)}</b></div>` : '';
  const metaLine = () => {
    const time = String(inf.time || '').trim();
    const seasonCount = seasons.length && !String(d.id).startsWith('ao:') ? `${seasons.length} сез.` : '';
    const facts = [d.year, /^[-–—]$/.test(time) ? '' : time, seasonCount].filter(Boolean);
    return facts.map(value => `<span>${esc(value)}</span>`).join('<span aria-hidden="true">·</span>')
      + (inf.country || []).slice(0, 2).map(country => `<span class="chip">${esc(country)}</span>`).join('')
      + (d.quality ? `<span class="chip">${esc(d.quality)}</span>` : '');
  };
  const genresMarkup = () => {
    const anime = isAnimeTitle(d);
    const genres = anime ? (d._ao || matchedAnimeon)?.genres : inf.genre;
    const section = anime ? 'anime' : SEC_BY_TYPE[d.type] || 'films';
    return (genres || []).map(genre => `<button type="button" class="chip genre" data-genre="${esc(genre)}" data-sec="${section}" title="Популярное в жанре «${esc(genre)}»">${esc(genre)}</button>`).join('');
  };
  const initialGenres = genresMarkup();
  function paintDetailGenres() {
    const row = $('#detailGenres', view);
    const chips = genresMarkup();
    row.innerHTML = chips;
    row.classList.toggle('hidden', !chips);
  }
  const ratingsMarkup = () => {
    const kp = Number(d.kp_rating), im = Number(d.imdb_rating), tmdbRating = Number(T?.rating);
    return `${kp ? `<span class="rate kp ${rateClass(kp)}" title="Кинопоиск">${brandIcon('kp')}<b>${kp.toFixed(1)}</b></span>` : ''}
      ${im ? `<span class="rate imdb ${rateClass(im)}" title="IMDb">${brandIcon('imdb')}<b>${im.toFixed(1)}</b></span>` : ''}
      ${tmdbPage && !kp && !im && tmdbRating > 0 ? `<span class="rate tmdb ${rateClass(tmdbRating)}" title="TMDB">${brandIcon('tmdb')}<b>${tmdbRating.toFixed(1)}</b></span>` : ''}
      ${d._ao?.rating ? `<span class="rate ${rateClass(d._ao.rating)}" title="Shikimori">${brandIcon('shikimori')}<b>${Number(d._ao.rating).toFixed(1)}</b></span>` : ''}
      ${extraRates()}
      ${d.views ? `<span class="views" style="color:var(--muted);font-size:13px">${Number(d.views).toLocaleString('ru')} просмотров</span>` : ''}`;
  };
  const sloganText = () => {
    const slogan = String(inf.slogan || '').trim().replace(/^[«“"]+|[»”"]+$/g, '');
    return slogan && !/^[-–—]$/.test(slogan) ? `«${slogan}»` : '';
  };

  view.insertAdjacentHTML('beforeend', `<div class="det hidden">
    <div class="det-bg">${d.poster ? `<div style="background-image:url('${esc(d.poster)}')"></div>` : ''}</div>
    <div class="det-top">
      <div class="det-poster" id="dPoster"><span class="poster-mark">${ico('film')}</span><img alt="${esc(d.name)}"></div>
      <div class="det-info">
        <div class="det-type" style="--i:0">${TYPES[d.type] || ''}${inf.age ? ' · ' + inf.age + '+' : ''}</div>
        <h1 style="--i:1">${esc(d.name)}</h1>${d._ao && /\[(?:ТВ|TV)[^\]]+\]/i.test(d.name||'')?`<div class="anime-edition">${esc(d.name)}</div>`:''}
        <div class="det-orig" style="--i:2">${esc(d.origin_name || inf.name_eng || '')}${d._aoCurrentSeason && seasons.length > 1 ? ` · Сезон ${esc(d._aoCurrentSeason)}` : ''}</div>
        ${d._aoSeasonLoadIncomplete ? '<div class="hint">Не удалось достоверно объединить все сезоны. Другие части доступны в порядке франшизы.</div>' : ''}
        <div id="episodeCountdownSlot" style="--i:2"></div>
        <div class="meta" id="detailMeta" style="--i:3">${metaLine()}</div>
        <div class="meta${initialGenres ? '' : ' hidden'}" id="detailGenres" style="--i:4;margin-top:12px">${initialGenres}</div>
        <div class="hint" id="tmdbHint" style="--i:5;margin:10px 0 0" hidden></div>
        <div class="det-rates" style="--i:5">${ratingsMarkup()}</div>
        <div class="det-slogan" style="--i:6"${sloganText() ? '' : ' hidden'}>${esc(sloganText())}</div>
        <div class="row-btns det-btns" style="--i:7">
          ${tmdbPage ? `<button class="btn primary" id="${canCheckLuma ? 'bWatchPending' : 'bWatchSources'}" aria-haspopup="dialog">${ico('play')}Смотреть</button>` : `<button class="btn primary" id="bWatch">${ico('play')}${watchLabel}</button>`}
          <button class="btn ghost source-switch-trigger" id="bSourceMenu" hidden>Источник</button>
          <button class="btn ghost det-mini" id="bRutube" aria-label="Rutube"><img src="assets/rutube-icon.svg" alt=""><span>Rutube</span></button>
          <button class="btn ghost det-mini" id="bVk" aria-label="VK Видео"><img src="assets/vk-video.svg" alt=""><span>VK Видео</span></button>
          ${canCheckLuma || (rsm && !tmdbPage) ? `<button class="btn ghost det-mini${canCheckLuma ? ' hidden' : ''}" id="bStart" aria-label="С начала">${ico('play')}<span>С начала</span></button>` : ''}
          <button class="btn ghost det-mini" id="bTrailer" aria-label="Трейлер">${ico('trailer')}<span>Трейлер</span></button>
          <button class="btn ghost det-mini" id="bTorr" aria-label="Торренты">${ico('magnet')}<span>Торренты</span></button>
          <button class="btn ghost det-mini fav ${isFav(d.id) ? 'on' : ''}" id="bFav" aria-label="В избранное" aria-pressed="${isFav(d.id)}" title="${isFav(d.id)?'Убрать из избранного':'В избранное'}">${ico('heart')}<span>${isFav(d.id) ? 'В избранном' : 'В избранное'}</span></button>
        </div>
        <div class="src-row" id="aoSrcRow" style="--i:8"></div>
      </div>
    </div>
    <div class="tabs" id="tabs"><span class="ind"></span></div>
    <div class="tab-body" id="tabBody"></div>
  </div>`);
  function showEpisodeCountdown(next) {
    const slot=$('#episodeCountdownSlot',view);
    if(!alive() || !slot)return;
    clearInterval(episodeCountdownTimer);episodeCountdownTimer=null;
    let target, dateOnly=false, source, episodeLabel='';
    if(hasAnimeAir){target=animeAir;source='AnimeOn';}
    else if(!d._ao && /^\d{4}-\d{2}-\d{2}$/.test(String(next?.date || ''))) {
      const [year,month,day]=next.date.split('-').map(Number), local=new Date(year,month-1,day);
      if(local.getFullYear()!==year || local.getMonth()!==month-1 || local.getDate()!==day){slot.innerHTML='';return;}
      target=local.getTime();dateOnly=true;source='TMDB';
      episodeLabel=[next.season != null ? `${next.season} сезон` : '',next.episode != null ? `${next.episode} серия` : ''].filter(Boolean).join(' · ');
      const today=new Date();today.setHours(0,0,0,0);
      if(target<today.getTime()){slot.innerHTML='';return;}
    } else {slot.innerHTML='';return;}
    const date=new Date(target).toLocaleString('ru-RU',dateOnly ? {day:'numeric',month:'long',year:'numeric'} : {day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'});
    const subtitle=[episodeLabel,date,`по ${source}`].filter(Boolean).join(' · ');
    slot.innerHTML=`<div class="ao-air" id="aoCountdown"><div><b>Следующая серия</b><span>${esc(subtitle)}</span></div><div class="ao-air-time" aria-label="${dateOnly ? 'Время до дня эфира' : 'Время до эфира'}"><span><b data-air="days">—</b><small>дней</small></span><span><b data-air="hours">—</b><small>часов</small></span><span><b data-air="minutes">—</b><small>мин</small></span><span><b data-air="seconds">—</b><small>сек</small></span></div><small class="ao-air-note">${dateOnly ? 'Отсчёт до начала дня эфира; точное время неизвестно' : 'Озвучка может появиться позже'}</small></div>`;
    const countdown=$('#aoCountdown',view);
    const tick=()=>{
      if(!alive() || !countdown?.isConnected){clearInterval(episodeCountdownTimer);episodeCountdownTimer=null;return;}
      if(document.hidden)return;
      const seconds=Math.max(0,Math.floor((target-Date.now())/1000));
      if(!seconds){countdown.innerHTML=`<div><b>${dateOnly ? 'Сегодня день эфира' : 'Время эфира наступило'}</b><span>${esc(subtitle)}</span></div><small class="ao-air-note">${dateOnly ? 'Точное время неизвестно' : 'Озвучка может появиться позже'}</small>`;clearInterval(episodeCountdownTimer);episodeCountdownTimer=null;return;}
      const parts={days:Math.floor(seconds/86400),hours:Math.floor(seconds/3600)%24,minutes:Math.floor(seconds/60)%60,seconds:seconds%60};
      for(const [key,value] of Object.entries(parts)){const el=countdown.querySelector(`[data-air="${key}"]`);if(el)el.textContent=String(value).padStart(2,'0');}
    };
    episodeCountdownTimer=setInterval(tick,1000);tick();
  }
  showEpisodeCountdown(T?.nextEpisode);
  wireCards(view);
  startCinematic();

  const artworkRequests = new Map();
  const cinemetaRequests = new Map();
  let artworkRevision = 0, ratingKey = '';
  let artworkReady = Promise.resolve(), ratingsReady = Promise.resolve();
  function loadArtwork(src) {
    if (!src) return Promise.resolve(null);
    if (!artworkRequests.has(src)) artworkRequests.set(src, withDeadline(new Promise(resolve => {
      const image = new Image();
      let alternate = alternateAnimeArtwork(src);
      const failed = () => {
        if (!alternate) { resolve(null); return; }
        const next = alternate;
        alternate = '';
        image.src = next;
      };
      image.onload = () => image.decode().then(() => resolve(image), failed);
      image.onerror = failed;
      image.src = src;
    }), tm.slow ? 9000 : 6000).then(image => {
      if (!image) artworkRequests.delete(src);
      return image;
    }));
    return artworkRequests.get(src);
  }
  async function loadAnimeFrame(src) {
    for (const url of stillAlternatives.get(src) || [src]) {
      const image = await loadArtwork(url);
      if (image) return image;
    }
    return null;
  }
  function refreshArtwork() {
    const revision = ++artworkRevision, art = T;
    const current = () => alive() && revision === artworkRevision;
    const fallback = () => {
      if (!art?.imdb) return Promise.resolve(null);
      const key = `${art.kind}:${art.imdb}`;
      if (!cinemetaRequests.has(key)) cinemetaRequests.set(key, withDeadline(window.lift.cinemetaArt({ imdb: art.imdb, kind: art.kind }).catch(() => null), 6000));
      return cinemetaRequests.get(key);
    };
    const showBackdrop = image => {
      if (!current() || !image || image.src === bdSrc) return;
      if (image.isConnected) image = image.cloneNode();
      bdSrc = image.src;
      const bg = $('.det-bg', view);
      bg.classList.add('bd');
      $$(':scope > .cine-frame, :scope > div', bg).forEach(node => node.remove());
      image.className = 'cine-frame on';
      image.alt = '';
      bg.prepend(image);
      if (!opening) ambient(image.src);
    };
    const showLogo = image => {
      if (!current() || !image || image.src === logoSrc) return;
      if (image.isConnected) image = image.cloneNode();
      logoSrc = d._pauseLogo = image.src;
      if (playback !== d) playback._pauseLogo = logoSrc;
      const heading = $('.det h1', view);
      image.alt = d.name;
      image.className = 'det-logo';
      heading.classList.add('has-logo');
      heading.replaceChildren(image);
      if (art?.franchiseLogo && !art.logo && !heading.nextElementSibling?.classList.contains('anime-edition')) {
        heading.insertAdjacentHTML('afterend', `<div class="anime-edition" aria-hidden="true">${esc(d.name)}</div>`);
      }
    };
    const backdropReady = loadArtwork(art?.backdrop && TMG(art.backdrop, 'w1280')).then(async image => {
      if (!current()) return;
      if (image) { showBackdrop(image); return; }
      if (bdSrc) return;
      const still = Promise.any(animeStills.slice(0, 3).map(async src => {
        const frame = await loadAnimeFrame(src);
        if (!frame) throw new Error('AnimeOn still unavailable');
        return frame;
      })).catch(() => null);
      const alternative = await fallback();
      showBackdrop(await loadArtwork(alternative?.background) || await still);
    });
    const artworkLogo = art?.logo || art?.franchiseLogo;
    const logoReady = loadArtwork(artworkLogo && TMG(artworkLogo, 'w500')).then(async image => {
      if (!current()) return;
      if (image) { showLogo(image); return; }
      if (!logoSrc) showLogo(await loadArtwork((await fallback())?.logo));
    });
    const alternatePoster = art?.poster && TMG(art.poster, 'w500');
    const preferExactPoster = art?.exactTitlePoster || (tmdbPage && !isAnimeTitle(d));
    const cataloguePoster = nativeDetails?.poster || d.poster;
    const candidates = art?.seasonPoster || preferExactPoster
      ? [alternatePoster, cataloguePoster, d.poster]
      : [cataloguePoster, d.poster, alternatePoster];
    const posterReady = (async () => {
      let image;
      for (const src of new Set(candidates)) {
        if (image || !current()) break;
        if (src) image = await loadArtwork(src);
      }
      if (!current() || !image) return;
      if (preferExactPoster && image.src === alternatePoster) {
        d.poster = alternatePoster;
        if (playback !== d) playback.poster = alternatePoster;
      }
      const holder = $('#dPoster', view), poster = $('img', holder);
      if (poster?.src !== image.src) {
        if (image.isConnected) image = image.cloneNode();
        image.alt = d.name;
        holder.classList.remove('nopic');
        if (poster) poster.replaceWith(image);
        else holder.append(image);
      }
    })();
    artworkReady = Promise.allSettled([posterReady, backdropReady, logoReady]);
  }
  function refreshRatings() {
    if (!T?.tmdb || T.animeArc) return;
    const title = { kind: T.kind, tmdb: T.tmdb, imdb: T.imdb };
    const key = [title.kind, title.tmdb, title.imdb].join(':');
    if (ratingKey === key) return;
    ratingKey = key;
    ratingsReady = withDeadline(window.lift.ratings(title).catch(() => null), tm.slow ? 12000 : 8000).then(result => {
      if (!alive() || key !== ratingKey || !result) return;
      R = result;
      $('.det-rates', view).innerHTML = ratingsMarkup();
    });
  }

  /* AnimeOn сопоставляется с карточкой Luma и становится приоритетным путём в «Авто». */
  const aoNative = String(d.id).startsWith('ao:');
  let sourceManuallySelected = false;
  const aoPromise = d._ao ? Promise.resolve(d._ao)
    : isAnime(d) ? window.lift.aoMatch({ name: d.name, origin: d.origin_name || inf.name_eng, year: d.year }).catch(() => null)
    : Promise.resolve(null);
  const activeWatch = () => {
    const mode = d._aoSrc?.mode || 'auto';
    return { id: watchIdFor(playback, mode, d._ao), source: mode, voice: d._aoSrc?.voice || '', aoSlug: d._ao?.slug || '' };
  };
  const activeHistory = () => {
    if (aoNative) {
      const slug = d._ao?.slug;
      const entry = state.history.find(h => h.aoSlug === slug || (String(h.id) === `ao:${slug}` && (!h.aoSlug || h.aoSlug === slug)) || (d._legacyId && String(h.id) === String(d._legacyId) && !h.aoSlug));
      return entry ? { ...entry, _legacySeason: entry.season, season: seasons.length ? seasons[0].season : undefined } : null;
    }
    const watchId = activeWatch().id;
    const current = state.history.find((h) => (h.id === watchId || (playback !== d && h.id === d.id)) && (!d._aoCurrentSeason || d._aoCurrentSeason === '1' || String(h.season) === d._aoCurrentSeason));
    if (current) return current;
    if (!d._aoCurrentSeason || d.id === activeWatch().id) return null;
    const legacy = state.history.find(h => h.id === d.id && String(h.season) === '1');
    return legacy ? { ...legacy, season: d._aoCurrentSeason, _legacySeason: legacy.season } : null;
  };
  function refreshWatchAction() {
    const h = activeHistory();
    const r = h ? historyResume(h) : resumeInfo(activeWatch().id);
    const label = h?.season ? `Продолжить · ${aoNative ? 'серия ' + h.episode : h.season + '×' + h.episode}${r ? ' · ' + fmtTime(r.t) : ''}` : (r ? 'Продолжить · ' + fmtTime(r.t) : 'Смотреть');
    const b = $('#bWatch', view); if (b) b.innerHTML = ico('play') + label;
    refreshSourceButton();
  }
  function paintAoSource(c) {
    const row = $('#aoSrcRow'); if (!row || row.dataset.done) return;
    row.dataset.done = '1';
    d._ao = c;
    paintDetailGenres();
    if (!c.voiceNames.length && !c.selfHosted?.available) { if (aoNative) row.innerHTML = '<div class="hint">На Animeon видео пока не появилось</div>'; else row.remove(); return; }
    if (!d._aoSrc) d._aoSrc = getWatchPref(d, c, aoNative);
    row.innerHTML = `<div class="source-switch"><span>Источник</span><div class="seg" id="aoSrcSeg"><button data-mode="auto" class="${d._aoSrc.mode === 'auto' ? 'on' : ''}">Авто</button><button data-mode="animeon2" class="${d._aoSrc.mode === 'animeon2' ? 'on' : ''}">AnimeOn 2.0</button><button data-mode="reserve" class="${d._aoSrc.mode === 'reserve' ? 'on' : ''}">Резерв</button></div></div>`
      + '';
    $$('#aoSrcRow [data-mode]').forEach((b) => b.onclick = () => {
      sourceManuallySelected = true;
      d._aoSrc.mode = b.dataset.mode;
      saveWatchPref(d, c, d._aoSrc);
      $$('#aoSrcRow [data-mode]').forEach((x) => x.classList.toggle('on', x === b));
      refreshWatchAction();
      if ($('#tabs .on')?.dataset.k === 'eps') panels.eps();
    });
    refreshWatchAction();
    if ($('#tabs .on')?.dataset.k === 'about') panels.about();
  }
  const animeSourceReady = aoPromise.then((c) => { if (c && alive()) paintAoSource(c); });

  function franchiseSeasons() {
    const entries = new Map((T?.seasonEntries || []).map(entry => [entry.season, entry]));
    for (const { season, episodes } of seasons) {
      const number = Number(season);
      if (!Number.isInteger(number) || number < 1 || !episodes.length) continue;
      entries.set(number, { ...entries.get(number), season: number, episodeCount: episodes.length, episodes });
    }
    return [...entries.values()].sort((a, b) => a.season - b.season);
  }
  let linkedFranchise = [], standaloneHasFranchise = false;
  const hasMediaFranchise = () => !isAnimeTitle(d) && (Boolean(T?.collectionId) || standaloneHasFranchise || linkedFranchise.length > 0 || franchiseSeasons().length > 1);

  /* вкладки */
  const tabs = [{ k: 'about', t: isAnimeTitle(d) ? 'Об аниме' : d.type === 4 ? 'О шоу' : [3, 5].includes(Number(d.type)) || isSerial ? 'О сериале' : 'О фильме' }];
  if (isSerial) tabs.push({ k: 'eps', t: 'Серии' });
  if (isAnimeTitle(d) || hasMediaFranchise()) tabs.push({ k: 'franchise', t: 'Порядок франшизы' });
  if (isAnime(d)) tabs.push({ k: 'characters', t: 'Персонажи' });
  tabs.push({ k: 'trailers', t: 'Трейлеры' });
  if ((people.actors || []).length || (people.directors || []).length) tabs.push({ k: 'cast', t: 'Актёры' });
  if (T?.backdrops?.length || animeStills.length) tabs.push({ k: 'shots', t: 'Кадры' });
  tabs.push({ k: 'more', t: (T?.related || []).length >= 6 ? 'Рекомендации' : 'Похожее' });
  const tb = $('#tabs');
  tb.insertAdjacentHTML('beforeend', tabs.map((t) => `<button data-k="${t.k}" aria-pressed="false">${t.t}</button>`).join(''));
  const body = $('#tabBody');
  const availableSeason = number => seasons.find(season => season.season == number)?.season;
  let curSeason = availableSeason(route.detailSeason) || (d._aoCurrentSeason && d._aoCurrentSeason !== '1'
    ? d._aoCurrentSeason : availableSeason(last?.season) || d._aoCurrentSeason || seasons[0]?.season);
  const loaded = {};
  function animeonForDetails() {
    if (!tmdbPage) return aoPromise;
    return (loaded.animeonDetails ||= window.lift.aoMatch({
      name: d.name, origin: d.origin_name || inf.name_eng, year: d.year,
      type: identity.kind === 'movie' ? 6 : 7, exact: true
    }).catch(() => null).then(result => {
      if (result && alive()) {
        matchedAnimeon = result;
        paintDetailGenres();
      }
      return result;
    }));
  }

  function franchiseCard({ number, title, poster, meta, progress, current = false }, attribute, value) {
    const contents = `${number ? `<span class="fnum" aria-hidden="true">${number}</span>` : ''}
      <span class="fposter">${poster ? `<img src="${esc(poster)}" alt="" loading="lazy">` : `<span class="franchise-empty-poster" aria-hidden="true">${ico('film')}</span>`}</span>
      <b>${esc(title)}</b>${meta ? `<small>${esc(meta)}</small>` : ''}${progress ? `<small>${esc(progress)}</small>` : ''}`;
    if (current && attribute === 'data-franchise-movie') return `<div class="fcard available current" aria-current="true">${contents}</div>`;
    return `<button class="fcard available${current ? ' current' : ''}" type="button" ${attribute}="${esc(value)}"${current ? ' aria-current="true"' : ''}>${contents}</button>`;
  }

  function movieFranchiseCards(movies, currentId = 0, numbered = true) {
    return movies.map((movie, index) => {
      const item = tmdbMediaCard(movie);
      return franchiseCard({ number: numbered ? index + 1 : null, title: item.name, poster: item.poster,
        meta: item.year, current: movie.id === currentId }, 'data-franchise-movie', movie.id);
    }).join('');
  }

  function franchiseHeading(title, { context, caption, source, subsection = false } = {}) {
    const heading = subsection ? 'h3' : 'h2';
    return `<div class="franchise-heading${subsection ? ' is-subsection' : ''}">
      <div class="franchise-heading-copy"><${heading}>${esc(title)}</${heading}>
        ${context ? `<span class="franchise-tag franchise-context">${esc(context)}</span>` : ''}
        ${caption ? `<span class="franchise-caption">${esc(caption)}</span>` : ''}
      </div>${source ? `<span class="franchise-tag franchise-source">${esc(source)}</span>` : ''}</div>`;
  }

  function wireFranchiseMovies(container, movies) {
    const byId = new Map(movies.map(movie => [movie.id, movie]));
    for (const button of $$('[data-franchise-movie]', container)) button.onclick = () => {
      const movie = byId.get(Number(button.dataset.franchiseMovie));
      if (movie) go({ name: 'details', id: `tmdb:${movie.id}`, movie, lookupLuma: true, detailTab: 'franchise' });
    };
  }

  function loadParallelCollections(movieId) {
    if (loaded.parallelCollections?.id !== movieId) {
      loaded.parallelCollections = { id: movieId, request: window.lift.tmdbParallelCollections(movieId).catch(() => null) };
    }
    return loaded.parallelCollections.request;
  }

  async function paintParallelCollections(movieId) {
    const target = body.firstElementChild;
    const result = await loadParallelCollections(movieId);
    if ((!result || result.error) && loaded.parallelCollections?.id === movieId) loaded.parallelCollections = null;
    const groups = result?.groups || [];
    const linkedMovieIds = new Set(linkedFranchise.filter(({ media }) => media.kind === 'movie').map(({ media }) => media.id));
    const standalone = (result?.standalone || []).filter(movie => !linkedMovieIds.has(movie.id));
    if (!alive() || !target?.isConnected || (!groups.length && !standalone.length)) return;
    const panel = document.createElement('section');
    panel.className = 'franchise franchise-projects';
    const groupRows = groups.map(({ name, items }) => {
      const { title, context } = franchiseCollectionLabel(name);
      return `${franchiseHeading(title, { context, caption: 'Порядок выхода', subsection: true })}<div class="franchise-row">${movieFranchiseCards(items)}</div>`;
    });
    if (standalone.length) groupRows.push(`${franchiseHeading('Отдельные фильмы', { subsection: true })}<div class="franchise-row">${movieFranchiseCards(standalone, 0, false)}</div>`);
    panel.innerHTML = `${franchiseHeading('Параллельные проекты', { source: 'Wikidata' })}${groupRows.join('')}`;
    target.after(panel);
    wireFranchiseMovies(panel, [...groups.flatMap(group => group.items), ...standalone]);
  }

  function paintLinkedFranchise(excluded = []) {
    const items = linkedFranchise.filter(({ media }) => media.kind !== 'movie' || !excluded.includes(media.id));
    if (!items.length) return;
    const panel = document.createElement('div');
    const summaries = new Map();
    const headings = {
      origin: 'Исходные проекты', spinoff: 'Спин-оффы', combined: 'Полная версия', parts: 'По частям',
      basis: 'Источник адаптации', adaptation: 'Экранизации и адаптации',
      sequence: 'Связанные проекты', franchise: 'Франшиза', universe: 'В той же вселенной'
    };
    panel.innerHTML = Object.entries(headings).map(([relation, heading]) => {
      const cards = items.filter(item => item.relation === relation).map(({ media }) => {
        const item = tmdbMediaCard(media);
        summaries.set(item.id, media);
        return franchiseCard({ title: item.name, poster: item.poster, meta: item.year }, 'data-franchise-linked', item.id);
      });
      return cards.length ? `<section class="franchise franchise-projects">${franchiseHeading(heading, { source: 'Wikidata' })}<div class="franchise-row">${cards.join('')}</div></section>` : '';
    }).join('');
    body.append(panel);
    for (const button of $$('[data-franchise-linked]', panel)) button.onclick = () => {
      const id = button.dataset.franchiseLinked, movie = summaries.get(id);
      if (movie) go({ name: 'details', id, movie, lookupLuma: true });
    };
  }

  async function discoverFranchiseLinks() {
    if (isAnimeTitle(d) || !T?.wikidataId || loaded.franchiseEntity === T.wikidataId) return;
    const entity = loaded.franchiseEntity = T.wikidataId;
    const result = await window.lift.tmdbFranchiseLinks(entity).catch(() => null);
    if (!alive() || T?.wikidataId !== entity || !result?.items?.length) return;
    linkedFranchise = result.items.filter(({ media }) => media.id !== T.tmdb || media.kind !== T.kind);
    if (!linkedFranchise.length) return;
    revealFranchiseTab();
  }

  async function discoverStandaloneFranchise() {
    if (isAnimeTitle(d) || T?.kind !== 'movie' || !T.wikidataId || T.collectionId || loaded.parallelCollections) return;
    const id = Number(T.tmdb);
    const result = await loadParallelCollections(id);
    if (!alive() || Number(T?.tmdb) !== id || (!result?.groups?.length && !result?.standalone?.length)) return;
    standaloneHasFranchise = true;
    revealFranchiseTab();
  }

  function revealFranchiseTab() {
    ensureDetailTab('franchise', 'Порядок франшизы', 'trailers');
    if (requestedTab === 'franchise' || $('.on', tb)?.dataset.k === 'franchise') {
      requestedTab = null;
      selTab('franchise');
    }
  }

  async function paintMediaFranchise() {
    if (T?.kind === 'movie' && T.collectionId) {
      const id = Number(T.tmdb);
      if (loaded.movieCollection?.id !== id) {
        loaded.movieCollection = { id, request: window.lift.tmdbMovieCollection(id).catch(() => ({ error: 'NETWORK' })) };
      }
      body.innerHTML = '<div class="empty" role="status"><div class="spin" aria-label="Загружаем фильмы"></div></div>';
      const loading = body.firstElementChild;
      const collection = await loaded.movieCollection.request;
      if (!alive() || !loading.isConnected) return;
      if (collection?.error) {
        loaded.movieCollection = null;
        body.innerHTML = '<div class="empty"><h3>Не удалось загрузить части франшизы</h3><button type="button" class="btn ghost">Повторить</button></div>';
        $('button', body).onclick = paintMediaFranchise;
        return;
      }
      const movies = collection?.items || [];
      if (movies.length < 2 || !movies.some(movie => movie.id === id)) {
        const placeholder = document.createElement('div');
        placeholder.hidden = true;
        body.replaceChildren(placeholder);
        paintLinkedFranchise();
        await paintParallelCollections(id);
        if (alive() && body.firstElementChild === placeholder && !placeholder.nextElementSibling) {
          body.innerHTML = '<div class="empty"><h3>Другие части пока недоступны</h3></div>';
        }
        return;
      }
      const { title, context } = franchiseCollectionLabel(collection.name);
      body.innerHTML = `<section class="franchise franchise-film">${franchiseHeading(title, { context, caption: 'Порядок выхода', source: 'TMDB' })}
        <div class="franchise-row">${movieFranchiseCards(movies, id)}</div></section>`;
      wireFranchiseMovies(body, movies);
      paintParallelCollections(id);
      paintLinkedFranchise(movies.map(movie => movie.id));
      return;
    }

    if (T?.kind === 'movie') {
      body.innerHTML = '<div hidden></div>';
      if (standaloneHasFranchise) paintParallelCollections(Number(T.tmdb));
      paintLinkedFranchise();
      return;
    }

    const entries = franchiseSeasons();
    const watchId = activeWatch().id;
    const cards = entries.map(entry => {
      const number = entry.season;
      const count = entry.episodeCount;
      const watched = (entry.episodes || []).filter(episode => isDone(watchId, number, episode)).length;
      return franchiseCard({ number, title: entry.title || `Сезон ${number}`,
        poster: entry.poster ? TMG(entry.poster, 'w342') : d.poster,
        meta: [entry.date?.slice(0, 4), `${count} ${plural(count, 'серия', 'серии', 'серий')}`].filter(Boolean).join(' · '),
        progress: watched ? `Просмотрено ${watched} из ${count}` : '', current: number === Number(curSeason) },
      'data-franchise-season', number);
    });
    body.innerHTML = entries.length
      ? `<section class="franchise franchise-tv">${franchiseHeading('Сезоны по порядку')}<div class="franchise-row">${cards.join('')}</div></section>` : '';
    for (const button of $$('[data-franchise-season]', body)) button.onclick = () => {
      const season = button.dataset.franchiseSeason;
      if (availableSeason(season)) {
        route.detailSeason = curSeason = season;
        selTab('eps');
      } else if (T?.kind === 'tv' && T.tmdb) {
        go({ name: 'details', id: `tmdb:tv:${T.tmdb}`, lookupLuma: false, detailTab: 'eps', detailSeason: season });
      }
    };
    paintLinkedFranchise();
  }

  const AO_KIND = { tv: 'TV-сериал', movie: 'Фильм', ova: 'OVA', ona: 'ONA', special: 'Спешл', music: 'Клип' };
  // API Animeon отдаёт `weight`, но он повторяется и не является стабильным
  // порядком просмотра (например, у «Чёрного клевера» основной сериал получает
  // больший вес, чем продолжения). Поэтому не выдаём вес за хронологию.
  function paintAoFranchise(ao) {
    const fr = ao.franchise;
    const nodes = [...fr.nodes].sort((a, b) => (a.date || Number.MAX_SAFE_INTEGER) - (b.date || Number.MAX_SAFE_INTEGER) || (a.year || 0) - (b.year || 0) || String(a.name).localeCompare(String(b.name), 'ru'));
    const links = fr.links || [];
    const byId = new Map(nodes.map((n) => [String(n.id), n]));
    const edges = new Map(nodes.map((n) => [String(n.id), new Set()]));
    for (const l of links) {
      const source = String(l.sourceId), target = String(l.targetId);
      if (!byId.has(source) || !byId.has(target)) continue;
      if (l.relation === 'sequel') edges.get(source).add(target);
      if (l.relation === 'prequel') edges.get(target).add(source);
    }
    // Только связанные prequel/sequel образуют основную цепочку. Ответвления
    // и остальные отношения не выдаём за обязательный порядок просмотра.
    const primaryIds = new Set([String(fr.currentId)]);
    let changed = true;
    while (changed) {
      changed = false;
      for (const [from, targets] of edges) for (const to of targets) {
        if (primaryIds.has(from) || primaryIds.has(to)) {
          if (!primaryIds.has(from) || !primaryIds.has(to)) changed = true;
          primaryIds.add(from); primaryIds.add(to);
        }
      }
    }
    const primary = [];
    const remaining = nodes.filter((n) => primaryIds.has(String(n.id)));
    while (remaining.length) {
      const remainingIds = new Set(remaining.map((n) => String(n.id)));
      const next = remaining.find((n) => ![...remainingIds].some((id) => edges.get(id)?.has(String(n.id)))) || remaining[0];
      primary.push(next); remaining.splice(remaining.indexOf(next), 1);
    }
    const side = nodes.filter((n) => !primaryIds.has(String(n.id)));
    const progress = (x) => {
      const p = animeFranchiseProgress(x, state.done, state.history);
      if (p.finished) return `Все доступные серии просмотрены · ${p.completed} из ${p.total}`;
      if (p.completed && p.total) return `Досмотрено серий: ${p.completed} из ${p.total}`;
      if (p.completed) return `Досмотрено серий: ${p.completed}`;
      return p.started ? 'Начато' : '';
    };
    const trackable = nodes.filter(x => x.inBase && x.slug && Number(x.eps) > 0);
    const finished = trackable.filter(x => animeFranchiseProgress(x, state.done, state.history).finished).length;
    const progressSummary = trackable.length ? ` · все доступные серии просмотрены: ${finished} из ${trackable.length} частей` : '';
    const cards = (items) => items.map((x, i) => `<div class="fcard ${x.inBase && x.slug ? 'available' : ''} ${x.id === fr.currentId ? 'current' : ''}" ${x.inBase && x.slug ? `data-slug="${esc(x.slug)}" role="button" tabindex="0"` : ''}><div class="fnum">${i + 1}</div><div class="fposter">${x.poster ? `<img loading="lazy" src="${esc(x.poster)}" alt="">` : ''}</div><b>${esc(x.name)}</b><small>${esc([x.year || '', AO_KIND[String(x.kind).toLowerCase()] || x.kind].filter(Boolean).join(' · '))}</small>${progress(x) ? `<small>${esc(progress(x))}</small>` : ''}${x.inBase && x.slug ? '' : '<em>Нет на Animeon</em>'}</div>`).join('');
    body.innerHTML = `<div class="franchise"><div class="detail-section-head"><div><span class="catalog-eyebrow">ANIMEON</span><h2>Порядок франшизы</h2></div><span class="detail-section-count">${nodes.length} ${plural(nodes.length, 'тайтл', 'тайтла', 'тайтлов')}</span></div>${progressSummary ? `<p class="franchise-progress">${esc(progressSummary.replace(/^ · /,''))}</p>` : ''}<h3>Связанные продолжения</h3><div class="franchise-row">${cards(primary)}</div>${side.length ? `<h3>Другие части франшизы</h3><div class="franchise-row">${cards(side)}</div>` : ''}<p class="hint franchise-note">Порядок продолжений определён по связям AnimeOn; при неоднозначных связях используется дата выхода. Прогресс учитывает число доступных серий по данным AnimeOn, а не общее число будущих серий. Остальные части могут включать ответвления и альтернативные истории.</p></div>`;
    $$('.fcard.available', body).forEach((el) => {const open=()=>{route.detailFocus=el.dataset.slug;go({ name: 'details', id: 'ao:' + el.dataset.slug });};el.onclick=open;el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open();}};});
    if(route.detailFocus){const focus=$$('.fcard.available',body).find(el=>el.dataset.slug===route.detailFocus);delete route.detailFocus;focus?.focus({preventScroll:true});}
  }

  const panels = {
    async characters() {
      body.innerHTML='<div><div class="spin"></div></div>';
      const ao=await Promise.resolve(aoPromise).catch(()=>null);
      if(!alive()||$('#tabs .on')?.dataset.k!=='characters')return;
      if(!ao?.shikimori){body.innerHTML='<div class="empty"><h3>Данные о персонажах пока недоступны</h3></div>';return;}
      const result=await window.lift.shikiCharacters(ao.shikimori);
      if(!alive()||$('#tabs .on')?.dataset.k!=='characters')return;
      if(result.error){body.innerHTML='<div class="empty"><h3>Не удалось загрузить персонажей Shikimori</h3><p>Попробуйте открыть вкладку позже.</p></div>';return;}
      const items=result.items||[];
      body.innerHTML=items.length?`<div class="detail-section-head"><h2>Персонажи</h2><span class="detail-section-count">${items.length} ${plural(items.length,'персонаж','персонажа','персонажей')}</span></div><div class="character-grid">${items.map((x,i)=>`<button type="button" class="character-card" data-character="${i}"><span class="character-art"><span class="character-placeholder"><small>Нет изображения</small></span>${x.image?`<img loading="lazy" src="${esc(x.image)}" alt="">`:''}</span><span class="character-card-copy"><b>${esc(x.name||'Персонаж')}</b>${x.role?`<small>${esc(x.role)}</small>`:''}</span></button>`).join('')}</div>`:'<div class="empty"><h3>Персонажей пока нет</h3></div>';
      body.querySelectorAll('[data-character]').forEach(button=>button.onclick=async()=>{
        const item=items[Number(button.dataset.character)];if(!item)return;
        const dialog = document.createElement('dialog');
        dialog.className = 'character-dialog';
        dialog.setAttribute('aria-labelledby', 'characterDialogTitle');
        dialog.innerHTML = `<div class="character-dialog-art"><span class="character-placeholder"><small>Нет изображения</small></span>${item.image ? `<img src="${esc(item.image)}" alt="">` : ''}</div>
          <div class="character-dialog-copy">
            <header class="character-dialog-header"><span title="Shikimori">${brandIcon('shikimori')}</span><h2 id="characterDialogTitle">${esc(item.name || 'Персонаж')}</h2></header>
            <div class="character-description" tabindex="0" aria-live="polite">Загружаем описание…</div>
            <p class="character-dialog-footer">Описание может содержать спойлеры</p>
          </div>
          <button type="button" class="btn ghost character-close" aria-label="Закрыть" title="Закрыть (Esc)" autofocus>${ico('x')}</button>`;
        document.body.append(dialog);
        dialog.addEventListener('close', () => { dialog.remove(); button.focus({ preventScroll: true }); }, { once: true });
        $('.character-close', dialog).onclick = () => dialog.close();
        dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
        dialog.showModal();
        const details = await window.lift.shikiCharacter(item.id).catch(() => null);
        if (!dialog.open) return;
        const parsed = new DOMParser().parseFromString(details?.description || '', 'text/html');
        parsed.querySelectorAll('.b-spoiler_block,.b-spoiler').forEach(spoiler => spoiler.remove());
        parsed.querySelectorAll('br').forEach(br => br.replaceWith('\n'));
        $('.character-description', dialog).textContent = parsed.body.textContent.trim() || 'Описание пока недоступно.';
        if (details?.image) {
          const art = $('.character-dialog-art', dialog);
          const photo = $('img', art) || art.appendChild(document.createElement('img'));
          photo.alt = '';
          photo.src = details.image;
        }
      });
    },
    about() {
      const description = d._ao?.description || inf.description || T?.overview || 'Описание пока не добавили.';
      const paragraphs = String(description).split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
      const highlights = d._ao?.highlights || [], faq = d._ao?.faq || [];
      body.innerHTML = `<div><div class="desc">${paragraphs.map((p) => `<p>${esc(p)}</p>`).join('')}</div>${d._ao?.description ? '<p class="hint">Описание: AnimeOn</p>' : !inf.description&&T?.overview ? '<p class="hint">Описание: TMDB</p>' : ''}
        ${highlights.length ? `<section class="ao-about-extra"><h3>Особенности</h3><ul class="ao-highlights">${highlights.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></section>` : ''}
        ${faq.length ? `<section class="ao-about-extra"><h3>Частые вопросы</h3><div class="ao-faq">${faq.map(x=>`<details><summary>${esc(x.question)}</summary><p>${esc(x.answer)}</p></details>`).join('')}</div></section>` : ''}
        <div class="facts">
          ${fact('Премьера', inf.premier_rus || inf.premier)}${fact('Режиссёр', list(inf.director))}${fact('Сценарий', list(inf.screenwriter))}
          ${fact('Продюсеры', list(inf.producer).slice(0, 120))}${fact('Оператор', list(inf.operator))}${fact('Композитор', list(inf.composer))}
          ${fact('Бюджет', inf.budget)}${fact('Рейтинг MPAA', inf.rate_mpaa)}
        </div>
        ${(inf.trivia || []).length ? `<div class="trivia"><h3>Интересные факты</h3><ul>${inf.trivia.slice(0, 6).map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>` : ''}</div>`;
    },
    async eps() {
      const seasonObj = seasons.find((s) => s.season == curSeason) || seasons[0];
      const watch = activeWatch(), watched = activeHistory();
      const seen = state.seen[watch.id + ':' + seasonObj.season] || [];
      const episodePct = e => watched && watched.season == seasonObj.season && watched.episode == e
        ? historyProgressPct(watched) : progressPct(watch.id,seasonObj.season,e);
      body.innerHTML = `<div class="episode-section"><div class="detail-section-head"><h2>Серии</h2><span class="detail-section-count">${seasonObj.episodes.length} ${plural(seasonObj.episodes.length,'серия','серии','серий')}</span></div>${aoNative && seasons.length === 1 ? '' : `<div class="seasons">${seasons.map((s) => `<button class="pill ${s.season == seasonObj.season ? 'on' : ''}" data-s="${s.season}" aria-pressed="${s.season == seasonObj.season}">Сезон ${s.season}</button>`).join('')}</div>`}<div class="episode-cards">${seasonObj.episodes.map(e => `<button class="episode-card ${seen.includes(String(e)) ? 'seen' : ''} ${isDone(watch.id, seasonObj.season, e) ? 'done' : ''} ${watched && watched.season == seasonObj.season && watched.episode == e ? 'cur' : ''}" data-e="${e}"><span class="episode-image"><span class="episode-placeholder">${e}</span><span class="episode-play" aria-hidden="true">${ico('play')}</span>${!isDone(watch.id, seasonObj.season, e) && episodePct(e) ? `<i class="epbar" style="width:${episodePct(e)}%"></i>` : ''}</span><small class="episode-meta hidden">Серия ${e}</small><b class="episode-name">Серия ${e}</b>${isDone(watch.id, seasonObj.season, e) ? '<span class="episode-state">Просмотрено</span>' : watched && watched.season == seasonObj.season && watched.episode == e ? '<span class="episode-state">Продолжить</span>' : ''}</button>`).join('')}</div></div>`;
      $$('.seasons .pill', body).forEach(button => button.onclick = () => {
        const refocus = button.matches(':focus-visible');
        route.detailSeason = curSeason = button.dataset.s;
        panels.eps();
        if (refocus) $('.seasons .pill.on',body)?.focus({preventScroll:true});
      });
      const episodeCards = $$('.episode-card', body);
      if (tmdbPage && playback === d) {
        $('.episode-cards', body).insertAdjacentHTML('beforebegin', `<div class="row-btns episode-source-actions" id="externalEpisode" hidden>
          <span class="hint" role="status"></span>
          <button class="btn ghost" type="button" data-episode-provider="rutube">Rutube</button>
          <button class="btn ghost" type="button" data-episode-provider="vk">VK Видео</button>
        </div>`);
        const controls = $('#externalEpisode', body);
        let selectedEpisode;
        for (const card of episodeCards) {
          card.setAttribute('aria-pressed', 'false');
          card.onclick = () => {
            route.autoplay = false;
            selectedEpisode = card.dataset.e;
            $('.hint', controls).textContent = `Серия ${selectedEpisode}`;
            controls.hidden = false;
            episodeCards.forEach(button => button.setAttribute('aria-pressed', String(button === card)));
          };
        }
        for (const button of $$('[data-episode-provider]', controls)) {
          button.onclick = () => chooseVideoSource(button.dataset.episodeProvider, d, providerSeasons(), seasonObj.season, selectedEpisode);
        }
      } else {
        episodeCards.forEach(b => b.onclick = () => playItem(playback, seasons, seasonObj.season, b.dataset.e));
      }
      if (aoNative) for (const card of episodeCards) {
        const episode = card.dataset.e;
        const tmdbStill = T?.episodeStills?.[episode];
        setEpisodeArtwork($('.episode-image', card), [...animeEpisodeFrames(d._ao, episode), tmdbStill && TMG(tmdbStill, 'w500')]);
      }
      // AnimeOn releases use their own season numbering; do not attach TMDB episodes to them by guesswork.
      if (!T?.tmdb || T.kind !== 'tv' || isAnime(d)) return;
      const rows = await window.lift.tmdbSeasonEpisodes({id:T.tmdb,season:seasonObj.season}).catch(() => []);
      if (!alive() || !episodeCards[0]?.isConnected) return;
      for (const row of rows) {
        const card = body.querySelector(`.episode-card[data-e="${Number(row.number)}"]`); if (!card) continue;
        const title = String(row.name || '').trim(); if (title) $('.episode-name',card).textContent = title;
        const date = /^\d{4}-\d{2}-\d{2}$/.test(row.date) ? new Date(row.date+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'short',year:'numeric'}) : '';
        const meta=$('.episode-meta',card); meta.textContent = ['Серия '+row.number,date].filter(Boolean).join(' · '); meta.classList.toggle('hidden', !date && (!title || title.toLowerCase() === ('серия '+row.number).toLowerCase()));
        if (row.still) { const img = document.createElement('img'); img.loading='lazy'; img.alt=''; img.src=TMG(row.still,'w500'); img.onerror=()=>img.remove(); $('.episode-image',card).prepend(img); }
        if (row.runtime) $('.episode-image',card).insertAdjacentHTML('beforeend',`<span class="episode-runtime">${Number(row.runtime)} мин.</span>`);
      }
    },
    async franchise() {
      if (!isAnimeTitle(d)) { await paintMediaFranchise(); return; }
      body.innerHTML = '<div><div class="spin"></div></div>';
      const ao = await animeonForDetails();
      if (!alive() || $('#tabs .on')?.dataset.k !== 'franchise') return;
      if (ao && ao.franchise && ao.franchise.nodes.length > 1) { paintAoFranchise(ao); return; }
      if (aoNative || tmdbPage) { body.innerHTML = '<div class="empty"><h3>Связанные части в AnimeOn не найдены</h3></div>'; return; }
      loaded.franchise = loaded.franchise || window.lift.animeFranchise({ name: d.name, origin: d.origin_name || inf.name_eng, year: d.year });
      const r = await loaded.franchise;
      if (!alive() || $('#tabs .on')?.dataset.k !== 'franchise') return;
      if (!r || r.error || !r.items?.length) {
        body.innerHTML = '<div class="empty"><h3>Связи франшизы пока не найдены</h3>Попробуйте открыть другой тайтл из этой серии</div>';
        return;
      }
      const rel = { CURRENT: 'Вы здесь', PREQUEL: 'Предыстория', SEQUEL: 'Продолжение', SIDE_STORY: 'Ответвление', ALTERNATIVE: 'Альтернатива', SUMMARY: 'Краткое содержание' };
      body.innerHTML = `<div class="franchise"><div class="detail-section-head"><div><span class="catalog-eyebrow">ANILIST · ПО ДАТЕ ВЫХОДА</span><h2>${esc(r.title)}</h2></div><span class="detail-section-count">${r.items.length} ${plural(r.items.length,'тайтл','тайтла','тайтлов')}</span></div><div class="franchise-row">${r.items.map((x, i) => `<div class="fcard ${x.item ? 'available' : ''} ${x.relation === 'CURRENT' ? 'current' : ''}" ${x.item ? `data-id="${x.item.id}" role="button" tabindex="0"` : ''} title="${x.item ? 'Открыть в Luma' : 'Пока нет в каталоге Luma'}"><div class="fnum">${i + 1}</div><div class="fposter">${x.poster ? `<img src="${esc(x.item?.poster || x.poster)}" alt="">` : ''}</div><b>${esc(x.item?.name || x.title)}</b><small>${esc([x.year || '', rel[x.relation] || 'Связанный тайтл'].filter(Boolean).join(' · '))}</small>${x.item ? '' : '<em>Нет в Luma</em>'}</div>`).join('')}</div><p class="hint franchise-note">Порядок и связи — AniList; доступны для открытия только тайтлы, уже присутствующие в Luma.</p></div>`;
      wireCards(body);
      $$('.fcard.available', body).forEach((el) => {const open=()=>go({ name: 'details', id: +el.dataset.id });el.onclick=open;el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open();}};});
    },
    async trailers() {
      body.innerHTML = '<div><div class="spin"></div></div>';
      loaded.tr = loaded.tr || window.lift.trailers({ name: d.name, origin: d.origin_name || inf.name_eng, year: d.year, tmdb: T?.tmdb, kind: T?.kind });
      const list = await loaded.tr;
      if (!alive() || $('#tabs .on')?.dataset.k !== 'trailers') return;
      body.innerHTML = list.length ? `<div><div class="detail-section-head"><h2>Трейлеры</h2><span class="detail-section-count">${list.length} ${plural(list.length,'видео','видео','видео')}</span></div><div class="trailers">${list.map((t, i) => `<button class="tr" data-i="${i}"><span class="th" style="background-image:url('${esc(t.thumb)}')"></span><span class="tt">${esc(t.title)}</span><span class="src ${t.src}">${t.src === 'rutube' ? 'RUTUBE' : 'YOUTUBE'}</span></button>`).join('')}</div></div>`
        : '<div class="empty"><h3>Трейлеров пока нет</h3></div>';
      $$('.tr', body).forEach((el) => el.onclick = () => openTrailer(list[+el.dataset.i]));
      loaded.trList = list;
    },
    cast() {
      const castSection = (entries, kind, title, roleFor) => {
        if (!entries?.length) return '';
        const cards = entries.map(person => {
          const role = roleFor?.(person);
          const personKey = tmdbPage && tmdbPeople[kind] === entries ? 'data-tmdb-person' : 'data-pid';
          return `<button class="person" ${personKey}="${esc(person.id)}" aria-label="Открыть страницу: ${esc(person.name)}">
            <span class="ph"><span class="poster-mark">${ico('user')}</span>${person.avatar_url ? `<img loading="lazy" src="${esc(person.avatar_url)}" alt="">` : ''}</span>
            <span class="person-copy"><b>${esc(person.name)}</b>${role ? `<small>${esc(role)}</small>` : ''}</span>
          </button>`;
        }).join('');
        return `<section class="people cast-${kind}" aria-labelledby="cast-${kind}-title">
          <div class="detail-section-head"><h2 id="cast-${kind}-title">${title}</h2><span class="detail-section-count">${entries.length} ${plural(entries.length, 'человек', 'человека', 'человек')}</span></div>
          <div class="people-row">${cards}</div>
        </section>`;
      };
      body.innerHTML = `<div>${castSection(people.directors, 'directors', 'Режиссёры')}${castSection(people.actors, 'actors', 'Актёры', person => person.characters?.[0])}</div>`;
    },
    async shots() {
      let frames = (T?.backdrops || []).map(path => ({ preview: TMG(path, 'w780'), full: TMG(path, 'original') }));
      if (!frames.length && animeStills.length) {
        body.innerHTML = '<div class="empty" role="status"><div class="spin" aria-label="Загружаем кадры"></div></div>';
        const loading = body.firstElementChild;
        const images = await Promise.all(animeStills.map(src => loadAnimeFrame(src)));
        if (!alive() || !loading.isConnected) return;
        frames = [...new Set(images.filter(Boolean).map(image => image.src))].map(src => ({ preview: src, full: src }));
      }
      if (!frames.length) { body.innerHTML = '<div class="empty"><h3>Кадры пока недоступны</h3></div>'; return; }
      body.innerHTML = `<div><div class="detail-section-head"><h2>Кадры</h2><span class="detail-section-count">${frames.length} ${plural(frames.length,'кадр','кадра','кадров')}</span></div><div class="shots">${frames.map(({ preview }, i) => `<button class="shot" data-i="${i}" aria-label="Открыть кадр ${i + 1}"><img loading="lazy" src="${esc(preview)}" alt=""></button>`).join('')}</div></div>`;
      $$('.shot', body).forEach(el => el.onclick = () => openLightbox(frames.map(frame => frame.full), +el.dataset.i));
    },
    async more() {
      if (aoNative) {
        body.innerHTML = '<div><div class="spin"></div></div>';
        const r = await window.lift.aoSimilar(d._ao?.shikimori).catch(() => ({ error:'NETWORK', items:[] }));
        if (!alive() || $('#tabs .on')?.dataset.k !== 'more') return;
        if(r.error && r.error !== 'BAD_ID'){body.innerHTML='<div class="empty"><h3>Не удалось загрузить похожее аниме</h3><button class="btn ghost" data-more-retry>Повторить</button></div>';body.querySelector('[data-more-retry]').onclick=()=>panels.more();return;}
        const parts=new Set([d._ao?.slug,...(d._ao?.franchise?.nodes||[]).map(x=>x.slug)].filter(Boolean));
        const items=(r.items || []).filter(x => !parts.has(x.slug)).map(aoListToLuma);
        body.innerHTML = items.length ? `<div><div class="sec-head" style="padding:0"><h2>Похожие аниме · Shikimori</h2></div><div class="grid" style="padding:14px 0">${items.map((x,i)=>cardHTML(x,i)).join('')}</div></div>` : '<div class="empty"><h3>Похожих аниме пока не найдено</h3></div>';
        wireCards(body); return;
      }
      const similar = (T?.related || []).slice(0, 18).map(tmdbMediaCard);
      body.innerHTML = similar.length ? `<div class="sec-head" style="padding:0"><h2>Рекомендуют зрители</h2></div><div class="grid" style="padding:14px 0">${similar.map((item, i) => cardHTML(item, i)).join('')}</div>` : '<div class="empty"><h3>Похожих фильмов или сериалов пока нет</h3></div>';
      wireCards(body);
    }
  };
  const ind = $('.ind', tb);
  const selTab = (k) => {
    route.detailTab = k;
    $$('button', tb).forEach((b) => { const selected = b.dataset.k === k; b.classList.toggle('on', selected); b.setAttribute('aria-pressed', String(selected)); });
    const b = $('button.on', tb); ind.style.left = b.offsetLeft + 'px'; ind.style.width = b.offsetWidth + 'px';
    panels[k]();
  };
  let requestedTab = route.detailTab;
  tb.onclick = (e) => { const b = e.target.closest('button'); if (b) { requestedTab = null; selTab(b.dataset.k); } };
  tb.addEventListener('wheel', (e) => { if (tb.scrollWidth <= tb.clientWidth || !e.deltaY || e.deltaX) return; const before = tb.scrollLeft; tb.scrollLeft += e.deltaY; if (tb.scrollLeft !== before) e.preventDefault(); }, { passive: false });
  requestAnimationFrame(() => {
    if (!alive() || $('.on', tb)) return;
    selTab(tabs.some(x => x.k === requestedTab) ? requestedTab : isSerial && last?.season ? 'eps' : 'about');
  });

  function ensureDetailTab(key, title, before = 'more') {
    if (tabs.some(tab => tab.k === key)) return;
    const index = tabs.findIndex(tab => tab.k === before);
    tabs.splice(index, 0, { k: key, t: title });
    $(`[data-k="${before}"]`, tb).insertAdjacentHTML('beforebegin', `<button data-k="${key}" aria-pressed="false">${title}</button>`);
  }
  function refreshDetailPanels() {
    if (seasons.length) ensureDetailTab('eps', 'Серии', tabs[1].k);
    if (isAnimeTitle(d) || hasMediaFranchise()) ensureDetailTab('franchise', 'Порядок франшизы', 'trailers');
    if (isAnimeTitle(d)) $('[data-k="about"]', tb).textContent = 'Об аниме';
    if (people.actors?.length || people.directors?.length) ensureDetailTab('cast', 'Актёры', tabs.some(tab => tab.k === 'shots') ? 'shots' : 'more');
    if (T?.backdrops?.length || animeStills.length) ensureDetailTab('shots', 'Кадры');
    $('[data-k="more"]', tb).textContent = T?.related?.length >= 6 ? 'Рекомендации' : 'Похожее';
    const selected = $('.on', tb)?.dataset.k;
    if (requestedTab && requestedTab !== selected && tabs.some(tab => tab.k === requestedTab)) {
      const tab = requestedTab;
      requestedTab = null;
      selTab(tab);
    } else if (['about', 'cast', 'shots', 'more'].includes(selected) || (selected === 'franchise' && (!isAnimeTitle(d) || !loaded.animeonDetails && tmdbPage)) || (selected === 'eps' && aoNative && T?.episodeStills)) {
      panels[selected]();
    }
  }
  let detailPending = Boolean(fullRequest), detailFailed = false, fallbackRequested = false;
  let fallbackArtworkReady = Promise.resolve();
  function richerFields(preferred, fallback) {
    const filled = Object.entries(preferred || {}).filter(([, value]) => Array.isArray(value) ? value.length : value !== '' && value != null);
    return { ...fallback, ...Object.fromEntries(filled) };
  }
  function refreshTitleData() {
    if (!alive()) return;
    if (tmdbPage) {
      inf = richerFields(nativeDetails?.info, tmdbInfo);
      people = richerFields(tmdbPeople, nativeDetails?.people);
      for (const key of ['quality', 'kp_rating', 'imdb_rating', 'views']) {
        if (nativeDetails?.[key]) d[key] = nativeDetails[key];
      }
    }
    d.info = inf;
    if (playback !== d) playback.info = inf;
    if (T?.kind === 'tv' && !isAnime(d)) d._pauseTmdb = T.tmdb;
    $('.det-type', view).textContent = `${TYPES[d.type] || ''}${inf.age ? ' · ' + inf.age + '+' : ''}`;
    $('#detailMeta', view).innerHTML = metaLine();
    paintDetailGenres();
    $('.det-rates', view).innerHTML = ratingsMarkup();
    const slogan = $('.det-slogan', view);
    slogan.textContent = sloganText();
    slogan.hidden = !slogan.textContent;
    const hint = $('#tmdbHint', view);
    hint.hidden = !detailFailed || Boolean(people.actors?.length || people.directors?.length);
    if (!hint.hidden && !$('#tmdbDetailRetry', hint)) {
      hint.innerHTML = 'Не удалось загрузить полные данные TMDB. <button class="btn ghost" type="button" id="tmdbDetailRetry" data-detail-retry>Повторить</button>';
      $('#tmdbDetailRetry', hint).onclick = event => {
        event.currentTarget.disabled = true;
        fallbackRequested = false;
        loadFullDetails(info(route.id).catch(() => null));
      };
    }
    if (T?.nextEpisode) showEpisodeCountdown(T.nextEpisode);
    refreshDetailPanels();
    if (tmdbPage && isAnimeTitle(d)) animeonForDetails();
    if (!opening) {
      discoverFranchiseLinks();
      discoverStandaloneFranchise();
    }
  }

  function lookupMetadataArtwork() {
    if (fallbackRequested || (T?.logo && T.backdrops?.length > 1) || !tm.has) return;
    fallbackRequested = true;
    const candidate = nativeDetails || d;
    fallbackArtworkReady = withDeadline(window.lift.tmdbFind({ name: candidate.name, origin_name: candidate.origin_name, year: candidate.year, type: candidate.type }).catch(() => null), tm.slow ? 15000 : 8000).then(result => {
      if (!alive() || Number(result?.tmdb) !== identity.id || result.kind !== identity.kind) return;
      T = richerFields(T, result);
      refreshTitleData();
      refreshArtwork();
      refreshRatings();
    });
  }
  function loadFullDetails(request) {
    detailPending = true;
    return request.then(full => {
      if (!alive()) return;
      detailPending = false;
      detailFailed = !full;
      if (full) {
        d._tmdb = richerFields(full._tmdb, d._tmdb);
        T = richerFields(d._tmdb, T);
        tmdbInfo = richerFields(full.info, tmdbInfo);
        tmdbPeople = richerFields(full.people, tmdbPeople);
        metadataSeasons = seasonsOf(full);
        if (playback === d && metadataSeasons.length) {
          seasons = metadataSeasons;
          curSeason = availableSeason(route.detailSeason) || availableSeason(curSeason) || seasons[0].season;
        }
      }
      const retry = $('#tmdbDetailRetry', view);
      if (retry) retry.disabled = false;
      refreshTitleData();
      refreshArtwork();
      refreshRatings();
      if (!full?._tmdb.logo) lookupMetadataArtwork();
    });
  }

  const rememberedSourceOpts = h => !sourceManuallySelected&&h?.source==='vk'&&/^-?\d+_\d+$/.test(h.vkId||'')?{vkVideo:{id:h.vkId}}:!sourceManuallySelected&&h?.source==='rutube'&&/^[a-f0-9]{32}$/i.test(h.rutubeId||'')?{rutubeVideo:{id:h.rutubeId,duration:h.rutubeDuration||0,voice:h.voice||''}}:{};
  const watch = $('#bWatch, #bWatchPending, #bWatchSources', view);
  const restart = $('#bStart', view);
  const sourceButton = $('#bSourceMenu', view);
  function refreshSourceButton() {
    sourceButton.hidden = !SourceSwitch.eligible(d);
    if (sourceButton.hidden) return;
    const h = activeHistory();
    SourceSwitch.label(sourceButton, h?.source || (playback.iframe_uri ? 'luma' : null));
    sourceButton.onclick = () => {
      route.autoplay = false;
      const list = providerSeasons(), history = activeHistory();
      const s = list.find(x => x.season == curSeason) || list.find(x => x.season == history?.season) || list[0];
      const episode = s?.episodes.find(e => s.season == history?.season && e == history?.episode) ?? initialEpisode(d,s?.episodes);
      const sameEpisode = !s || s.season == history?.season && episode == history?.episode;
      SourceSwitch.open(sourceButton, {
        d, native:playback, seasons:list, season:s?.season, episode,
        titleId:history?.id ?? watchIdFor(playback),
        source:history?.source || (playback.iframe_uri ? 'luma' : null),
        at:sameEpisode && history ? historyResume(history)?.t : 0
      });
    };
  }
  refreshSourceButton();
  function startPlayback(fromStart = false) {
    const h = activeHistory();
    const opts = rememberedSourceOpts(h);
    if (fromStart) opts.fromStart = true;
    if (tmdbPage && (opts.vkVideo || opts.rutubeVideo)) {
      playItem(h.id === d.id ? d : playback, providerSeasons(), h.season, h.episode, opts);
      return;
    }
    if (!seasons.length) { playItem(playback, seasons, undefined, undefined, opts); return; }
    const remembered = seasons.find(x => x.season == h?.season && x.episodes.some(e => e == h?.episode));
    const fallback = seasons.find(x => x.season == d._aoCurrentSeason) || seasons[0];
    if (!fromStart && h?.season && !remembered) toast('Сохранённая серия недоступна, открыт первый доступный эпизод');
    playItem(playback, seasons, remembered?.season ?? fallback.season, remembered ? h.episode : initialEpisode(d,fallback.episodes), opts);
  }
  watch.onclick = () => {
    if (watch.id === 'bWatch') startPlayback();
    else openWatchSources();
  };
  if (restart) restart.onclick = () => startPlayback(true);
  function openProvider(provider) {
    route.autoplay = false;
    const episodeSeasons = providerSeasons(), h = activeHistory();
    const s = episodeSeasons.find(x => x.season == curSeason) || episodeSeasons[0];
    chooseVideoSource(provider, d, episodeSeasons, s?.season, (h?.season == s?.season ? h?.episode : null) ?? initialEpisode(d,s?.episodes));
  }
  $('#bVk').onclick = () => openProvider('vk');
  $('#bRutube').onclick = () => openProvider('rutube');
  $('#bTrailer').onclick = async () => {
    const b = $('#bTrailer'); b.style.opacity = .6;
    loaded.tr = loaded.tr || window.lift.trailers({ name: d.name, origin: d.origin_name || inf.name_eng, year: d.year, tmdb: T?.tmdb, kind: T?.kind });
    const l = await loaded.tr; b.style.opacity = 1;
    if (l.length) openTrailer(l[0]); else toast('Трейлера пока нет');
  };
  const favoriteButton = $('#bFav', view);
  favoriteButton.addEventListener('luma-favorite-changed',refreshFavorite);
  function refreshFavorite() {
    const favorite = isFav(d.id) || isFav(playback.id);
    favoriteButton.classList.toggle('on', favorite);
    favoriteButton.setAttribute('aria-pressed', String(favorite));
    favoriteButton.title = favorite ? 'Убрать из избранного' : 'В избранное';
    favoriteButton.setAttribute('aria-label', favoriteButton.title);
    $('span', favoriteButton).textContent = favorite ? 'В избранном' : 'В избранное';
  }
  favoriteButton.onclick = () => {
    toggleFav(isFav(d.id) ? d : playback);
    refreshFavorite();
  };
  const openTorrents = () => go({ name: 'torrents', id: d.id, ...(tmdbPage ? { item: d } : {}) });
  $('#bTorr').onclick = openTorrents;
  let lookupStatus = canCheckLuma ? 'pending' : 'not-found';
  let watchSources;
  function paintWatchSources() {
    if (!watchSources) return;
    const pending = lookupStatus === 'pending';
    const available = lookupStatus === 'ready';
    const status = $('[data-watch-status]', watchSources);
    status.textContent = pending ? 'Проверяем источник Luma…' : lookupStatus === 'unavailable' ? 'Источник Luma сейчас недоступен.' : '';
    status.hidden = !status.textContent;
    $('[data-watch-provider="luma"]', watchSources).hidden = !available;
    $('[data-watch-retry]', watchSources).hidden = !canCheckLuma || pending || available;
  }
  function openWatchSources() {
    route.autoplay = false;
    if (!watchSources) {
      watchSources = document.createElement('dialog');
      watchSources.id = 'watchSources';
      watchSources.className = 'watch-sources';
      watchSources.setAttribute('aria-labelledby', 'watchSourcesTitle');
      watchSources.innerHTML = `<h2 id="watchSourcesTitle">Источники просмотра</h2>
        <p class="hint" data-watch-status role="status" hidden></p>
        <div class="row-btns">
          <button type="button" class="btn primary" data-watch-provider="luma" hidden>Смотреть в Luma</button>
          <button type="button" class="btn ghost" data-watch-provider="rutube">Rutube</button>
          <button type="button" class="btn ghost" data-watch-provider="vk">VK Видео</button>
          <button type="button" class="btn ghost" data-watch-provider="torrents">Торренты</button>
          <button type="button" class="btn ghost" data-watch-retry hidden>Проверить Luma ещё раз</button>
          <button type="button" class="btn ghost" data-watch-close>Закрыть</button>
        </div>`;
      watchSources.addEventListener('click', event => {
        const button = event.target.closest('button');
        if (!button || !alive()) return;
        if (button.hasAttribute('data-watch-retry')) {
          if (lookupStatus !== 'pending') resolveLumaSource(findLumaTitle(d, true), false);
          return;
        }
        watchSources.close();
        const provider = button.dataset.watchProvider;
        if (provider === 'luma') {
          sourceManuallySelected = true;
          startPlayback();
        } else if (provider === 'torrents') openTorrents();
        else if (provider) openProvider(provider);
      });
      view.append(watchSources);
    }
    paintWatchSources();
    if (!watchSources.open) watchSources.showModal();
  }
  function autoplay() {
    if (opening || !route.autoplay || !alive()) return;
    route.autoplay = false;
    if (playing) return;
    if (watch.id === 'bWatch') watch.click();
    else {
      const history = activeHistory();
      const source = rememberedSourceOpts(history);
      if (source.vkVideo || source.rutubeVideo) playItem(d, seasons, history?.season, history?.episode, source);
      else if (tmdbPage) openWatchSources();
    }
  }
  function resolveLumaSource(request, allowRetry) {
    lookupStatus = 'pending';
    watch.id = 'bWatchPending';
    paintWatchSources();
    return request.catch(() => ({ unavailable: true })).then(({ source, unavailable }) => {
      if (!alive()) return;
      if (unavailable && allowRetry) {
        return resolveLumaSource(findLumaTitle(d, true), false);
      }
      if (source) {
        nativeDetails = source;
        refreshTitleData();
        refreshArtwork();
        if (detailPending || detailFailed) lookupMetadataArtwork();
      }
      if (!source?.iframe_uri || (identity.kind === 'tv' && !seasonsOf(source).some(season => season.episodes.length))) {
        lookupStatus = unavailable ? 'unavailable' : 'not-found';
        watch.id = 'bWatchSources';
        paintWatchSources();
        autoplay();
        return;
      }
      if (isAnime(source)) {
        const fallback = { id: d.id, movie: d._tmdb };
        go({ ...route, id: source.id, tmdbFallback: fallback }, { replace: true });
        return;
      }
      playback = { ...d, id: source.id, iframe_uri: source.iframe_uri, episodes: source.episodes };
      if (SourceSwitch.eligible(d)) {
        const previous = state.history.find(h => h.id === d.id || h.id === source.id);
        playback._sourceTitleId = previous?.id ?? d.id;
      }
      seasons = seasonsOf(source);
      const saved = activeHistory();
      curSeason = availableSeason(route.detailSeason) || availableSeason(curSeason) || availableSeason(saved?.season) || seasons[0]?.season;
      if (seasons.length) ensureDetailTab('eps', 'Серии', tabs[1].k);
      if (hasMediaFranchise()) ensureDetailTab('franchise', 'Порядок франшизы', 'trailers');
      $('#detailMeta', view).innerHTML = metaLine();
      const externalEpisode = $('#externalEpisode', body);
      if ($('.on', tb)?.dataset.k === 'eps' && (!externalEpisode || externalEpisode.hidden)) panels.eps();
      watch.id = 'bWatch';
      watch.removeAttribute('aria-haspopup');
      lookupStatus = 'ready';
      paintWatchSources();
      restart.classList.toggle('hidden', !((saved && historyResume(saved)) || resumeInfo(activeWatch().id)));
      refreshWatchAction();
      refreshFavorite();
      autoplay();
    });
  }
  refreshArtwork();
  if (tmdbPage && isAnimeTitle(d)) animeonForDetails();
  const lumaReady = firstLumaLookup ? resolveLumaSource(firstLumaLookup, true) : null;
  const metadataReady = fullRequest ? loadFullDetails(withDeadline(fullRequest, tm.slow ? 15000 : 8000)) : null;
  if (!metadataReady) refreshRatings();
  const legacyReady = tmRequest ? withDeadline(tmRequest, tm.slow ? 15000 : 8000).then(result => {
    if (!alive() || !result || result.error || result.none || !result.tmdb) return;
    T = result;
    refreshTitleData();
    refreshArtwork();
    refreshRatings();
  }) : null;

  const prepared = (async () => {
    await Promise.allSettled([lumaReady, metadataReady, legacyReady, animeSourceReady]);
    await fallbackArtworkReady;
    await Promise.allSettled([artworkReady, ratingsReady]);
    if (!alive()) return true;
    if (!$('.on', tb)) selTab(tabs.some(tab => tab.k === requestedTab) ? requestedTab : isSerial && last?.season ? 'eps' : 'about');
    opening = false;
    $('#detailLoading', view).remove();
    $('.det', view).classList.remove('hidden');
    discoverFranchiseLinks();
    discoverStandaloneFranchise();
    ambient(bdSrc || d.poster);
    startDetailTrailer(view, { name: d.name, origin: d.origin_name || inf.name_eng, year: d.year, anime: isAnime(d), tmdb: T?.animeArc ? undefined : T?.tmdb, kind: T?.kind }, alive);
    autoplay();
    return true;
  })();
  if (!await withDeadline(prepared.catch(() => false), Math.max(0, openingDeadline - Date.now()))) {
    showOpeningError('Не удалось вовремя подготовить карточку фильма');
  }
}

async function openDetailsAndPlay(it) {
  const d = await info(it.id);
  const seasons = seasonsOf(d);
  if (seasons.length) go({ name: 'details', id: it.id, from: 'home' });
  else playItem(d, seasons);
}

/* ================= запоминание места просмотра ================= */
const progKey = (id, season, episode) => (season ? `${id}:${season}:${episode}` : String(id));
const sourceProgressKey=(source,videoId,id,season,episode)=>`${source}~${videoId}~${progKey(id,season,episode)}`;
function sourceResumeInfo(source,videoId,id,season,episode) {
  const key=sourceProgressKey(source,videoId,id,season,episode), p=state.progress[key];
  const entry=state.sourceHistory[key], deleted=Number(state.gone?.['h:'+id]) || 0;
  if (deleted && deleted>=Math.max(entry?.ts||0,p?.ts||0)) return null;
  if (p && p.t>=10 && p.d && p.t<p.d-45) return p;
  if (entry) return null;
  const h=state.history.find(x=>String(x.id)===String(id) && x.source===source &&
    (source==='vk'?x.vkId===videoId:x.rutubeId===videoId) &&
    String(x.season??'')===String(season??'') && String(x.episode??'')===String(episode??''));
  const old=h?resumeInfo(id,season,episode):null;
  if (old) state.progress[key]={...old};
  return old;
}
function rememberSource(source,videoId,d,watch,season,episode){const key=sourceProgressKey(source,videoId,watch.id,season,episode);state.sourceHistory[key]={...brief(d,watch),season,episode,ts:Math.max(Date.now(), Number(state.gone?.['h:'+watch.id]||0)+1)};const keys=Object.keys(state.sourceHistory);if(keys.length>400)keys.sort((a,b)=>(state.sourceHistory[a].ts||0)-(state.sourceHistory[b].ts||0)).slice(0,keys.length-400).forEach(k=>delete state.sourceHistory[k]);persist('sourceHistory');}
const fmtTime = (s) => { s = Math.max(0, Math.floor(s)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
// позиция, с которой стоит продолжить (null — смотреть с начала)
function resumeInfo(id, season, episode) {
  const p = state.progress[progKey(id, season, episode)];
  return p && p.t >= 10 && p.d && p.t < p.d - 45 ? p : null;
}
function historyResume(h){if(!h)return null;const season=h._legacySeason||h.season;return h.source==='vk'&&h.vkId?sourceResumeInfo('vk',h.vkId,h.id,season,h.episode):h.source==='rutube'&&h.rutubeId?sourceResumeInfo('rutube',h.rutubeId,h.id,season,h.episode):resumeInfo(h.id,season,h.episode);}
function historyProgressPct(h){const p=historyResume(h);return p?Math.min(100,Math.round(p.t/p.d*100)):0;}
const progressPct = (id, season, episode) => { const p = resumeInfo(id, season, episode); return p ? Math.min(100, Math.round((p.t / p.d) * 100)) : 0; };
let progSaveAt = 0, adActive = false, progTimer = null;
function storeProgress(key, t, d) {
  if (!key || !isFinite(t) || !isFinite(d) || d < 120) return;
  if (t > d - 45) { delete state.progress[key]; const m = !key.includes(':torr:') && /^(.+):([^:]+):([^:]+)$/.exec(String(key).replace(/^(?:vk|rutube)~[^~]+~/,'')); if (m) markDone(m[1], m[2], m[3]); }   // досмотрели
  else if (t >= 5) state.progress[key] = { t: Math.floor(t), d: Math.floor(d), ts: Date.now() };
  else return;
  const keys = Object.keys(state.progress);
  if (keys.length > 400) { keys.sort((x, y) => (state.progress[x].ts || 0) - (state.progress[y].ts || 0)).slice(0, keys.length - 400).forEach((k) => delete state.progress[k]); }
  progSaveAt = Date.now(); persist('progress');
}
// точное время берём прямо из видео в плеере (через основной процесс), а не ждём сообщений
async function captureProgress(force = false) {
  if (!playing || adActive || playing.kodikPending) return;
  const active = playing;
  const key = active.key;
  const own = PL.time();   // состояние плеера приходит от моста 4 раза в секунду
  if (own) {
    if (active.transition && !active.transition.confirmed) return;
    if (active.sourceHistoryPending && !own.wait && !own.err && (active.transition?.confirmed || (!own.p && own.t > 0.5))) {
      const pending = active.sourceHistoryPending;
      active.sourceHistoryPending = null;
      force = true;
      if (active.transition?.confirmed && own.t<5 && state.progress[key]) {
        delete state.progress[key]; persist('progress');
      }
      addHistory(active.d,active.season,active.episode,active.watch);
      if (pending.id) rememberSource(pending.source,pending.id,active.d,active.watch,active.season,active.episode);
    }
    if (!active.sourceHistoryPending && !own.err && (force || Date.now() - progSaveAt > 4000)) storeProgress(key, own.t, own.d);
    return;
  }
  if (playing.isTorr || active.transition && !active.transition.confirmed) return;
  // У Kodik видео может жить ещё на один iframe глубже: postMessage оттуда
  // не всегда доходит до нашей страницы. Получаем состояние напрямую через
  // main-процесс, чтобы оверлей не оставался на 0:00 / 0:00, и сохраняем
  // прогресс не чаще раза в четыре секунды.
  try {
    const r = await window.lift.playerTime();
    if (r && playing === active) {
      PL.feed(r);
      if (!active.sourceHistoryPending && !r.err && (force || Date.now() - progSaveAt > 4000)) storeProgress(key, r.t, r.d);
    }
  } catch {}
}
// плеер сам тоже присылает viewProgress — используем как запасной источник
window.addEventListener('message', (e) => {
  const fr = $('#plFrame');
  if (!playing || !fr || !e.data || typeof e.data !== 'object') return;
  const m = e.data;
  // Верхний iframe Kodik передаёт состояние прямо в PL. Если видео во вложенном
  // фрейме, мост шлёт его top-окну; принимаем такие сообщения только от Kodik.
  if (!playing.isTorr && m.luma === 'state' && e.source !== fr.contentWindow && /^https:\/\/([\w-]+\.)?kodikplayer\.com$/i.test(e.origin)) {
    PL.feed(m.st);
    return;
  }
  if (e.source !== fr.contentWindow) return;
  if (playing.kodikPending && m.luma === 'state' && /^https:\/\/([\w-]+\.)?kodikplayer\.com$/i.test(e.origin)) {
    playing.kodikFrameState = m.st;
    if (playing.kodikQualityFailed) keepKodikEmbed(playing);
  }
  if (m.event === 'playerReady') { if (!playing.kodikPending || playing.kodikDirect) $('.pl-loader').classList.add('done'); }
  else if (m.event === 'playerError') {
    if (playing.kodikPending && !playing.kodikDirect) return;
    if (recoverAnimePlayback(playing) || SourceSwitch.rollback(playing)) return;
    if (playing?.rutube && !playing.rutubeFallback) {
      playing.rutubeFallback = true;
      const page = new URL('rutube-player.html', window.location.href);
      page.searchParams.set('play', String(playRequestToken));
      const transfer = playing.transition && !playing.transition.confirmed;
      const at = transfer ? playing.switchAt : (PL.time()?.t || 0);
      page.hash = new URLSearchParams({ id:playing.watch.rutubeId, duration:String(playing.watch.rutubeDuration || 0), t:String(transfer ? 0 : at) }).toString();
      $('#lpNativeToggle').classList.remove('hidden');
      $('#plFrame').src = page.href;
      PL.open(at);
      toast('Прямой поток недоступен, включён плеер Rutube');
    } else { $('.pl-loader').classList.add('done'); toast('Не удалось загрузить видео. Попробуйте другой источник.'); }
  }
  else if (m.event === 'adStart') { adActive = true; PL.setAd(true); }
  else if (m.event === 'adStop') { adActive = false; PL.setAd(false); }
  else if (m.event === 'changeEpisode' && (!playing.transition || playing.transition.confirmed)) onEpisodeChanged(m);
  else if (m.event === 'viewProgress' && !playing.sourceHistoryPending && !adActive && !playing.kodikPending && Date.now() - progSaveAt > 4000) storeProgress(playing.key, Number(m.time), Number(m.duration));
  else if (m.event === 'ended' && !playing.sourceHistoryPending) storeProgress(playing.key, Number(m.duration) || 1e9, Number(m.duration) || 1e9);
});

/* ================= плеер ================= */
let playing = null;
// плеер сам переключил серию (автопереход или кнопка внутри него): догоняем верхнюю панель, историю и прогресс
function onEpisodeChanged(m) {
  if (!playing || !playing.season) return;
  const season = String(m.season), episode = String(m.episode);
  if (String(playing.season) === season && String(playing.episode) === episode) return;
  storeProgress(playing.key, 1e9, 1e9);   // прежняя серия досмотрена
  const s = playing.seasons.find((x) => String(x.season) === season);
  if (!s) return;
  const ep = s.episodes.find((e) => String(e) === episode) ?? episode;
  playing = { ...playing, season: s.season, episode: ep, key: progKey(playing.watch.id, s.season, ep),
    switchAt:undefined, transition:null, sourceHistoryPending:null };
  adActive = false; progSaveAt = Date.now();
  addHistory(playing.d, playing.season, playing.episode, playing.watch);
  renderEpsBar();
}
let loaderT = null;
function isKodikEmbed(url) {
  try {
    const { protocol, hostname } = new URL(url);
    return protocol === 'https:' && /(^|\.)kodikplayer\.com$/i.test(hostname);
  } catch { return false; }
}
function keepKodikEmbed(active) {
  // Проверка вариантов качества не должна закрывать уже играющий iframe.
  const state = active.kodikFrameState;
  if (!active.kodikPending || active.kodikAborted || !active.kodikManifestSeen || !state || state.wait || state.err || !(state.d > 0) || !(state.t > 0.1)) return false;
  active.kodikPending = false;
  clearTimeout(loaderT);
  window.lift.playerResolverMute?.(false);
  $('.pl-loader').classList.add('done');
  return true;
}
function recoverAnimePlayback(active) {
  const fallback = active.animeFallback;
  if (!fallback || active.requestToken !== playRequestToken) return false;
  active.animeFallback = null;
  $('.pl-loader').classList.remove('done');
  toast(fallback._preferLuma ? 'Резервный поток недоступен — пробуем плеер Luma' : 'AnimeOn 2.0 недоступен — включаем резерв');
  const resumeAt = Math.max(active.reserveStartTime, PL.time()?.t || 0);
  playItem(active.d, active.seasons, active.season, active.episode, { ...fallback, _resumeAt: resumeAt });
  return true;
}
function showAnimeonAuthGate(title) {
  document.body.classList.add('playing');
  const player = $('#player');
  player.classList.remove('hidden', 'idle');
  player.classList.remove('native-controls');
  const nativeToggle = $('#lpNativeToggle');
  nativeToggle.classList.add('hidden');
  nativeToggle.classList.remove('on');
  nativeToggle.textContent = 'Интерфейс плеера';
  $('#plTitle').textContent = title;
  $('#plTitle').title = title;
  $('#plFrame').src = 'about:blank';
  $('.pl-loader').classList.add('done');
  $('#aoAuthGate').classList.remove('hidden');
  $('#aoAuthPasswordGate').focus({preventScroll:true});
}
$('#aoAuthGate').onkeydown = event => {
  if (event.key !== 'Tab') return;
  event.preventDefault();
  (document.activeElement === $('#aoAuthPasswordGate') ? $('#aoAuthCloseGate') : $('#aoAuthPasswordGate')).focus();
};
$('#aoAuthCloseGate').onclick = () => { $('#aoAuthGate').classList.add('hidden'); closePlayer(); };
$('#aoAuthPasswordGate').onclick = async () => { $('#aoAuthGate').classList.add('hidden'); await closePlayer(); go({name:'settings',tab:'keys',auth:'password'}); };
let playRequestToken = 0;
function chooseVideoSource(provider,d,seasons,season,episode,switching=null){
  document.querySelector('#sourceChooser [data-close]')?.click();let chosenSeason=season,chosenEpisode=episode,seq=0;const label=provider==='vk'?'VK Видео':'Rutube',watchId=switching?.titleId ?? watchIdFor(d,provider,d._ao),logo=document.querySelector('.det-logo')?.src||'',backdrop=document.querySelector('.det-bg .cine-frame.on')?.src||'';
  const modal=document.createElement('dialog');
  modal.id='sourceChooser';modal.className='source-choose';
  modal.setAttribute('aria-label','Выбор видео '+label);
  modal.innerHTML=`<div class="source-panel"><div class="source-hero"><div class="source-hero-art"></div><div class="source-hero-copy"><span class="source-eyebrow"><img src="${provider==='vk'?'assets/vk-video.svg':'assets/rutube-icon.svg'}" alt="">${esc(label)}</span>${logo?`<img class="source-logo" src="${esc(logo)}" alt="${esc(d.name)}">`:`<h2>${esc(d.name)}</h2>`}<div class="source-filters">${seasons.length?`<select data-season aria-label="Сезон">${seasons.map(x=>`<option value="${esc(x.season)}" ${String(x.season)===String(chosenSeason)?'selected':''}>Сезон ${esc(x.season)}</option>`).join('')}</select><select data-episode aria-label="Серия"></select>`:''}<input data-voice placeholder="Озвучка или студия" aria-label="Озвучка или студия"><button class="btn ghost" data-search>Найти</button></div></div><button type="button" class="source-close" data-close title="Закрыть" aria-label="Закрыть">${ico('x')}</button></div><div class="source-result-head"><h3>Результаты поиска</h3><span data-count role="status"></span></div><div class="source-results"><div class="spin"></div></div></div>`;
  const priorFocus=document.activeElement;
  document.body.append(modal);
  modal.showModal();
  if(backdrop)modal.querySelector('.source-hero-art').style.backgroundImage=`url("${backdrop.replace(/["\\]/g,'')}")`;
  const close=(selected=false)=>{
    modal.close();
    modal.remove();
    priorFocus?.focus?.({preventScroll:true});
    if (selected!==true) switching?.cancel();
  };
  modal.oncancel=e=>{e.preventDefault();close()};
  modal.onkeydown=e=>{
    e.stopPropagation();
    if (e.key==='Escape') { e.preventDefault(); close(); }
  };
  modal.querySelector('[data-close]').onclick=close;
  modal.onclick=e=>{if(e.target===modal)close()};
  const episodeSelect=modal.querySelector('[data-episode]');const fillEpisodes=()=>{if(!episodeSelect)return;const list=seasons.find(x=>String(x.season)===String(chosenSeason))?.episodes||[];if(!list.some(x=>String(x)===String(chosenEpisode)))chosenEpisode=initialEpisode(d,list);episodeSelect.innerHTML=list.map(x=>`<option value="${esc(x)}" ${String(x)===String(chosenEpisode)?'selected':''}>Серия ${esc(x)}</option>`).join('')};fillEpisodes();
  const load=async()=>{const n=++seq,list=modal.querySelector('.source-results');list.innerHTML='<div class="spin"></div>';const title=d._ao?.franchise?.nodes?.find(x=>String(x.id)===String(d._ao.franchise.currentId))?.name||d.name,input={title,episode:chosenEpisode,season:String(d.id).startsWith('ao:')?undefined:chosenSeason,voice:modal.querySelector('[data-voice]').value};
    const results=await (provider==='vk'?window.lift.vkSearch(input):window.lift.rutubeSearch(input)).catch(()=>({error:'NETWORK'}));
    if(!modal.isConnected||n!==seq)return;
    const data=switching && !input.voice.trim() ? SourceSwitch.recentResults(provider,watchId,chosenSeason,chosenEpisode,results) : results;
    modal.querySelector('[data-count]').textContent=data.items?.length ? `${data.items.length} ${plural(data.items.length,'видео','видео','видео')}` : '';if(data.error){list.innerHTML=`<div class="source-error"><p class="hint">${esc(label)} временно недоступен.</p><button class="btn ghost" data-source-retry>Повторить поиск</button></div>`;list.querySelector('[data-source-retry]').onclick=load;return;}if(!data.items?.length){list.innerHTML=`<p class="hint">Подходящие ролики не найдены. Попробуйте изменить озвучку${seasons.length?' или выбрать другую серию':''}.</p>`;return;}list.innerHTML=data.items.map((x,i)=>{const p=sourceResumeInfo(provider,x.id,watchId,chosenSeason,chosenEpisode);return `<button class="source-result" data-i="${i}" title="${esc(x.title)}"><span class="source-thumb">${x.image?`<img src="${esc(x.image)}" alt="">`:'<i aria-hidden="true">'+ico('play')+'</i>'}<span class="source-quality" data-quality="${i}" ${x.quality?'':'hidden'}>${x.quality?'до '+x.quality+'p':''}</span>${x.duration?`<em>${fmtTime(x.duration)}</em>`:''}</span><span class="source-copy"><b>${esc(x.title)}</b><small>${x.channelImage?`<img src="${esc(x.channelImage)}" alt="">`:''}${esc(x.channel||'Канал не указан')} · ${esc(label)}${x.extra?' · Другой формат':''}${x.ambiguous?' · Уточните название':''}</small>${x.recent?`<strong>Последний просмотр${p?' · '+fmtTime(p.t):''}</strong>`:p?`<strong>Продолжить · ${fmtTime(p.t)}</strong>`:''}</span></button>`}).join('');list.onclick=e=>{const b=e.target.closest('[data-i]');if(!b)return;const x=data.items[Number(b.dataset.i)];close(true);if(switching){switching.select(x,chosenSeason,chosenEpisode);return;}playItem(d,seasons,chosenSeason,chosenEpisode,provider==='vk'?{vkVideo:x}:{rutubeVideo:x});};if(provider==='rutube'){let cursor=0;Promise.all(Array.from({length:Math.min(3,data.items.length)},async()=>{while(cursor<data.items.length&&modal.isConnected&&n===seq){const i=cursor++,q=await window.lift.rutubeQuality(data.items[i].id).catch(()=>0);if(!modal.isConnected||n!==seq)return;const badge=list.querySelector(`[data-quality="${i}"]`);if(badge&&q){badge.textContent='до '+q+'p';badge.hidden=false;}}}));}};
  modal.querySelector('[data-search]').onclick=load;modal.querySelector('[data-season]')?.addEventListener('change',e=>{chosenSeason=e.target.value;fillEpisodes();load()});episodeSelect?.addEventListener('change',e=>{chosenEpisode=e.target.value;load()});modal.querySelector('[data-voice]').onkeydown=e=>{if(e.key==='Enter')load()};modal.querySelector('[data-season], [data-voice]').focus({preventScroll:true});load();
}
function chooseRutube(d, seasons, season, episode) {
  document.querySelector('#rutubeChooser [data-close]')?.click();
  let chosenEpisode=episode;
  const seasonData=seasons.find(x=>String(x.season)===String(season));
  const modal=document.createElement('div'); modal.id='rutubeChooser'; modal.className='rt-choose';
  modal.innerHTML=`<div class="rt-panel" role="dialog" aria-modal="true" aria-label="Выбор видео Rutube"><div class="rt-head"><div><span class="source-eyebrow"><img src="assets/rutube-icon.svg" alt="">Rutube</span><h3>Другие видео</h3></div><button type="button" class="source-close rt-close" data-close title="Закрыть" aria-label="Закрыть">${ico('x')}</button></div><p class="hint">Выберите подходящий ролик. Озвучка указана, только если она известна из названия.</p><div class="rt-search">${seasonData ? `<select data-episode aria-label="Серия">${seasonData.episodes.map(e=>`<option value="${esc(e)}" ${String(e)===String(episode)?'selected':''}>Серия ${esc(e)}</option>`).join('')}</select>` : ''}<input placeholder="Озвучка или студия (необязательно)" aria-label="Поиск озвучки"><button class="btn ghost" data-search>Найти</button></div><div class="rt-list"><div class="spin"></div></div></div>`;
  const priorFocus=document.activeElement; document.body.appendChild(modal); let seq=0;
  const onKey=e=>{if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close();}};
  const close=()=>{document.removeEventListener('keydown',onKey,true);modal.remove();priorFocus?.focus?.();}; document.addEventListener('keydown',onKey,true); modal.querySelector('[data-close]').onclick=close; modal.onclick=e=>{if(e.target===modal)close()};
  const title = d._ao?.franchise?.nodes?.find(x=>String(x.id)===String(d._ao.franchise.currentId))?.name || d.name;
  const load=async()=>{const n=++seq,list=modal.querySelector('.rt-list');list.innerHTML='<div class="spin"></div>';const data=await window.lift.rutubeSearch({title,episode:chosenEpisode,season:String(d.id).startsWith('ao:') ? undefined : season,voice:modal.querySelector('input').value}).catch(()=>({error:'NETWORK'}));if(!modal.isConnected||n!==seq)return;
    if(data.error){list.innerHTML='<p class="hint">Rutube временно недоступен. Попробуйте ещё раз.</p>';return}
    if(!data.items?.length){list.innerHTML='<p class="hint">Подходящие ролики не найдены. Попробуйте другое название озвучки.</p>';return}
    const items=data.items.map(x=>({x}));
    list.innerHTML=items.map(({x},i)=>`<button class="rt-item" data-i="${i}"><b>${esc(x.title)}</b><small>${esc(x.channel || 'Канал не указан')} · ${x.duration ? fmtTime(x.duration) : 'длительность неизвестна'} · ${x.voice ? esc(x.voice) : 'озвучка не указана'}</small></button>`).join('');
    list.onclick=e=>{const b=e.target.closest('[data-i]');if(!b)return;const x=items[Number(b.dataset.i)].x;close();playItem(d,seasons,season,chosenEpisode,{rutubeVideo:x});};
  };
  modal.querySelector('[data-search]').onclick=load;modal.querySelector('[data-episode]')?.addEventListener('change',e=>{chosenEpisode=e.target.value;load()});modal.querySelector('input').onkeydown=e=>{if(e.key==='Enter')load();if(e.key==='Escape'){e.stopPropagation();close()}};modal.querySelector('[data-episode], input').focus({preventScroll:true});load();
}
async function playItem(d, seasons, season, episode, opts = {}) {
  if (document.getElementById('tvPipHolder')) tvStop();
  window.lift.playerResolverMute?.(false);
  if (!opts.vkVideo && playing?.vk && playing.d === d && (String(playing.season)!==String(season) || String(playing.episode)!==String(episode))) { chooseVideoSource('vk',d,seasons,season,episode); return; }
  if (!opts.rutubeVideo && playing?.rutube && playing.d === d && (String(playing.season)!==String(season) || String(playing.episode)!==String(episode))) { chooseVideoSource('rutube',d,seasons,season,episode); return; }
  const requestToken = ++playRequestToken;
  ++apTok;
  if (playing && String(playing.d?.id) !== String(d?.id) && $('#player').classList.contains('pip-away')) {
    await restorePip();
    if (requestToken !== playRequestToken) return;
  }
  if (opts.rutubeVideo || opts.vkVideo) {
    const isVk = !!opts.vkVideo;
    const source = isVk ? 'vk' : 'rutube';
    const video = opts.vkVideo || opts.rutubeVideo;
    if (!(isVk ? /^-?\d+_\d+$/ : /^[a-f0-9]{32}$/i).test(String(video.id || ''))) return;
    const watch = {id:watchIdFor(d,source,d._ao),source,aoSlug:d._ao?.slug || '',
      ...(isVk ? {vkId:video.id} : {rutubeId:video.id,rutubeDuration:Number(video.duration)||0,voice:video.voice||''})};
    const key = sourceProgressKey(source,video.id,watch.id,season,episode);
    const at = opts.switchAt ?? (opts.fromStart ? 0 : sourceResumeInfo(source,video.id,watch.id,season,episode)?.t || 0);
    playing = {d,seasons,season,episode,key,watch,ao:d._ao||null,[source]:true,video,requestToken,
      switchAt:opts.switchAt,transition:opts.transition,
      sourceHistoryPending:opts.skipHistory ? null : {source,id:video.id}};
    adActive = false;
    clearInterval(progTimer);
    document.body.classList.add('playing');
    $('#player').classList.remove('hidden','idle','native-controls');
    const toggle = $('#lpNativeToggle');
    toggle.classList.remove('on');
    toggle.classList.toggle('hidden',isVk);
    toggle.textContent='Интерфейс плеера';
    $('.pl-loader').classList.remove('done');
    $('#plTitle').textContent=d.name;
    const stream = 'resolvedStream' in opts ? opts.resolvedStream :
      await (isVk ? window.lift.vkStream(video.id) : window.lift.rutubeStream(video.id)).catch(()=>null);
    if (requestToken !== playRequestToken) return;
    if (!stream && isVk) { await closePlayer(); toast('Не удалось открыть видео VK'); return; }
    const page = new URL(stream ? 'stream-player.html' : 'rutube-player.html',window.location.href);
    page.searchParams.set('play',String(requestToken));
    // During a handoff PL checks the actual duration before seeking. Avoid a
    // second, unconditional seek by the embedded Rutube player on startup.
    page.hash = new URLSearchParams(stream ? {src:stream} : {id:video.id,duration:String(video.duration||0),t:String(opts.transition ? 0 : at)}).toString();
    playing.resolvedStream = stream;
    playing.rutubeFallback = !stream;
    toggle.classList.toggle('hidden',!!stream);
    $('#plFrame').src = page.href;
    renderEpsBar(); PL.open(stream || opts.transition ? at : 0);
    progTimer = setInterval(captureProgress,500);
    clearTimeout(loaderT);
    loaderT = setTimeout(()=>$('.pl-loader').classList.add('done'),8000);
    return;
  }
  let ao = d._ao || null;
  const isAoOnly = String(d.id).startsWith('ao:');
  const mode = d._aoSrc?.mode || 'auto';
  let aoUrl = '', officialUrl = '', officialAudio = 0, officialSkips = [], officialDuration = 0, selected = 'luma', reserve = null, exactReserveVoice = '';
  if (ao && mode !== 'reserve') {
    const mapped = await animeonForSeason(d, seasons, season);
    if (requestToken !== playRequestToken) return;
    if (!mapped) {
      if (isAoOnly || !d.iframe_uri) { toast('Не удалось надёжно сопоставить этот сезон с AnimeOn'); return; }
      if (mode === 'animeon2') toast('Этот сезон не удалось сопоставить с AnimeOn — включён резерв');
      ao = null;
    } else ao = mapped;
  }
  if (ao) {
    const requestedVoice = opts.aoVoiceExplicit || d._aoSrc?.voice || '';
    const wants2 = !opts._skipAnimeon2 && !opts._preferLuma && (mode === 'animeon2' || (mode === 'auto' && ao.selfHosted?.available));
    const sources=animeonEpisodeSources(ao,episode,requestedVoice,wants2),epKey=sources.ep;
    if(opts.aoVoiceExplicit && (!wants2 || !findVoice(sources.hosted,opts.aoVoiceExplicit))){toast('Эта озвучка сейчас недоступна');return;}
    exactReserveVoice = findVoice(sources.reserve, sources.nativeVoice || requestedVoice);
    const reserveVoice = exactReserveVoice || sources.reserveVoice;
    let voice = sources.nativeVoice || reserveVoice;
    aoUrl = ao.voices?.[reserveVoice]?.[epKey] || '';
    if (wants2 && sources.nativeVoice) {
      const resolve = window.lift.aoResolve({ link: ao.voices?.[sources.nativeVoice]?.[epKey] || '', animeId: ao.animeId, episode: Number(epKey), translation: sources.nativeVoice }).catch(() => null);
      const fallbackDeadline = !opts.aoVoiceExplicit && aoUrl ? (mode === 'auto' ? 5000 : exactReserveVoice ? 7500 : 0) : 0;
      const resolved = await (fallbackDeadline ? Promise.race([resolve, wait(fallbackDeadline).then(() => null)]) : resolve);
      if (requestToken !== playRequestToken) return;
      if (resolved?.url) { officialUrl = resolved.url; officialAudio = resolved.audioIndex || 0; officialSkips = resolved.skips || []; officialDuration = resolved.duration || 0; selected = 'animeon2'; voice=sources.nativeVoice; }
      else if(opts.aoVoiceExplicit){toast('Эта озвучка сейчас недоступна');return;}
      else if (mode === 'animeon2' && exactReserveVoice) toast(resolved?.error === 'AUTH_REQUIRED' ? 'Для AnimeOn 2.0 подключите аккаунт в настройках' : resolved?.reason === 'self_hosted_unavailable' ? 'AnimeOn 2.0 для этой серии не найден — включён резерв' : 'AnimeOn 2.0 сейчас недоступен — включён резерв');
    }
    if (!officialUrl && mode === 'animeon2' && !exactReserveVoice && !opts._preferLuma) {
      toast('Этой озвучки в резерве нет. Выберите другую озвучку или источник.');
      return;
    }
    if (!officialUrl) voice = reserveVoice;
    if (voice && d._aoSrc && (voice !== requestedVoice || opts.aoVoiceExplicit)) d._aoSrc.voice=voice;
    if(opts.aoVoiceExplicit && officialUrl){d._aoSrc={...(d._aoSrc||{}),voice};saveWatchPref(d,ao,d._aoSrc);}
    // Готовая ссылка AnimeOn уже указывает на нужную серию и озвучку.
    if (!officialUrl && isAoOnly) {
      if (isKodikEmbed(aoUrl) && !opts._preferLuma) selected = 'external';
      else {
        reserve = await lumaReserveForAnime(ao, Number(epKey)).catch(() => null);
        if (requestToken !== playRequestToken) return;
        if (reserve) selected = 'luma';
        else if (aoUrl && !opts._preferLuma) selected = 'external';
        else {
          if (opts._preferLuma || opts._skipAnimeon2) closePlayer();
          toast('Эта серия недоступна в резервных плеерах');
          return;
        }
      }
    } else if (!officialUrl && (mode === 'animeon2' || !d.iframe_uri)) {
      if (!aoUrl) { toast(`В озвучке «${voice}» этой серии нет`); return; }
      selected = 'external';
    }
  }
  const watch = { id: watchIdFor(d, selected, d._ao), source: selected, voice: ao ? (d._aoSrc?.voice || ao.voiceNames[0] || '') : '', aoSlug: ao?.slug || '' };
  const key = progKey(watch.id, season, episode);
  const legacyHistory = isAoOnly
    ? state.history.find(h => (h.aoSlug === d._ao?.slug || (d._legacyId && String(h.id) === String(d._legacyId) && !h.aoSlug)) && String(h.episode) === String(episode))
    : d._aoCurrentSeason && d.id !== watch.id && String(season) === d._aoCurrentSeason
      ? state.history.find(h => h.id === d.id && String(h.season) === '1' && String(h.episode) === String(episode)) : null;
  const resume = opts.fromStart ? null : (resumeInfo(watch.id, season, episode) || (legacyHistory ? resumeInfo(legacyHistory.id, legacyHistory.season, episode) : null));
  const resumeAt = opts.switchAt ?? Math.max(resume?.t || 0, opts._resumeAt || 0);
  let animeFallback = null;
  if (selected === 'animeon2' && !opts.aoVoiceExplicit && (mode !== 'animeon2' || exactReserveVoice)) animeFallback = { ...opts, _skipAnimeon2: true };
  if (selected === 'external' && isAoOnly && mode !== 'animeon2' && !opts._preferLuma) animeFallback = { ...opts, _preferLuma: true };
  playing = {
    d, seasons, season, episode, key, watch, ao, officialSkips, officialDuration, requestToken, animeFallback,
    switchAt: opts.switchAt, transition:opts.transition, reserveStartTime: resumeAt, reserveFallback: selected === 'luma' && reserve && !opts._preferLuma ? aoUrl : ''
  };
  if(d._pauseTmdb && season && episode){const requestPlaying=playing;window.lift.tmdbEpisodeDetail({id:d._pauseTmdb,season,episode}).then(details=>{if(playing===requestPlaying && details)playing.episodeInfo=details;}).catch(()=>{});}
  adActive = false;
  clearInterval(progTimer); progTimer = setInterval(captureProgress, 500);
  document.body.classList.add('playing');
  if (opts.switchAt != null) playing.sourceHistoryPending = {source:'luma'};
  else addHistory(d, season, episode, watch);
  const player = $('#player');
  player.classList.remove('hidden', 'idle');
  player.classList.remove('native-controls');
  const nativeToggle = $('#lpNativeToggle');
  nativeToggle.classList.toggle('hidden', selected === 'animeon2');
  nativeToggle.classList.remove('on');
  nativeToggle.textContent = 'Интерфейс плеера';
  const needsKodik = selected === 'external' && isKodikEmbed(aoUrl);
  if (selected === 'external' && !needsKodik) {
    player.classList.add('native-controls'); nativeToggle.classList.add('on'); nativeToggle.textContent = 'Вернуть управление Luma';
  }
  $('.pl-loader').classList.remove('done');
  $('#plTitle').textContent = d.name;
  let url = officialUrl || (selected === 'external' ? aoUrl : (reserve?.url || d.iframe_uri || aoUrl || ''));
  if (officialUrl) {
    const page = new URL('stream-player.html', window.location.href);
    // A hash-only navigation keeps the old document and video alive. Force a
    // fresh player document when switching an episode or an AnimeOn title.
    page.searchParams.set('play', String(requestToken));
    page.hash = 'src=' + encodeURIComponent(officialUrl) + '&audio=' + officialAudio + '&voice=' + encodeURIComponent(watch.voice);
    url = page.href;
  }
  try { const u = new URL(url); if (selected === 'luma' && season) { u.searchParams.set('season', reserve?.season || season); u.searchParams.set('episode', episode); } if (resumeAt) u.searchParams.set('t', String(Math.floor(resumeAt))); url = u.toString(); } catch {}
  if (resumeAt && (resume || opts.switchAt != null)) toast('Продолжаем с ' + fmtTime(resumeAt));
  const fr = $('#plFrame');
  const requestPlaying=playing;
  requestPlaying.kodikPending=needsKodik;
  if(needsKodik)window.lift.playerResolverMute?.(true);
  const hideLoader = () => { if(playing!==requestPlaying || requestPlaying.kodikPending && !requestPlaying.kodikDirect)return; $('.pl-loader').classList.add('done'); };
  fr.onload = () => {if(playing===requestPlaying&&requestPlaying.kodikDirect)window.lift.playerResolverMute?.(false);setTimeout(hideLoader, 1200);};
  clearTimeout(loaderT);
  loaderT = setTimeout(() => {
    if (playing !== requestPlaying) return;
    if (!needsKodik || !requestPlaying.kodikPending) { hideLoader(); return; }
    if (keepKodikEmbed(requestPlaying)) return;
    requestPlaying.kodikAborted = true;
    fr.src = 'about:blank';
    window.lift.playerResolverMute?.(false);
    if (!recoverAnimePlayback(requestPlaying)) {
      $('.pl-loader').classList.add('done');
      toast('Не удалось загрузить резервный поток. Попробуйте ещё раз.');
    }
  }, needsKodik ? 20000 : 3500);
  fr.src = url;
  renderEpsBar();
  PL.open(resumeAt);
  if (!opts.transition?.paused) autoplayWatch();
}
window.lift.onKodikManifest?.(async ({url,frameUrl}) => {
  if(!playing?.kodikPending || playing.watch?.source!=='external' || playing.kodikResolving || playing.kodikQualityFailed || playing.kodikAborted)return;
  const active=playing, token=playRequestToken, frame=$('#plFrame');
  try{const a=new URL(frame.src),b=new URL(frameUrl);if(a.hostname!==b.hostname||a.pathname!==b.pathname)return;}catch{return;}
  active.kodikManifestSeen=true;
  active.kodikResolving=true;
  const streams=await window.lift.kodikQualities(url).catch(()=>[]);
  if(playing!==active||token!==playRequestToken||!active.kodikPending||active.kodikAborted)return;
  active.kodikResolving=false;
  if(!streams.length){active.kodikQualityFailed=true;keepKodikEmbed(active);return;}
  const current=Number(url.match(/\/(\d+)\.mp4:hls:manifest(?:-v[0-9]+-a[0-9]+)?\.m3u8/i)?.[1])||streams[0].quality;
  streams.sort((a,b)=>(a.quality===current?-1:b.quality===current?1:a.quality-b.quality));
  const time=active.reserveStartTime||0;
  const page=new URL('stream-player.html',window.location.href);page.searchParams.set('play',String(token));page.hash=new URLSearchParams({src:url,srcs:JSON.stringify(streams),voice:active.watch.voice||''}).toString();
  active.kodikDirect=true;active.kodikPending=false;adActive=false;PL.setAd(false);$('#lpNativeToggle').classList.add('hidden');frame.src=page.href;PL.open(time);
});
window.lift.onReserveLoadError?.((host) => {
  if (!playing?.reserveFallback || playing.watch?.source !== 'luma') return;
  try { if (new URL($('#plFrame').src).hostname !== host) return; } catch { return; }
  const fallback = playing.reserveFallback;
  playing.reserveFallback = '';
  playing.watch.source = 'external';
  $('#player').classList.remove('native-controls');
  $('#lpNativeToggle').classList.remove('hidden', 'on');
  $('#lpNativeToggle').textContent = 'Интерфейс плеера';
  toast('Резерв Luma недоступен. Открываем другой резервный плеер.');
  const pending=playing;pending.kodikPending=true;$('.pl-loader').classList.remove('done');clearTimeout(loaderT);
  window.lift.playerResolverMute?.(true);
  loaderT=setTimeout(()=>{if(playing===pending&&pending.kodikPending&&!keepKodikEmbed(pending)){pending.kodikAborted=true;$('#plFrame').src='about:blank';window.lift.playerResolverMute?.(false);$('.pl-loader').classList.add('done');toast('Не удалось загрузить резервный поток. Попробуйте ещё раз.');}},20000);
  $('#plFrame').src = fallback;
  renderEpsBar(); PL.open(0); autoplayWatch();
});
$('#lpNativeToggle').onclick = () => {
  const enabled = $('#player').classList.toggle('native-controls');
  const button = $('#lpNativeToggle'); button.classList.toggle('on', enabled);
  button.textContent = enabled ? 'Вернуть управление Luma' : 'Интерфейс плеера';
  try { $('#plFrame').contentWindow.postMessage({ luma: 'cmd', c: 'native', v: enabled }, '*'); } catch {}
};
// после «Смотреть» запускаем воспроизведение сами: ждём, пока в плеере появится видео, и вызываем play() (до 20 секунд, потом оставляем как есть)
let apTok = 0;
function autoplayWatch() {
  const tok = ++apTok; let n = 0;
  const tick = async () => {
    if (tok !== apTok || !playing || SourceSwitch.isOpen()) return;
    const r = await window.lift.playerAutoplay().catch(() => 'err');
    if (r === 'playing' || ++n > 40) return;
    setTimeout(tick, 500);
  };
  setTimeout(tick, 1000);
}
/* торренты: тот же оверлей плеера, но видео идёт из TorrServe в локальный <video> (TorrPlay), а не из iframe */
function playTorr(d, fname, streamUrl, fileId, torrentId = '') {
  ++playRequestToken;
  clearTimeout(loaderT);
  // ключ прогресса включает файл раздачи: у сериала в торренте каждая серия помнит своё место
  if (playing?.isTorr) { const t=PL.time(); if(t?.d) storeProgress(playing.key,t.t,t.d); }
  const key = torrProgressKey(d.id, torrentId, fileId);
  const p = state.progress[key];
  const resume = p && p.t >= 10 && p.d && p.t < p.d - 45 ? p : null;
  playing = { d, seasons: [], season: null, episode: null, key, isTorr: true };
  adActive = false;
  clearInterval(progTimer); progTimer = setInterval(captureProgress, 500);
  document.body.classList.add('playing');
  addHistory(d, null, null);
  const player = $('#player');
  player.classList.remove('hidden', 'idle');
  player.classList.remove('native-controls');
  $('#lpNativeToggle').classList.add('hidden');
  $('.pl-loader').classList.add('done');
  $('#plFrame').src = 'about:blank';
  $('#plTitle').textContent = d.name;
  $('#plSub').textContent = 'Торрент · ' + fname;
  renderEpsBar();
  PL.open(resume ? resume.t : 0);
  TorrPlay.open(streamUrl, resume ? resume.t : 0);
}
const CHEV = '<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>';
const SKIP_PREV = '<svg viewBox="0 0 24 24"><path d="M6 5v14M19 5.500v13L9 12z"/></svg>';
const SKIP_NEXT = '<svg viewBox="0 0 24 24"><path d="M18 5v14M5 5.500v13L15 12z"/></svg>';
function renderEpsBar() {
  SourceSwitch.bindPlayer(playing);
  const { d, seasons, season, episode } = playing;
  $('#plTitle').title = d.name;
  const sourceLabel = { animeon2: 'AnimeOn 2.0', external: 'Резервный плеер', luma: 'Luma', rutube:'Rutube', vk:'VK Видео' }[playing.watch?.source] || '';
  const subtitle = [d.year, TYPES[d.type], sourceLabel].filter(Boolean).join(' · ');
  const box = $('#plEps');
  closePicker();
  if (playing.isTorr) {
    const c=window.__torrCtx;
    if (!c || c.files.length < 2) { box.innerHTML=''; return; }
    const item=c.files[c.idx], label=item?.label || item?.name || `Файл ${c.idx+1}`;
    box.innerHTML=`<button class="eb eb-ico" id="epPrev" title="Предыдущий файл" ${c.idx<=0?'disabled':''}>${SKIP_PREV}</button><button class="eb eb-pick" id="epPick" title="Выбрать серию"><span>${esc(label)}</span>${CHEV}</button><button class="eb eb-ico" id="epNext" title="Следующий файл" ${c.idx>=c.files.length-1?'disabled':''}>${SKIP_NEXT}</button>`;
    $('#epPrev').onclick=()=>window.__torrPlayAt?.(c.idx-1);
    $('#epNext').onclick=()=>window.__torrPlayAt?.(c.idx+1);
    $('#epPick').onclick=()=>pickerOpen()?closePicker():openPicker();
    return;
  }
  if (!season) { if (!playing.isTorr) $('#plSub').textContent = subtitle; box.innerHTML = ''; return; }
  $('#plSub').textContent = subtitle;
  const s = seasons.find((x) => x.season == season);
  if (!s) { box.innerHTML = ''; return; }
  const idx = s.episodes.findIndex((e) => e == episode);
  const si = seasons.indexOf(s);
  const hasPrev = idx > 0 || si > 0, hasNext = idx < s.episodes.length - 1 || si < seasons.length - 1;
  box.innerHTML = `<button class="eb eb-ico" id="epPrev" title="Предыдущая серия" ${hasPrev ? '' : 'disabled'}>${SKIP_PREV}</button>
    <button class="eb eb-pick" id="epPick" title="Выбрать серию"><span>${String(d.id).startsWith('ao:') && seasons.length === 1 ? `Серия ${episode}` : `Сезон ${season} · Серия ${episode}`}</span>${CHEV}</button>
    <button class="eb eb-ico" id="epNext" title="Следующая серия" ${hasNext ? '' : 'disabled'}>${SKIP_NEXT}</button>`;
  const step = (dir) => {
    let ni = idx + dir, ns = si;
    if (ni < 0) { ns = si - 1; ni = seasons[ns].episodes.length - 1; }
    else if (ni >= s.episodes.length) { ns = si + 1; ni = 0; }
    playItem(d, seasons, seasons[ns].season, seasons[ns].episodes[ni]);
  };
  $('#epPrev').onclick = () => step(-1); $('#epNext').onclick = () => step(1);
  $('#epPick').onclick = () => ($('#plPicker').classList.contains('hidden') ? openPicker() : closePicker());
}

/* выбор сезона и серии */
let pkSeason = null;
const pickerOpen = () => !$('#plPicker').classList.contains('hidden');
function closePicker() {
  const p = $('#plPicker'); if (p.classList.contains('hidden')) return;
  const returnFocus = p.contains(document.activeElement);
  p.classList.add('hidden'); $('#plPkBack').classList.add('hidden'); $('#epPick')?.classList.remove('open');
  $('#epPick')?.setAttribute('aria-expanded','false');
  if (returnFocus) $('#epPick')?.focus({preventScroll:true});
}
function paintPicker() {
  if (playing?.isTorr) {
    const c=window.__torrCtx; if(!c)return;
    $('#plPicker').innerHTML=`<div class="pk-head"><b>Выбор серии</b><span>${esc(playing.d.name)}</span></div><div class="pk-eps pk-torr">${c.files.map((f,i)=>`<button class="pk-e ${i===c.idx?'cur':''}" data-torr="${i}" title="${esc(f.name || f.path)}">${esc(f.label || f.name || `Файл ${i+1}`)}</button>`).join('')}</div>`;
    $('.pk-e.cur', $('#plPicker'))?.scrollIntoView({block:'nearest'});
    return;
  }
  const { d, seasons, season, episode, watch } = playing;
  const historyId = watch?.id ?? d.id;
  const cur = seasons.find((x) => x.season == pkSeason) || seasons[0];
  const seen = state.seen[historyId + ':' + cur.season] || [];
  $('#plPicker').innerHTML = `<div class="pk-head"><b>Выбор серии</b><span>${esc(d.name)}</span></div>
    ${String(d.id).startsWith('ao:') && seasons.length === 1 ? '' : `<div class="pk-season-nav"><button class="pk-season-arrow" data-season-scroll="-1" aria-label="Предыдущие сезоны">${ico('chevl')}</button><div class="pk-seasons">${seasons.map((s) => `<button class="pk-s ${s.season == cur.season ? 'on' : ''}" data-s="${s.season}" aria-pressed="${s.season == cur.season}">Сезон ${s.season}<small>${s.episodes.length}</small></button>`).join('')}</div><button class="pk-season-arrow" data-season-scroll="1" aria-label="Следующие сезоны">${ico('chev')}</button></div>`}
    <div class="pk-summary">${cur.episodes.length} ${plural(cur.episodes.length,'серия','серии','серий')} · Сейчас: ${String(d.id).startsWith('ao:') && seasons.length === 1 ? `серия ${episode}` : `${season} сезон, серия ${episode}`}</div><div class="pk-eps pk-episode-list">${cur.episodes.map((e, i) => {
      const isCur = cur.season == season && e == episode, fin = isDone(historyId, cur.season, e);
      const clock = isCur && !adActive ? PL.time() : null;
      const pct = fin ? 0 : clock?.d ? Math.min(100, Math.round(clock.t / clock.d * 100)) : progressPct(historyId, cur.season, e);
      const watched = seen.includes(String(e)) || fin;
      return `<button class="pk-e pk-episode ${isCur ? 'cur' : ''} ${watched && !isCur ? 'seen' : ''} ${fin ? 'done' : ''}" data-e="${e}" title="${isCur ? 'Сейчас смотрите' : fin ? 'Досмотрено' : watched ? 'Открывали' : 'Серия ' + e}"><span class="pk-episode-art"><em aria-hidden="true">${ico('play')}</em></span><span class="pk-episode-copy"><b>Серия ${e}</b><small>${isCur?'Сейчас смотрите':fin?'Просмотрена':pct?`Просмотрено ${pct}%`:''}</small></span>${pct ? `<i style="width:${pct}%"></i>` : ''}</button>`;
    }).join('')}</div>`;
  $('.pk-seasons .on', $('#plPicker'))?.scrollIntoView({ block: 'nearest', inline: 'center' });
  $('.pk-e.cur', $('#plPicker'))?.scrollIntoView({ block: 'nearest' });
  const requested = playing;
  const list = $('.pk-episode-list', $('#plPicker'));
  const active = () => playing === requested && list.isConnected && pickerOpen();
  const paintFrames = anime => {
    for (const card of $$('.pk-episode', list)) {
      setEpisodeArtwork($('.pk-episode-art', card), [...animeEpisodeFrames(anime, card.dataset.e), d.poster]);
    }
  };
  const anime = (cur.season == season && requested.ao) || (seasons.length === 1 ? d._ao : null);
  paintFrames(anime);
  if (!anime && d._ao) {
    animeonForSeason(d, seasons, cur.season).then(part => { if (part && active()) paintFrames(part); }).catch(() => {});
  }
  const identity = tmdbIdentity(d.id);
  const tmdbSeries = d._pauseTmdb || (identity?.kind === 'tv' ? identity.id : 0);
  if (tmdbSeries && !isAnime(d)) {
    window.lift.tmdbSeasonEpisodes({ id: tmdbSeries, season: cur.season }).then(rows => {
      if (!active()) return;
      for (const row of rows || []) {
        const button = $(`.pk-episode[data-e="${Number(row.number)}"]`, list);
        if (!button) continue;
        const title = $('.pk-episode-copy b', button), sub = $('.pk-episode-copy small', button);
        if (row.name) title.textContent = row.name;
        const detail = ['Серия ' + row.number, row.runtime ? row.runtime + ' мин.' : ''].filter(Boolean).join(' · ');
        sub.textContent = [detail, sub.textContent].filter(Boolean).join(' · ');
        if (row.still) setEpisodeArtwork($('.pk-episode-art', button), [TMG(row.still, 'w500'), d.poster]);
      }
    }).catch(() => {});
  }
}
function openPicker() {
  if (!playing || (!playing.season && !playing.isTorr)) return;
  pkSeason = playing.season;
  const trigger = $('#epPick');
  const keyboard = trigger.matches(':focus-visible');
  $('#plPicker').classList.remove('hidden'); $('#plPkBack').classList.remove('hidden');
  trigger.classList.add('open');
  trigger.setAttribute('aria-expanded','true');
  paintPicker();
  if (keyboard) $('#plPicker .pk-e.cur')?.focus({preventScroll:true});
}
$('#plPicker').addEventListener('click', (e) => {
  const arrow=e.target.closest('[data-season-scroll]');if(arrow){$('.pk-seasons',$('#plPicker'))?.scrollBy({left:Number(arrow.dataset.seasonScroll)*220,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});return;}
  const sb = e.target.closest('.pk-s'), eb = e.target.closest('.pk-e');
  if (sb) {
    const refocus = sb.matches(':focus-visible');
    pkSeason = sb.dataset.s;
    paintPicker();
    if (refocus) $('.pk-seasons .on',$('#plPicker'))?.focus({preventScroll:true});
    return;
  }
  if (eb && playing?.isTorr) { const index=Number(eb.dataset.torr); closePicker(); if(Number.isInteger(index))window.__torrPlayAt?.(index); return; }
  if (eb && playing) { const { d, seasons } = playing; closePicker(); playItem(d, seasons, pkSeason, eb.dataset.e); }
});
$('#plPicker').addEventListener('wheel',e=>{const track=e.target.closest('.pk-seasons');if(track&&track.scrollWidth>track.clientWidth){track.scrollLeft+=e.deltaY;e.preventDefault();}},{passive:false});
$('#plPkBack').addEventListener('click', closePicker);
function pipReturned(){ $('#player').classList.remove('pip-away');document.body.classList.remove('player-pip');$('#plPipReturn').classList.add('hidden'); }
async function restorePip(){await window.lift.playerPip('exit').catch(()=>{});pipReturned();}
$('#plMiniplayer').onclick=async()=>{if(!playing)return;const r=await window.lift.playerPip('enter').catch(()=>({ok:false}));if(!r?.ok){toast('Этот источник не поддерживает отдельное окно');return;}$('#player').classList.add('pip-away');document.body.classList.add('player-pip');$('#plPipReturn').classList.remove('hidden');};
$('#plPipReturn').onclick=restorePip;
window.addEventListener('message',e=>{if(e.data?.lumaPip==='leave'&&playing&&(e.source===window||e.source===$('#plFrame').contentWindow||/^https:\/\/([\w-]+\.)?kodikplayer\.com$/i.test(e.origin)))pipReturned();});
async function closePlayer() {
  SourceSwitch.cancel(false);
  const requestToken = ++playRequestToken;
  clearTimeout(loaderT);
  window.lift.playerResolverMute?.(false);
  if ($('#player').classList.contains('pip-away')) {
    await restorePip();
    if (requestToken !== playRequestToken) return;
  }
  // Экран входа показывается до создания `playing`; его тоже надо уметь
  // закрывать, иначе после «Отмена» остаётся чёрное окно с 0:00.
  if (!playing) {
    document.body.classList.remove('playing');
    clearInterval(progTimer);
    $('#aoAuthGate').classList.add('hidden');
    $('#player').classList.add('hidden');
    $('#plFrame').src = 'about:blank';
    window.lift.win('fs-off');
    PL.close();
    TorrPlay.close();
    return;
  }
  setTimeout(() => { try { window.lift.syncAll(); } catch {} }, 3000);   // позиция просмотра уйдёт на другие устройства группы
  document.body.classList.remove('playing');
  clearInterval(progTimer);
  $('#player').classList.add('hidden'); window.lift.win('fs-off');   // окно закрываем сразу, а время считываем из ещё живого видео
  await captureProgress(true);
  if (requestToken !== playRequestToken) return;
  PL.close();
  TorrPlay.close();
  $('#plFrame').src = 'about:blank'; playing = null;
  if (currentRoute?.name === 'home' || currentRoute?.name === 'details') render(currentRoute);   // обновим «Остановились на самом интересном» и кнопку «Продолжить»
}
let lastEscClose = 0;
window.lift.onEsc(() => { if (SourceSwitch.cancel()) { lastEscClose = Date.now(); return; } if (PL.popOpen()) { lastEscClose = Date.now(); PL.closePop(); return; } if (pickerOpen()) { lastEscClose = Date.now(); closePicker(); return; } if (!$('#player').classList.contains('hidden')) { lastEscClose = Date.now(); closePlayer(); } });
$('#plClose').onclick = closePlayer;

/* ================= лайтбокс ================= */
let lb = { list: [], i: 0 };
function openLightbox(list, i) {
  if (!list.length) return;
  const lightbox = $('#lightbox');
  document.body.classList.add('playing');
  lb = { list, i };
  $('#lbPrev').hidden = $('#lbNext').hidden = list.length < 2;
  lightbox.classList.remove('hidden');
  if (!lightbox.open) lightbox.showModal();
  showLb(0);
}
function closeLightbox() {
  const lightbox = $('#lightbox');
  if (!lightbox.open) return;
  lb.image = null;
  lightbox.close();
  document.body.classList.remove('playing');
  lightbox.classList.add('hidden');
  $('#lbImg').removeAttribute('src');
}
function showLb(dir) {
  lb.i = (lb.i + dir + lb.list.length) % lb.list.length;
  const im = $('#lbImg'), status = $('#lbStatus');
  im.style.opacity = 0;
  im.style.transform = `translateX(${dir * 12}px)`;
  status.hidden = true;
  const next = new Image();
  lb.image = next;
  next.onload = () => {
    if (lb.image !== next) return;
    im.src = next.src;
    im.style.opacity = 1;
    im.style.transform = '';
  };
  next.onerror = () => {
    if (lb.image !== next) return;
    status.textContent = 'Не удалось загрузить кадр';
    status.hidden = false;
  };
  next.src = lb.list[lb.i];
  $('#lbCount').textContent = `${lb.i + 1} из ${lb.list.length}`;
}
$('#lbPrev').onclick = () => showLb(-1);
$('#lbNext').onclick = () => showLb(1);
$('#lbClose').onclick = closeLightbox;
$('#lightbox').onclick = event => { if (event.target === event.currentTarget) closeLightbox(); };
$('#lightbox').addEventListener('cancel', event => { event.preventDefault(); closeLightbox(); });

/* ================= страница человека ================= */
const ROLE_RU = { actor: 'Актёр', director: 'Режиссёр', crew: 'Съёмочная группа', acting: 'Актёр', directing: 'Режиссёр', writing: 'Сценарист', production: 'Продюсер' };
function ageText(b, d) {
  if (!b) return '';
  const born = new Date(b), end = d ? new Date(d) : new Date();
  let y = end.getFullYear() - born.getFullYear();
  if (end < new Date(end.getFullYear(), born.getMonth(), born.getDate())) y--;
  return `${new Date(b).toLocaleDateString('ru', { day: 'numeric', month: 'long', year: 'numeric' })}${d ? '' : ' · ' + y + ' ' + plural(y, 'год', 'года', 'лет')}`;
}
function personFilter(id, label, choices, value) {
  const [initial, text] = choices.find(([choice]) => choice === value) || choices[0];
  const menuId = `${id}Menu`;
  return `<div class="person-filter">
    <button class="person-filter-trigger" id="${id}" type="button" data-value="${esc(initial)}" popovertarget="${menuId}"
      aria-label="${esc(`${label}: ${text}`)}" aria-haspopup="listbox" aria-expanded="false" aria-controls="${menuId}">
      <span class="person-filter-value">${esc(text)}</span><span class="person-filter-arrow" aria-hidden="true"></span>
    </button>
    <div class="person-filter-menu" id="${menuId}" popover="auto" role="listbox" aria-label="${esc(label)}">
      ${choices.map(([value, title]) => `<button class="person-filter-option" type="button" role="option" tabindex="-1"
        data-value="${esc(value)}" aria-selected="${value === initial}">${esc(title)}</button>`).join('')}
    </div>
  </div>`;
}
function wirePersonFilter(trigger, onChange) {
  const filter = trigger.parentElement;
  const menu = $('.person-filter-menu', filter);
  const options = $$('.person-filter-option', menu);
  const isOpen = () => menu.matches(':popover-open');
  const selected = () => options.find(option => option.dataset.value === trigger.dataset.value);
  const close = (restoreFocus = false) => {
    if (isOpen()) menu.hidePopover();
    if (restoreFocus) trigger.focus({ preventScroll: true });
  };
  menu.addEventListener('beforetoggle', event => trigger.setAttribute('aria-expanded', String(event.newState === 'open')));
  menu.addEventListener('toggle', event => {
    if (event.newState === 'open' && !menu.contains(document.activeElement)) selected().focus();
  });
  menu.addEventListener('click', event => {
    const option = event.target.closest('.person-filter-option');
    if (!option) return;
    const changed = option.dataset.value !== trigger.dataset.value;
    trigger.dataset.value = option.dataset.value;
    const title = option.textContent;
    $('.person-filter-value', trigger).textContent = title;
    trigger.setAttribute('aria-label', `${menu.getAttribute('aria-label')}: ${title}`);
    for (const choice of options) choice.setAttribute('aria-selected', String(choice === option));
    close(true);
    if (changed) onChange();
  });
  filter.addEventListener('keydown', event => {
    const { key } = event;
    if (key === 'Escape' && isOpen()) {
      event.preventDefault();
      event.stopPropagation();
      close(true);
      return;
    }
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const index = options.indexOf(event.target);
    if (index === -1) {
      if (key !== 'ArrowDown' && key !== 'ArrowUp') return;
      event.preventDefault();
      if (!isOpen()) menu.showPopover();
      selected().focus();
      return;
    }
    if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      options[index].click();
      return;
    }
    const next = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: options.length - 1 }[key];
    if (!Number.isInteger(next)) return;
    event.preventDefault();
    options[Math.max(0, Math.min(next, options.length - 1))].focus();
  });
  menu.addEventListener('focusout', event => {
    if (event.relatedTarget && !filter.contains(event.relatedTarget)) close();
  });
}
const personViewHistory = new WeakMap();
async function renderPerson(view, route, alive) {
  const retryButton = '<button class="btn ghost" type="button" data-person-retry>Повторить загрузку</button>';
  const retry = () => renderPerson(view, route, alive);
  view.innerHTML = '<div class="empty"><div class="spin" role="status" aria-label="Загружаем страницу" style="margin:0 auto"></div></div>';
  const r = await window.lift.personGet({ lift: route.lift, tmdb: route.tmdb }).catch(() => ({ error: 'NETWORK' }));
  if (!alive()) return;
  if (r?.error || !r?.person?.name) {
    view.innerHTML = r?.error === 'NO_KEY'
      ? '<div class="empty"><h3>Нужен ключ TMDB</h3>Подключите его в настройках, и здесь появятся фильмы с этим человеком.<br><br><button class="btn primary" data-go-settings>Подключить</button></div>'
      : `<div class="empty"><h3>Не получилось открыть страницу</h3>${retryButton}</div>`;
    $('[data-person-retry]', view)?.addEventListener('click', retry);
    return;
  }
  const p = r.person, photo = p.photo || (p.photoTmdb ? TMG(p.photoTmdb, 'w342') : '');
  const jobs = [['actor', 'Актёрские работы'], ['director', 'Режиссура']];
  const credits = Object.fromEntries(jobs.map(([key]) => {
    const found = new Map();
    for (const credit of r.credits?.[key] || []) {
      if (!credit?.title || !credit.id) continue;
      const item = tmdbMediaCard(credit);
      if (!found.has(item.id)) found.set(item.id, item);
    }
    return [key, [...found.values()]];
  }));
  const modes = jobs.filter(([key]) => credits[key].length);
  const preferences = personViewHistory.get(route) || { mode: modes[0]?.[0], kind: 'all', sort: 'popular', layout: 'grid', bioExpanded: false };
  personViewHistory.set(route, preferences);
  const works = [...credits.actor, ...credits.director];
  const workCount = new Set(works.map(item => item.id)).size;
  const withBackdrop = works.filter(item => item._tmdbSummary.backdrop);
  const featured = withBackdrop.find(item => item._tmdbSummary.kind === 'movie') || withBackdrop[0];
  const roles = [...new Set([...(p.roles || []), ...modes.map(([key]) => key)]
    .map(role => ROLE_RU[String(role).toLowerCase()]).filter(Boolean))];
  const facts = [
    ['clock', 'Дата рождения', ageText(p.birthday, p.deathday)],
    ['pin', 'Место рождения', p.place],
    ['film', 'Фильмография', workCount ? `${workCount} ${plural(workCount, 'работа', 'работы', 'работ')}` : '']
  ].filter(([, , value]) => value);
  const biography = typeof p.bio === 'string' ? p.bio.trim() : '';
  const creditMessage = r.creditsError ? `<h3>Не удалось загрузить фильмографию</h3>${retryButton}` : '<h3>Фильмография пока недоступна</h3>';
  const sidebar = `${facts.length ? `<dl class="person-facts">${facts.map(([icon, label, value]) => `<div><dt>${ico(icon)}<span>${label}</span></dt><dd>${esc(value)}</dd></div>`).join('')}</dl>` : ''}
    ${biography ? `<section class="person-bio-panel"><h2>Биография</h2><p class="pbio${preferences.bioExpanded ? ' open' : ''}" id="pBio">${esc(biography)}</p><button class="pill" type="button" id="pBioMore" aria-expanded="${preferences.bioExpanded}" aria-controls="pBio" hidden>${preferences.bioExpanded ? 'Свернуть' : 'Читать полностью'}</button></section>` : ''}`;
  view.innerHTML = `<article class="person-page">
    <header class="person-hero">
      ${featured ? `<img class="person-hero-art" src="${esc(TMG(featured._tmdbSummary.backdrop, 'w1280'))}" alt="" decoding="async">` : ''}
      <div class="person-profile">
        <div class="person-photo" aria-hidden="true"><span>${esc((p.name || '?')[0])}</span>${photo ? `<img src="${esc(photo)}" alt="" decoding="async">` : ''}</div>
        <div class="person-identity">
          <h1 class="person-name">${esc(p.name)}</h1>
          ${roles.length ? `<p class="person-roles">${esc(roles.join(' · '))}</p>` : ''}
        </div>
      </div>
    </header>
    <div class="person-body">
      ${facts.length || biography ? `<aside class="person-sidebar">${sidebar}</aside>` : ''}
      <section class="person-filmography" aria-labelledby="pCreditsTitle">
        <div class="person-section-heading"><h2 id="pCreditsTitle">Фильмография</h2>
          ${modes.length ? `<div class="person-layout" role="group" aria-label="Вид фильмографии">
            <button type="button" data-layout="grid" aria-label="Сетка" aria-pressed="${preferences.layout === 'grid'}" title="Сетка">${ico('grid')}</button>
            <button type="button" data-layout="list" aria-label="Список" aria-pressed="${preferences.layout === 'list'}" title="Список">${ico('list')}</button>
          </div>` : ''}
        </div>
        ${modes.length ? `<div class="person-toolbar">
          ${modes.length > 1 ? `<div class="seg" id="pSeg"><span class="ind"></span>${modes.map(([key, label]) => `<button type="button" data-m="${key}">${label}</button>`).join('')}</div>` : ''}
          ${personFilter('pKind', 'Тип работы', [['all', 'Все работы'], ['film', 'Фильмы'], ['tv', 'Сериалы']], preferences.kind)}
          ${personFilter('pSort', 'Сортировка фильмографии', [['popular', 'По популярности'], ['new', 'Сначала новые'], ['old', 'Сначала ранние']], preferences.sort)}
        </div><div class="person-credits" data-layout="${preferences.layout}"><div class="person-credit-grid" id="pGrid"></div></div>` : `<div class="empty">${creditMessage}</div>`}
      </section>
    </div>
  </article>`;
  $('[data-person-retry]', view)?.addEventListener('click', retry);
  for (const image of $$('.person-hero-art, .person-photo img', view)) {
    if (image.complete && !image.naturalWidth) image.remove();
    else image.addEventListener('error', () => image.remove(), { once: true });
  }
  const bio = $('#pBio', view), more = $('#pBioMore', view);
  if (bio) {
    const measure = new ResizeObserver(() => {
      if (!bio.isConnected) { measure.disconnect(); return; }
      more.hidden = !bio.classList.contains('open') && bio.scrollHeight <= bio.clientHeight + 2;
    });
    measure.observe(bio);
    more.onclick = () => {
      const expanded = bio.classList.toggle('open');
      preferences.bioExpanded = expanded;
      more.textContent = expanded ? 'Свернуть' : 'Читать полностью';
      more.setAttribute('aria-expanded', String(expanded));
    };
  }
  if (!modes.length) return;
  let mode = modes.some(([key]) => key === preferences.mode) ? preferences.mode : modes[0][0];
  const grid = $('#pGrid', view), seg = $('#pSeg', view);
  const kind = $('#pKind', view), sort = $('#pSort', view), layout = $('.person-layout', view);
  const paint = () => {
    preferences.kind = kind.dataset.value;
    preferences.sort = sort.dataset.value;
    const list = credits[mode].filter(item => preferences.kind === 'all' || (preferences.kind === 'tv') === (item._tmdbSummary.kind === 'tv'));
    if (preferences.sort !== 'popular') list.sort((a, b) => {
      const first = a._tmdbSummary.date || '', second = b._tmdbSummary.date || '';
      return Number(!first) - Number(!second) || (preferences.sort === 'new' ? second.localeCompare(first) : first.localeCompare(second));
    });
    grid.innerHTML = list.map((item, i) => cardHTML(item, Math.min(i, 14), {
      artwork: item._tmdbSummary.backdrop ? TMG(item._tmdbSummary.backdrop, 'w780') : '',
      sub: [item.year, TYPES[item.type], item._tmdbSummary.role].filter(Boolean).join(' · ')
    })).join('') || '<div class="empty"><h3>По этому фильтру ничего не найдено</h3></div>';
    wireCards(grid);
  };
  const setMode = (key) => {
    mode = preferences.mode = key;
    if (seg) {
      for (const button of $$('button', seg)) {
        const active = button.dataset.m === mode;
        button.classList.toggle('on', active);
        button.setAttribute('aria-pressed', String(active));
      }
      segIndicator(seg);
    }
    paint();
  };
  if (seg) seg.onclick = (e) => { const b = e.target.closest('button'); if (b) setMode(b.dataset.m); };
  wirePersonFilter(kind, paint);
  wirePersonFilter(sort, paint);
  layout.onclick = event => {
    const button = event.target.closest('button');
    if (!button) return;
    $('.person-credits', view).dataset.layout = preferences.layout = button.dataset.layout;
    for (const option of $$('button', layout)) option.setAttribute('aria-pressed', String(option === button));
  };
  setMode(mode);
}

/* ================= подборки Letterboxd ================= */
const LB_ERR = {
  BLOCKED: 'Letterboxd не отдал страницу (у них защита от автоматических запросов). Попробуйте позже.',
  NOT_FOUND: 'Такого списка нет на Letterboxd — проверьте ссылку.',
  FORMAT: 'Это не ссылка на список Letterboxd. Нужен адрес вида letterboxd.com/пользователь/list/название/',
  NO_KEY: 'Не задан ключ сервиса — добавьте его в настройках.', BAD_KEY: 'Ключ сервиса не подошёл — проверьте его в настройках.', RATE: 'Слишком много запросов — подождите минуту.',
  NETWORK: 'Не удалось связаться с сервисом — проверьте интернет.', TIMEOUT: 'Letterboxd отвечает слишком долго.', HTTP: 'Letterboxd вернул ошибку.'
};
const plural = (n, a, b, c) => { const m = n % 100, d = n % 10; return m > 10 && m < 20 ? c : d === 1 ? a : d > 1 && d < 5 ? b : c; };
const isSaved = (url) => state.lists.some((l) => l.url === url);
const listSavedAt = url => Math.max(Date.now(), Number(state.gone?.['l:'+url]||0)+1);
function markListRemoved(url){const at=Number(state.lists.find(x=>x.url===url)?.at||0);state.gone||={};state.gone['l:'+url]=Math.max(Date.now(),at+1,Number(state.gone['l:'+url]||0)+1);persist('gone');}
const SRC = { letterboxd: ['Letterboxd', 'lb'], mdblist: ['MDBList', 'md'], trakt: ['Trakt', 'tr'], animeon: ['AnimeOn', 'ao'] };
const srcOf = (l) => Object.hasOwn(SRC, l.source) ? l.source : (String(l.url).startsWith('md:') ? 'mdblist' : String(l.url).startsWith('tr:') ? 'trakt' : String(l.url).startsWith('animeon:') ? 'animeon' : 'letterboxd');
function listCard(l, del) {
  const [sn, sc] = SRC[srcOf(l)];
  const sub = [l.author, l.count ? `${l.count} ${plural(l.count, 'фильм', 'фильма', 'фильмов')}` : '', l.likes ? `${l.likes} ${plural(l.likes, 'отметка', 'отметки', 'отметок')} «Нравится»` : ''].filter(Boolean).join(' · ');
  const names = (l.names || []).slice(0, 3).map((n) => n.replace(/\s*\(\d{4}\)$/, '')).join(' · ');
  return `<div class="lcard" data-url="${esc(l.url)}"><span class="lsrc ${sc}">${sn}</span><h3><button type="button" class="list-open">${esc(l.title)}</button></h3>${sub ? `<div class="lmeta">${esc(sub)}</div>` : ''}${l.desc ? `<p>${esc(l.desc)}</p>` : names ? `<p class="lnames">${esc(names)}…</p>` : ''}${del ? `<button class="ldel" type="button" data-ldel="${esc(l.url)}" aria-label="Убрать из сохранённых: ${esc(l.title)}" title="Убрать из сохранённых">${utilityIcon('trash')}</button>` : ''}</div>`;
}
/* ---------- постеры и перевод подборок ---------- */
const LENH = { io: null, queue: [], busy: 0 };
function enhanceLists(root) {
  if (!LENH.io) LENH.io = new IntersectionObserver((en) => {
    for (const e of en) if (e.isIntersecting) { LENH.io.unobserve(e.target); LENH.queue.push(e.target); }
    pumpLists();
  }, { rootMargin: '250px' });
  $$('.lcard:not([data-enh])', root).forEach((c) => { c.dataset.enh = '1'; if (!c.hasAttribute('data-ao-collection') && !String(c.dataset.url || '').startsWith('animeon:')) LENH.io.observe(c); });
}
function pumpLists() {
  while (LENH.busy < 3 && LENH.queue.length) {
    const c = LENH.queue.shift(); if (!document.contains(c)) continue;
    LENH.busy++;
    enhanceCard(c).catch(() => {}).finally(() => { LENH.busy--; pumpLists(); });
  }
}
async function enhanceCard(c) {
  const h = $('h3', c), p = $('p:not(.lnames)', c);
  const title = h ? h.textContent : '', desc = p ? p.textContent : '';
  const [prev, tr] = await Promise.all([
    window.lift.listsPreview(c.dataset.url).catch(() => null),
    window.lift.listsTranslate([title, desc.length > 140 ? desc.slice(0, 140).replace(/\s+\S*$/, '') + '…' : desc].filter(Boolean)).catch(() => null)
  ]);
  if (!document.contains(c)) return;
  const posters = (prev && prev.posters) || [];
  if (posters.length) {
    c.insertAdjacentHTML('beforeend', `<div class="lposters">${posters.map((u) => `<img src="${esc(u)}" alt="" loading="lazy">`).join('')}</div>`);
  }
  if (tr) {
    const ru = tr[title];
    if (h && ru && ru !== title) { $('.list-open', h).textContent = ru; h.insertAdjacentHTML('afterend', `<div class="lorig">${esc(title)}</div>`); }
    if (p && desc) { const key = desc.length > 140 ? desc.slice(0, 140).replace(/\s+\S*$/, '') + '…' : desc; if (tr[key] && tr[key] !== key) p.textContent = tr[key]; }
  }
}
function segIndicator(seg) { const b = $('button.on', seg), i = $('.ind', seg); i.style.left = b.offsetLeft + 'px'; i.style.width = b.offsetWidth + 'px'; }

async function renderLists(view, route, alive) {
  route.tab = route.tab || (state.lists.length ? 'saved' : 'find');
  view.innerHTML = `${libraryHeader('Подборки')}
    <div class="filters catalog-toolbar lists-toolbar"><div class="seg" id="lTabs" aria-label="Разделы подборок"><span class="ind"></span><button data-t="saved" aria-pressed="false">Сохранённые <span class="lists-tab-count">${state.lists.length}</span></button><button data-t="find" aria-pressed="false">Найти</button><button data-t="popular" aria-pressed="false">Популярные</button><button data-t="animeon" aria-pressed="false">Сообщество AnimeOn</button></div></div><div id="lBody"></div>`;
  const body = $('#lBody'), seg = $('#lTabs');
  new MutationObserver(() => enhanceLists(body)).observe(body, { childList: true, subtree: true });
  const keyNote = (have) => (have.mdblist && have.trakt ? '' : `<div class="promo" style="margin:18px 0 0"><div><b>Поиск прямо в приложении</b><span>Подключите бесплатные ключи ${[!have.mdblist && 'MDBList', !have.trakt && 'Trakt'].filter(Boolean).join(' и ')} в настройках — и подборки будут искаться здесь, без окна браузера.</span></div><button class="btn primary" data-go-settings>Подключить</button></div>`);
  const panels = {
    async animeon() {
      body.innerHTML = '<div class="find-wrap wide"><div class="set-card"><h2>Подборки сообщества AnimeOn</h2><p class="hint">Ищите по названию или выберите тему AnimeOn.</p><div class="key-row"><input id="aoCollectionSearch" placeholder="Название подборки"><select id="aoCollectionTag" aria-label="Тема" disabled><option value="">Все темы</option></select><select id="aoCollectionSort" aria-label="Сортировка"><option value="popular">Популярные</option><option value="new">Новые</option></select></div><div id="aoCollectionResults"></div><div class="row-btns" id="aoCollectionPages"></div></div></div>';
      const input = $('#aoCollectionSearch'), out = $('#aoCollectionResults'), pages = $('#aoCollectionPages'), sort = $('#aoCollectionSort'), tag = $('#aoCollectionTag');
      window.lift.aoCollectionTags().then(result => {
        if (!alive() || route.tab !== 'animeon' || !tag.isConnected) return;
        const labels = { themes:'Темы', genres:'Жанры', formats:'Формат' };
        const groups = ['themes','genres','formats'];
        const options = groups.map(group => {
          const entries = (result.tags || []).filter(t => t.group === group);
          return entries.length ? `<optgroup label="${labels[group]}">${entries.map(t => `<option value="${esc(t.slug)}">${esc(t.label)} · ${Number(t.count) || 0}</option>`).join('')}</optgroup>` : '';
        }).join('');
        tag.innerHTML = '<option value="">Все темы</option>' + options;
        tag.disabled = !options;
      }).catch(() => {});
      let sequence = 0, page = 1;
      const load = async () => {
        const seq = ++sequence; out.innerHTML = '<div class="more"><div class="spin"></div></div>'; pages.innerHTML = '';
        const result = await window.lift.aoCollections({ query: input.value.trim(), page, sort: sort.value, tag: tag.value }).catch(() => null) || {error:'NETWORK',items:[]};
        if (!alive() || route.tab !== 'animeon' || seq !== sequence) return;
        out.innerHTML = result.error ? '<p class="hint bad">Не удалось загрузить подборки AnimeOn. Проверьте соединение.</p><button class="btn ghost" id="aoCollectionsRetry">Повторить</button>' : result.items.length ? `<div class="lgrid">${result.items.map((c) => `<div class="lcard ao-collection" data-ao-collection="${esc(c.slug)}"><div class="lcard-body"><h3><button class="list-open" type="button">${esc(c.title)}</button></h3>${c.desc ? `<p>${esc(c.desc)}</p>` : ''}<div class="lmeta">${esc(c.author || 'Сообщество')} · ${Number(c.count) || 0} тайтлов${c.likes ? ` · ${Number(c.likes)} «Нравится»` : ''}</div>${c.covers?.length ? `<div class="lposters">${c.covers.filter((x) => x.poster).slice(0, 4).map((x) => `<img src="${esc(x.poster)}" alt="${esc(x.title)}" loading="lazy">`).join('')}</div>` : ''}</div></div>`).join('')}</div>` : '<p class="hint">Нет подборок с таким названием или темой.</p>';
        if(result.error) $('#aoCollectionsRetry').onclick=load;
        if (!result.error && result.total > 24) {
          pages.innerHTML = `<button class="btn ghost" id="aoPagePrev" ${page <= 1 ? 'disabled' : ''}>Назад</button><span class="hint">Страница ${page} из ${Math.ceil(result.total / 24)}</span><button class="btn ghost" id="aoPageNext" ${page * 24 >= result.total ? 'disabled' : ''}>Дальше</button>`;
          $('#aoPagePrev').onclick = () => { page--; load(); };
          $('#aoPageNext').onclick = () => { page++; load(); };
        }
      };
      input.oninput = debounce(() => { if (input.value.trim()) tag.value = ''; page = 1; load(); }, 400);
      tag.onchange = () => { if (tag.value) input.value = ''; page = 1; load(); };
      sort.onchange = () => { page = 1; load(); }; load();
    },
    saved() {
      body.innerHTML = state.lists.length ? `<div class="lgrid">${state.lists.map((l) => listCard(l, true)).join('')}</div>`
        : libraryEmpty('Нет сохранённых подборок','Найдите список и сохраните его, чтобы вернуться позже.','list',`<button class="btn ghost" type="button" data-lists-find>${utilityIcon('search')}Найти подборку</button>`);
    },
    async popular() {
      body.innerHTML = '<div class="more"><div class="spin"></div></div>';
      const r = await window.lift.listsTop();
      if (!alive() || route.tab !== 'popular') return;
      const names = { letterboxd: 'Letterboxd', mdblist: 'MDBList', trakt: 'Trakt' };
      const secs = Object.entries(r.sources).filter(([, l]) => l.length).map(([k, l]) => `<div class="lsec"><h3 class="lsec-t">${names[k]}</h3><div class="lgrid">${l.map((x) => listCard(x)).join('')}</div></div>`).join('');
      const errs = Object.entries(r.errors).filter(([k]) => k !== 'letterboxd').map(([k, c]) => `<p class="hint bad" style="padding:0 32px">${names[k]}: ${esc(LB_ERR[c] || 'не удалось загрузить')}</p>`).join('');
      body.innerHTML = (secs || '<div class="empty"><h3>Не получилось загрузить</h3></div>') + errs + `<div style="padding:0 32px">${keyNote(r.have)}</div>`;
    },
    async find() {
      const have = await window.lift.keysStatus();
      if (!alive() || route.tab !== 'find' || !body.isConnected) return;
      body.innerHTML = `<div class="find-wrap wide lists-find-layout">
        <div class="set-card"><h2>Поиск подборок</h2><p class="hint" style="margin:6px 0 14px">Ищет сразу в MDBList и Trakt. Списки там названы по-английски, поэтому русский запрос переводится автоматически. Нажмите на найденный список, чтобы открыть его.</p>
          <div class="key-row"><input id="lq" placeholder="Например, космос или детективы" aria-label="Поиск подборок в MDBList и Trakt" spellcheck="false" ${have.mdblist || have.trakt ? '' : 'disabled'}></div>
          <div id="lRes"></div>${have.mdblist || have.trakt ? '' : keyNote(have)}${have.mdblist && have.trakt ? '' : (have.mdblist || have.trakt ? keyNote(have) : '')}</div>
        <div class="set-card"><h2>Искать на Letterboxd</h2><p class="hint" style="margin:6px 0 14px">Русский запрос переводится автоматически. Откроется окно Letterboxd. У каждого найденного списка будет кнопка «+ В Luma»: можно добавить сразу несколько списков, они появятся во вкладке «Сохранённые».</p>
          <div class="key-row"><input id="lbq" placeholder="Например, нуар" aria-label="Поиск на Letterboxd" spellcheck="false"><button class="btn primary" id="lbGo">Искать на Letterboxd ↗</button></div>
          <div class="chips" id="lbRecent">${state.lbRecent.map((q) => `<button class="pill" data-rq="${esc(q)}">${esc(q)}</button>`).join('')}</div></div>
        <div class="set-card"><h2>Или вставьте ссылку на список Letterboxd</h2><p class="hint" style="margin:6px 0 14px">Адрес вида letterboxd.com/пользователь/list/название/ или короткая ссылка boxd.it.</p>
          <div class="key-row"><input id="lbu" aria-label="Ссылка на список Letterboxd" placeholder="https://letterboxd.com/…/list/…/" spellcheck="false"><button class="btn ghost" id="lbOpen">Открыть</button></div><p class="hint bad" id="lbMsg"></p></div></div>`;
      const lq = $('#lq'), res = $('#lRes'), lbq = $('#lbq'), u = $('#lbu');
      let tok = 0;
      const run = async () => {
        const q = lq.value.trim(); const my = ++tok;
        if (q.length < 2) { res.innerHTML = ''; return; }
        res.innerHTML = '<div class="more"><div class="spin"></div></div>';
        const r = await window.lift.listsSearch(q);
        if (!alive() || my !== tok) return;
        lbq.value = lbq.value || q;
        const errs = Object.entries(r.errors).map(([k, c]) => `<p class="hint bad">${k === 'trakt' ? 'Trakt' : 'MDBList'}: ${esc(LB_ERR[c] || 'не удалось выполнить поиск')}</p>`).join('');
        const note = r.translated ? `<p class="hint" style="margin:12px 0 0">Ищем по-английски: <b>${esc(r.query)}</b></p>` : '';
        res.innerHTML = note + errs + (r.lists.length ? `<div class="lgrid" style="padding:18px 0 0">${r.lists.map((l) => listCard(l)).join('')}</div>` : (Object.keys(r.errors).length ? '' : '<div class="empty" style="padding:30px 0"><h3>Ничего не нашлось</h3>Попробуйте другое слово или английское название</div>'));
      };
      lq.oninput = debounce(run, 400); lq.onkeydown = (e) => { if (e.key === 'Enter') run(); };
      const search = (q) => {
        q = (q || lbq.value).trim(); if (!q) return;
        state.lbRecent = [q, ...state.lbRecent.filter((x) => x !== q)].slice(0, 8); persist('lbRecent');
        window.lift.lbOpenSearch(q).then((r) => { if (r && r.translated) toast('Ищем на Letterboxd: ' + r.query); });
        $('#lbRecent').innerHTML = state.lbRecent.map((x) => `<button class="pill" data-rq="${esc(x)}">${esc(x)}</button>`).join('');
      };
      $('#lbGo').onclick = () => search(); lbq.onkeydown = (e) => { if (e.key === 'Enter') search(); };
      $('#lbRecent').onclick = (e) => { const b = e.target.closest('[data-rq]'); if (b) { lbq.value = b.dataset.rq; search(b.dataset.rq); } };
      const open = () => { const v = u.value.trim(); if (!/letterboxd\.com\/.+\/list\/|boxd\.it\//i.test(v)) { $('#lbMsg').textContent = LB_ERR.FORMAT; return; } go({ name: 'list', url: v }); };
      $('#lbOpen').onclick = open; u.onkeydown = (e) => { if (e.key === 'Enter') open(); };
    }
  };
  const sel = (t) => { route.tab = t; $$('button', seg).forEach((b) => { const selected=b.dataset.t===t;b.classList.toggle('on',selected);b.setAttribute('aria-pressed',String(selected)); }); segIndicator(seg); panels[t](); };
  seg.onclick = (e) => { const b = e.target.closest('button'); if (b) sel(b.dataset.t); };
  body.onclick = (e) => {
    if(e.target.closest('[data-lists-find]')){sel('find');return;}
    const d = e.target.closest('[data-ldel]');
    if (d) { e.stopPropagation(); markListRemoved(d.dataset.ldel); state.lists = state.lists.filter((l) => l.url !== d.dataset.ldel); persist('lists'); toast('Подборка удалена'); renderLists($('#view'), route, alive); return; }
    const ao = e.target.closest('[data-ao-collection]'); if (ao) { go({ name: 'list', url: 'animeon:' + ao.dataset.aoCollection }); return; }
    const c = e.target.closest('.lcard'); if (c) go({ name: 'list', url: c.dataset.url });
  };
  requestAnimationFrame(() => { if (alive()) sel(route.tab); });
}

function collectionHeader({source,title,author,count,countLabel,description,extra,actions}) {
  const facts = [source, author, `${Number(count) || 0} ${countLabel}`, extra].filter(Boolean);
  return `<header class="lhead collection-detail">
    <div class="collection-copy">
      <h1>${esc(title)}</h1>
      <div class="collection-meta">${facts.map(fact => `<span>${esc(fact)}</span>`).join('')}</div>
      ${description ? `<div class="collection-description"><p class="ldesc" id="collectionDescription">${esc(description)}</p><button class="collection-desc-toggle" aria-expanded="false" aria-controls="collectionDescription" hidden>Показать полностью ↓</button></div>` : ''}
    </div>
    <div class="collection-actions">${actions}</div>
  </header>`;
}
function wireCollectionDescription(view) {
  const text=view.querySelector('#collectionDescription'),button=view.querySelector('.collection-desc-toggle');if(!text||!button)return;
  requestAnimationFrame(()=>{if(!text.isConnected)return;button.hidden=text.scrollHeight<=text.clientHeight+1;});
  button.onclick=()=>{const open=button.getAttribute('aria-expanded')!=='true';button.setAttribute('aria-expanded',String(open));text.classList.toggle('expanded',open);button.textContent=open?'Свернуть ↑':'Показать полностью ↓';};
}
async function resolveTmdbListTitles(entries) {
  return Promise.all(entries.map(async entry => {
    const kind = entry.kind === 'tv' ? 'tv' : 'movie';
    const year = Number(entry.year) || undefined;
    const id = Number(entry.tmdb);
    const title = String(entry.title || '').trim();
    try {
      if (Number.isSafeInteger(id) && id > 0) {
        const media = await window.lift.tmdbMediaDetails(kind, id);
        if (media?.id === id && media.title) return { ...tmdbMediaCard(media), backdrop: media.backdrop, overview: media.overview };
      }
      if (!title) return null;
      const result = await window.lift.tmdbMediaSearch(title, { section: kind, year });
      const name = normalizeAiTitle(title);
      const exact = (result.items || []).filter(item => (!year || Number(item.date?.slice(0, 4)) === year)
        && [item.title, item.origin].some(value => normalizeAiTitle(value) === name));
      if (exact.length !== 1) return null;
      const media = exact[0];
      return { ...tmdbMediaCard(media), backdrop: media.backdrop, overview: media.overview };
    } catch { return null; }
  }));
}

async function renderList(view, route, alive) {
  view.innerHTML = '<div class="empty"><div class="spin" style="margin:0 auto"></div><p style="margin-top:14px">Собираем подборку…</p></div>';
  if (String(route.url).startsWith('animeon:')) {
    const c = await window.lift.aoCollection(String(route.url).slice(8)).catch(() => ({error:'NETWORK'}));
    if (!alive()) return;
    if (!c || c.error) { view.innerHTML = '<div class="empty"><h3>Не удалось открыть подборку AnimeOn</h3>Проверьте соединение.<br><br><button class="btn ghost" id="aoCollectionRetry">Повторить</button></div>'; $('#aoCollectionRetry').onclick=()=>renderList(view,route,alive); return; }
    const saved = () => isSaved(route.url);
    const opened = (x) => wasOpened(x);
    const openedCount = c.items.filter(opened).length;
    view.innerHTML = `${collectionHeader({source:'AnimeOn',title:c.title,author:c.author,count:c.items.length,countLabel:'тайтлов в подборке',description:c.desc,extra:`Открывали ${openedCount} из ${c.items.length}`,actions:'<button class="btn primary" id="aoCollectionSave"></button><button class="btn ghost" id="aoCollectionUnseen" aria-pressed="false">Только не открывавшиеся</button><button class="btn ghost" id="aoCollectionRelated">Что посмотреть похожего</button>'})}<div id="aoCollectionRelatedResults"></div><div class="collection-grid-head"><h2>В подборке</h2></div><div class="grid" id="aoCollectionGrid"></div>`;
    wireCollectionDescription(view);
    const button = $('#aoCollectionSave');
    const paint = () => { const active = saved(); button.innerHTML = active ? `${utilityIcon('check')}Сохранено` : `${utilityIcon('heart')}Сохранить`; button.classList.toggle('on', active); button.setAttribute('aria-pressed', String(active)); };
    paint(); button.onclick = () => { if (saved()) {markListRemoved(route.url);state.lists = state.lists.filter((x) => x.url !== route.url);} else state.lists.unshift({ url: route.url, source: 'animeon', title: c.title, author: c.author, count: c.items.length, desc: (c.desc || '').slice(0, 160), names: c.items.slice(0, 3).map((x) => x.title),at:listSavedAt(route.url) }); persist('lists'); paint(); };
    const grid = $('#aoCollectionGrid');
    let onlyUnseen = false;
    const paintGrid = () => { const items = c.items.filter((x) => !onlyUnseen || !opened(x)); grid.classList.toggle('collection-empty-grid', !items.length); grid.innerHTML = items.length ? items.map((x, i) => cardHTML(aoListToLuma(x), i, opened(x) ? { sub: 'Открывали' } : {})).join('') : libraryEmpty(onlyUnseen ? 'Все тайтлы уже открыты' : 'Подборка пуста', onlyUnseen ? 'Выключите фильтр, чтобы увидеть весь список.' : 'В этой подборке пока нет тайтлов.', 'list', ''); wireCards(grid); };
    $('#aoCollectionUnseen').onclick = (e) => { onlyUnseen = !onlyUnseen; e.currentTarget.setAttribute('aria-pressed', String(onlyUnseen)); e.currentTarget.classList.toggle('on', onlyUnseen); paintGrid(); };
    $('#aoCollectionRelated').onclick = async (event) => {
      const trigger = event.currentTarget, result = $('#aoCollectionRelatedResults');
      trigger.disabled = true; result.innerHTML = '<div class="more"><div class="spin"></div></div>';
      try {
        const sampleCount = Math.min(8, c.items.length);
        const sample = Array.from({ length: sampleCount }, (_, i) => c.items[Math.floor(i * c.items.length / sampleCount)]);
        const details = await Promise.all(sample.map(x => window.lift.aoInfo(x.slug).catch(() => null)));
        const genres = new Map();
        for (const title of details) for (const genre of new Set((title?.genres || []).filter(x => typeof x === 'string' && x.trim()).map(x => x.trim()))) genres.set(genre, (genres.get(genre) || 0) + 1);
        const selected = [...genres].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ru')).slice(0, 2).map(x => x[0]);
        const candidates = await Promise.all(selected.map(genre => window.lift.aoCatalog({ page: 1, limit: 30, sort: 'popular', genre }).catch(() => ({ items: [] }))));
        if (!alive()) return;
        const excluded = new Set(c.items.map(x => x.slug));
        const bySlug = new Map();
        for (const response of candidates) for (const item of response.items || []) {
          if (!item.slug || excluded.has(item.slug) || opened(item)) continue;
          const score = (item.genres || []).reduce((sum, genre) => sum + (genres.get(genre) || 0), 0);
          if (!bySlug.has(item.slug) || bySlug.get(item.slug).score < score) bySlug.set(item.slug, { item, score });
        }
        const suggestions = [...bySlug.values()].sort((a, b) => b.score - a.score).slice(0, 18).map(x => x.item);
        result.innerHTML = suggestions.length ? `<section class="section"><div class="sec-head"><h2>Похоже на эту подборку</h2></div><p class="hint" style="padding:0 32px 12px">По жанрам ${selected.map(esc).join(' и ')} в ${details.filter(Boolean).length} тайтлах подборки. Уже открытые и тайтлы из подборки исключены.</p><div class="grid" style="padding:0 32px 20px">${suggestions.map((x, i) => cardHTML(aoListToLuma(x), i)).join('')}</div></section>` : '<p class="hint" style="padding:0 32px 20px">Не удалось найти похожие тайтлы. Попробуйте позже.</p>';
        wireCards(result);
      } catch { if (alive()) result.innerHTML = '<p class="hint" style="padding:0 32px 20px">Не удалось найти похожие тайтлы. Попробуйте позже.</p>'; }
      finally { if (alive()) trigger.disabled = false; }
    };
    paintGrid(); return;
  }
  const r = await window.lift.listsGet(route.url);
  if (!alive()) return;
  if (r.error) { view.innerHTML = `<div class="empty"><h3>Не получилось открыть подборку</h3>${esc(LB_ERR[r.error] || '')}</div>`; return; }
  const l = r.list, total = l.films.length;
  const saved = () => isSaved(l.url);
  const sourceName=SRC[l.source]?.[0] || 'Letterboxd';
  const external=/^https:/.test(l.url)?`<button class="btn ghost" data-ext="${esc(l.url)}">Открыть на ${esc(sourceName)} ${utilityIcon('external')}</button>`:'';
  view.innerHTML = `${collectionHeader({source:sourceName,title:l.title,author:l.author,count:l.count||total,countLabel:plural(l.count||total,'фильм','фильма','фильмов')+' в списке',description:l.desc,actions:`<button class="btn primary" id="lSave"></button>${external}`})}<div class="collection-grid-head"><h2>В подборке</h2><div class="lprog" id="lProg" role="status" aria-live="polite"></div></div><div class="grid" id="lGrid"></div><div class="more" id="lMore"><div class="spin"></div></div><div id="lMiss"></div>`;
  wireCollectionDescription(view);
  const btn = $('#lSave');
  const paintSave = () => { const active = saved(); btn.innerHTML = active ? `${utilityIcon('check')}Сохранено` : `${utilityIcon('heart')}Сохранить`; btn.classList.toggle('on', active); btn.setAttribute('aria-pressed', String(active)); };
  paintSave();
  btn.onclick = () => {
    if (saved()) { markListRemoved(l.url); state.lists = state.lists.filter((x) => x.url !== l.url); toast('Убрано из сохранённых'); }
    else { state.lists.unshift({ url: l.url, source: l.source, title: l.title, author: l.author, count: l.count, desc: (l.desc || '').slice(0, 160), names: l.films.slice(0, 3).map((f) => f.title),at:listSavedAt(l.url) }); toast('Подборка сохранена'); }
    persist('lists'); paintSave();
  };
  const grid = $('#lGrid'), prog = $('#lProg'), miss = [];
  let found = 0, done = 0;
  const paint = () => { prog.textContent = done < total ? `Ищем в TMDB… проверено ${done} из ${total}` : `В TMDB найдено ${found} из ${total}`; };
  paint();
  for (let i = 0; i < total; i += 8) {
    const chunk = l.films.slice(i, i + 8);
    const items = await resolveTmdbListTitles(chunk);
    if (!alive()) return;
    const tmp = document.createElement('div');
    tmp.innerHTML = items.map((it, k) => it ? cardHTML(it, Math.min(k, 14)) : '').join('');
    items.forEach((it, k) => { if (!it) miss.push(chunk[k]); else found++; });
    [...tmp.children].forEach((c) => { c.style.animation = 'viewIn .55s var(--ease) both'; grid.append(c); });
    wireCards(grid); done += chunk.length; paint();
  }
  $('#lMore').remove();
  if (!found) { grid.classList.add('collection-empty-grid'); grid.innerHTML = libraryEmpty('Фильмы не найдены в TMDB', miss.length ? 'Исходные названия доступны ниже.' : 'В этой подборке пока нет фильмов.', 'film', ''); }
  if (miss.length) $('#lMiss').innerHTML = `<details class="miss"><summary>Не сопоставлены с TMDB (${miss.length}) ${utilityIcon('chev')}</summary><div>${miss.map((f) => `<span>${esc(f.title)}${f.year ? ' (' + f.year + ')' : ''}</span>`).join('')}</div></details>`;
}

/* ================= настройки ================= */
const KEY_CARDS = {
  mdblist: {
    title: 'MDBList — поиск и популярные подборки', desc: 'Крупная база пользовательских списков (кино, сериалы, аниме). С ключом подборки ищутся прямо в приложении. Бесплатный тариф: 1000 запросов в сутки.',
    steps: [
      ['Зарегистрируйтесь или войдите на mdblist.com', 'Бесплатно, нужна только почта.', ['Открыть mdblist.com', 'https://mdblist.com/']],
      ['Откройте настройки профиля (Preferences)', 'В правом верхнем углу нажмите на имя профиля → «Preferences».', ['Открыть настройки', 'https://mdblist.com/preferences/']],
      ['Найдите блок «API Key»', 'Если ключа ещё нет, нажмите «Generate» (создать). Затем скопируйте ключ.'],
      ['Вставьте ключ ниже и нажмите «Проверить и сохранить»', 'Приложение проверит ключ и сохранит его на этом компьютере в зашифрованном виде.']
    ], ph: 'Ключ API MDBList'
  },
  trakt: {
    title: 'Trakt — поиск списков', desc: 'Один из самых больших сервисов с пользовательскими списками. Нужен «Client ID» вашего собственного приложения. Если возиться не хочется, можно обойтись одним MDBList: он проще и устроен так же.',
    steps: [
      ['Зарегистрируйтесь или войдите на trakt.tv', 'Бесплатно. Сейчас Trakt при создании приложения просит подтвердить аккаунт через GitHub, это его требование.', ['Открыть trakt.tv', 'https://trakt.tv/auth/join']],
      ['Откройте страницу создания приложения', 'Адрес: trakt.tv/oauth/applications/new (кнопка ниже откроет его).', ['Создать приложение', 'https://trakt.tv/oauth/applications/new']],
      ['Заполните форму (App name и Description — любые)', 'App type оставьте «Development». В поле Redirect URIs впишите ровно: http://localhost (другие адреса для Development не принимаются). Поле Allowed origins оставьте пустым и нажмите «Create app».'],
      ['Скопируйте «Client ID»', 'На странице созданного приложения найдите «Client ID» — длинная строка из букв, цифр и знаков «-» или «_». «Client Secret» не нужен (у приложения с PKCE его и нет).'],
      ['Вставьте Client ID ниже и нажмите «Проверить и сохранить»', 'Хранится только на этом компьютере в зашифрованном виде.']
    ], ph: 'Client ID Trakt'
  }
};
const SXI = {
  key: '<svg viewBox="0 0 24 24"><path d="M15 7a4 4 0 1 0-3.9 4.9L4 19v2h3v-2h2v-2h2l2.4-2.4A4 4 0 0 0 15 7z"/></svg>',
  net: '<svg viewBox="0 0 24 24"><path d="M5 12.5a10 10 0 0 1 14 0M8 15.5a6 6 0 0 1 8 0M11 18.5a2 2 0 0 1 2 0"/></svg>'
};
function keyCardHTML(name, has) {
  const c = KEY_CARDS[name];
  return `<section class="sx" data-g="keys"><button class="sx-head" type="button" aria-expanded="false" aria-controls="key-body-${name}"><span class="sx-ic" aria-hidden="true">${SXI.key}</span><span class="sx-t"><b>${esc(c.title)}</b><small>${esc(c.desc)}</small></span><span class="status ${has ? 'ok' : ''}">${has ? 'Подключено' : 'Не подключено'}</span><i class="chev" aria-hidden="true"></i></button><div class="sx-body" id="key-body-${name}" hidden>
    <ol class="steps">${c.steps.map((s, i) => `<li><i>${i + 1}</i><div><b>${esc(s[0])}</b><span>${esc(s[1])}</span>${s[2] ? `<button class="pill" data-ext="${s[2][1]}">${esc(s[2][0])} ↗</button>` : ''}</div></li>`).join('')}</ol>
    <div class="key-row"><input id="k-${name}" type="password" placeholder="${has ? '•••••••• (ключ сохранён)' : c.ph}" spellcheck="false" autocomplete="off"><button class="btn primary" id="ks-${name}">Проверить и сохранить</button>${has ? `<button class="btn ghost" id="kd-${name}">Удалить ключ</button>` : ''}</div>
    <p class="hint" id="km-${name}"></p></div></section>`;
}
function wireKeyCard(name) {
  const inp = $('#k-' + name), msg = $('#km-' + name), save = $('#ks-' + name);
  save.onclick = async () => {
    const v = inp.value.trim(); if (!v) { msg.textContent = 'Вставьте ключ в поле выше'; msg.className = 'hint bad'; return; }
    msg.textContent = 'Проверяю…'; msg.className = 'hint';
    save.disabled = true;
    const r = await window.lift.keySet(name, v).catch(() => ({ error: 'NETWORK' }));
    if (!save.isConnected) return;
    save.disabled = false;
    if (r.ok) { toast('Ключ сохранён'); renderSettings($('#view')); return; }
    msg.className = 'hint bad';
    msg.textContent = { FORMAT: 'Это не похоже на ключ: в нём не должно быть пробелов и лишних символов. Проверьте, что скопировали его целиком, без кавычек', BAD_KEY: 'Сервис не принял ключ. Проверьте его', NETWORK: 'Не удалось связаться с сервисом — проверьте интернет или VPN', TIMEOUT: 'Сервис не ответил вовремя, попробуйте ещё раз', RATE: 'Слишком много запросов, попробуйте через минуту' }[r.error] || 'Не удалось проверить ключ';
  };
  inp.onkeydown = (e) => { if (e.key === 'Enter') save.click(); };
  const del = $('#kd-' + name); if (del) del.onclick = async () => {
    const r = await window.lift.keyClear(name).catch(() => ({ error: 'NETWORK' }));
    if (!del.isConnected) return;
    if (r?.error) { msg.className = 'hint bad'; msg.textContent = 'Не удалось удалить ключ.'; return; }
    toast('Ключ удалён'); renderSettings($('#view'));
  };
}
/* разделы настроек: каждый показывает только свои карточки, поэтому страница не превращается в длинную ленту */
const SET_GROUPS = [
  ['devices', 'Устройства', 'Телевизоры, лаунчер и загрузки', '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4M7 8h4"/>'],
  ['sync', 'Синхронизация', 'Google Диск, Wi-Fi, резервная копия', '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8"/>'],
  ['keys', 'Сервисы', 'AnimeOn, TMDB, оценки', '<path d="M15 7a4 4 0 1 0-3.9 4.9L4 19v2h3v-2h2v-2h2l2.4-2.4A4 4 0 0 0 15 7z"/>'],
  ['net', 'Связь', 'Диагностика и прокси TMDB', '<path d="M5 12.5a10 10 0 0 1 14 0M8 15.5a6 6 0 0 1 8 0M11 18.5a2 2 0 0 1 2 0"/>'],
  ['look', 'Оформление', 'Заставка и фон', '<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.5 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/>'],
  ['data', 'Данные', 'История, клавиши', '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>'],
  ['about', 'О приложении', 'Версия и обновления', '<circle cx="12" cy="12" r="9"/><path d="M12 8h.01M11 12h1v5"/>']
];
function setGroupOf(sec) { return sec.dataset.g || 'keys'; }
function setupSettingsGroups(view) {
  const secs = $$('.set-wrap > section', view);
  secs.forEach((s) => { s.dataset.grp = setGroupOf(s); });
  // длинные пошаговые инструкции сворачиваем: раскрыта только у ещё не подключённого TMDB
  $$('ol.steps:not(.ao-steps)', view).forEach((ol, i) => {
    const card = ol.closest('.sx, .set-card'), connected = !!(card && card.querySelector('.status.ok'));
    const d = document.createElement('details'); d.className = 'set-steps'; d.open = i === 0 && !connected;
    d.innerHTML = `<summary>Как настроить ${utilityIcon('chev')}</summary>`; ol.replaceWith(d); d.appendChild(ol);
  });
  const nav = $('#setNav', view);
  nav.innerHTML = SET_GROUPS.map(([k, t, sub, ic]) => `<button class="set-nav-it" type="button" data-g="${k}"><svg viewBox="0 0 24 24" aria-hidden="true">${ic}</svg><span><b>${t}</b><small>${sub}</small></span></button>`).join('');
  const show = (g) => {
    if (g === 'devices') {
      if (!nav.querySelector('.set-nav-it.on')) show('sync');
      window.lumaDevicePanel.open();
      return;
    }
    if (currentRoute?.name === 'settings') currentRoute.tab = g;
    try { localStorage.setItem('luma.setgrp', g); } catch {}
    $$('.set-nav-it', nav).forEach((b) => {const selected=b.dataset.g===g;b.classList.toggle('on',selected);b.setAttribute('aria-pressed',String(selected));});
    secs.forEach((s) => { s.hidden = s.dataset.grp !== g; });
    $('#setPtT', view).textContent = SET_GROUPS.find(([key]) => key === g)[1];
  };
  nav.onclick = (e) => { const b = e.target.closest('.set-nav-it'); if (b) show(b.dataset.g); };
  if(view._settingsExpandHandler)view.removeEventListener('click',view._settingsExpandHandler);
  view._settingsExpandHandler = (e) => { const h = e.target.closest('.sx-head'); if (!h || !h.closest('.set-wrap')) return; const x = h.parentElement; x.classList.toggle('open'); const open=x.classList.contains('open'); $('.sx-body', x).hidden = !open; if(h.hasAttribute('aria-expanded'))h.setAttribute('aria-expanded',String(open)); };
  view.addEventListener('click',view._settingsExpandHandler);
  const tmdbCard = $('#tmKey', view).closest('.sx');
  if (!tmdbCard.querySelector('.status.ok')) {
    tmdbCard.classList.add('open');
    $('.sx-body', tmdbCard).hidden = false;
    $('.sx-head', tmdbCard).setAttribute('aria-expanded', 'true');
  }
  let g0 = 'sync'; try { g0 = localStorage.getItem('luma.setgrp') || 'sync'; } catch {}
  if (currentRoute?.tab && SET_GROUPS.some(([key]) => key === currentRoute.tab)) g0 = currentRoute.tab;
  show(SET_GROUPS.some((x) => x[0] === g0) ? g0 : 'sync');
}
function refreshAoLoginButton() {
  const button = $('#aoPasswordOpen');
  const open = !!$('#aoPasswordForm');
  button.setAttribute('aria-expanded',String(open));
  button.classList.toggle('primary',!open);
  button.classList.toggle('ghost',open);
  button.textContent = open ? 'Скрыть форму' : $('#aoAuthStatus').classList.contains('ok') ? 'Изменить вход' : 'Войти';
}
function paintAoAuth(s) {
  if (currentRoute?.name !== 'settings') return;
  const status = $('#aoAuthStatus'), msg = $('#aoAuthMsg'), disconnect = $('#aoAuthDisconnect'), login = $('#aoPasswordOpen');
  if (!status || !msg || !login) return;
  status.textContent = s?.connected ? `Подключено${s.name ? ': ' + s.name : ''}` : 'Не подключено';
  status.classList.toggle('ok', !!s?.connected);
  refreshAoLoginButton();
  disconnect?.classList.toggle('hidden', !s?.connected);
  msg.textContent = s?.connected ? 'Аккаунт подключён.' : 'Используйте почту и пароль аккаунта AnimeOn.';
}
window.lift.onAoAuthChanged?.(paintAoAuth);
async function renderSettings(view) {
  if (currentRoute?.name !== 'settings') return;
  const token = navToken;
  // Проверка AnimeOn обращается к сети и может ждать тайм-аут десятки секунд.
  // Страница настроек не должна зависеть от её завершения.
  const aoAuthPending = window.lift.aoAuthStatus().catch(() => null);
  const [, omStatus, ks, proxyStatus] = await Promise.all([
    refreshTmdb(), window.lift.omdbStatus().catch(() => ({})), window.lift.keysStatus().catch(() => ({})),
    window.lift.tmdbProxyGet().catch(() => ({}))
  ]);
  if (token !== navToken) return;
  const omHas = !!omStatus.has;
  const aoAuth = { connected: false, name: '' };
  const steps = [
    ['Зарегистрируйтесь или войдите на themoviedb.org', 'Бесплатно, нужна только почта.', ['Открыть сайт', 'https://www.themoviedb.org/signup']],
    ['Откройте страницу API в настройках аккаунта', 'Аватар справа сверху → «Настройки» → слева «API».', ['Открыть настройки API', 'https://www.themoviedb.org/settings/api']],
    ['Нажмите «Создать» (Request an API key) и выберите тип «Developer»', 'Примите условия использования.'],
    ['Заполните короткую форму', 'Тип использования — «Personal / Desktop application», название — любое (например, Luma), адрес сайта — любой (например, http://localhost), описание — «личное приложение для просмотра». Телефон и адрес — ваши, по правилам TMDB.'],
    ['Скопируйте ключ', 'Подойдёт любой из двух: «Ключ API» (короткий, 32 символа) или «Ключ доступа к API» (длинный, начинается с eyJ…).'],
    ['Вставьте ключ ниже и нажмите «Проверить и сохранить»', 'Приложение проверит его и запомнит на этом компьютере в зашифрованном виде.']
  ];
  const tmProxyUrl = proxyStatus.url || '';
  view.innerHTML = `<header class="utility-header settings-intro"><h1>Настройки</h1></header>
  <div class="set-layout"><nav class="set-nav" id="setNav" aria-label="Разделы настроек"></nav>
  <div class="set-wrap"><div class="set-pt"><h2 id="setPtT"></h2></div>
    <section class="sx" data-g="keys" data-t="AnimeOn" id="aoAuthCard"><button type="button" class="sx-head ao-auth-head" aria-expanded="false" aria-controls="aoAuthBody"><span class="sx-ic">${SXI.key}</span><span class="sx-t"><b>AnimeOn</b><small>Вход нужен для просмотра через плеер AnimeOn 2.0 в Luma.</small></span><span class="status ${aoAuth.connected ? 'ok' : ''}" id="aoAuthStatus">${aoAuth.connected ? `Подключено${aoAuth.name ? ': ' + esc(aoAuth.name) : ''}` : 'Не подключено'}</span><i class="chev" aria-hidden="true"></i></button><div class="sx-body" id="aoAuthBody" hidden><ol class="steps ao-steps"><li><i>1</i><div><b>Откройте сайт AnimeOn</b><span>Зарегистрируйтесь с почтой и паролем, если у вас ещё нет аккаунта.</span><button class="pill" id="aoWebsite" type="button">Открыть сайт AnimeOn ↗</button></div></li><li><i>2</i><div><b>Вернитесь в Luma и войдите</b><span>Введите почту и пароль от аккаунта AnimeOn.</span></div></li></ol><div class="row-btns"><button class="btn primary" id="aoPasswordOpen" aria-expanded="false">${aoAuth.connected ? 'Изменить вход' : 'Войти'}</button><button class="btn ghost${aoAuth.connected ? '' : ' hidden'}" id="aoAuthDisconnect">Выйти</button></div><p class="hint" id="aoAuthMsg">${aoAuth.connected ? 'Аккаунт подключён.' : 'Используйте почту и пароль аккаунта AnimeOn.'}</p></div></section>
    <section class="sx" data-g="keys"><button type="button" class="sx-head" aria-expanded="false" aria-controls="tmdbKeyBody"><span class="sx-ic" aria-hidden="true">${SXI.key}</span><span class="sx-t"><b>TMDB</b><small>Каталог фильмов и сериалов, постеры, описания и фильмографии</small></span><span class="status ${tm.has ? 'ok' : ''}" id="tmStatus">${tm.shared ? 'Общий ключ' : tm.has ? 'Личный ключ' : 'Не подключено'}</span><i class="chev" aria-hidden="true"></i></button><div class="sx-body" id="tmdbKeyBody" hidden>
      <ol class="steps">${steps.map((s, i) => `<li><i>${i + 1}</i><div><b>${esc(s[0])}</b><span>${esc(s[1])}</span>${s[2] ? `<button class="pill" data-ext="${s[2][1]}">${esc(s[2][0])} ↗</button>` : ''}</div></li>`).join('')}</ol>
      <div class="key-row"><input id="tmKey" type="password" aria-label="Ключ TMDB" placeholder="${tm.has && !tm.shared ? 'Ключ сохранён' : 'Вставьте ключ сюда'}" spellcheck="false" autocomplete="off">
        <button class="pill" id="tmShow">Показать</button>
        <button class="btn primary" id="tmSave">Проверить и сохранить</button>
        ${tm.has && !tm.shared ? '<button class="btn ghost" id="tmDel">Удалить ключ</button>' : ''}</div>
      <p class="hint" id="tmMsg"></p>
      ${tm.shared ? '<p class="hint">У общего ключа общий лимит запросов. Здесь можно подключить личный ключ TMDB.</p>' : ''}
      <p class="hint">Источники видео ищутся отдельно. Если каталог или постеры не загружаются, проверьте подключение в разделе «Связь».</p>
    </div></section>
    <section class="sg" data-g="look" id="lookCard">
      <div class="sl opt-list">
        <div class="opt-row"><div><b>Заставка со звуком</b><span>Анимация логотипа и короткий звук при запуске</span></div><button class="tgl ${optGet('luma.intro', '1') !== '0' ? 'on' : ''}" role="switch" aria-label="Заставка со звуком" aria-checked="${optGet('luma.intro', '1') !== '0'}" data-opt="intro"><i></i></button></div>
        <div class="opt-row"><div><b>Праздничные подборки</b><span>Фильмы к праздникам на главном баннере</span></div><button class="tgl ${optGet('luma.holi', '1') !== '0' ? 'on' : ''}" role="switch" aria-label="Праздничные подборки" aria-checked="${optGet('luma.holi', '1') !== '0'}" data-opt="holi"><i></i></button></div>
        <div class="opt-row"><div><b>Анимированный фон</b><span>Движение фона за каталогом</span></div><button class="tgl ${optGet('luma.aurora', '1') !== '0' ? 'on' : ''}" role="switch" aria-label="Анимированный фон" aria-checked="${optGet('luma.aurora', '1') !== '0'}" data-opt="aurora"><i></i></button></div>
        <div class="opt-row"><div><b>Подборки из библиотеки на главной</b><span>Ещё не открывали и даты выхода новых серий</span></div><button class="tgl ${optGet('luma.personalHome', '0') === '1' ? 'on' : ''}" role="switch" aria-label="Подборки из библиотеки на главной" aria-checked="${optGet('luma.personalHome', '0') === '1'}" data-opt="personalHome"><i></i></button></div>
        <div class="opt-row"><div><b>Автоматически пропускать опенинг</b><span>Только если для серии найдены отметки</span></div><button class="tgl ${optGet('luma.autoSkipOpening','0') === '1' ? 'on' : ''}" role="switch" aria-label="Пропускать опенинг" aria-checked="${optGet('luma.autoSkipOpening','0') === '1'}" data-opt="autoSkipOpening"><i></i></button></div>
        <div class="opt-row"><div><b>Автоматически пропускать эндинг</b><span>Только если для серии найдены отметки</span></div><button class="tgl ${optGet('luma.autoSkipEnding','0') === '1' ? 'on' : ''}" role="switch" aria-label="Пропускать эндинг" aria-checked="${optGet('luma.autoSkipEnding','0') === '1'}" data-opt="autoSkipEnding"><i></i></button></div>
        <div class="opt-row"><div><b>Информация на паузе</b><span>Название, описание и оставшееся время поверх видео</span></div><button class="tgl ${optGet('luma.pauseDetails', '1') !== '0' ? 'on' : ''}" role="switch" aria-label="Информация на паузе" aria-checked="${optGet('luma.pauseDetails', '1') !== '0'}" data-opt="pauseDetails"><i></i></button></div>
        <div class="opt-row"><div><b>Трейлеры на фоне</b><span>Тихое видео Rutube в карточках фильмов, сериалов и аниме</span></div><button class="tgl ${optGet('luma.backgroundTrailers', '1') !== '0' ? 'on' : ''}" role="switch" aria-label="Трейлеры на фоне" aria-checked="${optGet('luma.backgroundTrailers', '1') !== '0'}" data-opt="backgroundTrailers"><i></i></button></div>
      </div>
    </section>
    <section class="sx" data-g="net" id="tmProxyCard"><button type="button" class="sx-head" aria-expanded="false" aria-controls="tmdbProxyBody"><span class="sx-ic" aria-hidden="true">${SXI.net}</span><span class="sx-t"><b>Прокси TMDB</b><small>Можно указать адрес посредника, если TMDB не открывается в вашей сети</small></span><span class="status ${tmProxyUrl ? 'ok' : ''}" id="tpStatus">${tmProxyUrl ? 'Подключён' : 'Не используется'}</span><i class="chev" aria-hidden="true"></i></button><div class="sx-body" id="tmdbProxyBody" hidden>
      <ol class="steps">
        <li><i>1</i><div><b>Зарегистрируйтесь на Cloudflare</b><span>Бесплатный аккаунт на dash.cloudflare.com, карта не нужна.</span><button class="pill" data-ext="https://dash.cloudflare.com/sign-up">Открыть Cloudflare ↗</button></div></li>
        <li><i>2</i><div><b>Создайте Worker</b><span>В меню слева: Compute (Workers) → Create → Create Worker. Любое имя, например luma-tmdb. Нажмите Deploy, затем Edit code.</span></div></li>
        <li><i>3</i><div><b>Вставьте наш скрипт</b><span>Удалите весь код в редакторе, вставьте скопированный и нажмите Deploy.</span><button class="pill" id="tpCopy">Скопировать скрипт</button></div></li>
        <li><i>4</i><div><b>Вставьте адрес Worker сюда</b><span>Адрес вида https://luma-tmdb.ваше-имя.workers.dev (он показан на странице Worker). Luma проверит его и запомнит.</span></div></li>
      </ol>
      <div class="key-row"><input id="tpUrl" placeholder="https://luma-tmdb.ваше-имя.workers.dev" value="${esc(tmProxyUrl)}" spellcheck="false" autocomplete="off"><button class="btn primary" id="tpSave">Проверить и сохранить</button>${tmProxyUrl ? '<button class="btn ghost" id="tpDel">Отключить</button>' : ''}</div>
      <p class="hint" id="tpMsg"></p>
      <p class="hint">Через посредника идут запросы к TMDB (в том числе ваш ключ), как через любой прокси. Скрипт ничего не хранит и пересылает только адреса TMDB.</p>
    </div></section>
    <section class="sx" data-g="keys"><button class="sx-head" type="button" aria-expanded="false" aria-controls="omdbKeyBody"><span class="sx-ic" aria-hidden="true">${SXI.key}</span><span class="sx-t"><b>Rotten Tomatoes и Metacritic</b><small>Подключите OMDb, чтобы видеть оценки критиков на карточках</small></span><span class="status ${omHas ? 'ok' : ''}">${omHas ? 'Подключено' : 'Не подключено'}</span><i class="chev" aria-hidden="true"></i></button><div class="sx-body" id="omdbKeyBody" hidden>
      <ol class="steps">${[
        ['Откройте страницу получения ключа OMDb', 'Бесплатный тариф даёт 1000 запросов в сутки — этого хватает с запасом.', ['Открыть omdbapi.com', 'https://www.omdbapi.com/apikey.aspx']],
        ['Выберите тариф FREE и заполните форму', 'Укажите свою почту, имя и в поле «Use» — что-нибудь вроде «personal desktop app». Нажмите Submit.'],
        ['Подтвердите ключ по письму', 'На почту придёт письмо с ключом (8 символов) и ссылкой активации. Перейдите по ссылке — пока ключ не активирован, он не работает.'],
        ['Вставьте ключ ниже и нажмите «Проверить и сохранить»', 'Ключ хранится только на этом компьютере в зашифрованном виде.']
      ].map((s, i) => `<li><i>${i + 1}</i><div><b>${esc(s[0])}</b><span>${esc(s[1])}</span>${s[2] ? `<button class="pill" data-ext="${s[2][1]}">${esc(s[2][0])} ↗</button>` : ''}</div></li>`).join('')}</ol>
      <div class="key-row"><input id="omKey" type="password" placeholder="${omHas ? '•••••••• (ключ сохранён)' : 'Ключ OMDb'}" spellcheck="false" autocomplete="off"><button class="btn primary" id="omSave">Проверить и сохранить</button>${omHas ? '<button class="btn ghost" id="omDel">Удалить ключ</button>' : ''}</div>
      <p class="hint" id="omMsg"></p>
    </div></section>
    ${keyCardHTML('mdblist', ks.mdblist)}
    ${keyCardHTML('trakt', ks.trakt)}

    <section class="sg" data-g="net" id="diagCard"><div class="sl"><div class="sr"><div class="sr-t"><b>Проверка связи</b><small>Проверьте доступность поиска, изображений, рейтингов и трейлеров. Ключи в отчёт не попадают.</small></div><div class="sr-a"><button class="btn primary" id="dgRun">Проверить</button><button class="btn ghost" id="dgCopy" style="display:none">${utilityIcon('copy')}Скопировать отчёт</button></div></div></div>
      
      <pre id="dgOut" class="hint" style="display:none;white-space:pre-wrap;user-select:text;margin-top:12px;font-size:13px;line-height:1.6"></pre>
    </section>
    <section class="sg" data-g="net" id="torrCard"><div class="sl" id="torrSetWrap"></div></section>
    <section class="sg" data-g="sync" data-t="Аккаунт Google" id="driveSync"><p class="sg-d">История, избранное, прогресс серий, подборки, ключи и сохранённый вход AnimeOn хранятся в вашем Google Диске и синхронизируются сами — при запуске, раз в 5 минут и по кнопке, из любой сети, не только домашней.</p><div class="sl"><div id="driveRow"></div></div><p class="hint" id="driveMsg"></p></section>
    <section class="sg" data-g="sync" data-t="Локальная сеть" id="tvSync"><div class="sl"><div class="sr"><div class="sr-t"><b>Синхронизация без аккаунта</b><small>Подключите устройства один раз. В одной сети ПК, ТВ и телефон будут обмениваться данными автоматически.</small></div><div class="sr-a"><button class="btn primary" id="syncAll">Синхронизировать сейчас</button><button class="btn ghost" id="tvFind">Подключить новое устройство</button></div></div></div>
      
      <p class="hint" id="syncMsg"></p>
      <div id="tvList" class="bk-box" style="display:none"></div>
    </section>
    <section class="sg" data-g="sync" data-t="Резервная копия" id="bkCard"><div class="sl"><div class="sr"><div class="sr-t"><b>Файл резервной копии (.luma)</b><small>Сохраните или восстановите библиотеку, прогресс, настройки и ключи.</small></div><div class="sr-a"><button class="btn primary" id="bkExp">${utilityIcon('download')}Экспорт…</button><button class="btn ghost" id="bkImp">${utilityIcon('upload')}Импорт…</button></div></div></div>
      
      <div id="bkArea"></div>
    </section>
    <section class="sg" data-g="data"><div class="sl"><div class="sr"><div class="sr-t"><b>Данные на этом компьютере</b><small>Избранное: ${state.favs.length} · История: ${state.history.length}. Всё хранится локально.</small></div><div class="sr-a"><button class="btn ghost" id="clrHist">Очистить историю</button><button class="btn ghost" id="clrFav">Очистить избранное</button></div></div></div>
      
    </section>
    <section class="sg" data-g="data"><div class="sl"><div class="sr"><div class="sr-t"><b>Горячие клавиши</b><dl class="settings-shortcuts"><div><dt>Поиск</dt><dd><kbd>Ctrl</kbd><kbd>K</kbd></dd></div><div><dt>Назад и вперёд</dt><dd><kbd>Alt</kbd><kbd>←</kbd><kbd>→</kbd><span>или боковые кнопки мыши</span></dd></div><div><dt>Закрыть или вернуться</dt><dd><kbd>Esc</kbd></dd></div><div><dt>Весь экран в плеере</dt><dd><kbd>F</kbd></dd></div></dl></div></div></div></section>
    <section class="sg" data-g="about" id="updCard"></section>
    <section class="sg about" data-g="about"><div class="sl"><div class="sr"><div id="aboutLogo"></div><div><p class="slogan">Включи свою историю</p><p class="hint" style="margin-top:6px" id="aboutVer"></p></div></div></div></section>
  </div></div>`;
  setupSettingsGroups(view);
  if (typeof renderTorrSettings === 'function') renderTorrSettings($('#torrSetWrap'));
  const msg = $('#tmMsg'), inp = $('#tmKey');
  $$('[data-ext]', view).forEach((b) => b.onclick = () => window.lift.openExternal(b.dataset.ext));
  $('#tmShow').onclick = () => { inp.type = inp.type === 'password' ? 'text' : 'password'; $('#tmShow').textContent = inp.type === 'password' ? 'Показать' : 'Скрыть'; };
  $('#tmSave').onclick = async () => {
    const v = inp.value.trim(); if (!v) { msg.textContent = 'Вставьте ключ в поле выше'; msg.className = 'hint bad'; return; }
    msg.textContent = 'Проверяю…'; msg.className = 'hint';
    const r = await window.lift.tmdbSet(v);
    if (r.ok) { toast('TMDB подключён'); renderSettings($('#view')); return; }
    msg.className = 'hint bad';
    msg.textContent = { FORMAT: 'Вставьте ключ API или токен доступа TMDB без пробелов', BAD_KEY: 'TMDB не принял ключ. Проверьте, что скопировали его целиком', NETWORK: 'Не удалось связаться с TMDB. Проверьте подключение в разделе «Связь»', TIMEOUT: 'TMDB не ответил вовремя. Попробуйте ещё раз' }[r.error] || 'Не удалось проверить ключ';
  };
  inp.onkeydown = (e) => { if (e.key === 'Enter') $('#tmSave').click(); };
  $('#tmDel') && ($('#tmDel').onclick = async () => { await window.lift.tmdbClear(); toast('Ключ удалён'); renderSettings($('#view')); });
  const TP_SCRIPT = `// Прокси TMDB для Luma на Cloudflare Workers.
// Нужен тем, у кого провайдер блокирует api.themoviedb.org и image.tmdb.org.
// Пересылает только два адреса: /3/... на API TMDB и /img/... на картинки. Ничего не хранит и не логирует.
export default {
  async fetch(req) {
    const u = new URL(req.url);
    const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' };
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (req.method !== 'GET') return new Response('method not allowed', { status: 405, headers: cors });
    if (u.pathname === '/ping') return Response.json({ app: 'luma-tmdb-proxy', ok: true }, { headers: cors });
    if (u.pathname === '/') return Response.json({ app: 'luma-tmdb-proxy', ok: true }, { headers: cors });
    let target = '';
    if (u.pathname.startsWith('/3/')) target = 'https://api.themoviedb.org' + u.pathname + u.search;
    else if (u.pathname.startsWith('/img/')) target = 'https://image.tmdb.org' + u.pathname.slice(4);
    else return new Response('not found', { status: 404, headers: cors });
    const h = new Headers();
    h.set('Accept', req.headers.get('Accept') ?? '*/*');
    const auth = req.headers.get('Authorization');
    if (auth) h.set('Authorization', auth);
    const r = await fetch(target, { headers: h });
    const out = new Response(r.body, r);
    out.headers.set('Access-Control-Allow-Origin', '*');
    return out;
  }
};
`;
  $('#tpCopy').onclick = async () => { try { await navigator.clipboard.writeText(TP_SCRIPT); toast('Скрипт скопирован'); } catch { toast('Не получилось скопировать'); } };
  $('#tpSave').onclick = async () => {
    const m = $('#tpMsg'); m.className = 'hint'; m.textContent = 'Проверяю адрес…';
    const r = await window.lift.tmdbProxySet($('#tpUrl').value);
    if (r.ok) { toast(r.url ? 'Посредник подключён' : 'Посредник отключён'); renderSettings($('#view')); return; }
    m.className = 'hint bad';
    m.textContent = { FORMAT: 'Нужен адрес вида https://имя.workers.dev', NOT_PROXY: 'По этому адресу отвечает не наш скрипт: проверьте, что вставили код целиком и нажали Deploy', NETWORK: 'Адрес не открылся. Проверьте его и попробуйте ещё раз' }[r.error] || 'Не получилось';
  };
  $('#tpDel') && ($('#tpDel').onclick = async () => { await window.lift.tmdbProxySet(''); toast('Посредник отключён'); renderSettings($('#view')); });
  const omMsg = $('#omMsg'), omIn = $('#omKey');
  $('#omSave').onclick = async () => {
    const v = omIn.value.trim(); if (!v) { omMsg.textContent = 'Вставьте ключ в поле выше'; omMsg.className = 'hint bad'; return; }
    omMsg.textContent = 'Проверяю…'; omMsg.className = 'hint';
    const r = await window.lift.omdbSet(v);
    if (r.ok) { toast('OMDb подключён'); renderSettings($('#view')); return; }
    omMsg.className = 'hint bad';
    omMsg.textContent = { FORMAT: 'Ключ OMDb состоит из 6–14 латинских букв и цифр, без пробелов', BAD_KEY: 'OMDb не принял ключ. Проверьте, что вы активировали его по ссылке из письма', LIMIT: 'Дневной лимит запросов исчерпан, попробуйте завтра', NETWORK: 'Не удалось связаться с OMDb', TIMEOUT: 'OMDb не ответил вовремя' }[r.error] || 'Не удалось проверить ключ';
  };
  omIn.onkeydown = (e) => { if (e.key === 'Enter') $('#omSave').click(); };
  $('#omDel') && ($('#omDel').onclick = async () => { await window.lift.omdbClear(); toast('Ключ удалён'); renderSettings($('#view')); });
  wireKeyCard('mdblist'); wireKeyCard('trakt');
  $('#aboutLogo').innerHTML = window.lumaLogo({ height: 40 });
  window.lift.appInfo().then((i) => { const el = $('#aboutVer'); if (el) el.textContent = 'Luma · версия ' + i.version; });
  wireBackup();
  wireTvSync();
  wireDriveSync();
  const aoStatusNode = $('#aoAuthStatus', view);
  aoStatusNode.textContent = 'Проверяем…';
  aoAuthPending.then(s => { if (s && aoStatusNode.isConnected && $('#aoAuthStatus', view) === aoStatusNode) paintAoAuth(s); });
  $('#aoWebsite').onclick = () => window.lift.openExternal('https://animeon.cc/');
  $('#aoPasswordOpen').onclick = async () => {
    const card=$('#aoAuthCard'),old=$('#aoPasswordForm',card);
    if(old){old.remove();refreshAoLoginButton();return;}
    const box=document.createElement('form');box.id='aoPasswordForm';box.className='ao-password-form';
    box.innerHTML=`<div class="key-row"><label class="settings-field">Почта AnimeOn<input type="email" id="aoEmail" autocomplete="off" required></label><label class="settings-field">Пароль<input type="password" id="aoPassword" autocomplete="new-password"></label></div><label class="utility-check"><input type="checkbox" id="aoRemember"> Сохранить данные для следующего входа</label><div class="row-btns"><button type="submit" class="btn primary">Войти</button><button type="button" class="btn ghost hidden" id="aoForget">Удалить сохранённые данные</button></div><p class="hint" id="aoPasswordMsg" role="status">Сохранённые данные защищены на этом компьютере и синхронизируются через подключённый Google Диск.</p>`;
    $('#aoAuthBody',card).append(box);
    refreshAoLoginButton();
    const email=$('#aoEmail',box),password=$('#aoPassword',box),remember=$('#aoRemember',box),msg=$('#aoPasswordMsg',box),forget=$('#aoForget',box),submit=box.querySelector('[type=submit]');
    const saved=await window.lift.aoSavedLogin().catch(()=>({saved:false}));if(!box.isConnected)return;
    if(saved.saved){email.value=saved.email;password.placeholder='Пароль сохранён';remember.checked=true;forget.classList.remove('hidden');}
    forget.onclick=async()=>{await window.lift.aoForgetLogin();window.lift.driveSync().catch(()=>{});password.value='';password.placeholder='Пароль';remember.checked=false;forget.classList.add('hidden');saved.saved=false;msg.textContent='Сохранённые данные удалены.';};
    box.onsubmit=async e=>{e.preventDefault();const useSaved=!!saved.saved&&!password.value&&email.value.trim()===saved.email;
      if(!password.value&&!useSaved){msg.textContent='Введите пароль.';return;}
      submit.disabled=true;msg.textContent='Подключаем AnimeOn…';
      const result=await window.lift.aoPasswordLogin({email:email.value.trim(),password:password.value,useSaved,remember:remember.checked}).catch(()=>({error:'NETWORK'}));
      password.value='';if(!box.isConnected)return;submit.disabled=false;
      if(result.ok){window.lift.driveSync().catch(()=>{});toast('AnimeOn подключён');renderSettings($('#view'));return;}
      msg.textContent=({INVALID_CREDENTIALS:'Неверная почта или пароль.',RATE_LIMIT:'Слишком много попыток. Попробуйте позже.',STORAGE_UNAVAILABLE:'Не удалось открыть защищённое хранилище Windows.',NETWORK:'Не удалось связаться с AnimeOn. Попробуйте позже.'})[result.error]||'Вход не завершён. Проверьте данные и попробуйте снова.';
    };
    email.focus({preventScroll:true});
    box.scrollIntoView({block:'nearest'});
  };
  if(currentRoute?.auth==='password') { $('#setNav [data-g=keys]').click(); const head=$('#aoAuthCard .sx-head');if(head?.getAttribute('aria-expanded')!=='true')head?.click();$('#aoPasswordOpen').click(); }
  $('#aoAuthDisconnect').onclick = async () => {
    await window.lift.aoAuthDisconnect();
    toast('Animeon отключён');
    renderSettings($('#view'));
  };
  $('#dgRun').onclick = async () => {
    const b = $('#dgRun'), out = $('#dgOut'); b.disabled = true; b.textContent = 'Проверяем…'; out.style.display = ''; out.textContent = 'Это займёт до 15 секунд…';
    const r = await window.lift.diagRun().catch(() => ({ text: 'Проверка не удалась' }));
    if (!b.isConnected) return;
    out.textContent = r.text; b.disabled = false; b.textContent = 'Проверить ещё раз'; $('#dgCopy', view).style.display = '';
  };
  $('#dgCopy').onclick = async () => { try { await navigator.clipboard.writeText($('#dgOut').textContent); toast('Отчёт скопирован'); } catch { toast('Не получилось скопировать'); } };
  paintUpdateCard();
  $('#clrHist').onclick = () => { markRemoved('h', state.history); state.history = []; state.sourceHistory={};for(const k of Object.keys(state.progress))if(/^(?:vk|rutube)~/.test(k))delete state.progress[k];persist('progress'); persist('sourceHistory'); persist('history'); toast('История очищена'); renderSettings(view); };
  $('#clrFav').onclick = () => { markRemoved('f', state.favs); state.favs = []; persist('favs'); updateBadges(); toast('Избранное очищено'); renderSettings(view); };
}

/* ================= резервная копия ================= */
const SECRET_NAMES = { tmdb: 'TMDB', omdb: 'OMDb', trakt: 'Trakt', mdblist: 'MDBList', animeon: 'AnimeOn', google: 'Google' };
function wireBackup() {
  const area = $('#bkArea');
  const msg = (t, bad) => { const m = $('#bkMsg', area); if (m) { m.textContent = t; m.className = 'hint' + (bad ? ' bad' : ''); } };
  $('#bkExp').onclick = () => {
    area.innerHTML = `<div class="bk-box"><b>Защитить копию паролем</b><p class="hint">Пароль зашифрует файл: в нём лежат ваши ключи. Если забудете пароль, восстановить копию будет нельзя. Без пароля ключи и сохранённый пароль AnimeOn попадут в файл открытым текстом, так что не отправляйте такой файл другим.</p>
      <div class="key-row"><input id="bkPw" type="password" placeholder="Пароль (по желанию)" autocomplete="off" spellcheck="false"><button class="btn primary" id="bkGo">Сохранить файл…</button><button class="btn ghost" id="bkNo">Отмена</button></div><p class="hint" id="bkMsg"></p></div>`;
    $('#bkPw').focus();
    const button = $('#bkGo', area), input = $('#bkPw', area);
    const go = async () => {
      if (button.disabled) return;
      button.disabled = true; msg('Сохраняем…');
      const r = await window.lift.backupExport(input.value).catch(() => ({ error: 'WRITE' }));
      if (!button.isConnected) return;
      button.disabled = false;
      if (r.canceled) { msg(''); return; }
      if (r.error) { msg('Не получилось записать файл. Выберите другую папку.', true); return; }
      toast('Копия сохранена'); area.innerHTML = `<p class="hint" style="margin-top:14px">Готово: ${esc(r.path)}${r.encrypted ? ' (защищена паролем)' : ' (без пароля, ключи в открытом виде)'}</p>`;
    };
    $('#bkGo').onclick = go; $('#bkPw').onkeydown = (e) => { if (e.key === 'Enter') go(); };
    $('#bkNo').onclick = () => { area.innerHTML = ''; };
  };
  const showSummary = (s) => {
    const when = s.exportedAt ? new Date(s.exportedAt).toLocaleString('ru') : 'неизвестно';
    area.innerHTML = `<div class="bk-box"><b>В копии от ${esc(when)}</b>
      <ul class="bk-list"><li>Избранное: ${s.favs}</li><li>История: ${s.history}</li><li>Подборки: ${s.lists}</li><li>Ключи: ${s.secrets.length ? s.secrets.map(n => esc(Object.hasOwn(SECRET_NAMES, n) ? SECRET_NAMES[n] : n)).join(', ') : 'нет'}</li></ul>
      <p class="hint">Избранное, история и подборки добавятся к вашим. Ключи и настройки заменятся значениями из копии.</p>
      <div class="key-row"><button class="btn primary" id="bkApply">Импортировать</button><button class="btn ghost" id="bkNo">Отмена</button></div><p class="hint" id="bkMsg"></p></div>`;
    $('#bkNo').onclick = () => { window.lift.backupCancel(); area.innerHTML = ''; };
    const apply = $('#bkApply', area);
    apply.onclick = async () => {
      apply.disabled = true;
      msg('Восстанавливаем…');
      const r = await window.lift.backupApply().catch(() => ({ error: 'FORMAT' }));
      if (!r.ok) { if (apply.isConnected) msg('Не получилось импортировать. Выберите файл ещё раз.', true); return; }
      await initStore(); await refreshTmdb(); updateBadges();
      toast('Данные восстановлены'); if (apply.isConnected) renderSettings($('#view'));
    };
  };
  $('#bkImp').onclick = async () => {
    const r = await window.lift.backupPick().catch(() => ({ error: 'FORMAT' }));
    if (!area.isConnected) return;
    if (r.canceled) return;
    if (r.error) { area.innerHTML = '<div class="bk-box"><p class="hint bad">Это не похоже на резервную копию Luma. Выберите файл с расширением .luma.</p></div>'; return; }
    if (!r.encrypted) { showSummary(r.summary); return; }
    area.innerHTML = `<div class="bk-box"><b>Копия защищена паролем</b>
      <div class="key-row"><input id="bkPw" type="password" placeholder="Пароль от копии" autocomplete="off" spellcheck="false"><button class="btn primary" id="bkGo">Расшифровать</button><button class="btn ghost" id="bkNo">Отмена</button></div><p class="hint" id="bkMsg"></p></div>`;
    $('#bkPw').focus();
    const button = $('#bkGo', area), input = $('#bkPw', area);
    const go = async () => {
      if (button.disabled) return;
      button.disabled = true;
      msg('Проверяем…');
      const u = await window.lift.backupUnlock(input.value).catch(() => ({ error: 'FORMAT' }));
      if (!button.isConnected) return;
      button.disabled = false;
      if (u.ok) { showSummary(u.summary); return; }
      msg(u.error === 'BAD_PASSWORD' ? 'Пароль не подошёл. Попробуйте ещё раз.' : 'Файл повреждён или это не копия Luma.', true);
    };
    $('#bkGo').onclick = go; $('#bkPw').onkeydown = (e) => { if (e.key === 'Enter') go(); };
    $('#bkNo').onclick = () => { window.lift.backupCancel(); area.innerHTML = ''; };
  };
}

/* ================= трейлеры ================= */
let trailerOpenSequence = 0, trailerOrigin = null;
let stopModalYoutube = null;
function resetTrailerStatus() {
  $('#tmStatus').hidden = true;
  $('#tmRetry').onclick = null;
}
async function openTrailer(t) {
  if (!t) return;
  if (document.getElementById('tvPipHolder')) tvStop();
  const request=++trailerOpenSequence;
  stopModalYoutube?.();
  stopModalYoutube = null;
  resetTrailerStatus();
  $('#tmYoutube')?.remove(); $('#tmFrame').hidden = false; $('#tmFrame').src = 'about:blank';
  if ($('#trailerModal').classList.contains('hidden')) trailerOrigin = document.activeElement;
  $('#trailerModal').classList.remove('hidden');
  $('#tmClose').focus({ preventScroll: true });
  if(t.src==='rutube' && /^[a-f0-9]{32}$/i.test(String(t.id||''))){
    $('#tmFrame').src='about:blank';
    const stream=await window.lift.rutubeStream(t.id).catch(()=>null);
    if(request!==trailerOpenSequence)return;
    if(!stream){closeTrailer();toast('Трейлер Rutube сейчас недоступен');return;}
    const page=new URL('trailer-player.html',location.href);page.hash=new URLSearchParams({src:stream}).toString();$('#tmFrame').src=page.href;
  } else if (t.src === 'youtube' && /^[\w-]{11}$/.test(String(t.id || ''))) {
    const status = $('#tmStatus'), message = $('p', status), retry = $('#tmRetry');
    $('#tmFrame').hidden = true;
    stopModalYoutube = window.playYoutubeTrailer({
      id: t.id,
      usable: () => request === trailerOpenSequence && !$('#trailerModal').classList.contains('hidden'),
      loading(attempt) {
        message.textContent = attempt === 1 ? 'Загружаем трейлер YouTube…' : `Повторяем подключение к YouTube… ${attempt} из 3`;
        retry.hidden = true;
        status.hidden = false;
      },
      mount(guest) {
        guest.id = 'tmYoutube';
        guest.setAttribute('allowfullscreen', '');
        $('.tm-box').append(guest);
      },
      loaded() { status.hidden = true; },
      started: resetTrailerStatus,
      failed(permanent) {
        status.hidden = false;
        message.textContent = permanent ? 'Этот трейлер недоступен для просмотра в приложении' : 'Трейлер YouTube сейчас недоступен';
        retry.hidden = permanent;
        retry.onclick = permanent ? null : () => openTrailer(t);
      }
    });
  } else $('#tmFrame').src = t.url;
}
function closeTrailer() {
  trailerOpenSequence++;
  stopModalYoutube?.();
  stopModalYoutube = null;
  resetTrailerStatus();
  $('#trailerModal').classList.add('hidden');
  $('#tmYoutube')?.remove();
  $('#tmFrame').hidden = false;
  $('#tmFrame').src = 'about:blank';
  trailerOrigin?.focus?.({ preventScroll: true });
  trailerOrigin = null;
}
document.addEventListener('keydown', event => {
  if (event.key !== 'Tab' || event.defaultPrevented) return;
  const overlay = event.target.closest?.('#trailerModal, #rutubeChooser, #tvPlBox, .epg-link-dialog');
  if (!overlay) return;
  const controls = $$('button, input, select, iframe, webview', overlay)
    .filter(el => !el.disabled && el.tabIndex >= 0 && el.getClientRects().length);
  if (controls.length && event.target === (event.shiftKey ? controls[0] : controls.at(-1))) {
    event.preventDefault();
    (event.shiftKey ? controls.at(-1) : controls[0]).focus();
  }
});
$('#tmClose').onclick = closeTrailer; $('.tm-back').onclick = closeTrailer;

/* ================= поиск (палитра) ================= */
let palSel = 0, palItems = [], palRequest = 0, palAiRequest = 0, palManualSelection = false;
const GOOGLE_SEARCH_ERRORS = {
  NOT_CONFIGURED: 'Рекомендации ИИ пока недоступны.',
  BAD_QUERY: 'Напишите, какие фильмы хотите найти.',
  RATE: 'Лимит рекомендаций исчерпан. Попробуйте позже.',
  GOOGLE_UNAVAILABLE: 'Google ограничил доступ к обзору из приложения. Попробуйте позже.',
  GOOGLE_UNREADABLE: 'Google показал обзор, но Luma не смогла прочитать его содержимое.',
  NO_OVERVIEW: 'Google не показал обзор от ИИ для этого запроса. Попробуйте уточнить, что хотите посмотреть.',
  NO_FILMS: 'Не удалось надёжно сопоставить ответ Google с каталогом. Попробуйте уточнить запрос.',
  NETWORK: 'Не удалось загрузить рекомендации. Попробуйте ещё раз.'
};
const normalizeAiTitle = name => String(name || '').toLowerCase().replace(/ё/g, 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
function setPalAiFeedback(message = '', loading = false) {
  const feedback = $('#palAiFeedback');
  feedback.textContent = message;
  feedback.hidden = !message;
  feedback.classList.toggle('loading', loading);
}
function resetPalAi() {
  ++palAiRequest;
  $('#palAiSubmit').disabled = false;
  setPalAiFeedback();
}
function aiRecommendationQuery(query) {
  const name = normalizeAiTitle(query);
  const matches = palItems
    .filter(({ it }) => it && Number(it.year) &&
      [it.name, it.origin_name].some(title => normalizeAiTitle(title) === name));
  if (matches.length !== 1) return query;
  const { name: title, year } = matches[0].it;
  return `Фильмы, похожие на «${title}» (${year}). Названия, годы выхода и почему они похожи.`;
}
async function resolveAiTmdbFilm(film) {
  const movie = await window.lift.tmdbGoogleAiMatch(film);
  if (!movie) return null;
  return { kind: 'tmdb', it: tmdbMediaCard(movie), tmdb: movie };
}
function aiFilmTitles(film) {
  const titles = [film.title];
  if (film.original && normalizeAiTitle(film.title) !== normalizeAiTitle(film.original)) titles.push(film.original);
  return titles;
}
const lumaMediaTypes = kind => kind === 'tv' ? [3, 4, 5, 7] : [1, 2, 6];
async function matchLumaMedia(film, deadline) {
  const types = lumaMediaTypes(film.kind);
  const lists = await Promise.all(aiFilmTitles(film).map(title => Promise.race([
    search(title).catch(() => []), deadline
  ])));
  return window.lift.googleAiCatalogMatch(film, lists.flat().filter(item => Number(item?.id) > 0 && types.includes(Number(item.type))));
}
async function matchAiAnimeOnMedia(film, deadline) {
  const titles = window.lift.googleAiAnimeOnSearchTitles(film);
  const lists = await Promise.all(titles.map(title => Promise.race([
    window.lift.aoSearch(title).catch(() => []), deadline
  ])));
  return window.lift.googleAiAnimeOnMatch(film, lists.flat());
}
async function findLumaTitle(details, fresh = false) {
  const { name: title, origin_name: original, year, _tmdb: { kind } } = details;
  const film = { title, original, year, kind };
  const titles = aiFilmTitles(film);
  const deadline = wait(7000).then(() => null);
  const results = await Promise.all(titles.map(query => Promise.race([
    api('/search?q=' + encodeURIComponent(query), fresh ? 0 : 60000).catch(() => null), deadline
  ])));
  const lists = results.map(result => result?.error ? null : Array.isArray(result) ? result : result?.items);
  const incomplete = lists.some(items => !Array.isArray(items));
  const types = lumaMediaTypes(kind);
  const candidates = lists.flatMap(items => Array.isArray(items) ? items : [])
    .filter(item => Number(item?.id) > 0 && types.includes(Number(item.type)));
  const match = window.lift.googleAiCatalogMatch(film, candidates);
  if (!match) return { unavailable: incomplete };
  if (incomplete) {
    const aliases = [match.name, match.origin_name, match.title, match.original_title, match.original_name].map(normalizeAiTitle);
    if (!titles.every(value => aliases.includes(normalizeAiTitle(value)))) return { unavailable: true };
  }
  const source = await Promise.race([
    api('/info/' + encodeURIComponent(match.id), fresh ? 0 : 600000).catch(() => null),
    wait(10000).then(() => null)
  ]);
  if (source?.error || String(source?.id) !== String(match.id)) return { unavailable: true };
  return { source };
}
function paintAiRecommendations(films, matches) {
  const results = $('#palResults');
  const scrollTop = results.scrollTop;
  palItems = [];
  palSel = 0;
  const shownMatches = new Set();
  const cards = films.map((film, index) => {
    const match = matches?.[index];
    const identity = match && `${match.kind}:${match.it.id}`;
    if (identity && shownMatches.has(identity)) return '';
    const poster = match?.it.poster ? `<img src="${esc(match.it.poster)}" alt="" decoding="async">` : '';
    const copy = `<span class="pal-ai-poster" aria-hidden="true">${ico('film')}${poster}</span>
      <span class="pal-ai-copy">
        <span class="pal-ai-film-title"><b>${esc(film.title)}</b><small class="pal-ai-year">${esc(film.year)}</small></span>
        <small class="pal-ai-description">${esc(film.description)}</small>
      </span>`;
    if (!match) {
      const status = matches ? '<small class="pal-ai-availability">Нет точного совпадения</small>' : '';
      return `<div class="pal-ai-card pal-ai-unmatched">${copy}${status}</div>`;
    }
    shownMatches.add(identity);
    const cardIndex = palItems.push(match) - 1;
    return `<button type="button" class="pr pal-ai-card" data-i="${cardIndex}">${copy}<span class="pal-ai-open">${ico('chev')}</span></button>`;
  }).join('');
  results.innerHTML = `<div class="pal-ai-overview"><div class="pal-sec">Рекомендации Google</div>${cards}</div>`;
  paintPal(false);
  results.scrollTop = matches ? scrollTop : 0;
}
async function renderAiRecommendations(films, request) {
  ++palRequest;
  const recommendations = films.slice(0, 12);
  paintAiRecommendations(recommendations);
  setPalAiFeedback('Подбираем карточки…', true);
  const matches = await Promise.all(recommendations.map(async film => {
    const remote = await resolveAiTmdbFilm(film).catch(() => null);
    if (request !== palAiRequest) return null;
    if (remote) return remote;
    const deadline = wait(8000).then(() => []);
    const [match, anime] = await Promise.all([
      matchLumaMedia(film, deadline), matchAiAnimeOnMedia(film, deadline)
    ]);
    if (match) return { kind: 'media', it: match };
    return anime ? { kind: 'animeon', it: aoListToLuma(anime) } : null;
  }));
  if (request !== palAiRequest) return;
  setPalAiFeedback();
  paintAiRecommendations(recommendations, matches);
}
async function submitAiSearch() {
  const input = $('#palInput');
  const query = input.value.trim();
  const button = $('#palAiSubmit');
  if (button.disabled) return;
  if (query.length < 2 || query.length > 500) {
    setPalAiFeedback('Введите запрос о фильмах до 500 символов.');
    input.focus();
    return;
  }
  const request = ++palAiRequest;
  ++palRequest;
  if (!$('#palResults .pr')) $('#palResults').innerHTML = '<div class="pal-hint">Ищем ответ…</div>';
  if (document.activeElement === button) input.focus({ preventScroll: true });
  button.disabled = true;
  setPalAiFeedback('Ждём ответ Google…', true);
  try {
    const result = await window.lift.googleAiSearch(aiRecommendationQuery(query));
    if (request !== palAiRequest) return;
    if (result?.films?.length) {
      await renderAiRecommendations(result.films, request);
    } else if (result?.candidates?.length) {
      const lists = [];
      // Keep the shared catalogue proxies responsive for multi-title answers.
      for (let start = 0; start < result.candidates.length; start += 2) {
        const batch = await Promise.all(result.candidates.slice(start, start + 2).map(async title => {
          const [anime, media] = await Promise.all([
            Promise.race([window.lift.aoSearch(title).catch(() => []), wait(8000).then(() => [])]),
            Promise.race([window.lift.tmdbMediaSearch(title, { section: 'all' }).catch(() => null), wait(8000).then(() => null)])
          ]);
          return { anime, media: media?.items || [] };
        }));
        lists.push(...batch);
        if (request !== palAiRequest) return;
      }
      if (request !== palAiRequest) return;
      const rows = [], mediaRows = [];
      for (let i = 0; i < lists.length; i++) {
        const wanted = normalizeAiTitle(result.candidates[i]);
        const exact = lists[i].anime.filter(item => item.slug && [item.title, item.titleOrig].some(name => normalizeAiTitle(name) === wanted));
        if (exact.length === 1) rows.push({ kind: 'animeon', it: aoListToLuma(exact[0]) });
        else if (!exact.length) {
          const typeHint = /сериал/iu.test(query) ? 'tv' : /фильм/iu.test(query) ? 'movie' : '';
          const matches = lists[i].media.filter(item => (!typeHint || item.kind === typeHint) && [item.title, item.name, item.origin, item.original_title, item.original_name].some(name => normalizeAiTitle(name) === wanted));
          if (matches.length === 1) mediaRows.push({kind: 'tmdb', it: tmdbMediaCard(matches[0]), tmdb: matches[0]});
        }
      }
      const animeIdentities = mediaRows.length ? await Promise.all(rows.map(({ it: anime }) => Promise.race([
        window.lift.tmdbGoogleAiMatch({title: anime.name, original: anime.origin_name, year: Number(anime.year), kind: anime.type === 7 ? 'tv' : 'movie'}).catch(() => null),
        wait(6000).then(() => null)
      ]))) : [];
      if (request !== palAiRequest) return;
      const uniqueMedia = mediaRows.filter(({ it, tmdb }) => !animeIdentities.some(item => item && item.id === tmdb?.id && item.kind === tmdb?.kind) && !rows.some(({ it: anime }) =>
        anime.year && Number(anime.year) === Number(it.year) && [anime.name, anime.origin_name].map(normalizeAiTitle).filter(Boolean).some(name =>
          [it.name, it.origin_name, tmdb?.origin, tmdb?.original_name, tmdb?.original_title].map(normalizeAiTitle).includes(name))));
      if (rows.length || uniqueMedia.length) { setPalAiFeedback(result.source === 'results' ? 'По результатам поиска Google' : 'По ответу Google'); paintSearchResults({titles: uniqueMedia, anime: rows, people: [], animeFirst: true, pending: 0, tmdbError: false}); }
      else { $('#palResults .pal-hint')?.remove(); setPalAiFeedback(GOOGLE_SEARCH_ERRORS.NO_FILMS); }
    } else {
      $('#palResults .pal-hint')?.remove();
      setPalAiFeedback(GOOGLE_SEARCH_ERRORS[result?.error] || GOOGLE_SEARCH_ERRORS.NETWORK);
    }
  } catch {
    if (request === palAiRequest) { $('#palResults .pal-hint')?.remove(); setPalAiFeedback(GOOGLE_SEARCH_ERRORS.NETWORK); }
  } finally {
    if (request === palAiRequest) button.disabled = false;
  }
}
$('#palAiSubmit').onclick = submitAiSearch;
let palReturnFocus = null;
function openPalette() {
  const palette = $('#palette');
  if (palette.classList.contains('hidden')) palReturnFocus = document.activeElement;
  ++palRequest; palItems = []; palSel = 0;
  resetPalAi();
  palette.classList.remove('hidden');
  const i = $('#palInput'); i.value = ''; i.focus();
  $('#palResults').innerHTML = '<div class="pal-hint">Ищите фильмы, сериалы, аниме и людей</div>';
}
function closePalette() {
  ++palRequest; palItems = []; palSel = 0;
  resetPalAi();
  $('#palette').classList.add('hidden');
  if (palReturnFocus?.isConnected) palReturnFocus.focus({ preventScroll: true });
  palReturnFocus = null;
}
function paintPal(scroll = true) {
  const rows = $$('.pr', $('#palResults'));
  rows.forEach((element, index) => element.classList.toggle('sel', index === palSel));
  if (scroll) rows[palSel]?.scrollIntoView({ block: 'nearest' });
}
function paintSearchResults({ titles, anime, people, animeFirst, pending, tmdbError }) {
  const results = $('#palResults');
  const focus = document.activeElement?.closest('.pr');
  const focusedItem = focus && results.contains(focus) ? palItems[Number(focus.dataset.i)] : null;
  const selected = focusedItem || (palManualSelection ? palItems[palSel] : null);
  const picture = (src, person = false) => `<span class="pal-thumb${person ? ' person-thumb' : ''}" aria-hidden="true">${ico(person ? 'user' : 'film')}${src ? `<img src="${esc(src)}" alt="" decoding="async">` : ''}</span>`;
  const filmRow = ({ it, kind }, i) => {
    const r = rating(it);
    const source = kind === 'animeon' ? '<span class="rt ao-tag">AnimeOn</span>' : '';
    return `<button type="button" class="pr" data-i="${i}">${picture(it.poster)}<span class="pal-result-copy"><b>${esc(it.name)}</b><small>${[it.year, TYPES[it.type], it.origin_name].filter(Boolean).map(esc).join(' · ')}</small></span>${source}${r ? `<span class="rt rate ${rateClass(r)}">${r.toFixed(1)}</span>` : ''}</button>`;
  };
  const personRow = ({ p }, i) => `<button type="button" class="pr person-row" data-i="${i}">${picture(p.photo && TMG(p.photo, 'w185'), true)}<span class="pal-result-copy"><b>${esc(p.name)}</b><small>${[p.dept === 'Directing' ? 'Режиссёр' : p.dept === 'Acting' ? 'Актёр' : p.dept, p.known?.join(', ')].filter(Boolean).map(esc).join(' · ')}</small></span></button>`;
  const groups = [['Фильмы и сериалы', titles, filmRow], ['Аниме', anime, filmRow]];
  if (animeFirst) groups.reverse();
  groups.push(['Люди', people, personRow]);
  palItems = [];
  const content = groups.map(([label, items, row]) => items.length
    ? `<div class="pal-sec">${label}</div>` + items.map(item => row(item, palItems.push(item) - 1)).join('')
    : '').join('');
  palSel = Math.max(0, palItems.indexOf(selected));
  const hint = pending ? 'Ищем…' : tmdbError ? 'Поиск TMDB временно недоступен' : 'Ничего не найдено';
  results.innerHTML = content || `<div class="pal-hint">${hint}</div>`;
  paintPal(Boolean(selected));
  if (focusedItem) ($(`[data-i="${palItems.indexOf(focusedItem)}"]`, results) || $('#palInput')).focus({ preventScroll: true });
}
const doSearch = debounce(async (q, request) => {
  const active = () => request === palRequest && !$('#palette').classList.contains('hidden') && $('#palInput').value.trim() === q;
  if (!active()) return;
  const query = normalizeAiTitle(q);
  let pending = 3, tmdbError = false, animeRank = 0;
  let titles = [], anime = [], people = [];
  const paint = () => {
    pending--;
    if (!active()) return;
    const exactMovie = titles.some(({ it, tmdb }) => !isTmdbAnime(tmdb)
      && [it.name, it.origin_name].some(name => normalizeAiTitle(name) === query));
    const uniqueTitles = titles.filter(({ it, tmdb }) => !isTmdbAnime(tmdb) || !anime.some(({ it: candidate }) =>
      it.year && Number(it.year) === Number(candidate.year) && it.type === candidate.type &&
      [it.name, it.origin_name].map(normalizeAiTitle).filter(Boolean).some(name =>
        [candidate.name, candidate.origin_name].map(normalizeAiTitle).filter(Boolean).includes(name))
    ));
    paintSearchResults({ titles: uniqueTitles, anime, people, pending, tmdbError, animeFirst: animeRank === 3 || (animeRank === 2 && !exactMovie) });
  };
  const animeRequest = window.lift.aoSearch(q).catch(() => []).then(results => {
    const ranked = (results || []).flatMap(entry => {
      const names = [entry.title, entry.titleOrig].map(normalizeAiTitle);
      const rank = names.includes(query) ? 3 : names.some(name => name.startsWith(query)) ? 2 : 1;
      return entry.slug && query && names.some(name => name.includes(query))
        ? [{ rank, kind: 'animeon', it: aoListToLuma(entry) }] : [];
    }).sort((a, b) => b.rank - a.rank);
    anime = ranked;
    animeRank = ranked[0]?.rank || 0;
    paint();
  });
  await Promise.all([
    animeRequest,
    window.lift.tmdbMediaSearch(q, { section: 'all' }).catch(() => ({ error: 'NETWORK' })).then(async result => {
      const items = result?.items || [];
      if (isTmdbAnime(items[0])) await Promise.race([animeRequest, wait(450)]);
      tmdbError = Boolean(result?.error);
      titles = items.map(tmdb => ({ kind: 'tmdb', it: tmdbMediaCard(tmdb), tmdb }));
      paint();
    }),
    window.lift.peopleSearch(q).catch(() => null).then(result => {
      people = (result?.people || []).map(p => ({ kind: 'person', p }));
      paint();
    })
  ]);
}, 220);
const openPalItem = (x) => {
  if (!x) return;
  closePalette();
  if (x.kind === 'person') go({ name: 'person', tmdb: x.p.tmdb });
  else if (x.kind === 'tmdb') go({ name: 'details', id: x.it.id, movie: x.tmdb, lookupLuma: true });
  else go({ name: 'details', id: x.it.id });
};
$('#palInput').addEventListener('input', event => {
  const value = event.target.value.trim();
  const request = ++palRequest;
  palItems = []; palSel = 0; palManualSelection = false;
  resetPalAi();
  if (value.length < 2) {
    $('#palResults').innerHTML = '<div class="pal-hint">Начните вводить название, остальное найдём</div>';
    return;
  }
  $('#palResults').innerHTML = '<div class="pal-hint">Ищем…</div>';
  doSearch(value, request);
});
$('#palInput').addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    if (palItems.length) {
      palManualSelection = true;
      palSel = Math.max(0, Math.min(palSel + (e.key === 'ArrowDown' ? 1 : -1), palItems.length - 1));
      paintPal();
    }
    e.preventDefault();
  }
  else if (e.key === 'Enter' && !e.repeat && !e.isComposing) {
    if (palItems[palSel]) openPalItem(palItems[palSel]);
  }
});
$('#palResults').addEventListener('click', event => {
  const row = event.target.closest('.pr');
  if (row) openPalItem(palItems[Number(row.dataset.i)]);
});
$('#palette').addEventListener('keydown', event => {
  if (event.key !== 'Tab') return;
  const controls = $$('#palInput, button:not(:disabled)', $('.pal-box'));
  const edge = event.shiftKey ? controls[0] : controls.at(-1);
  if (document.activeElement !== edge) return;
  event.preventDefault();
  (event.shiftKey ? controls.at(-1) : controls[0]).focus();
});
$('.pal-back').onclick = closePalette;
$('#palClose').onclick = closePalette;
$('#searchPill').onclick = () => openPalette();

/* ================= глобальные события ================= */
function cardActionItem(id) {
  return mediaCatalogHistory.get(currentRoute)?.items.get(id) || CARD_ACTIONS.get(id);
}
function openGridFilm(id, autoplay = false) {
  const from = currentRoute?.name === 'section' ? currentRoute.key : currentRoute?.name === 'home' ? 'home' : undefined;
  if (tmdbIdentity(id)) {
    go({ name: 'details', id, from, movie: cardActionItem(id)?._tmdbSummary, lookupLuma: true, ...(autoplay ? { autoplay: true } : {}) });
  } else {
    go({ name: 'details', id: idOf(id), from, ...(autoplay ? { autoplay: true } : {}) });
  }
}
document.addEventListener('click', (e) => {
  const ext = e.target.closest('[data-ext]');
  if (ext) { window.lift.openExternal(ext.dataset.ext); return; }
  const dl = e.target.closest('[data-del]');
  if (dl && dl.closest('#rHist')) {
    e.stopPropagation();
    const card = dl.closest('.card');
    const id = idOf(dl.dataset.del);
    removeLibraryEntry('history', 'h', id);
    card.style.transition = 'opacity .25s, transform .25s'; card.style.opacity = 0; card.style.transform = 'scale(.9)';
    setTimeout(() => { card.remove(); if (!$('#rHist .card')) $('#rHist')?.remove(); }, 260);
    toast('Убрано из «Продолжить просмотр»');
    return;
  }
  const quickFav=e.target.closest('[data-card-fav]'), quickPlay=e.target.closest('[data-card-play]');
  const quickCard=(quickFav || quickPlay)?.closest('.card[data-id]');
  if(quickCard && quickFav){const item=cardActionItem(quickCard.dataset.id);if(item){const selected=toggleFav(item);quickFav.classList.toggle('on',selected);quickFav.setAttribute('aria-pressed',String(selected));quickFav.setAttribute('aria-label',selected?'Убрать из избранного':'В избранное');}return;}
  if(quickCard && quickPlay){if(playDirectSourceCard(cardActionItem(quickCard.dataset.id)))return;openGridFilm(quickCard.dataset.id,true);return;}
  const c = e.target.closest('.card[data-id]');
  if (c && !c.classList.contains('skel') && !e.target.closest('[data-del]')) { if(playDirectSourceCard(cardActionItem(c.dataset.id)))return;openGridFilm(c.dataset.id);return; }
  if (e.target.closest('[data-go-settings]')) { go({ name: 'settings' }); return; }
  const ge = e.target.closest('.chip.genre[data-genre]');
  if (ge) { go({ name: 'section', key: ge.dataset.sec, genre: ge.dataset.genre }); return; }
  const pe = e.target.closest('.person[data-pid]');
  if (pe) { go({ name: 'person', lift: +pe.dataset.pid }); return; }
  const tmdbPerson = e.target.closest('.person[data-tmdb-person]');
  if (tmdbPerson) { go({ name: 'person', tmdb: Number(tmdbPerson.dataset.tmdbPerson) }); return; }
  const g = e.target.closest('[data-go]');
  if (g) go({ name: 'section', key: g.dataset.go });
});
document.addEventListener('keydown', (e) => {
  if (SourceSwitch.isOpen()) return;
  if ((e.ctrlKey && e.key.toLowerCase() === 'k') || (e.key === '/' && !$('#palette').offsetParent && document.activeElement.tagName !== 'INPUT')) { e.preventDefault(); openPalette(); return; }
  if (e.key === 'Escape') {
    if (Date.now() - lastEscClose < 400) return;
    if (!$('#tvPl').classList.contains('hidden')) closeTvPlaylists();
    else if (!$('#lightbox').classList.contains('hidden')) closeLightbox();
    else if (!$('#palette').classList.contains('hidden')) closePalette();
    else if (!$('#trailerModal').classList.contains('hidden')) closeTrailer();
    else if (PL.popOpen()) PL.closePop();
    else if (pickerOpen()) closePicker();
    else if (!$('#player').classList.contains('hidden')) closePlayer();
    else back();
  }
  if (!$('#lightbox').classList.contains('hidden')) { if (e.key === 'ArrowLeft') showLb(-1); if (e.key === 'ArrowRight') showLb(1); }
  if (e.altKey && e.key === 'ArrowLeft') back();
  if (e.altKey && e.key === 'ArrowRight') fwd();
  if (e.key.toLowerCase() === 'f' && !$('#player').classList.contains('hidden') && document.activeElement.tagName !== 'INPUT') window.lift.win('fs');
});
document.addEventListener('mouseup', (e) => { if (e.button === 3) back(); if (e.button === 4) fwd(); });
$('#btnBack').onclick = back; $('#btnFwd').onclick = fwd;
$$('[data-win]').forEach((b) => b.onclick = () => window.lift.win(b.dataset.win));
window.lift.onLbPicked((url) => go({ name: 'list', url }));
window.lift.onListAdded((l) => {
  if (isSaved(l.url)) { toast('Этот список уже сохранён'); return; }
  state.lists.unshift({...l,at:listSavedAt(l.url)}); persist('lists'); toast('Сохранено: ' + l.title);
  if (currentRoute?.name === 'lists') render(currentRoute);
});
window.lift.onWinState((s) => {
  if (s.max !== undefined) {
    const icon = $('#maxIcon');
    icon.innerHTML = s.max ? '<path d="M2.5 .5h7v7M.5 2.5h7v7h-7z"/>' : '<rect x=".5" y=".5" width="9" height="9"/>';
    icon.closest('button').setAttribute('aria-label', s.max ? 'Восстановить размер окна' : 'Развернуть окно');
  }
  if (s.fs !== undefined) { document.body.classList.toggle('fs', s.fs); PL.setFs(s.fs); }
});

/* ================= оформление: заставка и фон ================= */
function optGet(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch { return d; } }
document.addEventListener('visibilitychange', () => document.body.classList.toggle('is-hidden', document.visibilityState !== 'visible'));
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-opt]'); if (!b) return;
  const k = 'luma.' + b.dataset.opt, v = optGet(k, ['personalHome','autoSkipOpening','autoSkipEnding'].includes(b.dataset.opt) ? '0' : '1') === '0' ? '1' : '0';
  try { localStorage.setItem(k, v); } catch {}
  if (b.dataset.opt === 'aurora') document.body.classList.toggle('noaurora', v === '0');
  b.classList.toggle('on', v !== '0'); b.setAttribute('aria-checked', v !== '0');
});

/* ================= старт ================= */
(async function init() {
  $('#logoSlot').innerHTML = window.lumaLogo({ wordmark: false, height: 34 }) + '<span class="logo-label" aria-hidden="true">LUMA</span>';
  $('#plLogo').innerHTML = window.lumaLogo({ wordmark: false, height: 72 });
  $('#splashLogo').innerHTML = window.lumaLogo({ wordmark: false, height: 84 });
  if (optGet('luma.aurora', '1') === '0') document.body.classList.add('noaurora');
  // заставка: логотип с анимацией и коротким звуком; приложение открывается, когда звук и анимация закончились
  const introOn = optGet('luma.intro', '1') !== '0';
  let introAt = 0;
  const startIntro = () => {
    if (introAt) return; introAt = Date.now();
    if (!introOn) return;
    $('#splash').classList.add('go');
    try { const a = new Audio('intro.mp3'); a.volume = 0.6; a.play().catch(() => {}); } catch {}
  };
  if (document.visibilityState === 'visible') startIntro(); else document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') startIntro(); }, { once: true });
  setTimeout(startIntro, 3000);
  await initStore();
  checkEpisodeNotifications().catch(() => {});
  await refreshTmdb();
  if (document.readyState === 'loading') await new Promise(resolve => document.addEventListener('DOMContentLoaded', resolve, {once:true}));
  buildNav();
  go({ name: 'home' });
  const left = introOn ? Math.max(0, 2850 - (Date.now() - (introAt || Date.now()))) : 0;
  setTimeout(() => { const sp = $('#splash'); sp.classList.add('out'); setTimeout(() => sp.classList.add('gone'), 520); }, left);
})();


/* ================= синхронизация с ТВ ================= */
async function syncStateText() {
  const st = await window.lift.syncState();
  const when = st.last ? new Date(st.last).toLocaleString('ru', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : 'ещё не было';
  return st.group ? `Группа устройств подключена · последняя синхронизация: ${when}` : 'Устройства ещё не подключены: нажмите «Подключить новое устройство», найдите ТВ или телефон и введите код с его экрана.';
}
function wireTvSync() {
  const list = $('#tvList'), btn = $('#tvFind'); if (!btn) return;
  const msg = $('#syncMsg'), all = $('#syncAll');
  syncStateText().then((t) => { if (msg) msg.textContent = t; });
  all.onclick = async () => {
    all.disabled = true; msg.className = 'hint'; msg.textContent = 'Ищем устройства в сети…';
    const r = await window.lift.syncAll(); all.disabled = false;
    if (r.error === 'NO_GROUP') { msg.className = 'hint bad'; msg.textContent = 'Сначала подключите устройство: «Подключить новое устройство».'; return; }
    if (r.error === 'BUSY') { msg.textContent = 'Синхронизация уже идёт…'; return; }
    const ok = (r.peers || []).filter((p) => p.ok).map((p) => p.name);
    if (ok.length) { await initStore(); await refreshTmdb(); updateBadges(); msg.textContent = 'Готово: ' + ok.join(', ') + '. ' + await syncStateText(); syncToast('Синхронизация завершена'); }
    else { msg.className = 'hint bad'; msg.textContent = r.found ? 'Устройства найдены, но обменяться не удалось.' : 'Других устройств группы в сети нет. Включите Luma на ТВ или телефоне.'; }
  };
  const show = (html) => { list.style.display = ''; list.innerHTML = html; };
  const ERR = { BAD_CODE: 'Код не подошёл. Введите код с экрана устройства.', NETWORK: 'Не получилось связаться с устройством. Оно должно быть включено, а Luma открыта на экране «Синхронизация».', FORMAT: 'Код состоит из 4 цифр.', TIMEOUT: 'Устройство не ответило вовремя.', ERR: 'Не получилось синхронизировать.' };
  btn.onclick = async () => {
    btn.disabled = true; msg.textContent = ''; msg.className = 'hint'; show('<div class="spin"></div>');
    const tvs = await window.lift.syncScan(); btn.disabled = false;
    if (!tvs.length) { show('<p class="hint">Устройства не найдены. На телевизоре или телефоне откройте Luma → Настройки → Синхронизация. Затем снова нажмите «Подключить новое устройство».</p>'); return; }
    show(tvs.map((t, i) => `<div class="key-row sync-device"><b id="sync-device-${i}">${esc(t.name || 'Устройство')} <small class="hint">${esc(t.ip)}</small></b><input class="tvcode" data-i="${i}" inputmode="numeric" maxlength="4" placeholder="Код" aria-label="Код устройства" aria-describedby="sync-device-${i}"><button class="btn primary tvgo" data-i="${i}" aria-describedby="sync-device-${i}">Синхронизировать</button></div>`).join('') + '<p class="hint" id="tvMsg" role="status">Введите 4-значный код с экрана устройства.</p>');
    $$('.tvgo', list).forEach((b) => b.onclick = async () => {
      const t = tvs[+b.dataset.i], code = $(`.tvcode[data-i="${b.dataset.i}"]`, list).value;
      const m = $('#tvMsg'); m.className = 'hint'; m.textContent = 'Синхронизируем…'; b.disabled = true;
      const r = await window.lift.syncPush({ ip: t.ip, port: t.port, code }); b.disabled = false;
      if (r.ok) { await initStore(); await refreshTmdb(); updateBadges(); m.textContent = 'Данные объединены с устройством «' + (r.name || t.name || t.ip) + '».'; syncToast('Синхронизация завершена'); }
      else { m.className = 'hint bad'; m.textContent = ERR[r.error] || ERR.ERR; }
    });
  };
}
// ТВ нашёл этот компьютер и прислал данные: спрашиваем код с экрана ТВ
window.lift.onSyncRequest((d) => {
  $('#tvAsk')?.remove();
  const who = d?.from || 'Устройство';
  const previousFocus = document.activeElement;
  const dialog = document.createElement('dialog');
  dialog.id = 'tvAsk';
  dialog.className = 'settings-dialog';
  dialog.setAttribute('aria-labelledby', 'tvAskTitle');
  dialog.innerHTML = `<form><h2 id="tvAskTitle">Подключить устройство</h2>
    <p>«${esc(who)}» хочет синхронизироваться. Введите код с его экрана.</p>
    <label class="settings-field">Код устройства<input id="tvAskCode" inputmode="numeric" maxlength="4" autocomplete="off" autofocus></label>
    <p id="tvAskMsg" class="hint" role="status"></p><div class="row-btns"><button type="button" class="btn ghost" id="tvAskNo">Отклонить</button><button class="btn primary" type="submit" id="tvAskOk">Подтвердить</button></div></form>`;
  const form = $('form', dialog), input = $('#tvAskCode', dialog), confirm = $('#tvAskOk', dialog), status = $('#tvAskMsg', dialog);
  const dismiss = () => { if (dialog.isConnected) { dialog.remove(); previousFocus?.focus({ preventScroll: true }); } };
  const decline = () => { window.lift.syncCancel(); dismiss(); };
  $('#tvAskNo', dialog).onclick = decline;
  dialog.addEventListener('close', dismiss, { once: true });
  dialog.addEventListener('keydown', (event) => { if (event.key === 'Escape') event.stopPropagation(); });
  dialog.addEventListener('cancel', (event) => { event.preventDefault(); decline(); });
  form.onsubmit = async (event) => {
    event.preventDefault();
    if (confirm.disabled) return;
    confirm.disabled = true;
    const r = await window.lift.syncCode(input.value).catch(() => ({ error: 'NETWORK' }));
    if (r.ok) {
      dismiss(); await initStore(); await refreshTmdb(); updateBadges();
      syncToast('Синхронизация с ТВ завершена');
      if (currentRoute?.name === 'settings') renderSettings($('#view'));
    } else if (dialog.isConnected) {
      confirm.disabled = false;
      status.classList.add('bad');
      status.textContent = r.error === 'TOO_MANY' ? 'Слишком много попыток' : r.error === 'NETWORK' ? 'Не удалось связаться с устройством' : 'Код не подошёл';
      if (r.error === 'TOO_MANY') setTimeout(dismiss, 1500);
    }
  };
  document.body.append(dialog);
  dialog.showModal();
});
window.lift.onSyncRequestEnd(() => $('#tvAsk')?.close());
window.lift.onSyncApplied(async () => {
  const route = currentRoute;
  const stateForPage = {
    favs: () => state.favs,
    history: () => state.history,
    activity: () => [state.favs, state.history],
    notifications: () => [notifications, notificationSnapshot, state.trackedPremieres, state.favs, state.history, tvActiveReminders()],
    ...(route?.tab === 'saved' ? { lists: () => state.lists } : {})
  }[route?.name];
  const previous = stateForPage && JSON.stringify(stateForPage());
  await initStore(); await refreshTmdb(); updateBadges();
  if (currentRoute?.name === 'tv') { tvTick(true); tvGuideRefresh(); }
  else if (route === currentRoute && stateForPage && previous !== JSON.stringify(stateForPage())) {
    if (route.name === 'notifications') { if (!notificationsChecking) renderNotifications($('#view')); }
    else render(route);
  }
});

/* ================= синхронизация через Google Drive ================= */
function driveStateText(st) {
  if (!st.connected) return 'Не подключено.';
  const when = st.last ? new Date(st.last).toLocaleString('ru', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : 'ещё не было';
  return `Подключено · последняя синхронизация: ${when}`;
}
async function wireDriveSync() {
  const row = $('#driveRow'), msg = $('#driveMsg'); if (!row) return;
  const DRIVE_ERR = { NO_CREDS: 'Не настроены ключи Google в этой сборке.', NETWORK: 'Нет связи с Google — проверьте интернет.', DEVICE: 'Google не выдал код входа, попробуйте ещё раз.', NO_AUTH: 'Сессия истекла, войдите заново.', BUSY: 'Уже выполняется.' };
  const requestFailed = () => ({ error: 'NETWORK' });
  const plate = (st) => {
    const on = !!(st && st.connected), nm = on ? (st.name || 'Google-аккаунт') : 'Google-аккаунт';
    const av = `<span class="g-av ${on ? '' : 'off'}"><i>${esc(on ? nm.trim().charAt(0).toUpperCase() : 'G')}</i>${on && st.photo ? `<img src="${esc(st.photo)}" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}</span>`;
    return `<div class="g-plate">${av}<div class="g-nm"><b>${esc(nm)}</b>${on && st.email ? `<small>${esc(st.email)}</small>` : ''}</div><span class="status ${on ? 'ok' : ''}">${on ? 'Подключено' : 'Не подключено'}</span></div>`;
  };
  const renderDisconnected = () => {
    if (!row.isConnected) return;
    row.innerHTML = plate(null) + '<div class="g-acts"><button class="btn primary" id="driveConnect">Войти через Google</button></div>';
    msg.className = 'hint'; msg.textContent = 'Вход откроется в браузере. Потом он сам передастся ТВ и телефону, когда они окажутся с этим компьютером в одной сети.';
    const connect = $('#driveConnect', row);
    connect.onclick = async () => {
      connect.disabled = true; msg.textContent = 'Открываем браузер…';
      const r = await window.lift.driveConnect().catch(requestFailed);
      if (!connect.isConnected) return;
      if (r.error) { msg.className = 'hint bad'; msg.textContent = DRIVE_ERR[r.error] || 'Не получилось начать вход.'; connect.disabled = false; return; }
      row.innerHTML = plate(null) + '<div class="g-acts"><button class="btn ghost" id="driveOpenAgain">Открыть браузер ещё раз</button><button class="btn ghost" id="driveCancel">Отменить</button></div>';
      msg.className = 'hint'; msg.textContent = 'В браузере открылась страница входа Google: выберите аккаунт и нажмите «Разрешить». Приложение получит доступ только к своим файлам на Диске.';
      $('#driveOpenAgain', row).onclick = () => { window.lift.openExternal(r.url).catch(() => toast('Не удалось открыть браузер')); };
      $('#driveCancel', row).onclick = async () => { await window.lift.driveConnectCancel().catch(requestFailed); renderDisconnected(); };
    };
  };
  const renderConnected = (st) => {
    if (!row.isConnected) return;
    row.innerHTML = plate(st) + '<div class="g-acts"><button class="btn primary" id="driveSyncNow">Синхронизировать сейчас</button><button class="btn ghost" id="driveOffer">Передать вход на ТВ</button><button class="btn ghost" id="driveOff">Отключить</button><button class="btn ghost" id="driveWipe">Удалить данные с Диска</button></div>';
    msg.className = 'hint'; msg.textContent = driveStateText(st) + '. Данные хранятся в вашем Google Диске.';
    const sync = $('#driveSyncNow', row);
    sync.onclick = async () => {
      sync.disabled = true; msg.className = 'hint'; msg.textContent = 'Синхронизируем…';
      const r = await window.lift.driveSync().catch(requestFailed);
      if (!sync.isConnected) return;
      sync.disabled = false;
      if (r.error) { msg.className = 'hint bad'; msg.textContent = DRIVE_ERR[r.error] || 'Не получилось синхронизировать.'; return; }
      await initStore(); await refreshTmdb(); updateBadges();
      const s2 = await window.lift.driveState().catch(() => st);
      if (sync.isConnected) { renderConnected(s2); syncToast('Синхронизация завершена'); }
    };
    $('#driveOffer', row).onclick = async () => {
      msg.className = 'hint'; msg.textContent = 'Ищем ТВ и телефоны в сети…';
      const r = await window.lift.driveOffer().catch(requestFailed);
      if (!msg.isConnected) return;
      if (r.error) { msg.className = 'hint bad'; msg.textContent = 'Не удалось отправить приглашение.'; return; }
      const ok = (r.peers || []).filter((p) => p.ok).map((p) => p.name);
      msg.textContent = ok.length ? 'Предложили вход: ' + ok.join(', ') + '. Подтвердите на экране ТВ.' : (r.peers && r.peers.length ? 'Устройства найдены, но вход принять не смогли (возможно, уже вошли).' : 'ТВ в этой сети не найден. Включите Luma на ТВ.');
    };
    $('#driveOff', row).onclick = async () => {
      const r = await window.lift.driveDisconnect().catch(requestFailed);
      if (r.error) { msg.className = 'hint bad'; msg.textContent = 'Не удалось отключить аккаунт.'; return; }
      renderDisconnected();
    };
    let armed = false;
    const wipe = $('#driveWipe', row);
    wipe.onclick = async () => {
      if (!armed) { armed = true; wipe.textContent = 'Нажмите ещё раз: удалить с Диска и отключить'; return; }
      wipe.disabled = true;
      msg.className = 'hint'; msg.textContent = 'Удаляем файл с Диска…';
      const r = await window.lift.driveDeleteRemote().catch(requestFailed);
      if (!wipe.isConnected) return;
      if (r.error) { armed = false; wipe.disabled = false; wipe.textContent = 'Удалить данные с Диска'; msg.className = 'hint bad'; msg.textContent = DRIVE_ERR[r.error] || 'Не получилось удалить файл с Диска.'; return; }
      toast('Файл удалён с Google Диска, вход отключён'); renderDisconnected();
    };
  };
  const st = await window.lift.driveState().catch(() => null);
  if (!st) { if (msg.isConnected) msg.textContent = 'Не удалось получить статус Google Диска.'; return; }
  if (st.connected) renderConnected(st); else renderDisconnected();
}
window.lift.onDriveConnected(async (d) => {
  if (currentRoute?.name !== 'settings') return;
  if (d.error) { const msg = $('#driveMsg'); if (msg) { msg.className = 'hint bad'; msg.textContent = 'Вход не удался, попробуйте ещё раз.'; } return;}
  await initStore(); await refreshTmdb(); updateBadges();
  toast('Google-аккаунт подключён'); renderSettings($('#view')); setTimeout(() => { try { window.lift.driveOffer(); } catch {} }, 2500);
});

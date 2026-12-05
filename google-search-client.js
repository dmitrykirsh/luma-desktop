'use strict';

// Set the deployed Luma endpoint here for a public build.
const DEPLOYED_ENDPOINT = '';
const ENDPOINT_PATH = '/v1/film-recommendations';
const ERRORS = new Set(['NOT_CONFIGURED', 'BAD_QUERY', 'RATE', 'NETWORK', 'NO_OVERVIEW', 'NO_FILMS', 'GOOGLE_UNAVAILABLE', 'GOOGLE_UNREADABLE']);
const string = (value, limit) => typeof value === 'string' ? value.trim().slice(0, limit) : '';

function endpointFor(endpoint, allowLocal) {
  try {
    const url = new URL(endpoint);
    const local = allowLocal && url.protocol === 'http:' && url.hostname === '127.0.0.1';
    if (url.protocol !== 'https:' && !local) return null;
    if (url.pathname !== ENDPOINT_PATH || url.username || url.password || url.search || url.hash) return null;
    return url.href;
  } catch { return null; }
}

async function searchGoogleOverview(rawQuery, {
  endpoint = process.env.LUMA_GOOGLE_SEARCH_ENDPOINT || DEPLOYED_ENDPOINT,
  allowLocal = false,
  fetch: request = globalThis.fetch,
  publicSearch
} = {}) {
  const query = typeof rawQuery === 'string' ? rawQuery.trim() : '';
  if (query.length < 2 || query.length > 500) return { error: 'BAD_QUERY' };
  if (!endpoint && publicSearch) return publicSearch(query);
  const url = endpointFor(endpoint, allowLocal);
  if (!url) return { error: 'NOT_CONFIGURED' };
  try {
    const response = await request(url, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ query }), redirect: 'error', credentials: 'omit',
      signal: AbortSignal.timeout(26000)
    });
    const data = await response.json().catch(() => null);
    if (ERRORS.has(data?.error)) return { error: data.error };
    if (response.status === 429) return { error: 'RATE' };
    if (!response.ok || data?.provider !== 'Google Search' || !Array.isArray(data.films)) return { error: 'NETWORK' };
    const films = [];
    for (const raw of data.films.slice(0, 12)) {
      const film = {
        title: string(raw?.title, 160), original: string(raw?.original, 160),
        year: raw?.year, description: string(raw?.description, 650)
      };
      if (!film.title || !film.description || !Number.isInteger(film.year) || film.year < 1888 || film.year > 2100) continue;
      films.push(film);
    }
    if (!films.length) return { error: 'NO_FILMS' };
    return { provider: 'Google Search', answer: string(data.answer, 9000), films };
  } catch {
    return { error: 'NETWORK' };
  }
}

module.exports = { searchGoogleOverview };

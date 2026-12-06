'use strict';

const path = require('node:path');
const { BrowserWindow, session } = require('electron');

const GOOGLE_ORIGIN = 'https://www.google.com';
const OVERVIEW_TIMEOUT = 18000;
let publicSession;
let current;

function getPublicSession() {
  if (!publicSession) {
    publicSession = session.fromPartition('luma-google-public', { cache: false });
    publicSession.setPermissionCheckHandler(() => false);
    publicSession.setPermissionRequestHandler((_page, _permission, reply) => reply(false));
    publicSession.on('will-download', event => event.preventDefault());
  }
  return publicSession;
}

function isSearchPage(value) {
  try {
    const url = new URL(value);
    return url.origin === GOOGLE_ORIGIN && url.pathname === '/search';
  } catch {
    return false;
  }
}

async function searchPublicGoogleOverview(query, hostWindow) {
  if (!hostWindow || hostWindow.isDestroyed()) return { error: 'NETWORK' };
  current?.abort();
  const controller = new AbortController();
  current = controller;
  const { signal } = controller;
  let visitor;
  let page;
  let timer;
  try {
    const { parseOverview } = await import('./cloudflare-worker/google-overview-parser.mjs');
    if (signal.aborted || hostWindow.isDestroyed()) return { error: 'NETWORK' };
    // Offscreen rendering gives the page a desktop viewport without showing a window.
    visitor = new BrowserWindow({ show: false, width: 1280, height: 960, webPreferences: {
      session: getPublicSession(), sandbox: true, contextIsolation: true,
      nodeIntegration: false, backgroundThrottling: false, offscreen: true,
      preload: path.join(__dirname, 'google-public-overview-page.js')
    } });
    page = visitor.webContents;
    page.setWindowOpenHandler(() => ({ action: 'deny' }));

    let sawHeading = false;
    let sawText = false;
      let searchBlocks = [];
    return await new Promise(resolve => {
      signal.addEventListener('abort', () => resolve({ error: 'NETWORK' }), { once: true });
      timer = setTimeout(() => {
        // If Google did not provide an overview, offer verified catalogue matches
        // extracted from its ordinary result titles, labelled as search results.
        const fallback = parseOverview({ text_blocks: searchBlocks.map(answer => ({answer})) });
        if (!sawHeading && fallback.candidates?.length) resolve({ provider: 'Google Search', source: 'results', ...fallback });
        else resolve({ error: sawText ? 'NO_FILMS' : sawHeading ? 'GOOGLE_UNREADABLE' : 'NO_OVERVIEW' });
      }, OVERVIEW_TIMEOUT);
      const allowGoogleSearch = (event, navigation, _inPage, mainFrame) => {
        if ((event.isMainFrame ?? mainFrame) === false || isSearchPage(event.url || navigation)) return;
        event.preventDefault();
        resolve({ error: 'GOOGLE_UNAVAILABLE' });
      };
      page.on('will-navigate', allowGoogleSearch);
      page.on('will-redirect', allowGoogleSearch);
      page.on('did-navigate', (_event, _url, status) => {
        if (status === 403 || status === 429) resolve({ error: 'GOOGLE_UNAVAILABLE' });
      });
      page.on('preload-error', () => resolve({ error: 'NETWORK' }));
      page.on('render-process-gone', () => resolve({ error: 'NETWORK' }));
      page.on('destroyed', () => resolve({ error: 'NETWORK' }));
      page.on('ipc-message', (event, channel, snapshot) => {
        const frame = event.senderFrame;
        if (channel !== 'google-overview:page' || frame?.parent || !isSearchPage(frame?.url)) return;
        if (snapshot?.blocked) {
          resolve({ error: 'GOOGLE_UNAVAILABLE' });
          return;
        }
        sawHeading ||= snapshot?.present === true;
        if (Array.isArray(snapshot?.search_blocks)) searchBlocks = snapshot.search_blocks.filter(x => typeof x === 'string').slice(0, 12);
        if (!snapshot?.text_blocks?.length) return;
        sawText = true;
        const overview = parseOverview(snapshot);
        if (overview.films.length || overview.candidates?.length) resolve({ provider: 'Google Search', ...overview });
      });

      const url = new URL('/search', GOOGLE_ORIGIN);
      const plural = /(?:похож|подборк|список|посовет|порекоменду|фильмы|сериалы|аниме похож)/iu.test(query);
      const hint = plural ? ' Названия и годы выхода списком.' : ' Название и год выхода.';
      url.search = new URLSearchParams({ q: query.length + hint.length <= 500 ? query + hint : query, hl: 'ru', gl: 'ru' });
      page.loadURL(url.href).catch(error => {
        // Google can restart its own navigation before the first document finishes loading.
        if (error.code !== 'ERR_ABORTED' && error.errno !== -3) resolve({ error: 'NETWORK' });
      });
    });
  } catch {
    return { error: 'NETWORK' };
  } finally {
    clearTimeout(timer);
    if (visitor && !visitor.isDestroyed()) visitor.destroy();
    if (current === controller) current = null;
  }
}

module.exports = { searchPublicGoogleOverview };

'use strict';
const { createHash } = require('node:crypto');
const { verifyApk, targets, limit } = require('./devices-apk');
const { requireThat } = require('./devices-adb');

const repos = { pc: 'luma-desktop', phone: 'luma-mobile', tv: 'luma-tv', launcher: 'luma-launcher' };
const links = Object.fromEntries(Object.entries(repos).map(([app, repo]) =>
  [app, 'https://github.com/dmitrykirsh/' + repo + '/releases/latest']));
links.tools = 'https://developer.android.com/tools/releases/platform-tools';
const hosts = new Set(['github.com', 'release-assets.githubusercontent.com', 'objects.githubusercontent.com']);
const digest = data => createHash('sha256').update(data).digest('hex');
const validate = ok => requireThat(ok, 'RELEASE', 'Не удалось проверить данные выпуска GitHub. Автоматическая установка остановлена.');

// Electron 33 net.fetch rejects manual redirects. Expose one hop at a time
// so the caller can validate every GitHub release host before opening it.
function electronFetch(net) {
  return (url, { signal, headers }) => new Promise((resolve, reject) => {
    signal.throwIfAborted();
    const req = net.request({ url, method: 'GET', redirect: 'manual', credentials: 'omit', useSessionCookies: false });
    const abort = () => { req.abort(); reject(new Error('Timeout')); };
    signal.addEventListener('abort', abort, { once: true });
    req.once('close', () => signal.removeEventListener('abort', abort));
    req.once('error', reject);
    req.once('redirect', (status, _method, location) => {
      try { resolve(new Response(null, { status, headers: { location } })); }
      catch (err) { reject(err); }
      // Do not call followRedirect here.
    });
    req.once('response', stream => {
      try {
        const size = stream.headers['content-length']?.[0];
        resolve(new Response(stream, { status: stream.statusCode, headers: size ? { 'content-length': size } : {} }));
      } catch (e) { req.abort(); reject(e); }
    });
    for (const [k,v] of Object.entries(headers)) req.setHeader(k, v);
    req.end();
  });
}

async function download(fetch, url, size, isAsset) {
  const signal = AbortSignal.timeout(isAsset ? 75000 : 10000);
  try {
    for (let hop = 0; hop < 4; hop++) {
      const res = await fetch(url, {
        signal, redirect: 'manual', credentials: 'omit', cache: 'no-store',
        headers: { Accept: isAsset ? 'application/octet-stream' : 'application/vnd.github+json' }
      });
      if ([301, 302, 303, 307, 308].includes(res.status)) {
        await res.body?.cancel();
        const to = new URL(res.headers.get('location') || '', url);
        validate(isAsset && to.protocol === 'https:' && hosts.has(to.hostname) && !to.port && !to.username && !to.password);
        url = to.href;
        continue;
      }
      if (!res.ok || +res.headers.get('content-length') > size) {
        await res.body?.cancel();
        throw new Error('HTTP');
      }
      const chunks = [];
      let actual = 0;
      const reader = res.body.getReader();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        actual += value.byteLength;
        if (actual > size) { await reader.cancel(); validate(false); }
        chunks.push(value);
      }
      return Buffer.concat(chunks);
    }
    validate(false);
  } catch (e) {
    if (e.code === 'RELEASE') throw e;
    requireThat(false, 'GITHUB', 'GitHub не отвечает или временно ограничил загрузку. Попробуйте позже или откройте релиз вручную.');
  }
}

function parseRelease(app, release) {
  const repo = 'dmitrykirsh/' + repos[app];
  const version = /^v(\d{1,5}\.\d{1,5}\.\d{1,5})$/.exec(release?.tag_name)?.[1];
  validate(version && release.draft === false && release.prerelease === false &&
    release.html_url === 'https://github.com/' + repo + '/releases/tag/v' + version);
  if (!targets[app]) return { version };
  const expected = targets[app].prefix + '-' + version + '.apk';
  const assets = release.assets?.filter(a => a.name === expected && a.state === 'uploaded');
  validate(assets?.length === 1);
  const a = assets[0];
  const url = 'https://github.com/' + repo + '/releases/download/v' + version + '/' + expected;
  validate(a.browser_download_url === url && Number.isSafeInteger(a.size) && a.size > 0 && a.size <= limit);
  validate(typeof a.digest === 'string' && /^sha256:[a-f0-9]{64}$/.test(a.digest));
  return { app, url, version, size: a.size, sha256: a.digest.slice(7) };
}

function releases(fetch) {
  const cache = new Map();
  async function latest(app) {
    const cached = cache.get(app);
    if (cached?.expires > Date.now()) return cached.promise;
    const url = 'https://api.github.com/repos/dmitrykirsh/' + repos[app] + '/releases/latest';
    const promise = download(fetch, url, 512 * 1024, false).then(data => parseRelease(app, JSON.parse(data)));
    cache.set(app, { expires: Date.now() + 90000, promise });
    try { return await promise; }
    catch (e) { cache.delete(app); throw e; }
  }
  return {
    async list() {
      const versions = {};
      await Promise.allSettled(Object.keys(repos).map(async app => { versions[app] = (await latest(app)).version; }));
      return { versions, ...(Object.keys(versions).length < 4 && { hint: 'Не все выпуски доступны через GitHub. Проверьте сеть или откройте ссылки вручную.' }) };
    },
    async apk(app) {
      const meta = await latest(app);
      const data = await download(fetch, meta.url, meta.size, true);
      validate(data.length === meta.size && digest(data) === meta.sha256);
      const actual = verifyApk(data, app);
      validate(actual.version === meta.version);
      return { ...meta, ...actual, data };
    }
  };
}
module.exports = { links, releases, parseRelease, digest, electronFetch };

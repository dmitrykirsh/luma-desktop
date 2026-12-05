'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const initAnimeonAuth = require('../animeon-auth');

test('AnimeOn playback bounds host failures and remembers the responding origin', async t => {
  const handlers = new Map();
  const store = { animeonTokenEnc: Buffer.from('fixture').toString('base64'), animeonFingerprint: 'a'.repeat(64), animeonFingerprintRegistered: true };
  const timeouts = [];
  const attemptedHosts = [];
  t.mock.method(AbortSignal, 'timeout', ms => {
    timeouts.push(ms);
    return new AbortController().signal;
  });
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    const { hostname, pathname } = new URL(url);
    assert.equal(init.headers.Authorization, 'Bearer fixture');
    if (pathname === '/api/auth/me') return new Response(JSON.stringify({ username: 'fixture' }));
    assert.equal(pathname, '/api/playback/resolve');
    attemptedHosts.push(hostname);
    const { episode, translation } = JSON.parse(init.body);
    assert.equal(translation, 'AniDUB');
    if (episode === 3 && hostname.endsWith('.cloud')) throw new DOMException('First origin timed out', 'TimeoutError');
    if (episode === 5 && hostname.endsWith('.co')) return new Response('<html>Gateway</html>');
    return new Response(JSON.stringify({ source: 'vod', is_master: true, url: 'https://stream.example.test/watch.m3u8' }));
  });
  initAnimeonAuth({
    ipcMain: { handle: (name, handler) => handlers.set(name, handler) },
    safeStorage: { isEncryptionAvailable: () => true, decryptString: value => value.toString() },
    getStore: () => store, saveStore: () => {}, getWindow: () => null
  });

  const request = { animeId: 'test', episode: 3, translation: 'AniDUB' };
  assert.equal((await handlers.get('animeon:resolve')(null, request)).source, 'vod');
  assert.equal((await handlers.get('animeon:resolve')(null, { ...request, episode: 4 })).source, 'vod');
  assert.equal((await handlers.get('animeon:resolve')(null, { ...request, episode: 5 })).source, 'vod');
  assert.equal((await handlers.get('animeon:resolve')(null, { ...request, episode: 6 })).source, 'vod');
  assert.deepEqual(attemptedHosts, ['api.animeon.cloud', 'api.animeon.co', 'api.animeon.co', 'api.animeon.co', 'api.animeon.cloud', 'api.animeon.cloud']);
  assert.deepEqual(timeouts, [3000, 3000, 3000, 3000, 3000, 3000]);

  assert.equal((await handlers.get('animeon:auth-status')()).connected, true);
  assert.deepEqual(timeouts, [3000, 3000, 3000, 3000, 3000, 3000, 15000]);
});

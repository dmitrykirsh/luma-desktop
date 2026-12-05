'use strict';

const assert = require('node:assert/strict');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { test } = require('node:test');
const initTv = require('../tv');

test('First Channel keeps its TV identity and two playable sources across built-in lists', async t => {
  const profile = mkdtempSync(join(tmpdir(), 'luma-tv-first-channel-test-'));
  t.after(() => rmSync(profile, { recursive: true, force: true }));

  const stableUrl = 'https://example.invalid/channel.mpd';
  const mainUrl = 'https://example.invalid/channel.php';
  const otherUrl = 'https://example.invalid/other.m3u8';
  const officialId = 'c58f502c7bb34a8fcdd976b221fca292';
  const unrelatedId = 'a'.repeat(32);
  let officialListing = true;
  const playlist = (url, includeOther = false) => '#EXTM3U\n' +
    '#EXTINF:-1 tvg-id="pervy" group-title="Общие",Первый канал HD\n' + url + '\n' +
    (includeOther ? '#EXTINF:-1 tvg-id="other",Другой канал\n' + otherUrl + '\n' : '');
  const live = id => ({ id, title: 'Прямой эфир Первый канал', is_livestream: true, is_on_air: true });
  const net = {
    async fetch(url) {
      if (url.includes('/api/video/topic/1/')) {
        return Response.json({ results: [live(unrelatedId), ...(officialListing ? [live(officialId)] : [])] });
      }
      if (url.endsWith('/IPTVstable.m3u8')) return new Response(playlist(stableUrl, true));
      if (url.endsWith('/IPTVru.m3u')) return new Response(playlist(mainUrl));
      assert.equal(url, 'https://example.invalid/custom.m3u');
      return new Response(playlist(mainUrl));
    }
  };
  const store = { tvCustom: [{ id: 'custom', name: 'Мой список', url: 'https://example.invalid/custom.m3u' }] };
  const handlers = new Map();
  initTv({
    ipcMain: { handle: (name, handler) => handlers.set(name, handler) },
    app: { getPath: () => profile },
    net,
    getStore: () => store
  });

  const channels = async scope => {
    const result = await handlers.get('tv:channels')({}, scope, false);
    assert.deepEqual(result.errors, []);
    return result.channels;
  };
  const stable = await channels('stable');
  const first = stable.find(channel => channel.id === 'pervy');
  assert.equal(first.tvg, 'pervy');
  assert.equal(first.name, 'Первый канал');
  assert.equal(first.group, 'Общие');
  assert.equal(first.sources.length, 2);
  assert.match(first.sources[0].url, /^https:\/\/.+\.m3u8$/);
  assert.deepEqual(first.sources[1], { kind: 'rutube', id: officialId });
  assert.deepEqual(stable.find(channel => channel.id === 'other').sources.map(source => source.url), [otherUrl]);

  const all = await channels('all');
  assert.deepEqual(all.find(channel => channel.id === 'pervy'), first);

  const rutube = await channels('rutube');
  assert.equal(rutube.filter(channel => channel.id === 'pervy').length, 1);
  assert.deepEqual(rutube.find(channel => channel.id === 'pervy').sources, [first.sources[1], first.sources[0]]);
  assert.deepEqual(rutube.find(channel => channel.id === 'rt:' + unrelatedId).sources, [{ kind: 'rutube', id: unrelatedId }]);

  officialListing = false;
  const partial = await handlers.get('tv:channels')({}, 'rutube', true);
  assert.deepEqual(partial.errors, []);
  assert.equal(partial.channels.filter(channel => channel.id === 'pervy').length, 1);
  assert.deepEqual(partial.channels.find(channel => channel.id === 'pervy').sources, [first.sources[1], first.sources[0]]);

  const custom = await channels('mine');
  assert.deepEqual(custom.find(channel => channel.id === 'ccustom:pervy').sources.map(source => source.url), [mainUrl]);
});

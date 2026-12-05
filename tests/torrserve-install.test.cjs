'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { test } = require('node:test');
const initTorrents = require('../torrents');

test('a concurrent install is shared, and only a complete transfer replaces TorrServe', async t => {
  const profile = fs.mkdtempSync(join(tmpdir(), 'luma-torrserve-install-'));
  t.after(() => fs.rmSync(profile, { recursive:true, force:true }));
  const directory = join(profile, 'torrserver');
  fs.mkdirSync(directory);
  const target = join(directory, 'TorrServer.exe');
  fs.writeFileSync(target, 'existing');

  let resolveTransfer;
  let requests = 0;
  const handlers = new Map();
  t.mock.method(http, 'createServer', () => ({ on() {}, listen() {} }));
  initTorrents({
    ipcMain: { handle:(name, handler) => handlers.set(name, handler) },
    app: { getPath:() => profile, on() {} },
    net: { fetch:() => { requests++; return new Promise(resolve => { resolveTransfer = resolve; }); } }
  });
  const install = handlers.get('torr:install');
  const first = install();
  assert.equal(install(), first);
  resolveTransfer(new Response('partial', { headers:{ 'Content-Length':'100' } }));
  assert.deepEqual(await first, { ok:false, error:'incomplete' });
  assert.deepEqual(fs.readdirSync(directory), ['TorrServer.exe']);
  assert.equal(fs.readFileSync(target, 'utf8'), 'existing');

  const retry = install();
  resolveTransfer(new Response('complete', { headers:{ 'Content-Length':'8' } }));
  assert.deepEqual(await retry, { ok:true });
  assert.equal(requests, 2);
  assert.equal(fs.readFileSync(target, 'utf8'), 'complete');
  assert.deepEqual(fs.readdirSync(directory), ['TorrServer.exe']);
});

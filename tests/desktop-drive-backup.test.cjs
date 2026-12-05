'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const { EventEmitter } = require('node:events');
const { createRequire } = require('node:module');

const json = (data, status = 200) => new Response(JSON.stringify(data), { status });
function loadDesktopModule(name, deps, globals = {}) {
  const filename = path.resolve(__dirname, '..', name);
  const module = { exports: {} };
  const load = createRequire(filename);
  vm.runInNewContext(fs.readFileSync(filename, 'utf8'), {
    __dirname: path.dirname(filename), module, Buffer, AbortSignal,
    require: id => Object.hasOwn(deps, id) ? deps[id] : load(id), ...globals
  }, { filename });
  return module.exports;
}
test('deleting desktop history dominates an already synced future-dated position only for the same title', () => {
  const now = Date.now(), id = 'tmdb:42', progress = 'rutube~video~tmdb:42';
  const state = { history:[{id,ts:now-100}],progress:{[progress]:{ts:now+5000,t:90},'tmdb:420':{ts:now+9000,t:30}} };
  const renderer = fs.readFileSync(path.resolve(__dirname,'../renderer/app.js'),'utf8');
  const start = renderer.indexOf('function markRemoved('), end = renderer.indexOf('const animeLegacyAliases',start);
  const context = vm.createContext({state,Date,persist(){}});
  vm.runInContext(renderer.slice(start,end) + '\nremoveLibraryEntry("history","h","tmdb:42");',context);
  assert.equal(state.gone['h:tmdb:42'],now+5001);
  const initBackup = loadDesktopModule('backup.js',{electron:{dialog:{}}});
  const backup = initBackup({ipcMain:{handle(){}},getStore:()=>state,saveStore(){},secrets:{}});
  backup.applyObj({app:'Luma',data:{history:[{id,ts:now-100}],progress:{[progress]:{ts:now+5000,t:90}}}});
  assert.equal(state.history.length,0);
});
function fixture(t, fetch, fileId = 'old') {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'luma-desktop-drive-fixture-'));
  t.after(() => {
    for (const file of fs.readdirSync(dir)) fs.unlinkSync(path.join(dir, file));
    fs.rmdirSync(dir);
  });
  const stateFile = path.join(dir, 'drive-sync.json');
  fs.writeFileSync(stateFile, JSON.stringify({ refreshEnc: 'p:fixture', name: 'Fixture', fileId }));
  const ipc = {};
  const store = { favs: [{ id: 'local' }] };
  const app = { getPath: () => dir, getVersion: () => 'fixture', whenReady: () => new Promise(() => {}) };
  const ipcMain = { handle: (name, handler) => { ipc[name] = handler; } };
  let reloads = 0;
  const dialog = {};
  const backup = loadDesktopModule('backup.js', { electron: { dialog } })({ ipcMain, app, secrets: {}, getStore: () => store, saveStore: () => {}, getWindow: () => null });
  const drive = loadDesktopModule('drive-sync.js', { fs: { ...fs, existsSync: () => false } }, {
    URLSearchParams, fetch: (url, options) => String(url).startsWith('https://oauth2.googleapis.com/token') ? json({ access_token: 'fixture' }) : fetch(url, options)
  })({ ipcMain, app, backup, reload: () => { reloads++; } });
  return { drive, backup, ipc, store, dialog, dir, reloads: () => reloads };
}

test('a transient Drive download or malformed backup never overwrites the remote file', async t => {
  let reply = json({}, 503);
  const writes = [];
  const f = fixture(t, (url, options) => {
    if (options.method) { writes.push(options.method); return json({}); }
    assert.match(url, /\/old\?alt=media$/);
    return reply;
  });
  assert.ok((await f.drive.syncNow()).error);
  reply = json({ app: 'Luma', data: { favs: { invalid: true } } });
  assert.ok((await f.drive.syncNow()).error);
  assert.deepEqual(writes, []);
  assert.deepEqual(f.store.favs.map(item => item.id), ['local']);
  assert.equal(f.reloads(), 0);
});

test('after a missing cached file, Drive merges the replacement before updating it', async t => {
  const sent = [];
  const f = fixture(t, (url, options) => {
    if (url.endsWith('/old?alt=media')) return json({}, 404);
    if (url.endsWith('/new?alt=media')) return json({ app: 'Lift', data: { favs: [{ id: 'remote' }] } });
    if (url.endsWith('/new?uploadType=media')) {
      assert.equal(options.method, 'PATCH');
      sent.push(JSON.parse(options.body));
      return json({});
    }
    assert.match(url, /\/files\?q=/);
    return json({ files: [{ id: 'new' }] });
  });
  assert.equal((await f.drive.syncNow()).ok, true);
  assert.deepEqual(sent[0].data.favs.map(item => item.id), ['local', 'remote']);
  assert.equal(f.reloads(), 1);
});

test('disconnect during a pull prevents applying the old account data or starting an upload', async t => {
  let finishPull;
  let startPull;
  const started = new Promise(resolve => { startPull = resolve; });
  const f = fixture(t, (url, options) => {
    assert.equal(options.method, undefined);
    assert.match(url, /\/old\?alt=media$/);
    return new Promise(resolve => { finishPull = resolve; startPull(); });
  });
  const operation = f.drive.syncNow();
  await started;
  assert.equal((await f.ipc['drive:disconnect']()).ok, true);
  finishPull(json({ app: 'Luma', data: { favs: [{ id: 'previous-account' }] } }));
  assert.equal((await operation).error, 'NO_AUTH');
  assert.deepEqual(f.store.favs.map(item => item.id), ['local']);
  assert.equal(f.ipc['drive:state']().connected, false);
});

test('a malformed import clears the previous selection without altering the library', async t => {
  const f = fixture(t, () => { throw Error('unexpected network'); });
  const valid = path.join(f.dir, 'valid.luma');
  const malformed = path.join(f.dir, 'malformed.luma');
  fs.writeFileSync(valid, JSON.stringify({ app: 'Lift', data: { favs: [{ id: 'imported' }] } }));
  fs.writeFileSync(malformed, JSON.stringify({ app: 'Luma', data: { done: { invalid: false } } }));
  f.dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [valid] });
  assert.equal((await f.ipc['backup:pick']()).ok, true);
  f.dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [malformed] });
  assert.equal((await f.ipc['backup:pick']()).error, 'FORMAT');
  assert.equal(f.ipc['backup:apply']().error, 'NOTHING');
  assert.deepEqual(f.store.favs.map(item => item.id), ['local']);
});

test('a password-protected backup rejects an incorrect password and restores after unlock', async t => {
  const f = fixture(t, () => { throw Error('unexpected network'); });
  const filename = path.join(f.dir, 'encrypted.luma');
  const payload = { app: 'Luma', data: { favs: [{ id: 'recovered' }], lists: [{ url: 'fixture:list' }] } };
  const sealed = f.backup.seal(JSON.stringify(payload), 'fixture-password');
  assert.equal(sealed.encrypted, true);
  assert.equal(sealed.data, undefined);
  fs.writeFileSync(filename, JSON.stringify(sealed));
  f.dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [filename] });
  assert.equal((await f.ipc['backup:pick']()).encrypted, true);
  assert.equal(f.ipc['backup:unlock']({}, 'incorrect').error, 'BAD_PASSWORD');
  assert.equal(f.ipc['backup:apply']().error, 'NOTHING');
  assert.equal(f.ipc['backup:unlock']({}, 'fixture-password').summary.lists, 1);
  assert.equal(f.ipc['backup:apply']().ok, true);
  assert.equal(f.store.favs.map(item => item.id).join(','), 'local,recovered');
});

test('LAN retries busy ports without accumulating listeners and retains the active pairing', async () => {
  let handleRequest;
  const ipc = {}, messages = [], ports = [];
  const listener = new EventEmitter();
  listener.listen = port => {
    ports.push(port);
    assert.equal(listener.listenerCount('listening'), 1);
    assert.equal(listener.listenerCount('error'), 1);
    if (ports.length <= 16) listener.emit('error', Object.assign(new Error('busy'), { code: 'EADDRINUSE' }));
    else listener.emit('listening');
  };
  const udp = new EventEmitter();
  udp.bind = () => {};
  let announcedPort;
  udp.send = payload => { announcedPort = JSON.parse(payload).port; };
  const init = loadDesktopModule('sync.js', {
    dgram: { createSocket: () => udp },
    http: { createServer: handler => { handleRequest = handler; return listener; } }
  }, { setTimeout: (fn, delay) => delay === 6000 ? undefined : setTimeout(fn, delay), clearTimeout, setInterval: () => undefined });
  init({
    ipcMain: { handle: (name, fn) => { ipc[name] = fn; } },
    app: { whenReady: () => Promise.resolve(), on() {} },
    getWindow: () => ({ isDestroyed: () => false, webContents: { send: (...args) => messages.push(args) } }),
    getStore: () => ({}), saveStore() {}
  });
  await Promise.resolve();
  assert.equal(ports.length, 17);
  assert.equal(listener.listenerCount('listening'), 0);
  assert.equal(listener.listenerCount('error'), 0);
  udp.emit('message', Buffer.from('LUMA-DISCOVER 1'), { port: 1, address: '127.0.0.1' });
  assert.equal(announcedPort, ports.at(-1));
  const sendRequest = data => {
    const req = new EventEmitter();
    req.method = 'POST'; req.url = '/sync/exchange';
    const res = new EventEmitter();
    res.writeHead = status => { res.status = status; };
    res.end = body => { res.body = JSON.parse(body); res.writableEnded = true; };
    handleRequest(req, res);
    req.emit('data', Buffer.from(JSON.stringify(data)));
    req.emit('end');
    return res;
  };
  assert.equal(sendRequest(null).status, 400);
  const first = sendRequest({ name: 'Fixture A', sealed: { encrypted: true } });
  const second = sendRequest({ name: 'Fixture B', sealed: { encrypted: true } });
  assert.equal(first.writableEnded, undefined);
  assert.equal(second.body.error, 'BUSY');
  assert.deepEqual(messages.map(([kind]) => kind), ['sync:request']);
  first.emit('close');
  assert.deepEqual(messages.map(([kind]) => kind), ['sync:request', 'sync:request-end']);
  assert.equal(ipc['sync:code']({}, '0000').error, 'NONE');
  const third = sendRequest({ name: 'Fixture C', sealed: { encrypted: true } });
  assert.equal(ipc['sync:cancel']().ok, true);
  assert.equal(third.body.error, 'DECLINED');
});

'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { createHub, trusted } = require('../devices');
const { Adb, address, decode, listTransports, mdnsServices } = require('../devices-adb');
const { verifyApk } = require('../devices-apk');
const { links, parseRelease, releases, digest } = require('../devices-releases');

const candidate = {
  id: 'my-tv', serial: '192.168.10.2:5555', host: '192.168.10.2', transport: '12', state: 'device'
};
const rows = 'List of devices attached\n192.168.10.2:5555 device product:atv model:Mi_TV device:tv transport_id:12\n';
const table = {
  user: '0', model: 'Mi TV', sdk: '34', features: 'feature:android.software.leanback', abi: 'arm64-v8a,armeabi-v7a',
  homeRole: 'name=android.app.role.HOME\nfallback_enabled=true\nholders=ws.luma.launcher\n}',
  resolved: 'com.google.android.apps.tv.launcherx/.Home',
  enabled: '1', services: 'com.example/.Voice:ws.luma.launcher/ws.luma.launcher.HomeKeyService',
  access: 'ACCESS_RESTRICTED_SETTINGS: allow', free: '/dev/block/dm-3 1000000 300000 700000 30% /data',
  front: 'topResumedActivity=ActivityRecord{u0 com.google.android.apps.tv.dreamx/.Dream}',
  focused: 'mCurrentFocus=Window{u0 x.play/.Player}',
  tvPath: 'package:/data/app/~~oa-_i==/ws.luma.tv-rt_23==/base.apk', tv: 'versionCode=144 minSdk=24\nversionName=1.2.11',
  launcherPath: 'package:/data/app/~~abc==/ws.luma.launcher-blah==/base.apk', launcher: 'versionCode=20\nversionName=0.6.7'
};
function inspect(overrides = {}) {
  const values = { ...table, ...overrides };
  const raw = Object.entries(values).map(([k,v]) => '__LUMA_' + k + '__\n' + v).join('\n') + '\n__LUMA_END__';
  return decode(raw, candidate);
}
function hub(overrides = {}) {
  return createHub({
    adb: { connect: async () => candidate, inspect: async () => inspect() },
    sync: { discoverDevices: async () => [] },
    dir: os.tmpdir(), confirm: async () => {}, wait: async () => {}, ...overrides
  });
}
test('IPC accepts only the Luma main frame and local renderer document', () => {
  const frame = { url: pathToFileURL(path.resolve(__dirname, '../renderer/index.html')).href + '#settings' };
  const sender = { mainFrame: frame }, event = { senderFrame: frame, sender };
  const win = { webContents: sender, isDestroyed: () => false };
  assert.equal(trusted(event, win), true);
  assert.equal(trusted({ ...event, senderFrame: { ...frame } }, win), false);
  frame.url = 'https://github.com/';
  assert.equal(trusted(event, win), false);
});
test('rejects unknown IPC op, command, package name, path and URL', async () => {
  const calls = [];
  const invoke = hub({ open: async u => calls.push(u) });
  for (const [op, args] of [
    ['run', {}], ['__proto__', {}], ['action',{ id: 'x', action: 'cmd' }],
    ['open',{ app: 'https://example.net' }], ['open',{ app: 'toString' }],
    ['connect',{ id: 'x', host: '10.0.0.1' }], ['plan',{ id: 'x', tv: true, launcher: false, package: 'org.foo' }],
    ['execute',{ planId: 'p', path: '/x.apk' }], ['plan',{ id: 'x', tv: 'yes', launcher: false }]
  ]) assert.equal((await invoke(op, args)).code, 'REQUEST');
  for (const app of Object.keys(links)) assert.deepEqual(await invoke('open', { app }), { ok: true });
  assert.deepEqual(calls, Object.values(links));
});
test('only explicit private IPv4 addressing, independent pairing/connection ports', () => {
  for (const host of ['0.0.0.0','127.0.0.1','github.com','10.1.1.1;ls','172.32.0.1','::1']) {
    assert.throws(() => address(host, 5555), { code: 'BAD_ADDRESS' });
  }
  for (const p of [22.2,0,65536,'5555']) assert.throws(() => address('192.168.0.1',p));
  assert.equal(address('172.16.0.10',41234),'172.16.0.10:41234');
  const services = mdnsServices('a _adb-tls-pairing._tcp. 192.168.0.1:2222\na _adb-tls-connect._tcp 192.168.0.1:3333\nb _adb-tls-connect._tcp 8.8.8.8:3333');
  assert.equal(services.length, 1);
  assert.equal(services[0].pairPort, 2222);
  assert.equal(services[0].port, 3333);
  assert.equal(listTransports(rows)[0].name, 'Mi TV');
});
test('temporary pairing code goes via stdin only and connection is pinned to transport', async () => {
  const commands = [];
  let listing = rows;
  const adb = new Adb('test', async (exe, args, opts) => {
    commands.push(args);
    if (args[0] === 'pair') { assert.equal(opts.input, '001234\n'); return 'Successfully paired'; }
    return args[0] === 'devices' ? listing : '';
  });
  const result = await adb.discover();
  await adb.pair({ host:candidate.host, port:36542, code:'001234' });
  assert.equal(JSON.stringify(commands).includes('001234'), false);
  const ref = await adb.connect({ id:result[0].id });
  assert.equal(ref.transport,'12');
  listing = rows.replace(':12',':13');
  await assert.rejects(() => adb.inspect(ref), { code:'OFFLINE' });
});
test('TV profile, HOME holder, accessibility, foreground and exact package paths', () => {
  const { device, free } = inspect();
  assert.equal(device.home, true);
  const multiUser = 'user_id=10\nname=android.app.role.HOME\nholders=com.other\n}\nuser_id=0\n' + table.homeRole;
  assert.equal(inspect({ homeRole:multiUser }).device.home, true);
  assert.equal(inspect({ access:'ACCESS_RESTRICTED_SETTINGS: ignore' }).device.service, false);
  assert.equal(device.service, true);
  assert.equal(device.restricted, false);
  assert.equal(device.tvCode, 144);
  assert.equal(device.launcher, '0.6.7');
  assert.equal(device.watch, false);
  assert.equal(free, 700000 * 1024);
  const disabled = inspect({ front:'', services:'null', access:'ACCESS_RESTRICTED_SETTINGS: deny' });
  assert.equal(disabled.device.watch, true);
  assert.equal(disabled.device.service, false);
  assert.equal(disabled.device.restricted, true);
  assert.throws(() => inspect({ features:'' }), { code:'NOT_TV' });
  assert.throws(() => inspect({ user:'10' }), { code:'PROFILE' });
  assert.throws(() => inspect({ tvPath:table.tvPath.replace('ws.luma.tv','ws.luma.other') }), { code:'PACKAGE' });
  assert.throws(() => inspect({ tvPath:table.tvPath+';uname' }), { code:'PACKAGE' });
});
test('missing Platform Tools keeps discovery usable, rescan suppresses duplicate TV', async () => {
  const tv = { host:candidate.host, kind:'tv', name:'Гостиная' };
  const sync = { discoverDevices:async () => [tv] };
  const unavailable = await hub({ sync, adb:{ discover:async () => { throw Error('missing'); } } })('discover');
  assert.equal(unavailable.adbAvailable,false);
  assert.deepEqual(unavailable.devices,[tv]);
  assert.match(unavailable.hint,/Platform-Tools/);
  const ready = await hub({ sync, adb:{ discover:async () => [{ id:'id', kind:'adb', host:tv.host }] } })('discover');
  assert.deepEqual(ready.devices,[{ id:'id', kind:'adb', host:tv.host, name:tv.name }]);
});
test('existing Android Studio transport is never disconnected on forget', async () => {
  const commands = [];
  const adb = new Adb('test',async (_exe,args) => { commands.push(args[0]); return rows; });
  const ref = await adb.connect({ host:candidate.host, port:5555 });
  await adb.forget(ref);
  assert.deepEqual(commands,['devices','devices']);
});
function release(data) {
  return {
    tag_name: 'v1.2.12', draft:false, prerelease:false, html_url:'https://github.com/dmitrykirsh/luma-tv/releases/tag/v1.2.12',
    assets:[{ name:'Luma-TV-1.2.12.apk', state:'uploaded', size:data.length, digest:'sha256:'+digest(data),
      browser_download_url:'https://github.com/dmitrykirsh/luma-tv/releases/download/v1.2.12/Luma-TV-1.2.12.apk' }]
  };
}
test('release catalog rejects wrong repo, duplicate, drafts, redirects and missing digest', async () => {
  const data = Buffer.from('not-an-apk'), r = release(data);
  assert.equal(parseRelease('tv', r).version,'1.2.12');
  for (const invalid of [{...r,draft:true},{...r,prerelease:true},{...r,html_url:'http://localhost'},
    {...r,assets:r.assets.concat(r.assets)},{...r,assets:[{...r.assets[0],digest:null}]}]) {
    assert.throws(() => parseRelease('tv',invalid),{ code:'RELEASE' });
  }
  const redirect = releases(async url => url.startsWith('https://api.') ? Response.json(r)
    : Response.redirect('https://example.com/fake.apk'));
  await assert.rejects(() => redirect.apk('tv'), { code:'RELEASE' });
  const invalid = releases(async url => url.startsWith('https://api.') ? Response.json(r) : new Response(data));
  await assert.rejects(() => invalid.apk('tv'), { code:'SIGNATURE_MISMATCH' });
});
test('inspection does not permit a downgrade, reinstall or interruption', async () => {
  for (const [code, front, expected] of [[18, table.front, 'DOWNGRADE'],[20,table.front,'DOWNGRADE'],[21,'','BUSY']]) {
    const invoke = hub({ adb:{ connect:async () => candidate, inspect:async () => inspect({ front }) },
      catalog:{ apk:async app => ({ app, code, minSdk:24, abis:[] }) } });
    const { device } = await invoke('connect',{ id:'id' });
    const result = await invoke('plan',{ id:device.id, tv:false, launcher:true });
    assert.equal(result.code, expected);
  }
});

const fixture = process.env.LUMA_DEVICES_TV_APK;
test('real signed TV APK, offline simulated install and post-check, single-use plan', { skip: !fixture }, async () => {
  const data = fs.readFileSync(fixture);
  const verified = verifyApk(data,'tv');
  assert.equal(verified.version, '1.2.12');
  assert.equal(verified.code,145);
  assert.throws(() => verifyApk(data,'launcher'),{ code:'SIGNATURE_MISMATCH' });
  const damaged = Buffer.from(data);
  damaged[42000] ^= 1;
  assert.throws(() => verifyApk(damaged,'tv'),{ code:'SIGNATURE_MISMATCH' });
  for (const outcome of ['ok','cancel','drop','mismatch']) {
    let count = 0, installPath;
    const adb = {
      connect: async () => candidate,
      inspect: async () => inspect(count ? { tv:'versionCode=145\nversionName=1.2.12' } : { tv:'', tvPath:'' }),
      install: async (_, apk) => {
        count++; installPath=apk;
        assert.equal(fs.readFileSync(apk).equals(data),true);
        if (outcome === 'drop') throw new Error('dropped');
      },
      readApk: async () => outcome === 'mismatch' ? damaged : data
    };
    const catalog = releases(async url => url.startsWith('https://api.') ? Response.json(release(data)) : new Response(data));
    const invoke = hub({ adb, catalog, confirm:async () => { if (outcome==='cancel') throw new Error('cancel'); } });
    const { device } = await invoke('connect',{ id:'id' });
    const plan = await invoke('plan',{ id:device.id, tv:true, launcher:false });
    assert.equal(plan.ok,true);
    const result = await invoke('execute',{ planId:plan.planId });
    assert.equal(result.ok,outcome==='ok');
    assert.equal(count,outcome==='cancel'?0:1);
    if (installPath) assert.equal(fs.existsSync(installPath),false);
    assert.equal((await invoke('execute',{ planId:plan.planId })).code,'EXPIRED');
    if (outcome==='ok') assert.equal(result.device.tv,'1.2.12');
    if (['drop','mismatch'].includes(outcome)) assert.equal(result.code,'RESULT_UNKNOWN');
  }
});

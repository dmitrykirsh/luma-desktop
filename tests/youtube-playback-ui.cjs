'use strict';
// electron tests/youtube-playback-ui.cjs [--live] runs with a temporary profile.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { app, BrowserWindow, dialog, ipcMain, net, session, webContents } = require('electron');
const live = process.argv.includes('--live');
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'luma-yt-'));
process.env.LUMA_TEST_USER_DATA = profile;
process.env.LUMA_HEADLESS_TEST = '1';
app.setPath('sessionData', profile);
app.commandLine.appendSwitch('disable-background-networking');
app.commandLine.appendSwitch('mute-audio');
if (!live) app.commandLine.appendSwitch('host-resolver-rules', 'MAP * ~NOTFOUND');
global.fetch = net.fetch = async () => { throw Error('Fixture'); };
dialog.showErrorBox = (_, message) => { console.error(message); app.exit(1); };
for (const [moduleName, factory] of [
  ['../bypass', () => ({start:async()=>{},ready:()=>false})],
  ['../sync', () => ({doScan:async()=>[]})]
]) {
  require(moduleName);
  require.cache[require.resolve(moduleName)].exports = factory;
}
const commands = [];
const create = require('../youtube-bypass');
require.cache[require.resolve('../youtube-bypass')].exports = options => {
  const instance = live ? create(options) : {};
  for (const action of ['begin','next','end','playing']) {
    const invoke = instance[action];
    instance[action] = (...args) => {
      assert.equal(args.length, 0);
      commands.push(action);
      console.log('command', action);
      return invoke ? invoke() : true;
    };
  }
  return instance;
};
app.on('web-contents-created', (_, guest) => {
  guest.setAudioMuted(true);
  if (guest.getType() === 'webview') guest.setBackgroundThrottling(false);
});
require('../main');
const wait = n => new Promise(resolve => setTimeout(resolve, n));
async function until(fn, ms = 10000) {
  const deadline = Date.now() + ms;
  while (Date.now() < deadline) { const result = await fn(); if (result) return result; await wait(100); }
  throw Error('Timed out waiting for '+String(fn).slice(0,100));
}
async function run() {
  await app.whenReady();
  const win = await until(() => BrowserWindow.getAllWindows()[0]);
  const wc = win.webContents;
  wc.setBackgroundThrottling(false);
  const js = code => wc.executeJavaScript(code);
  await until(() => js("!!document.querySelector('#splash.gone')"));
  const url = 'https://www.youtube.com/';
  const normal = await session.defaultSession.resolveProxy(url);
  const partition = session.fromPartition('luma-youtube-trailer');
  const embedded = () => webContents.getAllWebContents().find(g => g.getType() === 'webview');
  const saved = path.join(profile,'youtube-profile.json');
  const open = () => js("openTrailer({src:'youtube',id:'zSWdZVtXT7E'})");
  if (live) {
    partition.webRequest.onErrorOccurred(d => {
      if (['mainFrame','media'].includes(d.resourceType)) console.log('network',d.resourceType,d.error);
    });
    await open();
    const started = Date.now();
    let active;
    while (Date.now() - started < 65000) {
      await wait(1000);
      const guest = embedded();
      if (guest) {
        const info = await Promise.race([
          guest.executeJavaScript(`(()=>{const v=document.querySelector('video');return {time:v?.currentTime,paused:v?.paused,ready:v?.readyState,status:document.querySelector('#movie_player')?.getPlayerState?.(),reason:document.querySelector('.ytp-error-content-wrap')?.innerText?.slice(0,160)}})()`).catch(()=>null),
          wait(800).then(()=>null)
        ]);
        if (info) console.log('state',JSON.stringify(info));
        if (info && info.time > 1 && fs.existsSync(saved)) { active = guest; break; }
      }
      if (commands.includes('end')) break;
    }
    assert.ok(active, 'The same YouTube trailer must advance');
    assert.match(await partition.resolveProxy(url), /SOCKS5 127\.0\.0\.1:/i);
    assert.equal(await session.defaultSession.resolveProxy(url), normal);
    console.log('profile',fs.readFileSync(saved,'utf8'));
    await active.executeJavaScript("document.querySelector('video').pause()");
    await wait(12500);
    assert.equal(embedded(),active);
    assert.equal(commands.at(-1), 'playing');
    await js('closeTrailer()');
    await until(()=>!embedded());
    assert.equal(commands.at(-1), 'end');
  } else {
    await js(`{
      const create = document.createElement.bind(document);
      window.guests = [];
      document.createElement = function(tag, ...args) {
        if (tag !== 'webview') return create(tag,...args);
        const guest = create('div');
        guests.push(guest);
        guest.executeJavaScript = async () => guest.sample;
        guest.setAudioMuted = () => {};
        return guest;
      };
      window.reportError = g => g.dispatchEvent(Object.assign(new Event('did-fail-load'), {errorCode:-105,isMainFrame:true}));
      void 0;
    }`);
    await open();
    for (let i=1;i<=3;i++) {
      await until(()=>js('guests.length === '+i));
      await js('reportError(guests.at(-1))');
    }
    await until(()=>commands.includes('end'));
    assert.deepEqual(commands,['begin','next','next','end']);
    assert.equal(await js("new Set(guests.map(g=>g.src)).size"),1);
    assert.equal(await js("document.querySelector('#tmRetry').hidden"),false);
    assert.equal(fs.existsSync(saved),false);
    await open();
    await until(()=>js("guests.length === 4"));
    await js("reportError(guests[0]); guests[3].sample={playing:true,time:4};guests[3].dispatchEvent(new Event('dom-ready'))");
    await wait(1100);
    assert.equal(commands.includes('playing'),false);
    await js('guests[3].sample.time=5');
    await until(()=>commands.at(-1)==='playing');
    await js("closeTrailer();reportError(guests[3])");
    await until(()=>commands.at(-1)==='end');
    assert.deepEqual(commands.slice(4),['begin','playing','end']);
    assert.equal(await js("!!document.querySelector('#tmYoutube')"),false);
  }
  console.log('PASS',live?'real trailer':'simulated failures');
}
run().then(()=>app.quit(), e=>{console.error(e);app.once('will-quit',()=>app.exit(1));app.quit()});

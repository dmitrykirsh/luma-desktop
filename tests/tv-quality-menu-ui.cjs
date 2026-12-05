const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { app, BrowserWindow, ipcMain } = require('electron');

process.env.LUMA_TEST_USER_DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'luma-tv-quality-'));
process.env.LUMA_HEADLESS_TEST = '1';
app.setPath('sessionData', process.env.LUMA_TEST_USER_DATA);
require('../main');

const mock = (name, result) => {
  ipcMain.removeHandler(name);
  ipcMain.handle(name, () => result);
};
mock('tv:lists', { builtin: [], custom: [] });
mock('tv:channels', { channels: [{ id: 'fixture', name: 'Тестовый канал', group: 'Общие', sources: [] }] });
mock('tv:epg', { programmes: {}, alias: {}, fetchedAt: Date.now() });

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
async function until(check, label) {
  for (let i = 0; i < 120; i++) {
    const result = await check();
    if (result) return result;
    await wait(50);
  }
  throw new Error('Timed out: ' + label);
}

async function testQualityMenu() {
  await app.whenReady();
  const win = await until(() => BrowserWindow.getAllWindows()[0], 'hidden Luma');
  assert.equal(win.isVisible(), false);
  win.webContents.setBackgroundThrottling(false);
  const run = source => win.webContents.executeJavaScript(source);
  const cdp = win.webContents.debugger;
  cdp.attach('1.3');
  await cdp.sendCommand('Emulation.setDeviceMetricsOverride', { width: 1300, height: 850, deviceScaleFactor: 1, mobile: false });
  await cdp.sendCommand('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await until(() => run('Boolean(document.querySelector("#splash.gone"))').catch(() => false), 'startup');
  await run('document.querySelector("#splash")?.remove();go({name:"tv",scope:"stable",ch:"fixture"});true');
  await until(() => run('Boolean(document.querySelector("#tvStage"))'), 'TV player');
  await run(`(()=>{
    const video=document.querySelector("#tvVideo");
    Object.defineProperty(video,"paused",{get:()=>false});
    tvStatus('', '');
    TVS.hls={levels:[{height:720},{height:1080}],currentLevel:-1,get autoLevelEnabled(){return this.currentLevel<0},destroy(){}};
    buildQuality(TVS.hls);
  })()`);

  const click = async selector => {
    const point = await run(`(()=>{
      const target=document.querySelector(${JSON.stringify(selector)}),r=target.getBoundingClientRect();
      return {x:(r.left+r.right)/2,y:(r.top+r.bottom)/2};
    })()`);
    await cdp.sendCommand('Input.dispatchMouseEvent', { type: 'mouseMoved', ...point });
    for (const type of ['mousePressed', 'mouseReleased']) {
      await cdp.sendCommand('Input.dispatchMouseEvent', { type, ...point, button: 'left', clickCount: 1 });
    }
  };
  const read = () => run(`(()=>{
    const toggle=document.querySelector("#tvQ2"),menu=document.querySelector("#tvQMenu"),dock=document.querySelector(".tv-bottom");
    return {open:toggle.getAttribute("aria-expanded")==="true", hidden:menu.classList.contains("hidden"), opacity:getComputedStyle(dock).opacity, focus:document.activeElement.id};
  })()`);

  await click('#tvQ2');
  await until(async () => (await read()).open, 'quality menu opens');
  await wait(3400);
  assert.deepEqual(await read(), { open: true, hidden: false, opacity: '1', focus: 'tvQ2' });
  await cdp.sendCommand('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 16, y: 48 });
  assert.equal((await read()).opacity, '1');

  await cdp.sendCommand('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  assert.deepEqual(await read(), { open: false, hidden: true, opacity: '1', focus: 'tvQ2' });

  await click('#tvQ2');
  await click('#tvQMenu [data-l="1"]');
  assert.equal(await run('TVS.hls.currentLevel'), 1);
  assert.equal((await read()).open, false);
  await click('#tvQ2');
  await click('#tvMute');
  assert.equal((await read()).hidden, true);
  assert.equal(await run('document.querySelector("#tvVideo").muted'), true);
  await until(async () => (await read()).opacity === '0', 'player controls hide after the menu closes');
  assert.equal(win.isVisible(), false);
}

testQualityMenu().then(() => {
  console.log('TV quality menu stays visible while open and dismisses correctly');
  app.exit(0);
}, error => {
  console.error(error);
  app.exit(1);
});

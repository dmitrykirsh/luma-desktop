'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const vm = require('node:vm');
const { EventEmitter } = require('node:events');
const createManager = require('../youtube-bypass');
const { createYoutubePlayback, youtubeSample } = require('../renderer/youtube-playback');
const tick = () => new Promise(resolve => setImmediate(resolve));

function player() {
  const views = [], calls = [], failures = [], timers = new Map();
  const api = Object.fromEntries(['Prepare','Next','Playing','End'].map(name =>
    ['youtube' + name, async (...args) => { assert.deepEqual(args, []); calls.push(name); return true; }]));
  const clock = {
    setTimeout(fn, delay) { timers.set(fn, delay); return fn; },
    clearTimeout(id) { timers.delete(id); }
  };
  const play = createYoutubePlayback(api, () => {
    const guest = new EventEmitter();
    guest.addEventListener = (name, fn, opts) => opts?.once ? guest.once(name,fn) : guest.on(name,fn);
    guest.setAttribute = (k,v) => { guest[k] = v; };
    guest.setAudioMuted = value => { guest.muted = value; };
    guest.executeJavaScript = async () => guest.sample;
    guest.remove = () => { guest.detached = true; };
    guest.fail = (code = -105) => guest.emit('did-fail-load', { errorCode:code, isMainFrame:true });
    return guest;
  }, clock);
  const start = (background = false, id = 'zSWdZVtXT7E') => play({
    id, background, usable:()=>true, loading(){}, loaded(){}, started(){},
    failed: permanent => failures.push(permanent), mount: guest => views.push(guest)
  });
  async function fire(delay) {
    const entry = [...timers.entries()].find(([,ms])=>ms===delay);
    assert.ok(entry, 'No timer for '+delay);
    timers.delete(entry[0]);entry[0]();await tick();
  }
  return { start, calls, views, failures, fire, timers, api };
}

test('one stalled and two failed connections use exactly three attempts, identical URL, isolated partition', async () => {
  const p = player(); p.start(); await tick();
  p.views[0].fail(-3); await tick();
  assert.equal(p.views.length,1);
  await p.fire(12000);
  p.views[0].fail();
  p.views[1].fail(); await tick();
  p.views[2].fail(); await tick();
  assert.deepEqual(p.calls,['Prepare','Next','Next','End']);
  assert.equal(new Set(p.views.map(v=>v.src)).size,1);
  assert.ok(p.views.every(v=>v.detached && v.partition==='luma-youtube-trailer'));
  assert.equal(p.timers.size,0);
  assert.deepEqual(p.failures,[false]);
});

test('loading, static video time, paused and ended states never confirm a profile', async () => {
  const p = player(); const cancel = p.start(); await tick();
  const guest = p.views[0];
  guest.sample={playing:true,time:6};
  guest.emit('dom-ready');await tick();await p.fire(450);
  guest.sample={paused:true,time:6};
  await p.fire(450);
  assert.deepEqual([...p.timers.values()],[450]);
  guest.fail(); guest.sample={ended:true,time:6};await p.fire(450);
  assert.deepEqual(p.calls,['Prepare']);
  guest.sample={playing:true,time:6.25};await p.fire(450);
  assert.deepEqual(p.calls,['Prepare']);
  guest.sample.time=6.7;await p.fire(450);
  assert.deepEqual(p.calls,['Prepare','Playing']);
  assert.equal(p.timers.size,0);
  guest.fail();cancel();
  assert.deepEqual(p.calls,['Prepare','Playing','End']);
});

test('permanent embed rejection stops after one attempt', async () => {
  const p = player();p.start();await tick();
  p.views[0].sample={blocked:true};
  p.views[0].emit('dom-ready');await tick();
  assert.deepEqual(p.calls,['Prepare','End']);
  assert.deepEqual(p.failures,[true]);
  for (const [status, error, text] of [['UNPLAYABLE'],['LOGIN_REQUIRED'],['',100],['',101],['',150],['',153],['',0,'Error 153'],['',0,'Код ошибки: 153'],['',0,'Видео удалено'],['',0,'This video is private']]) {
    const player = {getPlayerResponse:()=>({playabilityStatus:{status}}),getErrorCode:()=>error};
    const document = {querySelector:s=>s==='#movie_player'?player:s==='video'?null:{innerText:text}};
    assert.equal(vm.runInNewContext('('+youtubeSample.toString()+')()', {document}).blocked,true);
  }
});

test('foreground owns the session and ignores an earlier pending background sample', async () => {
  const p = player();const stopBackground = p.start(true);await tick();
  let release;
  const bg = p.views[0];
  bg.sample=new Promise(resolve=>{release=resolve;});
  bg.emit('dom-ready');await tick();assert.equal(bg.muted,true);
  const end = p.start(false);await tick();
  stopBackground();p.start(true);
  release({network:true});await tick();bg.fail();
  assert.equal(p.views.length,2);
  assert.equal(p.views[1].detached,undefined);
  end();assert.equal(p.timers.size,0);
  assert.deepEqual(p.calls,['Prepare','End','Prepare','End']);
});

test('cancelling while native preparation is pending creates no orphan guest or retry', async () => {
  const p = player();let resolve;
  p.api.youtubePrepare=()=>new Promise(r=>{resolve=r;});
  const stop=p.start();stop();resolve(true);await tick();
  assert.equal(p.views.length,0);assert.equal(p.timers.size,0);
  assert.deepEqual(p.calls,['End']);
});

function native(t) {
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'luma-youtube-unit-'));
  const file=path.join(dir,'youtube-profile.json');
  const profiles=[],stopped=[],requests=[];
  const session={fromPartition(id) {
    assert.equal(id,'luma-youtube-trailer');
    return {webRequest:{onBeforeRequest(fn){requests.push(fn);},onBeforeSendHeaders(){}},fetch:async()=>true};
  }};
  const app=Object.assign(new EventEmitter(),{isPackaged:true,getPath:()=>dir});
  const make=(addr=async()=>'192.0.2.1')=>createManager({app,session},(_app,_ses,index)=>{
    let active=false;
    return {profile:index,isAllowed:h=>h==='www.youtube.com',ready:()=>active,
      async start(){profiles.push(index);active=true;},
      stop(){active=false;stopped.push(index);}
    };
  },addr);
  t.after(()=>{app.emit('before-quit');if(fs.existsSync(file))fs.unlinkSync(file);fs.rmdirSync(dir);});
  return {profiles,stopped,make,file,app,requests};
}

test('metadata cannot rotate or persist profiles, subsequent launches prefer the confirmed one',async t=>{
  const n=native(t);
  fs.writeFileSync(n.file,'99');
  const manager=n.make();
  await Promise.all([manager.fetch('https://www.youtube.com/'),manager.begin()]);
  assert.deepEqual(n.profiles,[0]);
  await manager.next();await manager.fetch('https://www.youtube.com/');
  assert.equal(fs.readFileSync(n.file,'utf8'),'99');
  assert.deepEqual(n.profiles,[0,1]);
  assert.equal(manager.playing(),true);
  assert.equal(await manager.next(),false);
  assert.equal(fs.readFileSync(n.file,'utf8'),'1');
  manager.shutdown();
  const next=n.make();
  await next.begin();await next.next();await next.next();
  assert.equal(await next.next(),false);
  next.end();
  assert.deepEqual(n.profiles,[0,1,1,0,2]);
  assert.deepEqual(n.stopped,n.profiles);
  assert.equal(next.playing(),false);
  assert.equal(fs.readFileSync(n.file,'utf8'),'1');
});

test('closing a pending route discovery prevents launch and untrusted hosts stay blocked',async t=>{
  const n=native(t);let resolve,signal;
  const manager=n.make(abort=>{
    if(resolve)return Promise.resolve('192.0.2.1');
    signal=abort;
    return new Promise(r=>{resolve=r;});
  });
  const pending=manager.begin();await tick();manager.end();
  assert.equal(signal.aborted,true);
  resolve('192.0.2.1');assert.equal(await pending,false);assert.deepEqual(n.profiles,[]);
  await manager.begin();assert.equal(manager.canAttach(),true);
  function denied(url){let blocked; n.requests[0]({url},result=>blocked=result.cancel);return blocked;}
  assert.equal(denied('https://www.youtube.com/'),false);
  for(const url of ['https://www.youtube.com:8888/','http://www.youtube.com/','https://www.youtube.com.example.org/','file:///c:/demo'])assert.equal(denied(url),true);
  n.app.emit('before-quit');
  assert.equal(manager.canAttach(),false);
  assert.equal(denied('https://www.youtube.com/'),true);
  assert.deepEqual(n.stopped,[0]);
});

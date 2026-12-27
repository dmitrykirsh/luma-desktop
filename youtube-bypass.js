'use strict';
// ByeDPI listens only on loopback; only the isolated YouTube session uses it.
const net = require('net');
const fs = require('fs');
const path = require('path');
const { spawn, execFile } = require('child_process');
const { promisify } = require('util');
const execFileAsync = promisify(execFile);
const os = require('os');
const https = require('https');

// Keep these immutable. The renderer can only request another attempt, never
// supply command line options, ports, addresses, hosts, or a profile index.
const PROFILES = Object.freeze([
  '-d1 -s1+s -s3+s -s6+s -s9+s -s12+s -s15+s -s20+s -s30+s -a1',
  '-d1 -s1+s -d2+s -s3+s -d6+s -s12+s -d14+s -s20+s -d24+s -s30+s -a1',
  '-d1 -s1+s -d3+s -s6+s -d9+s -s12+s -d15+s -s20+s -d25+s -s30+s -d35+s -a1'
]);

// Bind this helper only to an IPv4 default route with a gateway. This keeps trailer
// traffic out of a tunnel without changing system routing or other applications.
async function physicalRouteAddress(signal) {
  if (process.platform !== 'win32') return '';
  try {
    const exe = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
    const script = "$physical = @(Get-NetAdapter -Physical | Where-Object Status -eq 'Up' | ForEach-Object ifIndex); Get-NetRoute -AddressFamily IPv4 -DestinationPrefix '0.0.0.0/0' | Where-Object { $_.InterfaceIndex -in $physical -and $_.NextHop -ne '0.0.0.0' } | Sort-Object RouteMetric | ForEach-Object { $idx = $_.InterfaceIndex; Get-NetIPAddress -InterfaceIndex $idx -AddressFamily IPv4 | Where-Object { $_.IPAddress -notlike '169.254.*' } | ForEach-Object IPAddress }";
    const { stdout: output } = await execFileAsync(exe, ['-NoProfile','-NonInteractive','-Command',script], {encoding:'utf8', windowsHide:true, timeout:7000, signal});
    const local = new Set(Object.values(os.networkInterfaces()).flat().filter(x => x && x.family === 'IPv4' && !x.internal).map(x => x.address));
    return output.split(/\r?\n/).map(x => x.trim()).find(x => net.isIP(x) === 4 && local.has(x)) || '';
  } catch { return ''; }
}

// A SOCKS adapter resolves only the isolated YouTube session via HTTPS DNS.
// This avoids synthetic VPN addresses when the helper uses a physical interface.
function createDnsBridge(upstreamPort, localAddress, isAllowed, signal) {
  const cache = new Map(), inflight = new Map();
  const publicIp = ip => {
    if (!net.isIPv4(ip)) return false;
    const [a,b] = ip.split('.').map(Number);
    return a !== 0 && a !== 10 && a !== 127 && a < 224 && !(a === 100 && b >= 64 && b <= 127) &&
      !(a === 169 && b === 254) && !(a === 172 && b >= 16 && b <= 31) && !(a === 192 && b === 168) && !(a === 198 && (b === 18 || b === 19));
  };
  function resolve(host) {
    const hit=cache.get(host); if (hit && hit.until>Date.now()) return Promise.resolve(hit.ip);
    if (inflight.has(host)) return inflight.get(host);
    const pending = new Promise((ok,fail)=>{
      const req=https.get({hostname:'cloudflare-dns.com',path:'/dns-query?name='+encodeURIComponent(host)+'&type=A',
        localAddress,signal,headers:{accept:'application/dns-json'},timeout:5000,
        lookup:(_host,_opts,cb)=>cb(null,'1.1.1.1',4)},res=>{
        let body='';res.setEncoding('utf8');res.on('data',chunk=>{body+=chunk;if(body.length>65536)req.destroy();});
        res.on('end',()=>{try{const row=(JSON.parse(body).Answer||[]).find(x=>x.type===1&&publicIp(x.data));
          if(res.statusCode!==200||!row)throw Error('DNS answer missing');
          cache.set(host,{ip:row.data,until:Date.now()+Math.min(300,Math.max(10,Number(row.TTL)||60))*1000});ok(row.data);
        }catch(e){fail(e);}});
      });req.on('timeout',()=>req.destroy(Error('DNS timeout')));req.on('error',fail);
    }).finally(()=>inflight.delete(host));
    inflight.set(host,pending);return pending;
  }
  function read(socket,count) {return new Promise((ok,fail)=>{
    let data=Buffer.alloc(0);
    const done=()=>{socket.off('data',onData);socket.off('error',onError);socket.off('end',onEnd);socket.off('close',onEnd);};
    const onError=e=>{done();fail(e);},onEnd=()=>onError(Error('SOCKS ended'));
    const onData=chunk=>{data=Buffer.concat([data,chunk]);if(data.length>=count){socket.pause();done();if(data.length>count)socket.unshift(data.subarray(count));ok(data.subarray(0,count));}};
    socket.on('data',onData);socket.once('error',onError);socket.once('end',onEnd);socket.once('close',onEnd);socket.resume();
  });}
  const sockets = new Set();
  const server = net.createServer(client=>{
    if (signal.aborted) { client.destroy(); return; }
    sockets.add(client);client.once('close',()=>sockets.delete(client));
    client.on('error',()=>{});client.setTimeout(12000,()=>client.destroy());
    (async()=>{
      const hello=await read(client,2);if(hello[0]!==5||!hello[1])throw Error('SOCKS greeting');
      const methods=await read(client,hello[1]);if(!methods.includes(0))throw Error('SOCKS auth');client.write(Buffer.from([5,0]));
      const head=await read(client,4);if(head[0]!==5||head[1]!==1||head[3]!==3)throw Error('SOCKS request');
      const length=(await read(client,1))[0],host=(await read(client,length)).toString('ascii').toLowerCase(),port=await read(client,2);
      if(!isAllowed(host)||port.readUInt16BE(0)!==443)throw Error('SOCKS host');
      const ip=await resolve(host);if(client.destroyed)return;
      const upstream=net.connect(upstreamPort,'127.0.0.1');upstream.on('error',()=>client.destroy());upstream.once('close',()=>client.destroy());client.once('close',()=>upstream.destroy());
      await new Promise((ok,fail)=>{upstream.once('connect',ok);upstream.once('error',fail);});
      upstream.write(Buffer.from([5,1,0]));if((await read(upstream,2))[1]!==0)throw Error('SOCKS upstream auth');
      upstream.write(Buffer.from([5,1,0,1,...ip.split('.').map(Number),...port]));
      const answer=await read(upstream,4);if(answer[1]!==0||answer[3]!==1)throw Error('SOCKS upstream connect');
      await read(upstream,6);client.write(Buffer.from([5,0,0,1,0,0,0,0,0,0]));client.setTimeout(0);
      client.pipe(upstream);upstream.pipe(client);client.resume();upstream.resume();
    })().catch(()=>client.destroy());
  });
  signal.addEventListener('abort', () => {
    server.close();
    for (const socket of sockets) socket.destroy();
  }, { once: true });
  return server;
}
function transport(app, ses, profile, bind) {
  const controller = new AbortController();
  let child, bridge, port = 0, exited = false, started = false;
  const allowed = ['youtube.com','youtube-nocookie.com','googlevideo.com','ytimg.com','google.com','googleapis.com','gstatic.com','ggpht.com','googleusercontent.com'];
  const isAllowed = host => allowed.some(x => host === x || host.endsWith('.' + x));
  async function start() {
    const probe = net.createServer();
    await new Promise((resolve, reject) => { probe.once('error', reject); probe.listen(0, '127.0.0.1', resolve); });
    port = probe.address().port;
    await new Promise(resolve => probe.close(resolve));
    const executable = path.join(__dirname.replace(/app\.asar$/, 'app.asar.unpacked'), 'vendor', 'byedpi', 'ciadpi.exe');
    controller.signal.throwIfAborted();
    const args = ['--ip','127.0.0.1','--port',String(port),'--no-udp','--conn-ip',bind, ...PROFILES[profile].split(' ')];
    child = spawn(executable, args, { windowsHide:true, stdio:'ignore' });
    child.once('exit', () => { exited = true; controller.abort(); });
    await new Promise((resolve, reject) => {
      let tries=0, done=false;
      const fail = e => { if(!done){done=true;reject(e);} };
      child.once('error', fail); child.once('exit', code=>fail(new Error('ByeDPI exited: '+code)));
      const check=()=>{ if(done)return; const s=net.connect(port,'127.0.0.1'); s.once('connect',()=>{s.destroy();done=true;resolve();}); s.once('error',()=>{s.destroy();if(++tries<30)setTimeout(check,100);else fail(new Error('ByeDPI unavailable'));}); }; check();
    });
    controller.signal.throwIfAborted();
    bridge=createDnsBridge(port, bind, isAllowed, controller.signal);
    await new Promise((resolve,reject)=>{
      bridge.once('error',reject);
      bridge.once('close',()=>reject(new Error('YOUTUBE_BRIDGE_CLOSED')));
      bridge.listen(0,'127.0.0.1',resolve);
    });
    controller.signal.throwIfAborted();
    const bridgePort=bridge.address().port;
    await ses.setProxy({mode:'fixed_servers',proxyRules:`socks5://127.0.0.1:${bridgePort}`});
    await ses.closeAllConnections();
    controller.signal.throwIfAborted();
    if (exited) throw new Error('YOUTUBE_HELPER_EXITED');
    started = true;
  }
  function stop() {
    started = false;
    controller.abort();
    if (child && !child.killed && !exited) child.kill();
  }
  return { start, stop, profile, isAllowed, ready: () => started && !exited && !child.killed };
}

module.exports = function ({ app, session }, createTransport = transport, routeAddress = physicalRouteAddress) {
  const ses = session.fromPartition('luma-youtube-trailer');
  const profileFile = path.join(app.getPath('userData'), 'youtube-profile.json');
  let preferred = 0;
  try {
    const saved = JSON.parse(fs.readFileSync(profileFile, 'utf8'));
    if (Number.isInteger(saved) && saved >= 0 && saved < PROFILES.length) preferred = saved;
  } catch {}
  let chain = Promise.resolve(), current = null, playback = null, closed = false;
  let idleTimer, routeController, metadataUntil = 0, address = '', addressUntil = 0;

  // A single queue owns the partition. Metadata can reuse a live transport
  // but must never choose another profile or confirm playback.
  ses.webRequest.onBeforeRequest((details, callback) => {
    let allowed = false;
    try {
      const u = new URL(details.url);
      allowed = current?.ready() && u.protocol === 'https:' && !u.port && current.isAllowed(u.hostname);
    } catch {}
    callback({ cancel: !allowed });
  });
  ses.webRequest.onBeforeSendHeaders({ urls: ['https://www.youtube-nocookie.com/*', 'https://www.youtube.com/embed/*'] }, (d, cb) => {
    d.requestHeaders.Referer = 'https://liftw.ws/';
    cb({ requestHeaders: d.requestHeaders });
  });
  function dispose() {
    routeController?.abort();
    current?.stop();
    current = null;
  }
  function idle() {
    clearTimeout(idleTimer);
    if (playback || closed) return;
    const remaining = metadataUntil - Date.now();
    if (remaining > 0) idleTimer = setTimeout(idle, remaining);
    else dispose();
  }
  function shutdown() {
    closed = true;
    playback = null;
    clearTimeout(idleTimer);
    dispose();
  }
  app.once('before-quit', shutdown);
  function ensure(ticket) {
    const live = () => !closed && (ticket ? playback === ticket : !!playback || Date.now() < metadataUntil);
    const task = chain.then(async () => {
      if (!live()) return false;
      const profile = playback?.profile ?? preferred;
      if (current?.ready() && current.profile === profile) return true;
      dispose();
      if (!address || Date.now() >= addressUntil) {
        const override = !app.isPackaged && process.env.LUMA_YOUTUBE_TEST_BIND;
        routeController = new AbortController();
        try {
          address = net.isIPv4(override) ? override : await routeAddress(routeController.signal);
        } finally { routeController = null; }
        if (!live()) return false;
        if (!address) throw new Error('NO_DIRECT_NETWORK_ROUTE');
        addressUntil = Date.now() + 60000;
      }
      if (!live()) return false;
      const candidate = current = createTransport(app, ses, profile, address);
      try {
        await candidate.start();
        return live() && current === candidate && candidate.ready();
      } catch (error) {
        if (current === candidate) dispose();
        throw error;
      }
    });
    chain = task.catch(() => {});
    return task;
  }
  function attempt(order) {
    if (!order.length || closed) return Promise.resolve(false);
    clearTimeout(idleTimer);
    playback = { profile: order[0], remaining: order.slice(1), confirmed: false };
    return ensure(playback);
  }
  function begin() {
    return attempt([preferred, ...PROFILES.map((_, i) => i).filter(i => i !== preferred)]);
  }
  function next() {
    if (!playback || playback.confirmed || !playback.remaining.length) return Promise.resolve(false);
    return attempt(playback.remaining);
  }
  function playing() {
    if (!playback || playback.confirmed || !current?.ready() || current.profile !== playback.profile) return false;
    playback.confirmed = true;
    preferred = current.profile;
    try { fs.writeFileSync(profileFile, JSON.stringify(preferred)); } catch {}
    return true;
  }
  function end() {
    playback = null;
    idle();
  }
  async function fetch(url, options) {
    // Let callers read the response body before retiring an idle thumbnail session.
    metadataUntil = Date.now() + 20000;
    idle();
    if (!await ensure(null)) throw new Error('YOUTUBE_SESSION_CLOSED');
    return ses.fetch(url, options);
  }
  const canAttach = () => !!playback && current?.profile === playback.profile && current.ready();
  return { begin, next, playing, end, fetch, shutdown, canAttach };
};

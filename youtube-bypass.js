'use strict';
// ByeDPI listens only on loopback; only the isolated YouTube session uses it.
const net = require('net');
const path = require('path');
const { spawn, execFile } = require('child_process');
const { promisify } = require('util');
const execFileAsync = promisify(execFile);
const os = require('os');
const https = require('https');

// Bind this helper only to an IPv4 default route with a gateway. This keeps trailer
// traffic out of a tunnel without changing system routing or other applications.
async function physicalRouteAddress() {
  if (process.platform !== 'win32') return '';
  try {
    const exe = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
    const script = "$physical = @(Get-NetAdapter -Physical | Where-Object Status -eq 'Up' | ForEach-Object ifIndex); Get-NetRoute -AddressFamily IPv4 -DestinationPrefix '0.0.0.0/0' | Where-Object { $_.InterfaceIndex -in $physical -and $_.NextHop -ne '0.0.0.0' } | Sort-Object RouteMetric | ForEach-Object { $idx = $_.InterfaceIndex; Get-NetIPAddress -InterfaceIndex $idx -AddressFamily IPv4 | Where-Object { $_.IPAddress -notlike '169.254.*' } | ForEach-Object IPAddress }";
    const { stdout: output } = await execFileAsync(exe, ['-NoProfile','-NonInteractive','-Command',script], {encoding:'utf8', windowsHide:true, timeout:7000});
    const local = new Set(Object.values(os.networkInterfaces()).flat().filter(x => x && x.family === 'IPv4' && !x.internal).map(x => x.address));
    return output.split(/\r?\n/).map(x => x.trim()).find(x => net.isIP(x) === 4 && local.has(x)) || '';
  } catch { return ''; }
}

// A SOCKS adapter resolves only the isolated YouTube session via HTTPS DNS.
// This avoids synthetic VPN addresses when the helper uses a physical interface.
function createDnsBridge(upstreamPort, localAddress, isAllowed) {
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
        localAddress,headers:{accept:'application/dns-json'},timeout:5000,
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
    const done=()=>{socket.off('data',onData);socket.off('error',onError);socket.off('end',onEnd);};
    const onError=e=>{done();fail(e);},onEnd=()=>onError(Error('SOCKS ended'));
    const onData=chunk=>{data=Buffer.concat([data,chunk]);if(data.length>=count){socket.pause();done();if(data.length>count)socket.unshift(data.subarray(count));ok(data.subarray(0,count));}};
    socket.on('data',onData);socket.once('error',onError);socket.once('end',onEnd);socket.resume();
  });}
  return net.createServer(client=>{
    client.on('error',()=>{});client.setTimeout(12000,()=>client.destroy());
    (async()=>{
      const hello=await read(client,2);if(hello[0]!==5||!hello[1])throw Error('SOCKS greeting');
      const methods=await read(client,hello[1]);if(!methods.includes(0))throw Error('SOCKS auth');client.write(Buffer.from([5,0]));
      const head=await read(client,4);if(head[0]!==5||head[1]!==1||head[3]!==3)throw Error('SOCKS request');
      const length=(await read(client,1))[0],host=(await read(client,length)).toString('ascii').toLowerCase(),port=await read(client,2);
      if(!isAllowed(host)||port.readUInt16BE(0)!==443)throw Error('SOCKS host');
      const ip=await resolve(host);if(client.destroyed)return;
      const upstream=net.connect(upstreamPort,'127.0.0.1');upstream.on('error',()=>client.destroy());client.once('close',()=>upstream.destroy());
      await new Promise((ok,fail)=>{upstream.once('connect',ok);upstream.once('error',fail);});
      upstream.write(Buffer.from([5,1,0]));if((await read(upstream,2))[1]!==0)throw Error('SOCKS upstream auth');
      upstream.write(Buffer.from([5,1,0,1,...ip.split('.').map(Number),...port]));
      const answer=await read(upstream,4);if(answer[1]!==0||answer[3]!==1)throw Error('SOCKS upstream connect');
      await read(upstream,6);client.write(Buffer.from([5,0,0,1,0,0,0,0,0,0]));client.setTimeout(0);
      client.pipe(upstream);upstream.pipe(client);client.resume();upstream.resume();
    })().catch(()=>client.destroy());
  });
}
module.exports = function ({ app, session }) {
  let child, ses, bridge, port = 0, exited = false;
  const allowed = ['youtube.com','youtube-nocookie.com','googlevideo.com','ytimg.com','google.com','googleapis.com','gstatic.com','ggpht.com','googleusercontent.com'];
  const isAllowed = host => allowed.some(x => host === x || host.endsWith('.' + x));
  async function start() {
    const probe = net.createServer();
    await new Promise((resolve, reject) => { probe.once('error', reject); probe.listen(0, '127.0.0.1', resolve); });
    port = probe.address().port;
    await new Promise(resolve => probe.close(resolve));
    const executable = path.join(__dirname.replace(/app\.asar$/, 'app.asar.unpacked'), 'vendor', 'byedpi', 'ciadpi.exe');
    const testBind = !app.isPackaged && process.env.LUMA_YOUTUBE_TEST_BIND;
    const bind = net.isIP(testBind) ? testBind : await physicalRouteAddress();
    if (!bind) throw new Error('NO_DIRECT_NETWORK_ROUTE');
    const args = ['--ip','127.0.0.1','--port',String(port),'--no-udp', ...(bind ? ['--conn-ip',bind] : []), '-d1','-s1+s','-s3+s','-s6+s','-s9+s','-s12+s','-s15+s','-s20+s','-s30+s','-a1'];
    child = spawn(executable, args, { windowsHide:true, stdio:'ignore' });
    child.once('exit', () => { exited = true; });
    await new Promise((resolve, reject) => {
      let tries=0, done=false;
      const fail = e => { if(!done){done=true;reject(e);} };
      child.once('error', fail); child.once('exit', code=>fail(new Error('ByeDPI exited: '+code)));
      const check=()=>{ if(done)return; const s=net.connect(port,'127.0.0.1'); s.once('connect',()=>{s.destroy();done=true;resolve();}); s.once('error',()=>{s.destroy();if(++tries<30)setTimeout(check,100);else fail(new Error('ByeDPI unavailable'));}); }; check();
    });
    bridge=createDnsBridge(port, bind, isAllowed);
    await new Promise((resolve,reject)=>{bridge.once('error',reject);bridge.listen(0,'127.0.0.1',resolve);});
    const bridgePort=bridge.address().port;
    ses=session.fromPartition('luma-youtube-trailer');
    ses.webRequest.onBeforeRequest((details, callback) => {
      try { const u=new URL(details.url); callback({cancel:u.protocol !== 'https:' || !isAllowed(u.hostname)}); }
      catch { callback({cancel:true}); }
    });
    await ses.setProxy({mode:'fixed_servers',proxyRules:`socks5://127.0.0.1:${bridgePort}`});
  }
  app.on('before-quit',()=>{if(bridge)bridge.close();if(child&&!child.killed)child.kill();});
  return {start,port:()=>port,fetch:(u,o)=>ses.fetch(u,o),ready:()=>!!ses && !!child && !exited && !child.killed,dead:()=>!!child && (exited || child.killed)};
};

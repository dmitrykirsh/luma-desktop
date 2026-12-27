'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { isIPv4 } = require('node:net');
const { randomUUID } = require('node:crypto');
const { targets, limit } = require('./devices-apk');

class DeviceError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}
function requireThat(ok, code, message) { if (!ok) throw new DeviceError(code, message); }
function validHost(host) {
  return typeof host === 'string' && isIPv4(host) && /^(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)/.test(host);
}
function address(host, port) {
  requireThat(validHost(host) && Number.isInteger(port) && port > 0 && port <= 65535, 'BAD_ADDRESS',
    'Введите локальный IPv4-адрес телевизора и порт от 1 до 65535.');
  return host + ':' + port;
}
const localPath = (base, ...parts) => base && path.join(base, ...parts);
function findAdb(env = process.env) {
  const options = [
    localPath(env.ANDROID_SDK_ROOT, 'platform-tools'), localPath(env.ANDROID_HOME, 'platform-tools'),
    localPath(env.LOCALAPPDATA, 'Android', 'Sdk', 'platform-tools'), 'C:\\Android\\sdk\\platform-tools',
    ...(env.PATH || '').split(path.delimiter)
  ];
  for (const dir of options) {
    if (!dir || !/^[a-z]:[\\/]/i.test(dir)) continue;
    const exe = path.join(dir, 'adb.exe');
    try {
      if (!fs.statSync(exe).isFile()) continue;
      const metadata = fs.readFileSync(path.join(dir, 'source.properties'), 'utf8');
      if (!/^Pkg\.Revision\s*=\s*(?:3[0-9]|[4-9][0-9])\./m.test(metadata)) continue;
      if (['AdbWinApi.dll', 'AdbWinUsbApi.dll'].every(name => fs.statSync(path.join(dir, name)).isFile())) return exe;
    } catch { /* Continue with the next local SDK. */ }
  }
}

function run(exe, args, { timeout = 12000, binary = false, input } = {}) {
  requireThat(exe, 'NO_ADB', 'Установите Android SDK Platform-Tools и повторите поиск.');
  return new Promise((resolve, reject) => {
    const child = spawn(exe, args, { shell: false, windowsHide: true, cwd: path.dirname(exe), stdio: 'pipe' });
    const chunks = [];
    let size = 0, stderr = '', stopped = false;
    const stop = () => {
      stopped = true;
      child.kill();
      reject(new DeviceError('TIMEOUT', 'Телевизор не ответил вовремя. Проверьте подключение и повторно прочитайте версии.'));
    };
    const timer = setTimeout(stop, timeout);
    child.stdout.on('data', chunk => {
      size += chunk.length;
      if (size > (binary ? limit : 512 * 1024)) return stop();
      chunks.push(chunk);
    });
    child.stderr.on('data', chunk => { if (stderr.length < 8192) stderr += chunk.toString(); });
    child.stdin.on('error', () => {}); // adb may finish before consuming an expired pairing code.
    child.stdin.end(input);
    child.once('error', () => {
      clearTimeout(timer);
      reject(new DeviceError('NO_ADB', 'Не удалось запустить Android SDK Platform-Tools.'));
    });
    child.once('close', code => {
      clearTimeout(timer);
      if (stopped) return;
      if (code !== 0) {
        if (/unauthorized/i.test(stderr)) return reject(unauthorized());
        return reject(new DeviceError('OFFLINE', 'Команда ADB не выполнена. Проверьте подключение и разрешение на телевизоре.'));
      }
      const result = Buffer.concat(chunks);
      resolve(binary ? result : result.toString('utf8').replace(/\r/g, '').trim());
    });
  });
}
function unauthorized() {
  return new DeviceError('UNAUTHORIZED', 'Подтвердите доступ на телевизоре, затем нажмите «Подключиться» ещё раз.');
}
function listTransports(output) {
  const items = [];
  for (const line of output.split('\n')) {
    const m = /^(\S{1,160})\s+(device|unauthorized|offline)\b.*\btransport_id:(\d{1,12})\b/.exec(line);
    if (!m) continue;
    const host = m[1].split(':')[0], model = line.match(/\bmodel:([\w.-]{1,60})/)?.[1].replace(/_/g, ' ');
    const network = validHost(host);
    if (!network && m[1].includes(':')) continue;
    items.push({ serial: m[1], state: m[2], transport: m[3],
      name: model || 'Android · ADB', ...(network && { host, port: Number(m[1].split(':')[1]) }) });
  }
  return items;
}
function mdnsServices(output) {
  const items = new Map();
  for (const line of output.split('\n')) {
    const m = /\b_adb(?:-tls-(connect|pairing))?\._tcp\.?\s+([\d.]+):(\d{1,5})\s*$/.exec(line);
    if (!m || !validHost(m[2]) || +m[3] < 1 || +m[3] > 65535) continue;
    const device = items.get(m[2]) || { name: 'Android · Wi-Fi', kind: 'adb', source: 'mDNS', host: m[2] };
    if (m[1] === 'pairing') device.pairPort = +m[3];
    else if (!device.port || m[1] === 'connect') device.port = +m[3];
    items.set(m[2], device);
  }
  return [...items.values()];
}

// All strings sent to the device are fixed here. No IPC payload is interpreted as shell input.
const front = 'dumpsys activity activities | grep -m 1 -E "topResumedActivity=|mResumedActivity:|ResumedActivity:"';
const focused = 'dumpsys window windows | grep -m 1 -E "mCurrentFocus=|mFocusedApp="';
const probes = {
  user: 'am get-current-user', model: 'getprop ro.product.model', sdk: 'getprop ro.build.version.sdk',
  abi: 'getprop ro.product.cpu.abilist', features: 'pm list features | grep -E "android.software.leanback|android.hardware.type.television"',
  characteristics: 'getprop ro.build.characteristics',
  homeRole: 'dumpsys role',
  resolved: 'cmd package resolve-activity --brief -a android.intent.action.MAIN -c android.intent.category.HOME',
  enabled: 'settings get secure accessibility_enabled', services: 'settings get secure enabled_accessibility_services',
  access: 'appops get ws.luma.launcher ACCESS_RESTRICTED_SETTINGS',
  free: 'df -k /data | tail -1', front, focused
};
for (const [app, target] of Object.entries(targets)) {
  probes[app + 'Path'] = 'pm path --user 0 ' + target.package;
  probes[app] = 'dumpsys package ' + target.package + ' | grep -E "versionName=|versionCode=" | head -2';
}
const probe = Object.entries(probes).map(([key, cmd]) => 'echo __LUMA_' + key + '__; ' + cmd).join('; ') + '; echo __LUMA_END__';
const pkgFrom = line => line?.match(/\b([a-zA-Z0-9_.]+)\/[a-zA-Z0-9_.$]+/)?.[1];
const homes = new Set([
  'com.google.android.apps.tv.launcherx', 'com.google.android.tvlauncher', 'com.android.tv.launcher',
  'com.google.android.leanbacklauncher', 'com.android.launcher3', 'com.google.android.apps.tv.dreamx',
  'com.android.systemui', 'com.android.tv.settings', 'com.android.settings', targets.launcher.package
]);
function decode(raw, ref) {
  const f = Object.create(null);
  for (const match of raw.matchAll(/^__LUMA_(\w+)__\n([\s\S]*?)(?=^__LUMA_\w+__$)/gm)) f[match[1]] = match[2].trim();
  requireThat(f.user === '0', 'PROFILE', 'Для установки переключитесь на основной профиль Android TV.');
  requireThat(/feature:android\.(?:software\.leanback|hardware\.type\.television)/.test(f.features) ||
    /\btv\b/.test(f.characteristics), 'NOT_TV', 'Это устройство не распознано как Android TV. Выберите телевизор.');
  requireThat(/^\d{1,3}$/.test(f.sdk) && +f.sdk >= 24, 'SDK', 'Для установки нужен Android TV 7 или новее.');
  const name = f.model?.replace(/[^\p{L}\d +()._-]/gu, '').trim().slice(0, 60);
  requireThat(name && name !== 'unknown', 'IDENTITY', 'Не удалось проверить модель телевизора.');
  const device = { id: ref.id, name, sdk: +f.sdk, ...(ref.host && { host: ref.host }) };
  const paths = {};
  for (const [app, target] of Object.entries(targets)) {
    const location = f[app + 'Path'] || '';
    const p = /^package:(\/data\/app\/(?:[a-zA-Z0-9_~+=-]+\/)?([\w.]+)-[a-zA-Z0-9_~+=-]+\/base\.apk)$/m.exec(location);
    const code = /\bversionCode=(\d+)/.exec(f[app]);
    const version = /\bversionName=([\w.+-]{1,40})/.exec(f[app]);
    if (location || code) {
      requireThat(p && p[2] === target.package && code && version, 'PACKAGE', 'Не удалось проверить установленное приложение ' + target.prefix + '.');
      paths[app] = p[1];
      device[app] = version[1];
      device[app + 'Code'] = Number(code[1]);
    } else device[app] = null;
  }
  // Toybox grep -m 1 can stop before its -A context. Parse only the owner
  // user block and its HOME role, even on firmware that resolves HOME to Google.
  const roles = f.homeRole || '';
  const owner = roles.includes('user_id=') ? /\buser_id=0\b([\s\S]*?)(?=\buser_id=|$)/.exec(roles)?.[1] : roles;
  const homeBlock = /\bname=android\.app\.role\.HOME\b([^}]*)/.exec(owner)?.[1];
  const role = /holders=\[?([\w.]+)/.exec(homeBlock)?.[1];
  const home = role || pkgFrom(f.resolved);
  device.home = home ? home === targets.launcher.package : null;
  const services = f.services?.split(':') || [];
  const listed = services.some(entry => /^ws\.luma\.launcher\/(?:ws\.luma\.launcher)?\.HomeKeyService$/.test(entry));
  device.service = /^(0|1|null)$/.test(f.enabled) && f.services !== undefined ? f.enabled === '1' && listed : null;
  const access = /ACCESS_RESTRICTED_SETTINGS:\s*(\w+)/i.exec(f.access)?.[1];
  device.restricted = access ? /^(deny|ignore)$/.test(access) : null;
  if (device.restricted) device.service = false;
  const active = pkgFrom(f.front) || pkgFrom(f.focused);
  if (active) device.foreground = active;
  device.watch = active ? !(homes.has(active) || active === home || active === pkgFrom(f.resolved)) : null;
  const free = /^\S+\s+\d+\s+\d+\s+(\d+)\s/.exec(f.free)?.[1];
  return { device, paths, abis: (f.abi || '').split(','), free: free ? +free * 1024 : null };
}

class Adb {
  constructor(exe = findAdb(), invoke = run) {
    this.exe = exe;
    this.call = (args, opts) => invoke(this.exe, args, opts);
    this.candidates = new Map();
  }
  async discover() {
    if (!this.exe) this.exe = findAdb();
    this.candidates.clear();
    const [transports, services] = await Promise.all([
      this.call(['devices', '-l']), this.call(['mdns', 'services'], { timeout: 3500 }).catch(() => '')
    ]);
    const results = [];
    for (const item of listTransports(transports)) {
      if (item.state === 'offline') continue;
      const id = randomUUID();
      this.candidates.set(id, item);
      results.push({ id, name: item.name, kind: 'adb', host: item.host, port: item.port, source: 'ADB' });
    }
    for (const item of mdnsServices(services)) {
      const match = results.find(d => d.host === item.host && d.port === item.port);
      if (!match) results.push(item);
      else if (item.pairPort) match.pairPort = item.pairPort;
    }
    return results;
  }
  async pair({ host, port, code }) {
    const endpoint = address(host, port);
    requireThat(typeof code === 'string' && /^\d{6}$/.test(code), 'PAIR_CODE', 'Введите шестизначный код с телевизора.');
    const output = await this.call(['pair', endpoint], { input: code + '\n', timeout: 35000 }).catch(() => '');
    requireThat(/Successfully paired/i.test(output), 'PAIR_FAILED', 'Сопряжение не удалось. Получите на ТВ новый код и проверьте порт сопряжения.');
    return {};
  }
  async connect({ id, host, port }) {
    let candidate = this.candidates.get(id);
    let disconnect = false;
    if (!id) {
      const endpoint = address(host, port);
      const previous = listTransports(await this.call(['devices', '-l'])).find(item => item.serial === endpoint);
      if (previous?.state === 'device') candidate = previous;
      else {
        const result = await this.call(['connect', endpoint], { timeout: 35000 });
        disconnect = !previous && /^connected to\b/i.test(result);
        if (/failed to authenticate|unauthorized/i.test(result)) throw unauthorized();
        candidate = { serial: endpoint };
      }
    }
    const list = listTransports(await this.call(['devices', '-l']));
    const ref = candidate && list.find(item => item.serial === candidate.serial &&
      (!candidate.transport || candidate.transport === item.transport));
    requireThat(ref && ref.state !== 'offline', 'OFFLINE', 'Телевизор недоступен. Проверьте адрес и порт подключения, затем повторите поиск.');
    if (ref.state === 'unauthorized') throw unauthorized();
    return { ...ref, id: randomUUID(), disconnect };
  }
  // Pin all operations to the same live transport. A host:port can be reused by another TV.
  send(ref, args, options) { return this.call(['-t', ref.transport, ...args], options); }
  async inspect(ref) {
    const list = listTransports(await this.call(['devices', '-l']));
    requireThat(list.some(x => x.transport === ref.transport && x.serial === ref.serial && x.state === 'device'),
      'OFFLINE', 'Соединение с телевизором изменилось. Подключитесь заново и проверьте версии.');
    return decode(await this.send(ref, ['shell', probe], { timeout: 22000 }), ref);
  }
  readApk(ref, apk) { return this.send(ref, ['exec-out', 'cat', apk], { binary: true, timeout: 60000 }); }
  async install(ref, file) {
    const result = await this.send(ref, ['install', '--no-incremental', '-r', '--user', '0', file], { timeout: 140000 });
    requireThat(/^Success\s*$/m.test(result), 'INSTALL', 'Android не подтвердил установку. Проверьте экран ТВ и обновите сведения.');
  }
  async action(ref, name) {
    const commands = {
      home: 'cmd package set-home-activity --user 0 ws.luma.launcher/.MainActivity',
      details: 'am start -a android.settings.APPLICATION_DETAILS_SETTINGS -d package:ws.luma.launcher',
      service: 'am start -a android.settings.ACCESSIBILITY_SETTINGS',
      test: 'input keyevent KEYCODE_HOME'
    };
    requireThat(Object.hasOwn(commands, name), 'ACTION', 'Неизвестное действие.');
    const result = await this.send(ref, ['shell', commands[name]]);
    requireThat(!/error|not found|exception|failure/i.test(result), 'POLICY', 'Телевизор отклонил действие. Проверьте системные настройки на ТВ.');
  }
  async forget(ref) {
    // Never reset the global ADB server or release transports owned by Android Studio.
    if (!ref.disconnect || !ref.host) return;
    const list = listTransports(await this.call(['devices', '-l']));
    if (list.some(item => item.serial === ref.serial && item.transport === ref.transport)) {
      await this.call(['disconnect', address(ref.host, ref.port)]);
    }
  }
}
module.exports = { Adb, DeviceError, requireThat, address, validHost, decode, listTransports, mdnsServices };

'use strict';
const fs = require('node:fs/promises');
const path = require('node:path');
const { fileURLToPath } = require('node:url');
const { randomUUID } = require('node:crypto');
const { setTimeout: delay } = require('node:timers/promises');
const { Adb, DeviceError, requireThat, validHost } = require('./devices-adb');
const { targets, verifyApk } = require('./devices-apk');
const { releases, links, digest, electronFetch } = require('./devices-releases');

const actions = {
  home: 'Назначить Luma Launcher главным экраном? Google TV останется доступен.',
  service: 'Открыть настройки специальных возможностей? Служба Luma Launcher получает события кнопок пульта и смены окон. Её включение нужно подтвердить на ТВ.',
  details: 'Открыть сведения о Luma Launcher? Если Android ограничил доступ, проверьте пункт «Разрешить ограниченные настройки» на ТВ.',
  test: 'Проверить «Домой»? Телевизор перейдёт на главный экран.'
};
const keys = {
  discover: '', releases: '', open: 'app', pair: 'host port code', connect: 'host port',
  inspect: 'id', plan: 'id tv launcher', execute: 'planId', action: 'id action', forget: 'id'
};
function validate(op, args) {
  const shape = op === 'connect' && args?.id ? 'id' : keys[op];
  requireThat(typeof op === 'string' && Object.hasOwn(keys, op) && args && Object.getPrototypeOf(args) === Object.prototype &&
    Object.keys(args).sort().join(' ') === shape.split(' ').sort().join(' ') &&
    (!('id' in args) || typeof args.id === 'string') && (!('planId' in args) || typeof args.planId === 'string') &&
    (op !== 'open' || typeof args.app === 'string' && Object.hasOwn(links, args.app)) &&
    (op !== 'action' || typeof args.action === 'string' && Object.hasOwn(actions, args.action)) &&
    (op !== 'plan' || typeof args.tv === 'boolean' && typeof args.launcher === 'boolean' && (args.tv || args.launcher)),
  'REQUEST', 'Проверьте выбранное устройство и действие.');
}
function checkIdle(device) {
  requireThat(device.watch === false, 'BUSY', device.watch ? 'На телевизоре открыто другое приложение. Вернитесь на главный экран и повторите проверку.'
    : 'Не удалось определить активное приложение. Откройте главный экран телевизора и повторите проверку.');
}
function checkTarget(info, apk) {
  const { device, abis } = info;
  requireThat(device.sdk >= apk.minSdk && (!apk.abis.length || apk.abis.some(abi => abis.includes(abi))),
    'INCOMPATIBLE', 'Этот выпуск не подходит для версии Android или процессора телевизора.');
  const current = device[apk.app + 'Code'];
  requireThat(!current || current < apk.code, 'DOWNGRADE', current === apk.code ?
    'Эта версия уже установлена. Обновите сведения о телевизоре.' : 'Установленная версия новее. Понижение версии заблокировано.');
}
function snapshot(info) {
  const { tvCode, launcherCode } = info.device;
  return JSON.stringify([tvCode, launcherCode, info.paths.tv, info.paths.launcher]);
}
async function stage(dir, apk, callback) {
  const temp = await fs.mkdtemp(path.join(dir, 'luma-device-'));
  const file = path.join(temp, 'release.apk');
  try {
    await fs.writeFile(file, apk.data, { flag: 'wx', mode: 0o600 });
    requireThat(digest(await fs.readFile(file)) === apk.sha256, 'HASH', 'Файл загрузки изменился. Установка остановлена.');
    return await callback(file);
  } finally {
    await fs.rm(file, { force: true }).catch(() => {});
    await fs.rmdir(temp).catch(() => {});
  }
}

function createHub({ adb, sync, catalog, confirm, open, dir, wait = delay }) {
  const refs = new Map(), pending = new Map();
  let busy = false;
  function clearPlans() {
    for (const plan of pending.values()) clearTimeout(plan.timer);
    pending.clear();
  }
  async function inspect(ref) {
    const current = await adb.inspect(ref);
    const { name, sdk } = current.device;
    requireThat(!ref.verified || ref.verified === name + '/' + sdk, 'OFFLINE',
      'Сведения об устройстве изменились. Подключитесь к телевизору заново.');
    ref.verified = name + '/' + sdk;
    return current;
  }
  async function verifyInstalled(ref, info, app, exactHash) {
    if (!info.paths[app]) {
      requireThat(!exactHash, 'RESULT_UNKNOWN', 'Приложение не обнаружено после установки. Проверьте версии на телевизоре.');
      return;
    }
    const data = await adb.readApk(ref, info.paths[app]);
    const installed = verifyApk(data, app);
    requireThat(installed.version === info.device[app] && installed.code === info.device[app + 'Code'] &&
      (!exactHash || digest(data) === exactHash), 'PACKAGE_CHANGED', 'Версия или подпись приложения изменилась. Обновите сведения о ТВ.');
  }
  async function plan(ref, args) {
    clearPlans();
    const info = await inspect(ref);
    checkIdle(info.device);
    const apps = Object.keys(targets).filter(key => args[key]);
    const apks = [];
    for (const app of apps) {
      const apk = await catalog.apk(app);
      checkTarget(info, apk);
      await verifyInstalled(ref, info, app);
      apks.push(apk);
    }
    const needed = apks.reduce((n, item) => n + item.size * 3, 32 * 1024 * 1024);
    requireThat(info.free && info.free >= needed, 'NO_SPACE', info.free === null ?
      'Не удалось проверить свободное место на телевизоре.' : 'Освободите место на телевизоре и повторите проверку.');
    const planId = randomUUID();
    const ttl = 120000;
    const timer = setTimeout(() => pending.delete(planId), ttl);
    timer.unref();
    pending.set(planId, { apks, id: ref.id, initial: snapshot(info), expires: Date.now() + ttl, needed, timer });
    const items = apks.map(({ app, version, size }) => ({ app, version, size }));
    return { planId, items, name: info.device.name };
  }
  async function execute(ref, request) {
    clearPlans();
    let info = await inspect(ref);
    checkIdle(info.device);
    const summary = request.apks.map(apk => targets[apk.app].prefix + ' ' + apk.version).join(', ');
    await confirm(info.device, 'Установить ' + summary + '? Приложения могут перезапуститься. Данные и настройки сохранятся.');
    requireThat(Date.now() < request.expires, 'EXPIRED', 'План устарел. Повторите проверку версий.');
    info = await inspect(ref);
    requireThat(info.free >= request.needed, 'NO_SPACE', 'Недостаточно места для установки на ТВ.');
    let expected = request.initial;
    for (const apk of request.apks) {
      requireThat(snapshot(info) === expected, 'STALE', 'Установленные версии изменились. Повторите проверку.');
      checkTarget(info, apk);
      await verifyInstalled(ref, info, apk.app);
    }
    for (const apk of request.apks) {
      info = await inspect(ref);
      checkIdle(info.device);
      requireThat(snapshot(info) === expected, 'STALE', 'Установленные версии изменились. Повторите проверку.');
      const previous = info;
      await stage(dir, apk, async file => {
        try {
          await adb.install(ref, file);
          info = await inspect(ref);
          await verifyInstalled(ref, info, apk.app, apk.sha256);
        } catch {
          throw new DeviceError('RESULT_UNKNOWN', 'Установка ' + targets[apk.app].prefix + ' не подтверждена. Проверьте версии перед повторным запуском.');
        }
      });
      const other = apk.app === 'tv' ? 'launcher' : 'tv';
      requireThat(previous.paths[other] === info.paths[other] && previous.device[other + 'Code'] === info.device[other + 'Code'],
        'STALE', 'Второе приложение изменилось во время установки. Проверьте версии перед продолжением.');
      expected = snapshot(info);
    }
    return { device: info.device };
  }
  async function act(ref, action) {
    const info = await inspect(ref);
    checkIdle(info.device);
    requireThat(info.device.launcher, 'NO_LAUNCHER', 'Сначала установите Luma Launcher.');
    await confirm(info.device, actions[action]);
    await verifyInstalled(ref, info, 'launcher');
    const before = await inspect(ref);
    requireThat(snapshot(before) === snapshot(info), 'STALE', 'Сведения о лаунчере изменились. Проверьте состояние ТВ.');
    checkIdle(before.device);
    await adb.action(ref, action);
    if (action === 'test') {
      await wait(2300);
      const first = await inspect(ref);
      await wait(2800);
      const { device } = await inspect(ref);
      const passed = [first.device, device].every(item => item.foreground === targets.launcher.package);
      return { device, passed, message: passed ? 'Luma Launcher остался на экране. Проверьте также физическую кнопку пульта.'
        : 'Открытие Luma Launcher не подтверждено. Проверьте главный экран и службу пульта.' };
    }
    const { device } = await inspect(ref);
    const message = action === 'details' ? 'Проверьте ограниченные настройки Luma Launcher на телевизоре.'
      : action === 'service' ? 'Выберите Luma Launcher на телевизоре и подтвердите включение службы пульта.'
      : device.home ? 'Luma назначена главным экраном. Проверьте кнопку «Домой».'
      : 'Назначение не подтверждено. Проверьте выбор главного экрана в настройках телевизора.';
    return { device, message };
  }

  async function perform(op, args) {
    if (op === 'open') { await open(links[args.app]); return {}; }
    if (op === 'releases') return catalog.list();
    if (op === 'discover') {
      const [service, nearby] = await Promise.allSettled([adb.discover(), sync.discoverDevices()]);
      const ready = service.status === 'fulfilled';
      const devices = [...(service.value || [])];
      for (const peer of nearby.value || []) {
        if (!validHost(peer.host)) continue;
        const existing = devices.find(item => item.host === peer.host);
        if (existing && peer.kind === 'tv') existing.name = peer.name;
        else if (existing && peer.kind === 'android') continue;
        else devices.push(peer);
      }
      devices.sort((a, b) => Number(Boolean(b.host)) - Number(Boolean(a.host)));
      return { devices, adbAvailable: ready, ...(!ready && { hint: 'Установите Android SDK Platform-Tools. Добавьте папку platform-tools в PATH или в папку Android SDK. Затем перезапустите Luma.' }) };
    }
    if (op === 'pair') return adb.pair(args);
    if (op === 'connect') {
      const ref = await adb.connect(args);
      const existing = [...refs.values()].find(old => old.transport === ref.transport && old.serial === ref.serial);
      const live = existing || ref;
      let info;
      try { info = await inspect(live); }
      catch (e) { if (!existing) await adb.forget(ref).catch(() => {}); throw e; }
      refs.set(live.id, live);
      return { device: info.device };
    }
    const request = pending.get(args.planId);
    if (op === 'execute') requireThat(request && request.expires > Date.now(), 'EXPIRED', 'План устарел. Повторите проверку версий.');
    const ref = refs.get(request?.id || args.id);
    requireThat(ref, 'OFFLINE', 'Сначала подключитесь к телевизору.');
    if (op === 'inspect') return { device: (await inspect(ref)).device };
    if (op === 'plan') return plan(ref, args);
    if (op === 'execute') return execute(ref, request);
    if (op === 'action') return act(ref, args.action);
    if (op === 'forget') {
      clearPlans();
      refs.delete(ref.id);
      await adb.forget(ref).catch(() => {});
      return {};
    }
  }
  return async (op, args = {}) => {
    const exclusive = !['discover', 'releases', 'open'].includes(op);
    try {
      validate(op, args);
      if (exclusive) requireThat(!busy, 'PENDING', 'Дождитесь завершения предыдущей операции.');
      if (exclusive) busy = true;
      try { return { ok: true, ...await perform(op, args) }; }
      finally { if (exclusive) busy = false; }
    } catch (e) {
      if (e instanceof DeviceError || e.code === 'SIGNATURE_MISMATCH') return { ok: false, code: e.code, error: e.message };
      return { ok: false, code: 'FAILED', error: 'Действие не выполнено. Проверьте сеть и обновите сведения о телевизоре.' };
    }
  };
}

function trusted(event, win) {
  try {
    if (!win || win.isDestroyed() || event.sender !== win.webContents || event.senderFrame !== win.webContents.mainFrame) return false;
    const url = new URL(event.senderFrame.url);
    return url.protocol === 'file:' && !url.host && fileURLToPath(url) === path.join(__dirname, 'renderer', 'index.html');
  } catch { return false; }
}
function setup({ ipcMain, app, shell, dialog, getWindow, sync, net }) {
  let hub;
  ipcMain.handle('devices:request', (event, op, args) => {
    if (!trusted(event, getWindow())) return { ok: false, code: 'FORBIDDEN', error: 'Откройте настройки в главном окне Luma.' };
    if (!hub) hub = createHub({
      adb: new Adb(), sync, dir: app.getPath('temp'), open: url => shell.openExternal(url),
      catalog: releases(electronFetch(net)),
      confirm: async (device, message) => {
        const win = getWindow();
        const result = await dialog.showMessageBox(win, {
          type: 'question', buttons: ['Отмена', 'Подтвердить'], defaultId: 0, cancelId: 0, noLink: true,
          title: 'Устройства Luma', message: [device.name, device.host || 'ADB'].join(' · '), detail: message
        });
        requireThat(result.response === 1 && getWindow() === win && !win.isDestroyed(), 'CANCELLED', 'Вы отменили действие на телевизоре.');
      }
    });
    return hub(op, args);
  });
}
module.exports = { setup, createHub, trusted };

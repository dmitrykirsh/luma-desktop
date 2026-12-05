'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');

if (process.type === 'browser') {
  const { app, BrowserWindow } = require('electron');
  app.setPath('userData', fs.mkdtempSync(path.join(tmpdir(), 'luma-overview-page-test-')));
  verify(app, BrowserWindow).then(() => app.exit(), error => { console.error(error); app.exit(1); });
} else {
  const { spawnSync } = require('node:child_process');
  const run = spawnSync(require('electron/index.js'), [__filename], { stdio: 'inherit', windowsHide: true, timeout: 15000 });
  assert.ifError(run.error);
  assert.equal(run.status, 0);
}

async function verify(app, BrowserWindow) {
  await app.whenReady();
  const win = new BrowserWindow({ show: false, webPreferences: { offscreen: true } });
  const html = '<meta charset="utf-8">' +
    '<div class="CKgc1d"><h2 role="heading">Обзор от ИИ</h2><div class="pWvJNd">' +
    '<div class="mZJni"><div>Вот <span style="display:block">[Начало выделения]</span>несколько фильмов о выживании на острове<span style="display:block">[Конец выделения]</span>:</div>' +
    '<h3>Классика и драма</h3><ul><li><span role="button">Изгой</span> (2000) — герой выживает на острове после авиакатастрофы.</li></ul>' +
    '<div><cite>Okko</cite></div><div>+2</div><g-scrolling-carousel><div>Лучшие фильмы про острова</div><div>Просмотров: 500 · YouTube</div></g-scrolling-carousel>' +
    '<div><strong>Приключения</strong></div><div><span role="button">Шесть дней, семь ночей</span></div><div>(1998) — пилот и его пассажирка вынужденно садятся на остров.</div>' +
    '<div>Какое настроение ищете? Могу сузить подборку.</div></div><div>ИИ может ошибаться. Проверяйте его ответы.</div>' +
    '</div><div class="ofHStc">Реклама за пределами ответа.</div></div>';
  await win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html));
  const script = fs.readFileSync(path.join(__dirname, '../google-public-overview-page.js'), 'utf8');
  const view = await win.webContents.executeJavaScript('(() => {\n' +
    'const location = { origin: "https://www.google.com", pathname: "/search" };\n' +
    'const module = { exports: {} };\n' + script + '\nreturn module.exports.readOverviewPage();\n})()');
  assert.deepEqual(view, {
    present: true,
    text_blocks: [
      { type: 'paragraph', answer: 'Вот несколько фильмов о выживании на острове:' },
      { type: 'header', answer: 'Классика и драма' },
      { type: 'paragraph', answer: 'Изгой (2000) — герой выживает на острове после авиакатастрофы.' },
      { type: 'header', answer: 'Приключения' },
      { type: 'paragraph', answer: 'Шесть дней, семь ночей (1998) — пилот и его пассажирка вынужденно садятся на остров.' },
      { type: 'paragraph', answer: 'Какое настроение ищете? Могу сузить подборку.' }
    ]
  });
  win.destroy();
}

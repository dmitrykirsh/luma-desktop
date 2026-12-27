'use strict';
/* ================= Обновления ================= */
const UPD = { s: { status: 'idle', current: '', version: '', notes: '', percent: 0, error: '', checkedAt: 0 } };
const updLive = () => ['available', 'ready'].includes(UPD.s.status);

function updBanner() {
  const s = UPD.s, el = $('#updBanner');
  document.body.classList.toggle('has-update', updLive());
  if (!updLive() || state.updSkip === s.version) { el.classList.add('hidden'); return; }
  const ready = s.status === 'ready';
  el.innerHTML = `<div class="ub-ico"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.5-5.8M20 4v5h-5"/></svg></div>
    <div class="ub-t" role="status"><b>${ready ? 'Обновление готово' : 'Доступна новая версия'}</b><span>Luma ${esc(s.version)}</span></div>
    <button class="btn primary" type="button" id="ubGo">${ready ? 'Перезапустить' : 'Обновить'}</button>
    <button class="ub-x" type="button" id="ubLater" aria-label="Напомнить позже" title="Напомнить позже">${ico('x')}</button>`;
  el.classList.remove('hidden');
  $('#ubGo').onclick = () => (ready ? window.lift.updateInstall() : (go({ name: 'settings', tab: 'about' }), window.lift.updateDownload()));
  $('#ubLater').onclick = () => { state.updSkip = s.version; persist('updSkip'); el.classList.add('hidden'); };
}

function paintUpdateCard() {
  const box = $('#updCard'); if (!box) return;
  const s = UPD.s, when = s.checkedAt ? new Date(s.checkedAt).toLocaleString('ru', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : '';
  let head, body = '', btn = '';
  if (s.status === 'dev') { head = 'Режим разработки'; body = 'Проверка обновлений работает в установленной версии.'; }
  else if (s.status === 'checking') { head = 'Проверяем обновления…'; body = '<div class="spin" style="width:22px;height:22px;border-width:2px"></div>'; }
  else if (s.status === 'available') { head = `Доступна версия ${esc(s.version)}`; body = s.notes ? `<pre class="upd-notes">${esc(s.notes)}</pre>` : ''; btn = '<button class="btn primary" id="updDl">Скачать и установить</button>'; }
  else if (s.status === 'downloading') { head = `Скачиваем версию ${esc(s.version)}…`; body = `<div class="upd-bar"><i style="width:${s.percent}%"></i></div><span class="hint">${s.percent}%</span>`; }
  else if (s.status === 'ready') { head = `Версия ${esc(s.version)} готова к установке`; body = '<p class="hint">Luma закроется, поставит обновление и запустится снова. Ваши данные сохранятся.</p>'; btn = '<button class="btn primary" id="updInstall">Перезапустить и установить</button>'; }
  else if (s.status === 'error') { head = 'Не получилось проверить обновления'; body = `<p class="hint bad">${esc(s.error || 'Неизвестная ошибка')}</p>${s.detail ? `<p class="hint" style="margin:0">${esc(s.detail)}</p>` : ''}`; btn = '<button class="btn ghost" id="updCheck">Повторить</button>'; }
  else if (s.status === 'none') { head = 'У вас последняя версия'; body = `<p class="hint">Проверено ${esc(when)}</p>`; btn = '<button class="btn ghost" id="updCheck">Проверить ещё раз</button>'; }
  else { head = 'Обновления'; body = '<p class="hint">Luma проверяет обновления при запуске и раз в 6 часов.</p>'; btn = '<button class="btn ghost" id="updCheck">Проверить обновления</button>'; }
  box.innerHTML = `<div class="sl"><div class="sr"><div class="sr-t"><b>Обновления</b><small>Текущая версия: Luma ${esc(s.current)}. Новые версии берутся из репозитория проекта на GitHub.</small></div></div><div class="sr"><div class="upd-main sr-t"><b>${head}</b>${body}</div><div class="sr-a">${btn}</div></div></div>`;
  const on = (id, fn) => { const b = $('#' + id); if (b) b.onclick = fn; };
  on('updCheck', () => window.lift.updateCheck());
  on('updDl', () => window.lift.updateDownload());
  on('updInstall', () => window.lift.updateInstall());
}

window.lift.onUpdateState((s) => { UPD.s = s; updBanner(); if (currentRoute?.name === 'settings') paintUpdateCard(); });
window.lift.updateState().then((s) => { UPD.s = s; updBanner(); if (currentRoute?.name === 'settings') paintUpdateCard(); });

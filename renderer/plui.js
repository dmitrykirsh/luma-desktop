/* Плеер Luma: собственные элементы управления поверх встроенного плеера.
   Видео, озвучку и качество ведёт плеер сайта; мы читаем его состояние (мост playertheme/theme.js) и отправляем команды.
   Родной интерфейс плеера скрыт, поэтому полный экран, громкость, перемотка и меню — только наши. */
const PL = (() => {
  const frame = () => $('#plFrame');
  const ic = (d, cls = '') => `<svg viewBox="0 0 24 24" class="${cls}" aria-hidden="true">${d}</svg>`;
  const IC = {
    play: ic('<path d="M8 5.2v13.6a1 1 0 0 0 1.5.85l11-6.8a1 1 0 0 0 0-1.7l-11-6.8A1 1 0 0 0 8 5.2z"/>'),
    pause: ic('<rect x="6" y="4.5" width="4.4" height="15" rx="1.4"/><rect x="13.6" y="4.5" width="4.4" height="15" rx="1.4"/>'),
    back: ic('<path d="M3.5 12a8.5 8.5 0 1 0 2.7-6.2"/><path d="M3 3.8v4.7h4.7"/>'),
    fwd: ic('<path d="M20.5 12a8.5 8.5 0 1 1-2.7-6.2"/><path d="M21 3.8v4.7h-4.7"/>'),
    vol: ic('<path d="M4 9.5v5h3.5l4.5 3.8V5.7L7.500 9.500z" fill="currentColor" stroke="none"/><path d="M15.500 9a4 4 0 0 1 0 6M18 6.500a7.500 7.500 0 0 1 0 11"/>'),
    vol1: ic('<path d="M4 9.5v5h3.5l4.5 3.8V5.7L7.500 9.500z" fill="currentColor" stroke="none"/><path d="M15.500 9a4 4 0 0 1 0 6"/>'),
    mute: ic('<path d="M4 9.5v5h3.5l4.5 3.8V5.7L7.500 9.500z" fill="currentColor" stroke="none"/><path d="M16 9.500l5 5M21 9.500l-5 5"/>'),
    fs: ic('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'),
    fsOff: ic('<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>'),
    fit: ic('<rect x="3" y="6" width="18" height="12" rx="2.5"/><path d="M8 10l-2 2 2 2M16 10l2 2-2 2"/>'),
    snd: ic('<path d="M12 4a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V7a3 3 0 0 0-3-3z"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/>'),
    cc: ic('<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 10.200a2.400 2.400 0 1 0 0 3.600M17 10.200a2.400 2.400 0 1 0 0 3.600"/>'),
    timer: ic('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
    check: ic('<path d="M5 12.500l4.500 4.500L19 7.500"/>')
  };

  let S = null, volApplied = false, qualityApplied = false, voiceApplied = false, started = false, resumeAt = 0, idleT = 0, lastPoke = 0, seeking = false, seekRatio = 0, clickT = 0, nextCancelled = false, nextTotal = 0, pop = null;
  let row = null, cache = {}, subtitleOffset=0, skipKey='', skipTimes=[], skipDone=new Set();
  const send = (c, extra) => {
    const m = Object.assign({ luma: 'cmd', c }, extra);
    if (playing?.isTorr) { try { window.__torrDriver?.(c, m); } catch {} return; }
    // Kodik receives commands through the main-process bridge. Sending the
    // same toggle to its top frame as well immediately undoes pause/play.
    if (playing?.watch?.source !== 'external' || playing?.kodikDirect) {
      try { frame().contentWindow.postMessage(m, '*'); } catch {}
    }
    // Kodik из Animeon может поместить <video> уровнем глубже iframe. Основной
    // процесс доставляет ту же команду каждому его фрейму.
    try { window.lift.playerCommand && window.lift.playerCommand(Object.assign({ c }, extra)); } catch {}
    try { if (window.__torrDriver) window.__torrDriver(c, m); } catch {}   // торрент-плеер: команды идут в <video> вместо iframe
  };
  const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, String(v)); } catch {} };
  const qualityHeight = v => { const s=String(v||'').trim().toLowerCase(); if(s==='4k'||s==='uhd')return 2160;if(s==='2k')return 1440;const m=/^(\d{3,4})(?:p|р)?$/.exec(s);return m?Number(m[1]):0; };
  const root = () => $('#player');
  const visible = () => !root().classList.contains('hidden');
  const playerVoiceKey = () => playing?.d?.id == null ? '' : `${playing.isTorr ? 'torrent' : (playing.watch?.source || 'luma')}:${playing.d.id}`;

  function build() {
    row = $('#lpRow');
    row.innerHTML = `
      <button class="lp-b main fill" id="lpPlay" title="Пауза / воспроизведение (Пробел)">${IC.play}</button>
      <button class="lp-b skip" id="lpBack" title="Назад на 10 секунд (←)">${IC.back}<small>10</small></button>
      <button class="lp-b skip" id="lpFwd" title="Вперёд на 10 секунд (→)">${IC.fwd}<small>10</small></button>
      <div class="lp-vol"><button class="lp-b" id="lpMute" title="Звук (M)">${IC.vol}</button><input id="lpVol" type="range" aria-label="Громкость" min="0" max="100" step="1" value="70"></div>
      <span class="lp-time"><b id="lpT">0:00</b><i>/</i><span id="lpD">0:00</span></span>
      <span id="lpEnds" class="lp-ends"></span><span class="grow"></span>
      <button class="lp-chip hidden" id="lpUpscale" data-k="upscale" title="Апскейл">Апскейл</button>
      <button class="lp-chip hidden" id="lpCinema" data-k="cinema" title="Динамика звука">Звук</button>
      <button class="lp-chip" id="lpSleep" data-k="sleep" title="Таймер сна">${IC.timer}</button>
      <button class="lp-chip hidden" id="lpSp" data-k="sp" title="Скорость"></button>
      <button class="lp-chip hidden" id="lpSnd" data-k="snd" title="Озвучка"></button>
      <button class="lp-chip hidden" id="lpAoSnd" data-k="ao" title="Озвучка AnimeOn"></button>
      <button class="lp-chip hidden" id="lpRtSnd" title="Другие варианты Rutube"></button>
      <button class="lp-chip hidden" id="lpQ" data-k="q" title="Качество"></button>
      <button class="lp-chip hidden" id="lpCc" data-k="cc" title="Субтитры"></button>
      <button class="lp-b hidden" id="lpFit" title="Вписать в окно / заполнить экран">${IC.fit}</button>
      <button class="lp-b" id="plFs" title="Полный экран (F)">${IC.fs}</button>`;
    $('#lpPlay').onclick = () => send('toggle');
    $('#lpBack').onclick = () => skip(-10);
    $('#lpFwd').onclick = () => skip(10);
    $('#lpMute').onclick = () => { send('mute'); lsSet('pl.mute', S && S.m ? 0 : 1); };
    $('#lpVol').oninput = (e) => { const v = +e.target.value / 100; setVol(v); };
    $('#plFs').onclick = () => window.lift.win('fs');
    $('#lpFit').onclick = () => { const f = S && S.fit; if (f) send('set', { k: 'fit', v: f.v === 'cover' ? 'contain' : 'cover' }); };
    $$('.lp-chip', row).forEach((b) => { b.onclick = () => (pop === b.dataset.k ? closePop() : openPop(b.dataset.k)); });
    $('#lpRtSnd').onclick = () => { const p=playing; if(p?.rutube) chooseRutube(p.d,p.seasons,p.season,p.episode); };
    row.addEventListener('click', (e) => { const b = e.target.closest('button'); if (e.detail > 0 && b && !b.dataset.k) b.blur(); });
  }

  const skip = (d) => { if (!S) return; const t = Math.max(0, Math.min(S.d - 0.5, S.t + d)); send('seek', { t }); feedback(d < 0 ? 'l' : 'r', (d < 0 ? '−' : '+') + Math.abs(d) + ' с'); S.t = t; paint(); };
  const setVol = (v) => { v = Math.max(0, Math.min(1, v)); send('vol', { v }); lsSet('pl.vol', v); lsSet('pl.mute', 0); if (S) { S.vol = v; S.m = false; } paintVol(); };

  /* ---------- отклик по центру ---------- */
  function feedback(kind, text) {
    const fb = $('#lpFb');
    let el = $('i.' + kind, fb);
    if (!el) { el = document.createElement('i'); el.className = kind; fb.appendChild(el); }
    if (kind === 'c') el.innerHTML = text;
    else el.innerHTML = (kind === 'l' ? IC.back : IC.fwd) + text;
    el.classList.remove('go'); void el.offsetWidth; el.classList.add('go');
  }

  /* ---------- состояние от плеера ---------- */
  function onState(s) {
    if (playing?.transition && SourceSwitch.observe(playing,s)) return;
    const first = !S;
    const wasPaused = S ? S.p : true;
    if (root().classList.contains('native-controls') && S?.q && s.q && qualityHeight(S.q.v) !== qualityHeight(s.q.v) && qualityHeight(s.q.v) > 0) lsSet('pl.quality', qualityHeight(s.q.v));
    S = s;
    $('#lpCinema').classList.toggle('hidden', !s.cinemaAudio);
    $('#lpUpscale').classList.toggle('hidden', !s.upscaleAvailable);
    if (s.cinemaAudio && !cache.cinemaApplied) {
      cache.cinemaApplied = true;
      send('cinemaAudio', { night: lsGet('pl.cinemaNight','0') === '1', boost: Number(lsGet('pl.cinemaBoost','1')) || 1 });
    }
    // AnimeOn's own audio is selected before the stream starts. Other players
    // expose their track names later; apply one unambiguous preference once.
    if (!voiceApplied && Array.isArray(s.snd?.ls) && s.snd.ls.length > 1 && !playing?.rutube && !(playing?.ao && ['animeon2','external'].includes(playing.watch?.source))) {
      const saved = state.playerVoicePrefs[playerVoiceKey()];
      const chosen = preferredPlayerVoice(s.snd.ls, [saved].filter(Boolean));
      if (chosen) {
        voiceApplied = true;
        if (chosen !== s.snd.v) send('set', { k:'sound', v:chosen });
      }
    }
    if (!qualityApplied && Array.isArray(s.q?.ls) && s.q.ls.length) {
      const preferred = Number(lsGet('pl.quality', '0'));
      const available = s.q.ls.map(value=>({value,height:qualityHeight(value)})).filter(x=>x.height>0).sort((a,b)=>a.height-b.height);
      if (preferred > 0 && available.length) {
        const target = available.filter(x => x.height <= preferred).pop() || available[0];
        qualityApplied = true;
        send('set', { k:'quality', v:target.value });
      }
    }
    if (first || !volApplied) {
      if (s.d > 0) {
        volApplied = true;
        const v = parseFloat(lsGet('pl.vol', '1')); send('vol', { v: isFinite(v) ? v : 1 });
        if (lsGet('pl.mute', '0') === '1') send('mute', { v: true });
      }
    }
    const transition = playing?.transition;
    if (transition?.speed && !cache.speedApplied && s.d>0 && s.sp?.ls?.length) {
      const rate = s.sp.ls.find(value => Number(value)===transition.speed);
      if (rate!=null && Number(s.sp.v)!==transition.speed) send('set',{k:'speed',v:rate});
      cache.speedApplied = true;
    }
    if (!started && s.d > 0 && !(transition && playing.rutubeFallback && s.wait)) {
      started = true;
      // The initial click must reach the embedded Kodik player so it can
      // create the <video>.  Once it has reported a playable duration, our
      // transparent control surface can safely handle play/pause again.
      root().classList.add('lp-ready');
      const transfer = playing?.switchAt != null;
      if (resumeAt > 0 && Math.abs(s.t - resumeAt) > (transfer ? .5 : 1.5) && resumeAt < s.d - (transfer ? 0 : 20)) {
        send('seek', {t:resumeAt});
        S.t = resumeAt;
      }
      resumeAt = 0;
      if (s.p && !transition?.paused) send('play');
    }   // человек уже нажал «Смотреть»: сразу играем
    paint();
    if (!seeking) paintTime();
    if (wasPaused !== s.p) poke();
    $('#lpWait').classList.toggle('on', !!s.wait && !s.e);
    root().classList.toggle('noui', !!s.err);
    root().classList.toggle('paused-info', !!s.p && started && s.d > 0 && !s.wait && !s.err && optGet('luma.pauseDetails','1') !== '0');
    if(s.p && started && playing?.d) {
      const d=playing.d, season=playing.season, episode=playing.episode, inf=d.info||{};
      const epBase=episode ? (d._ao ? `${episode} серия` : `${season} сезон · ${episode} серия`) : '';
      const ep=[epBase,playing.episodeInfo?.name].filter(Boolean).join(' · ');
      const description=String(playing.episodeInfo?.overview || inf.description || d.description || '').replace(/<[^>]*>/g,'').trim();
      const meta=[d.year,inf.time,ep].filter(Boolean).map(esc).join(' · ');
      const box=$('#lpPauseInfo'), signature=[d.id,season,episode,ep,d._pauseLogo,description].join('|');
      if(box.dataset.signature!==signature){box.dataset.signature=signature;box.innerHTML=`${d._pauseLogo ? `<img src="${esc(d._pauseLogo)}" alt="${esc(d.name)}">` : `<h2>${esc(d.name)}</h2>`}<p class="lp-pause-meta">${meta}</p>${description ? `<p class="lp-pause-description">${esc(description)}</p>` : ''}<b></b>`;}
      box.querySelector('b:last-child').textContent=s.d ? `Осталось ${fmtTime(Math.max(0,s.d-s.t))}` : '';
    }
    updateSkipSegments(s);
    paintNext(s.nx);
    paintSub(s.cc && s.cc.v === 'Откл' ? '' : s.sub);
    if (s.d > 0 && (!playing?.kodikPending || playing?.kodikDirect)) $('.pl-loader').classList.add('done');
  }

  function paintTime() {
    if (!S) return;
    const d = S.d || 0, r = d ? Math.min(1, S.t / d) : 0;
    $('.lp-prog').style.width = r * 100 + '%';
    $('.lp-buf').style.width = (d ? Math.min(1, S.buf / d) : 0) * 100 + '%';
    $('.lp-knob').style.left = r * 100 + '%';
    $('#lpT').textContent = fmtTime(S.t);
    $('#lpD').textContent = fmtTime(d);
    $('#lpEnds').textContent = d && S.t < d ? 'До ' + new Date(Date.now() + (d-S.t)*1000 / (Number(S.sp?.v)||1)).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'}) : '';
  }

  function paintVol() {
    if (!S) return;
    const v = S.m ? 0 : S.vol, inp = $('#lpVol');
    if (document.activeElement !== inp) inp.value = Math.round(v * 100);
    inp.style.setProperty('--v', Math.round(v * 100) + '%');
    const icon = v === 0 ? IC.mute : v < 0.5 ? IC.vol1 : IC.vol;
    if (cache.vi !== icon) { $('#lpMute').innerHTML = icon; cache.vi = icon; }
  }

  const ccShort = (v) => String(v).replace(/\s*-\s*\d+$/, '');
  function chip(id, s, html, show) {
    const b = $(id), on = !!s && show;
    b.classList.toggle('hidden', !on);
    if (on && cache[id] !== html) {
      b.innerHTML = html; cache[id] = html;
      const label=b.querySelector('.lp-marquee'), text=label?.firstElementChild;
      if(label && text) requestAnimationFrame(()=>{const overflow=Math.max(0,text.scrollWidth-label.clientWidth);label.style.setProperty('--lp-overflow',overflow+'px');label.classList.toggle('overflow',overflow>2);});
    }
    return b;
  }

  function paint() {
    const s = S; if (!s) return;
    const play = s.p ? IC.play : IC.pause;
    if (cache.play !== play) { $('#lpPlay').innerHTML = play; cache.play = play; }
    paintVol();
    chip('#lpSp', s.sp, `<span>${s.sp ? s.sp.v : 1}×</span>`, s.sp && s.sp.ls.length > 1);
    const aoTracks = animeonVoiceState();
    const voiceLabel = value => `<span class="lp-marquee"><span class="lp-marquee-text">${esc(String(value || ''))}</span></span>`;
    const sound = chip('#lpSnd', s.snd, s.snd ? `${IC.snd}${voiceLabel(s.snd.v)}` : '', !aoTracks && s.snd && s.snd.ls.length > 1);
    if(s.snd) sound.title=String(s.snd.v);
    const aoSound = chip('#lpAoSnd', aoTracks, aoTracks ? `${IC.snd}${voiceLabel(aoTracks.v)}` : '', aoTracks && aoTracks.ls.length > 0);
    if(aoTracks) aoSound.title=String(aoTracks.v);
    chip('#lpRtSnd', playing?.rutube ? {} : null, `${IC.snd}<span>${esc(playing?.watch?.voice || 'Варианты')}</span>`, !!playing?.rutube);
    const qb = chip('#lpQ', s.q, s.q ? `<span>${esc(String(s.q.v))}${/^\d+$/.test(String(s.q.v)) ? 'p' : ''}</span>` : '', s.q && s.q.ls.length > 1);
    qb.classList.toggle('hq', !!s.q && qualityHeight(s.q.v) >= 1080);
    const captions = chip('#lpCc', s.cc, s.cc ? `${IC.cc}<span>${esc(s.cc.v === 'Откл' ? 'Откл' : ccShort(s.cc.v))}</span>` : '', s.cc && s.cc.ls.length > 1);
    captions.title = s.cc?.v && s.cc.v !== 'Откл' ? 'Субтитры · ' + s.cc.v : 'Субтитры';
    $('#lpFit').classList.toggle('hidden', !s.fit);
    if (pop) paintPop();
  }

  /* ---------- субтитры ---------- */
  const SUB_SIZES = [['s', 'Мелкие'], ['m', 'Обычные'], ['l', 'Крупные']];
  let subSize = lsGet('pl.subsize', 'm'), subLast = null;
  const applySubSize = () => { root().dataset.sub = subSize; };
  // реплика приходит как текст из VTT: оставляем только курсив, жирный и подчёркивание, остальное убираем
  function subHtml(t) {
    return String(t || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/&lt;(\/?)(i|b|u)>/gi, '<$1$2>').replace(/&lt;[^>]*>/g, '').replace(/\{\\[^}]*\}/g, '').replace(/\r?\n/g, '<br>').trim();
  }
  function paintSub(text) {
    if (text === subLast) return;
    subLast = text;
    const el = $('#lpSub'), h = subHtml(text);
    el.innerHTML = h ? `<span>${h}</span>` : '';
    el.classList.toggle('on', !!h);
  }

  function updateSkipSegments(s) {
    const p=playing, btn=$('#lpSkipSegment');
    if(!p || !s.d || root().classList.contains('native-controls') || root().classList.contains('ad')) {btn.classList.add('hidden');return;}
    const key=[p.d?.id,p.episode,p.watch?.source,Math.round(s.d)].join(':');
    if(skipKey!==key){
      skipKey=key;skipTimes=[];skipDone.clear();
      if(p.watch?.source==='animeon2') skipTimes=(p.officialSkips||[]).filter(x=>x.end<=s.d+1);
      else if(p.ao?.shikimori && p.episode && !p.isTorr && !p.rutube){
        window.lift.animeSkipTimes({id:p.ao.shikimori,episode:Number(p.episode),duration:s.d}).then(times=>{if(skipKey===key)skipTimes=times||[]}).catch(()=>{});
      }
    }
    const segment=skipTimes.find(x=>s.t>=x.start && s.t<x.end && !skipDone.has(`${x.type}:${x.start}`));
    if(!segment){btn.classList.add('hidden');return;}
    const label=segment.type==='op'?'опенинг':'эндинг';btn.textContent='Пропустить '+label;btn.classList.remove('hidden');
    const go=()=>{skipDone.add(`${segment.type}:${segment.start}`);send('seek',{t:segment.end});btn.classList.add('hidden');};
    btn.onclick=go;
    if(!s.p && optGet(segment.type==='op'?'luma.autoSkipOpening':'luma.autoSkipEnding','0')==='1')go();
  }

  /* ---------- «Следующая серия» ---------- */
  function paintNext(nx) {
    const box = $('#lpNext');
    // в последней доступной серии плеер показывает карточку с её же названием: следующей ещё нет
    if (nx && playing && playing.episode !== undefined) { const m = /(\d+)\s*сери/i.exec(nx.title); if (m && String(m[1]) === String(playing.episode)) nx = null; }
    if (!nx) { nextCancelled = false; nextTotal = 0; box.classList.add('hidden'); root().classList.remove('has-next'); document.body.classList.remove('lp-has-next'); return; }
    if (nextCancelled) return;
    nextTotal = Math.max(nextTotal, nx.n || 0);
    if (box.classList.contains('hidden')) {
      box.innerHTML = `<small>Далее</small><b></b><p></p><div class="nb"><button class="go" id="lpNextNow">Смотреть сейчас</button><button id="lpNextNo">Отмена</button></div><i class="bar"></i>`;
      $('#lpNextNow').onclick = () => { send('nextNow'); box.classList.add('hidden'); document.body.classList.remove('lp-has-next'); };
      $('#lpNextNo').onclick = () => { send('cancelNext'); nextCancelled = true; box.classList.add('hidden'); root().classList.remove('has-next'); document.body.classList.remove('lp-has-next'); };
      box.classList.remove('hidden'); root().classList.add('has-next'); document.body.classList.add('lp-has-next');
    }
    $('b', box).textContent = nx.title.replace(/^.*?\(\d+\s*сезон\)\s*-\s*/i, '') || nx.title;
    $('p', box).textContent = nx.n ? `Запуск через ${nx.n} с` : 'Запускаем…';
    $('.bar', box).style.width = nextTotal ? Math.max(0, Math.min(100, ((nextTotal - nx.n) / nextTotal) * 100)) + '%' : '0';
  }

  /* ---------- всплывающие списки ---------- */
  const POP = {
    upscale: { title: 'Апскейл Anime4K', key: 'upscale', label: v => v },
    cinema: { title: 'Динамика звука', key: 'cinema', label: v => v },
    sp: { title: 'Скорость', key: 'sp', label: (v) => (v === 1 ? 'Обычная' : v + '×') },
    snd: { title: 'Озвучка', key: 'snd', label: (v) => String(v) },
    ao: { title: 'Озвучка AnimeOn', key: 'ao', label: (v) => String(v) },
    q: { title: 'Качество', key: 'q', label: (v) => /^\d+$/.test(String(v)) ? v + 'p' : String(v) },
    sleep: { title: 'Таймер сна', key: 'sleep', label: (v) => v === 0 ? 'Выключен' : `${v} минут` },
    cc: { title: 'Субтитры', key: 'cc', label: (v) => (v === 'Откл' ? 'Выключены' : ccShort(v)) }
  };
  let sleepTimer=null, sleepDeadline=0;
  const sleepState=()=>({v:sleepDeadline ? Math.round((sleepDeadline-Date.now())/60000) : 0,ls:[0,15,30,45,60]});
  const cinemaState=()=>({v:(lsGet('pl.cinemaNight','0')==='1'?'Выравнивание громкости':''), ls:['Выравнивание громкости','Усиление 100%','Усиление 125%','Усиление 150%','Усиление 175%','Усиление 200%']});
  const popState=k=>k==='upscale' ? {v:S?.upscaleEnabled?(S.upscaleMode==='light'?'Лёгкий':'Детальный'):'Выключен',ls:['Выключен','Лёгкий','Детальный']} : k==='cinema' ? cinemaState() : k==='sleep' ? sleepState() : k==='ao' ? animeonVoiceState() : S && S[POP[k].key];
  const SET_KEY = { sp: 'speed', snd: 'sound', q: 'quality', cc: 'cc' };
  function animeonVoiceState() {
    const p = playing;
    if (!(p?.ao || p?.d?._ao) || !['animeon2', 'external'].includes(p.watch?.source)) return null;
    const ao = p.ao || p.d._ao, ep = String(p.episode ?? ao.episodes?.[0] ?? 1);
    const available = p.watch.source === 'animeon2' ? (ao.selfHosted?.translations?.[ep] || []) : (ao.voiceNames || []).filter((v) => !!ao.voices?.[v]?.[ep]);
    return { v: p.d._aoSrc?.voice || p.watch?.voice || '', ls: available.filter(v => typeof v === 'string' && v.trim()) };
  }
  function paintPop() {
    const d = POP[pop], st = popState(pop); if (!st) { closePop(); return; }
    const html = `<h4>${d.title}</h4>` + st.ls.map((v, i) => { const selected = v === st.v || (pop === 'cinema' && v === `Усиление ${Math.round((Number(lsGet('pl.cinemaBoost','1')) || 1)*100)}%`); return `<button class="lp-opt ${selected ? 'on' : ''}" data-i="${i}" aria-pressed="${selected}"><span>${esc(d.label(v))}</span>${IC.check}</button>`; }).join('');
    const sync = pop === 'cc' && S?.subSync ? `<h4>Синхронизация</h4><div class="lp-sizes"><button class="lp-sz" data-subshift="-0.5" aria-label="Субтитры раньше">−0,5 с</button><button class="lp-sz" data-subshift="reset" title="Сбросить задержку">${subtitleOffset > 0 ? '+' : ''}${subtitleOffset.toFixed(1).replace('.', ',')} с</button><button class="lp-sz" data-subshift="0.5" aria-label="Субтитры позже">+0,5 с</button></div>` : '';
    const options = (label, key, values, active = root().dataset[key]) =>
      `<h4>${label}</h4><div class="lp-sizes" role="group" aria-label="${label}">` +
      values.map(([k, title]) => `<button class="lp-sz${k === active ? ' on' : ''}" data-${key}="${k}" aria-pressed="${k === active}">${title}</button>`).join('') + '</div>';
    const extra = pop === 'cc' ? sync +
      options('Размер', 'sz', SUB_SIZES, subSize) +
      options('Цвет', 'subcolor', [['white', 'Белый'], ['yellow', 'Жёлтый']]) +
      options('Фон', 'subbg', [['dark', 'Тёмный'], ['none', 'Без фона']]) +
      options('Расположение', 'subpos', [['bottom', 'Внизу'], ['higher', 'Выше']]) +
      options('Шрифт', 'subfont', [['default', 'Обычный'], ['serif', 'С засечками']]) : '';
    const box = $('#lpPop');
    if (cache.pop !== html + extra) {
      const focused = box.contains(document.activeElement) ? document.activeElement : null;
      const attr = focused?.getAttributeNames().find(name => name.startsWith('data-'));
      box.innerHTML = html + extra;
      cache.pop = html + extra;
      if (attr) {
        const value = CSS.escape(focused.getAttribute(attr));
        box.querySelector(`[${attr}="${value}"]`)?.focus({ preventScroll: true });
      }
    }
  }
  function openPop(k) {
    if (!S || !popState(k)) return;
    pop = k; cache.pop = null;
    const box = $('#lpPop');
    box.classList.remove('hidden');
    root().classList.add('pop-open');
    for (const b of $$('.lp-chip[data-k]', row)) {
      b.classList.toggle('open', b.dataset.k === k);
      b.setAttribute('aria-expanded', String(b.dataset.k === k));
    }
    paintPop();
    const active = $('.lp-opt.on', box) || $('.lp-opt', box);
    box.scrollTop = 0;
    active?.scrollIntoView({ block: 'nearest' });
    if ($('.lp-chip.open', row)?.matches(':focus-visible')) active?.focus({ preventScroll: true });
    poke();
  }
  function closePop() {
    const box = $('#lpPop'), trigger = $('.lp-chip.open', row);
    if (trigger && box.contains(document.activeElement)) trigger.focus({ preventScroll: true });
    trigger?.setAttribute('aria-expanded', 'false');
    trigger?.classList.remove('open');
    pop = null; box.classList.add('hidden'); root().classList.remove('pop-open'); poke();
  }

  $('#lpPop').addEventListener('click', (e) => {
    const shift=e.target.closest('button[data-subshift]');
    if(shift){subtitleOffset=shift.dataset.subshift==='reset'?0:Math.max(-30,Math.min(30,subtitleOffset+Number(shift.dataset.subshift))); if(playing?.isTorr)send('set',{k:'subOffset',v:subtitleOffset});else send('subOffset',{v:subtitleOffset});cache.pop=null;paintPop();return;}
    const choice = e.target.closest('.lp-sz');
    if (choice) for (const key of ['subcolor', 'subbg', 'subpos', 'subfont']) {
      if (!choice.dataset[key]) continue;
      root().dataset[key] = choice.dataset[key];
      lsSet('pl.' + key, choice.dataset[key]);
      paintPop();
      return;
    }
    const z = e.target.closest('[data-sz]');
    if (z) { subSize = z.dataset.sz; lsSet('pl.subsize', subSize); applySubSize(); paintPop(); return; }
    const o = e.target.closest('.lp-opt'); if (!o || !pop || !S) return;
    const d = POP[pop], st = popState(pop), v = st.ls[+o.dataset.i];
    if(pop==='upscale') {send('upscale',{v:v!=='Выключен',mode:v==='Лёгкий'?'light':'detail'}); closePop(); return;}
    if(pop==='cinema') {
      if (v === 'Выравнивание громкости') lsSet('pl.cinemaNight', lsGet('pl.cinemaNight','0') === '1' ? 0 : 1);
      else lsSet('pl.cinemaBoost', Number(v.match(/\d+/)?.[0] || 100) / 100);
      send('cinemaAudio', {night:lsGet('pl.cinemaNight','0')==='1',boost:Number(lsGet('pl.cinemaBoost','1'))||1});
      cache.pop=null; paintPop(); return;
    }
    if(pop==='sleep'){clearTimeout(sleepTimer);sleepDeadline=v ? Date.now()+v*60000 : 0;if(v)sleepTimer=setTimeout(()=>{sleepDeadline=0;if(visible() && S && !S.p)send('pause');toast('Таймер сна: воспроизведение остановлено');},v*60000);$('#lpSleep').classList.toggle('on',!!v);closePop();return;}
    if (pop === 'ao') {
      const p = playing; closePop();
      if (!p || !v || v === p.d._aoSrc?.voice) return;
      if (p.watch.source === 'animeon2' && S.snd?.ls.includes(v)) {
        p.d._aoSrc = { ...(p.d._aoSrc || {}), voice: v };
        p.watch.voice = v;
        saveWatchPref(p.d, p.ao || p.d._ao, p.d._aoSrc);
        send('set', { k: 'sound', v });
        paint();
        return;
      }
      captureProgress().catch(() => {}).finally(() => {
        if (playing !== p) return;
        if (p.watch.source === 'animeon2') playItem(p.d, p.seasons, p.season, p.episode, {aoVoiceExplicit:v});
        else { p.d._aoSrc = { ...(p.d._aoSrc || {}), voice: v }; saveWatchPref(p.d, p.ao || p.d._ao, p.d._aoSrc); playItem(p.d, p.seasons, p.season, p.episode); }
      });
      return;
    }
    if (pop === 'q' && qualityHeight(v) > 0) { lsSet('pl.quality', qualityHeight(v)); qualityApplied = true; }
    if (pop === 'snd' && v && playerVoiceKey()) {
      voiceApplied = true;
      state.playerVoicePrefs[playerVoiceKey()] = v;
      const keys = Object.keys(state.playerVoicePrefs);
      if (keys.length > 500) delete state.playerVoicePrefs[keys[0]];
      persist('playerVoicePrefs');
    }
    send('set', { k: SET_KEY[pop], v });
    st.v = v; paint(); closePop();
  });
  document.addEventListener('pointerdown', (e) => { if (pop && !e.target.closest('#lpPop, .lp-chip')) closePop(); }, true);

  /* ---------- перемотка ---------- */
  const seek = () => $('#lpSeek');
  const ratioAt = (e) => { const r = seek().getBoundingClientRect(); return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); };
  function showTip(e) {
    if (!S || !S.d) return;
    const r = ratioAt(e), tip = $('.lp-tip', seek()), w = seek().clientWidth;
    const t = r * S.d, th = S.th;
    if (th) {
      let box = $('i.lp-th', tip);
      if (!box) { tip.innerHTML = '<i class="lp-th"></i><span></span>'; box = $('i.lp-th', tip); }
      const idx = Math.max(0, Math.floor(t / th.iv)), sheet = Math.floor(idx / th.per) + 1, k = idx % th.per;
      const url = th.u.replace('{n}', sheet);
      if (box.dataset.u !== url) { box.dataset.u = url; box.style.backgroundImage = `url("${url}")`; }
      box.style.backgroundPosition = `${-(k % th.cols) * th.w}px ${-Math.floor(k / th.cols) * th.h}px`;
      $('span', tip).textContent = fmtTime(t);
    } else tip.textContent = fmtTime(t);
    const half = th ? 88 : 30; tip.style.left = Math.max(half, Math.min(w - half, r * w)) + 'px';
  }
  seek().addEventListener('pointermove', (e) => { showTip(e); if (seeking) { seekRatio = ratioAt(e); dragPaint(); } });
  seek().addEventListener('pointerdown', (e) => { if (!S || !S.d) return; seeking = true; seek().classList.add('drag'); seek().setPointerCapture(e.pointerId); seekRatio = ratioAt(e); showTip(e); dragPaint(); });
  const endSeek = (e) => {
    if (!seeking) return;
    seeking = false; seek().classList.remove('drag');
    if (S && S.d) { const t = seekRatio * S.d; send('seek', { t }); S.t = t; paintTime(); }
  };
  seek().addEventListener('pointerup', endSeek);
  seek().addEventListener('pointercancel', endSeek);
  function dragPaint() {
    if (!S) return;
    $('.lp-prog').style.width = seekRatio * 100 + '%'; $('.lp-knob').style.left = seekRatio * 100 + '%';
    $('#lpT').textContent = fmtTime(seekRatio * S.d);
  }

  /* ---------- клики по видео ---------- */
  const click = $('#lpClick');
  click.addEventListener('click', (e) => {
    if (pop) { closePop(); return; }
    if (e.detail > 1) return;
    clearTimeout(clickT);
    clickT = setTimeout(() => { if (!S) return; send('toggle'); feedback('c', S.p ? IC.play : IC.pause); }, 230);
  });
  click.addEventListener('dblclick', (e) => {
    clearTimeout(clickT);
    const x = e.clientX / click.clientWidth;
    if (x < 0.33) skip(-10); else if (x > 0.67) skip(10); else window.lift.win('fs');
  });
  click.addEventListener('wheel', (e) => { if (!S) return; e.preventDefault(); setVol((S.m ? 0 : S.vol) + (e.deltaY < 0 ? 0.05 : -0.05)); showVolHint(); }, { passive: false });
  function showVolHint() { const b = $('.lp-vol', row); b.classList.add('peek'); clearTimeout(showVolHint.t); showVolHint.t = setTimeout(() => b.classList.remove('peek'), 1200); }

  /* ---------- автоскрытие панелей ---------- */
  function poke() {
    const p = root(); p.classList.remove('idle');
    clearTimeout(idleT);
    idleT = setTimeout(() => { if (visible() && S && !S.p && !pop && !pickerOpen() && !seeking && !$('#lpDock').matches(':hover')) root().classList.add('idle'); else if (visible()) poke(); }, 3000);
  }
  $('#player').addEventListener('mousemove', () => { const n = Date.now(); if (n - lastPoke > 120) { lastPoke = n; poke(); } });

  /* ---------- клавиатура ---------- */
  document.addEventListener('keydown', (e) => {
    if (SourceSwitch.isOpen() || !visible() || e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey) return;
    const t = e.target; if (t && (t.tagName === 'INPUT' && t.type !== 'range' || t.isContentEditable)) return;
    if (t.closest?.('#player button') && e.key === ' ') return;
    if (t === $('#lpVol') && ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key)) return;
    if (!$('#palette').classList.contains('hidden')) return;
    const k = e.key; let used = true;
    if (k === ' ' || k === 'k' || k === 'K' || k === 'л' || k === 'Л') { send('toggle'); if (S) feedback('c', S.p ? IC.play : IC.pause); }
    else if (k === 'ArrowLeft') skip(e.shiftKey ? -30 : -10);
    else if (k === 'ArrowRight') skip(e.shiftKey ? 30 : 10);
    else if (k === 'ArrowUp') { if (S) setVol((S.m ? 0 : S.vol) + 0.05); showVolHint(); }
    else if (k === 'ArrowDown') { if (S) setVol((S.m ? 0 : S.vol) - 0.05); showVolHint(); }
    else if (k === 'm' || k === 'M' || k === 'ь' || k === 'Ь') { send('mute'); lsSet('pl.mute', S && S.m ? 0 : 1); }
    else if (k === 'n' || k === 'N' || k === 'т' || k === 'Т') $('#epNext')?.click();
    else if (k === 'p' || k === 'P' || k === 'з' || k === 'З') $('#epPrev')?.click();
    else if (/^[0-9]$/.test(k) && S && S.d) { const t2 = (+k / 10) * S.d; send('seek', { t: t2 }); S.t = t2; paintTime(); }
    else used = false;
    if (used) { e.preventDefault(); poke(); document.activeElement && document.activeElement.blur && document.activeElement !== $('#lpVol') && document.activeElement.blur(); }
  });

  build(); applySubSize(); root().dataset.subcolor=lsGet('pl.subcolor','white');root().dataset.subbg=lsGet('pl.subbg','dark');root().dataset.subpos=lsGet('pl.subpos','bottom');root().dataset.subfont=lsGet('pl.subfont','default');
  return {
    /** Запуск новой серии или фильма: сбрасываем состояние и показываем панели. */
    open(resume) { SourceSwitch.begin(playing); subtitleOffset=0;skipKey='';skipTimes=[];skipDone.clear();$('#lpSkipSegment').classList.add('hidden');subLast = null; paintSub(''); S = null; volApplied = false; qualityApplied = false; voiceApplied = false; started = false; resumeAt = resume > 0 ? resume : 0; cache = {}; nextCancelled = false; nextTotal = 0; closePop(); paintNext(null); const p = root(); p.classList.remove('ad', 'noui', 'lp-ready', 'paused-info');$('#lpAoSnd').classList.add('hidden'); $('#lpRtSnd').classList.add('hidden'); $('#lpWait').classList.remove('on'); $('.lp-prog').style.width = '0'; $('.lp-buf').style.width = '0'; $('#lpT').textContent = '0:00'; $('#lpD').textContent = '0:00'; poke(); },
    close() { SourceSwitch.begin(null); skipKey='';skipTimes=[];$('#lpSkipSegment').classList.add('hidden');clearTimeout(idleT); clearTimeout(sleepTimer); sleepDeadline=0; root().classList.remove('paused-info'); $('#lpSleep').classList.remove('on'); closePop(); S = null; document.body.classList.remove('lp-has-next'); },
    /** Состояние от локального движка (торрент-плеер): прогоняем через тот же конвейер, что состояние плеера сайта. */
    feed(s) { onState(s); },
    /** Карточка «Следующая серия» (торрент-плеер: s — {title, n} или null чтобы скрыть). */
    next(nx) { paintNext(nx); },
    setAd(on) { root().classList.toggle('ad', !!on); if (on) $('#lpWait').classList.remove('on'); },
    /** Последнее известное время и длительность (обновляется 4 раза в секунду). */
    time() { return S && S.d > 0 ? { t: S.t, d: S.d, p: S.p, speed:Number(S.sp?.v) || playing?.transition?.speed || 1, wait: !!S.wait, err: !!S.err } : null; },
    command: send,
    popOpen: () => !!pop,
    closePop,
    poke,
    onMessage(e) { if (playing?.isTorr) return; const m = e.data; if (!m || !m.luma || e.source !== frame().contentWindow) return; if (m.st) onState(m.st); else if (m.luma === 'upscaleError') toast('Апскейл недоступен для этого видео'); else if (m.sub !== undefined && S && !(S.cc && S.cc.v === 'Откл')) paintSub(m.sub); },
    setFs(on) { const b = $('#plFs'); if (b) b.innerHTML = on ? IC.fsOff : IC.fs; }
  };
})();
window.addEventListener('message', PL.onMessage);

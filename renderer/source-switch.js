'use strict';

// One switch belongs to one open title or player instance. Never copy a position
// across episodes or commit the new provider while the search dialog is open.
const SourceSwitch = (() => {
  const names = { luma: 'Luma', vk: 'VK Видео', rutube: 'Rutube' };
  const icons = { luma: 'favicon.svg', vk: 'assets/vk-video.svg', rutube: 'assets/rutube-icon.svg' };
  const image = key => '<img alt="" src="' + icons[key] + '">';
  const same = (a,b) => String(a ?? '') === String(b ?? '');
  let session = null;
  const eligible = d => !!d && !d._ao && !isAnimeTitle(d) &&
    (/^\d+$/.test(String(d.id)) || !!tmdbIdentity(d.id));
  const hasEpisode = (d, season, episode) => !!d?.iframe_uri &&
    (season == null ? !seasonsOf(d).length : seasonsOf(d).some(s => same(s.season,season) && s.episodes.some(e => same(e,episode))));
  function label(button, source) {
    if (!button) return;
    button.innerHTML = (names[source] ? image(source) : '') + '<span>' + (names[source] || 'Источник') + '</span>' + ico('chev');
    button.title = 'Сменить источник' + (names[source] ? ' · ' + names[source] : '');
    button.setAttribute('aria-label', button.title);
    button.setAttribute('aria-haspopup','dialog');
    button.setAttribute('aria-expanded','false');
  }
  function bindPlayer(p) {
    const button = $('#plSourceMenu');
    button.hidden = !p || p.isTorr || !eligible(p.d) || !names[p.watch?.source];
    button.onclick = null;
    if (button.hidden) return;
    label(button,p.watch.source);
    button.onclick = () => {
      if (p !== playing || adActive) return;
      closePicker(); PL.closePop(); PL.poke();
      const clock = PL.time();
      const pending = p.transition && !p.transition.confirmed;
      const at = !pending && clock && !clock.err && Number.isFinite(clock.t) ? Math.max(0,clock.t) :
        (p.switchAt ?? historyResume({...p.watch, season:p.season, episode:p.episode})?.t ?? 0);
      if (!pending && clock && !clock.err && clock.d > 0) storeProgress(p.key, clock.t, clock.d);
      const resume = !!clock && !clock.p && !clock.err;
      if (resume) PL.command('pause');
      open(button, { player:p, d:p.d, seasons:p.seasons, source:p.watch.source, season:p.season,
        episode:p.episode, at, resume, titleId:p.watch.id,
        origin:pending && p.transition.origin || { player:p, at:Math.floor(at) },
        paused:pending ? p.transition.paused : !!clock?.p && !clock.err,
        speed:pending ? p.transition.speed : clock?.speed });
    };
  }
  function dismiss(ctx, resume = true) {
    if (!ctx || ctx !== session) return;
    session = null;
    ctx.dialog.close();
    ctx.dialog.remove();
    ctx.button.setAttribute('aria-expanded','false');
    ctx.button.focus({preventScroll:true});
    if (resume && ctx.short && playing === ctx.player) {
      if (!rollback(playing,'')) closePlayer();
    } else if (resume && ctx.resume && playing === ctx.player) PL.command('play');
  }
  function cancel(resume = true) {
    if (!session) return false;
    const close = $('#sourceChooser [data-close]');
    if (!resume) session.resume = false;
    if (close) close.click();
    else dismiss(session,resume);
    return true;
  }
  function active(ctx) {
    return ctx === session && ctx.button.isConnected &&
      (ctx.player ? ctx.player === playing && same(ctx.episode,playing.episode) && same(ctx.season,playing.season) : !playing);
  }
  function position(ctx) {
    const r = ctx.button.getBoundingClientRect(), el = ctx.dialog;
    const x = Math.min(innerWidth-el.offsetWidth-12, Math.max(12,r.left));
    const y = r.bottom+8+el.offsetHeight <= innerHeight-12 ? r.bottom+8 : Math.max(12,r.top-8-el.offsetHeight);
    el.style.left = x + 'px'; el.style.top = y + 'px';
  }
  function show(ctx, content) {
    const el = ctx.dialog;
    const provider = el.contains(document.activeElement) && document.activeElement?.dataset.switchProvider;
    el.innerHTML = content;
    if (!el.open) el.showModal();
    position(ctx);
    const previous = provider && el.querySelector('[data-switch-provider="'+provider+'"]:not(:disabled)');
    (previous || el.querySelector('button:not(:disabled)'))?.focus({preventScroll:true});
  }
  const cancelButton = '<button class="btn ghost" data-switch-cancel>Отмена</button>';
  function rows(ctx) {
    const title = ctx.season == null ? 'Источник просмотра' : 'Сезон ' + ctx.season + ' · Серия ' + ctx.episode;
    const content = Object.keys(names).map(key => {
      const current = key === ctx.source;
      const note = current ? (ctx.player ? 'Сейчас' : 'Последний просмотр') + (ctx.at ? ' · ' + fmtTime(ctx.at) : '') :
        key === 'luma' ? (ctx.loading ? 'Проверяем доступность…' : ctx.native ? (ctx.season == null ? 'Фильм доступен' : 'Серия доступна') : 'Не найдено · проверить ещё раз') : 'Выбрать видео';
      return '<button class="switch-row" aria-current="'+current+'" data-switch-provider="'+key+'"'+(key==='luma'&&ctx.loading?' disabled':'')+'>'+
        image(key)+'<span><b>'+names[key]+'</b><small>'+note+'</small></span>'+(current ? '<span class="switch-check" aria-hidden="true">'+ico('check')+'</span>' : ico('chev'))+'</button>';
    }).join('');
    show(ctx, '<h3>'+esc(title)+'</h3>'+content);
  }
  async function lookup(ctx) {
    if (ctx.loading) return;
    ctx.loading = true;rows(ctx);
    let native = null;
    try {
      if (tmdbIdentity(ctx.d.id) && ctx.d._tmdb) {
        const {source} = await findLumaTitle(ctx.d, true);
        if (source) native = {...ctx.d, id:source.id, iframe_uri:source.iframe_uri, episodes:source.episodes};
      } else if (/^\d+$/.test(String(ctx.d.id))) {
        native = await api('/info/'+ctx.d.id,0);
      }
    } catch {}
    if (!active(ctx)) return;
    ctx.loading = false;
    ctx.native = hasEpisode(native,ctx.season,ctx.episode) ? native : null;
    if (ctx.dialog.open && ctx.dialog.querySelector('[data-switch-provider]')) rows(ctx);
  }
  function open(button, params) {
    cancel();
    const dialog = document.createElement('dialog');
    dialog.id = 'sourceSwitch';
    dialog.setAttribute('aria-label','Выбор источника');
    document.body.append(dialog);
    const ctx = session = {...params, dialog, button, at: Math.max(0,Math.floor(params.at || 0))};
    const native = params.native || params.d;
    ctx.native = hasEpisode(native,ctx.season,ctx.episode) ? native : null;
    button.setAttribute('aria-expanded','true');
    dialog.oncancel = e => { e.preventDefault(); dismiss(ctx); };
    dialog.onclick = e => {
      const b = e.target.closest('button');
      if (!b) {
        const r = dialog.getBoundingClientRect();
        if (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) dismiss(ctx);
        return;
      }
      if (b.hasAttribute('data-switch-cancel')) { dismiss(ctx); return; }
      if (b.hasAttribute('data-switch-start')) {
        if (ctx.short) restartShort(ctx);
        else launch(ctx,0);
        return;
      }
      if (b.hasAttribute('data-switch-at')) { launch(ctx,Number(b.dataset.switchAt)); return; }
      const key = b.dataset.switchProvider;
      if (key === 'luma') {
        if (ctx.source==='luma' && ctx.player) { dismiss(ctx); return; }
        if (!ctx.native) { lookup(ctx); return; }
        choose(ctx,key,null,ctx.season,ctx.episode);
      } else if (key === 'vk' || key === 'rutube') {
        dialog.close();
        chooseVideoSource(key,ctx.d,ctx.seasons,ctx.season,ctx.episode,{
          titleId:ctx.titleId,
          cancel:()=>dismiss(ctx),
          select:(video,s,e)=>choose(ctx,key,video,s,e)
        });
      }
    };
    if (ctx.short) {
      show(ctx,'<h3>Смотреть в '+names[ctx.source]+'</h3><p>Видео короче сохранённой позиции '+fmtTime(ctx.at)+
        '.</p><div class="switch-options"><button class="btn primary" data-switch-start>С начала</button>'+cancelButton+'</div>');
    } else if (!ctx.native && tmdbIdentity(ctx.d.id)) lookup(ctx); else rows(ctx);
  }
  function choose(ctx,key,video,season,episode) {
    if (!active(ctx)) { dismiss(ctx); return; }
    const match = same(ctx.season,season) && same(ctx.episode,episode);
    const saved = key === 'luma' ? resumeInfo(ctx.titleId,season,episode) :
      sourceResumeInfo(key,video.id,ctx.titleId,season,episode);
    const len = Number(video?.duration);
    const valid = t => t>0 && (!len || t < len);
    ctx.choice = {key,video,season,episode};
    if (match && ctx.player && (!ctx.at || valid(ctx.at))) { launch(ctx,ctx.at); return; }
    if (!match || !ctx.at) { launch(ctx,valid(saved?.t) ? saved.t : 0); return; }
    const options = [];
    if (valid(ctx.at)) options.push('<button class="btn primary" data-switch-at="'+ctx.at+'">Продолжить с '+fmtTime(ctx.at)+'</button>');
    if (valid(saved?.t) && Math.abs(saved.t-ctx.at)>2) options.push('<button class="btn ghost" data-switch-at="'+saved.t+'">В этом видео · '+fmtTime(saved.t)+'</button>');
    const hint = valid(ctx.at) ? 'В разных версиях время сцен может отличаться.' :
      'Видео короче сохранённой позиции '+fmtTime(ctx.at)+'.';
    show(ctx,'<h3>Смотреть в '+names[key]+'</h3><p>'+hint+'</p><div class="switch-options">'+options.join('')+
      '<button class="btn ghost" data-switch-start>С начала</button>'+cancelButton+'</div>');
  }
  async function launch(ctx,at) {
    if (!active(ctx) || ctx.busy) return;
    ctx.busy = true;
    const {key,video,season,episode} = ctx.choice;
    const d = {...(key==='luma' ? ctx.native : ctx.d), _sourceTitleId:ctx.titleId};
    const opts = { switchAt:at, fromStart:at===0,
      transition:{ origin:ctx.origin, paused:ctx.paused, speed:ctx.speed } };
    if (key !== 'luma') {
      opts[key==='vk'?'vkVideo':'rutubeVideo'] = video;
      show(ctx,'<h3>Открываем '+names[key]+'…</h3>'+cancelButton);
      try {
        opts.resolvedStream = await (key==='vk'?window.lift.vkStream(video.id):window.lift.rutubeStream(video.id));
      } catch { opts.resolvedStream=null; }
      if (!active(ctx)) { dismiss(ctx); return; }
      if (!opts.resolvedStream && key==='vk') {
        ctx.busy=false;
        show(ctx,'<h3>Видео VK недоступно</h3><p>Попробуйте другой ролик или источник.</p><button class="btn ghost" data-switch-cancel>Закрыть</button>');
        return;
      }
    }
    dismiss(ctx,false);
    await playItem(d, key==='luma'?seasonsOf(d):ctx.seasons, season, episode, opts);
  }
  // A result can disappear from a provider's search even while its video ID
  // is still playable. Restore just the latest copy for this exact episode.
  function recentResults(provider,id,season,episode,data) {
    const gone = Number(state.gone?.['h:'+id]) || 0;
    let recent = null;
    for (const [key,h] of Object.entries(state.sourceHistory)) {
      if (!h || h.source!==provider || !same(h.id,id) || !same(h.season,season) || !same(h.episode,episode)) continue;
      const videoId = provider==='vk' ? h.vkId : h.rutubeId;
      if (!(provider==='vk' ? /^-?\d+_\d+$/ : /^[a-f0-9]{32}$/i).test(videoId || '')) continue;
      if (!(h.ts>gone) || recent && h.ts<=recent.ts) continue;
      recent = {id:videoId, ts:h.ts, title:h.name, voice:h.voice,
        duration:Number(state.progress[key]?.d || h.rutubeDuration) || 0};
    }
    if (!recent) return data;
    const items = data.items || [];
    const matches = x => same(x.id,recent.id);
    const first = {...recent,...items.find(matches),recent:true};
    return {items:[first,...items.filter(x=>!matches(x))]};
  }

  let deadline;
  function begin(p) {
    clearTimeout(deadline);
    const check = () => {
      if (playing!==p || p.requestToken!==playRequestToken || p.transition?.confirmed) return;
      if (adActive) { deadline = setTimeout(check, 20000); return; }
      rollback(p,'Не удалось продолжить с выбранного места.');
    };
    if (p?.transition?.origin) deadline = setTimeout(check, 20000);
  }
  function rollback(p, reason='Не удалось открыть выбранное видео.') {
    const tx = p?.transition;
    if (!tx?.origin || tx.confirmed || playing!==p || p.requestToken!==playRequestToken) return false;
    clearTimeout(deadline);
    if (session?.player===p) cancel(false);
    const {player:old,at} = tx.origin;
    tx.origin = null;
    const opts = {switchAt:at, transition:{paused:tx.paused, speed:tx.speed}};
    if (old.vk || old.rutube) {
      opts[old.vk?'vkVideo':'rutubeVideo'] = old.video;
      opts.resolvedStream = old.rutubeFallback ? null : old.resolvedStream;
    }
    playItem(old.d,old.seasons,old.season,old.episode,opts);
    if (reason) toast(reason+' Возвращаемся в '+names[old.watch.source]+'.');
    return true;
  }
  function restartShort(ctx) {
    dismiss(ctx,false);
    const p = ctx.player;
    if (playing!==p) return;
    p.switchAt = 0;
    PL.open(0);
    PL.command('seek',{t:0});
    if (!p.transition.paused) PL.command('play');
  }
  // Inspect the provider's raw clock BEFORE the optimistic seek used by the
  // player controls. A target shown on the time bar is not a successful seek.
  function observe(p,s) {
    const tx = p?.transition;
    if (!tx || tx.confirmed || adActive) return false;
    if (s.err) return rollback(p);
    if (!(s.d>0)) return false;
    if (p.switchAt>=s.d) {
      if (!session?.short) {
        clearTimeout(deadline);
        PL.command('pause');
        PL.command('cancelNext');
        open($('#plSourceMenu'),{short:true,player:p,d:p.d,source:p.watch.source,at:p.switchAt});
      }
      return true;
    }
    if (tx.paused && !s.p) PL.command('pause');
    const positioned = p.switchAt>0 ? s.t>=p.switchAt-.5 && s.t<=p.switchAt+2 : s.t>0.5 || tx.paused;
    if (positioned && !s.wait && !!s.p===!!tx.paused) {
      tx.confirmed = true;
      tx.origin = null;
      clearTimeout(deadline);
    }
    return false;
  }
  window.addEventListener('resize',()=>{ if (session?.dialog.open) position(session); });
  return {eligible,open,label,bindPlayer,cancel,begin,observe,rollback,recentResults,isOpen:()=>!!session};
})();

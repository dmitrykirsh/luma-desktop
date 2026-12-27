'use strict';

// Runs inside the sandboxed embed. Return only simple playback facts, never
// expose the preload bridge or run page-provided commands in the host.
function youtubeSample() {
  const player = document.querySelector('#movie_player');
  const video = document.querySelector('video');
  const state = player?.getPlayerState?.();
  const status = player?.getPlayerResponse?.()?.playabilityStatus;
  const code = player?.getVideoData?.()?.errorCode || player?.getErrorCode?.();
  const details = document.querySelector('.ytp-error-content-wrap, .ytp-error-content, #error-screen')?.innerText || '';
  const reason = [details, status?.reason].join(' ');
  const blocked = [2, 100, 101, 150, 153].includes(Number(code)) ||
    ['UNPLAYABLE', 'LOGIN_REQUIRED', 'AGE_CHECK_REQUIRED', 'CONTENT_CHECK_REQUIRED'].includes(status?.status) ||
    /private video|video is private|has been removed|video (?:was )?(?:removed|deleted)|embedding (?:is )?disabled|playback on other websites|age.restricted|(?:видео|ролик).{0,30}удал[её]н|доступ ограничен|закрыт(?:ое|ый) (?:видео|ролик)|(?:других сайтах|встраивани).{0,30}(?:запрещ|отключ)|запретил.{0,40}других сайтах|(?:error(?: code)?|ошибка|код ошибки)\s*[:№-]?\s*(?:100|101|150|153)\b/i.test(reason);
  return {
    blocked, ended: !!video?.ended || state === 0,
    paused: state === 2 || !!(video?.paused && !video.error && (video.readyState >= 2 || video.currentTime > 0)),
    network: video?.error?.code === 2 || /network error|проверьте подключение|ошибка сети/i.test(details),
    playing: !!video && !video.paused && !video.seeking && video.readyState >= 2,
    time: video?.currentTime || 0
  };
}

function createYoutubePlayback(api, createView, timers = globalThis) {
  let owner = null;
  const sampleScript = '(' + youtubeSample.toString() + ')()';
  return function play({ id, background = false, usable, mount, loading, loaded, started, failed }) {
    if (!/^[\w-]{11}$/.test(id) || (background && owner && !owner.background)) return () => {};
    owner?.cancel();
    let view = null, attempt = 0, version = 0, deadline, poll, confirmed = false;
    const url = 'https://www.youtube-nocookie.com/embed/' + id +
      (background ? '?autoplay=1&mute=1&controls=0&rel=0&playsinline=1' : '?autoplay=1&rel=0');
    const job = owner = { background, cancel };
    function clear() {
      ++version;
      timers.clearTimeout(deadline);
      timers.clearTimeout(poll);
      view?.remove();
      view = null;
    }
    function cancel() {
      if (owner !== job) return;
      owner = null;
      clear();
      api.youtubeEnd().catch(() => {});
    }
    function valid(seq) {
      if (owner !== job || seq !== version) return false;
      if (!usable()) { cancel(); return false; }
      return true;
    }
    function retry(seq, permanent = false) {
      if (!valid(seq) || confirmed) return;
      if (permanent || attempt >= 3) {
        cancel();
        failed(permanent);
      } else run();
    }
    async function run() {
      clear();
      const seq = version;
      if (!valid(seq)) return;
      loading(++attempt);
      let prepared = false;
      try { prepared = await (attempt === 1 ? api.youtubePrepare() : api.youtubeNext()); } catch {}
      if (!valid(seq)) return;
      if (!prepared) { retry(seq); return; }
      const guest = view = createView();
      let previous = null, paused = false;
      const arm = () => { deadline = timers.setTimeout(() => retry(seq), 12000); };
      async function probe() {
        if (!valid(seq) || confirmed) return;
        let sample;
        try { sample = await guest.executeJavaScript(sampleScript); } catch {}
        if (!valid(seq) || confirmed) return;
        if (sample?.blocked) { retry(seq, true); return; }
        if (sample?.paused || sample?.ended) {
          // A manual pause or autoplay prompt is not a failed connection.
          timers.clearTimeout(deadline);
          paused = true;
          previous = null;
        } else if (sample) {
          if (paused) { paused = false; arm(); }
          if (sample.network) { retry(seq); return; }
          if (sample.playing && previous !== null && sample.time > previous + 0.05) {
            confirmed = true;
            timers.clearTimeout(deadline);
            api.youtubePlaying().catch(() => {});
            started(guest);
            return;
          }
          previous = sample.playing ? sample.time : null;
        }
        poll = timers.setTimeout(probe, 450);
      }
      guest.setAttribute('partition', 'luma-youtube-trailer');
      guest.addEventListener('dom-ready', () => {
        if (!valid(seq)) return;
        if (background) guest.setAudioMuted(true);
        loaded(guest);
        probe();
      }, { once: true });
      guest.addEventListener('did-fail-load', event => {
        if (event.isMainFrame && event.errorCode !== -3 && !paused) retry(seq);
      });
      guest.src = url;
      arm();
      mount(guest);
    }
    run();
    return cancel;
  };
}

if (typeof module !== 'undefined') module.exports = { createYoutubePlayback, youtubeSample };
else window.playYoutubeTrailer = createYoutubePlayback(window.lift, () => document.createElement('webview'));

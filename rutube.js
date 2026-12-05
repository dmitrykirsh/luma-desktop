// Rutube search results are candidates, never automatic matches.
const isFreeRutubeVideo = require('./rutube-access');
module.exports = ({ ipcMain }) => {
  const qualityCache = new Map();
  ipcMain.handle('rutube:quality', async (_event, id) => {
    if (!/^[a-f0-9]{32}$/i.test(String(id || ''))) return 0;
    if (qualityCache.has(id)) return qualityCache.get(id);
    try {
      const r = await fetch(`https://rutube.ru/api/play/options/${id}/?format=json`, { signal: AbortSignal.timeout(8000) });
      if (!r.ok) return 0;
      const data = await r.json(); if (data.acl_access?.allowed === false) return 0;
      const u = new URL(data.video_balancer?.m3u8 || '');
      if (u.protocol !== 'https:' || !(u.hostname === 'bl.rutube.ru' || u.hostname.endsWith('.rtbcdn.ru'))) return 0;
      const manifest = await fetch(u, { headers:{Referer:'https://rutube.ru/'}, signal:AbortSignal.timeout(8000) });
      if (!manifest.ok) return 0;
      const heights = [...(await manifest.text()).slice(0,300000).matchAll(/RESOLUTION=\d+x(\d+)/gi)].map(m=>Number(m[1])).filter(x=>x>0&&x<=4320);
      const max = Math.max(0,...heights); if (max) qualityCache.set(id,max); return max;
    } catch { return 0; }
  });
  const showGroups=[['Рекомендуем',1125],['Популярные реалити',1726],['Развлекательные',1187],['Кулинарные',1188],['Ток-шоу',1192]];
  async function showFetch(path) {const r=await fetch('https://rutube.ru/api/'+path,{headers:{Accept:'application/json'},signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error('HTTP '+r.status);return r.json();}
  ipcMain.handle('rutube:show-groups',async()=>{const rows=await Promise.allSettled(showGroups.map(async ([title,id])=>{const j=await showFetch('feeds/cardgroup/'+id+'?noSubsCards=True&show_hidden_videos=False&limit=20');return {title,items:(j.results||[]).map(x=>x.object).filter(x=>x&&Number.isSafeInteger(Number(x.id))&&x.name&&isFreeRutubeVideo(x)).map(x=>({id:Number(x.id),name:String(x.name),poster:String(x.poster_url||x.picture||''),year:Number(x.year_start)||0}))};}));const groups=rows.filter(x=>x.status==='fulfilled'&&x.value.items.length).map(x=>x.value);return {groups,error:groups.length?'':'NETWORK'};});
  ipcMain.handle('rutube:show-videos',async(_e,id,page)=>{try{if(!/^\d{1,12}$/.test(String(id)))return {error:'BAD_ID',items:[]};const j=await showFetch('metainfo/tv/'+id+'/video/?limit=40&page='+Math.max(1,Math.floor(Number(page)||1)));return {items:(j.results||[]).filter(x=>/^[a-f\d]{32}$/i.test(String(x.id||''))&&isFreeRutubeVideo(x)&&!x.is_adult).map(x=>({id:String(x.id),title:String(x.title||'Выпуск'),image:String(x.thumbnail_url||''),duration:Number(x.duration)||0})),hasMore:!!j.has_next};}catch{return {error:'NETWORK',items:[]};}});
  ipcMain.handle('rutube:shows-search',async(_e,input)=>{try{const q=String(input||'').trim().slice(0,160);if(!q)return {items:[]};const j=await showFetch('search/video/?query='+encodeURIComponent(q)+'&page=1');return {items:(j.results||[]).filter(x=>/^[a-f\d]{32}$/i.test(String(x.id||''))&&isFreeRutubeVideo(x)&&!x.is_adult&&!x.is_livestream).map(x=>({id:String(x.id),title:String(x.title||'Выпуск').slice(0,220),image:String(x.thumbnail_url||''),duration:Number(x.duration)||0,channel:String(x.author?.name||'').slice(0,100)}))};}catch{return {error:'NETWORK',items:[]};}});
  ipcMain.handle('rutube:stream', async (_event, id) => {
    if (!/^[a-f0-9]{32}$/i.test(String(id || ''))) return null;
    try {
      const response = await fetch(`https://rutube.ru/api/play/options/${id}/?format=json`, { signal:AbortSignal.timeout(12000) });
      if (!response.ok) return null;
      const data = await response.json();
      if (data.acl_access?.allowed === false) return null;
      const url = new URL(data.video_balancer?.m3u8 || data.live_streams?.hls?.find(x => x.is_video !== false)?.url);
      return url.protocol === 'https:' && (url.hostname === 'bl.rutube.ru' || url.hostname.endsWith('.rtbcdn.ru')) ? url.href : null;
    } catch { return null; }
  });
  const { possibleDifferentTitle } = require('./source-title-match');
  const clean = s => String(s || '').replace(/\s*\[(?:ТВ|TV)[-\s]*\d+\]/gi, '').trim().slice(0, 160);
  const norm = s => String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  ipcMain.handle('rutube:search', async (_event, input = {}) => {
    const title = clean(input.title), episode = Number(input.episode), season = Number(input.season);
    if (!title) return { error:'BAD_REQUEST', items:[] };
    const serial = Number.isInteger(episode) && episode > 0;
    const query = [title, serial && Number.isInteger(season) && season > 0 ? `${season} сезон` : '', serial ? `${episode} серия` : 'фильм', clean(input.voice)].filter(Boolean).join(' ');
    try {
      const u = new URL('https://rutube.ru/api/search/video/'); u.searchParams.set('query', query); u.searchParams.set('page','1');
      const response = await fetch(u, { headers:{ Accept:'application/json' }, signal:AbortSignal.timeout(15000) });
      if (!response.ok) return { error:'NETWORK', items:[] };
      const data = await response.json();
      const words = norm(title).split(' ').filter(w => w.length > 2 && !/^\d+$/.test(w));
      const candidates = (Array.isArray(data.results) ? data.results : []).filter(x => /^[a-f0-9]{32}$/i.test(String(x.id || '')) && isFreeRutubeVideo(x) && !x.is_adult && !x.is_livestream).map(x => {
        const text = String(x.title || ''), n = norm(text), duration = Number(x.duration) || 0;
        const hits = words.filter(w => n.includes(w)).length;
        const em = /(?:серия|серии|эпизод|episode)\s*[№#-]?\s*(\d+)|(\d+)\s*[- ]*\s*(?:серия|серии|эпизод|episode)/i.exec(text);
        const sm = /(?:сезон|season)\s*[№#-]?\s*(\d+)|(\d+)\s*[- ]*\s*(?:сезон|season)/i.exec(text);
        const ep = em ? Number(em[1] || em[2]) : null, sn = sm ? Number(sm[1] || sm[2]) : null;
        const mismatch = (serial && ep !== null && ep !== episode) || (serial && season > 0 && sn !== null && sn !== season);
        const studio = /anidub|anilibr(?:ia)?|anilibert(?:y)?|animevost|shiza|studio band|диди|дубляж|субтитр|lostfilm|newstudio|кубик|озвуч/i;
        const bracket = [...text.matchAll(/\[([^\]]{2,60})\]|\(([^)]{2,60})\)/g)].map(m => m[1] || m[2]).find(s => studio.test(s));
        const channel = String(x.author?.name || '').slice(0,100);
        const voice = bracket || channel.match(/anidub|anilibr(?:ia)?|anilibert(?:y)?|animevost|shiza|lostfilm|newstudio/i)?.[0] || '';
        const extraPattern = /реакц|reaction|обзор|пересказ|трейлер|trailer|нарезк|стрим|roblox|геймплей|gameplay|клип|фрагмент|опенинг|opening|\bamv\b/i;
        const extra = extraPattern.test(text) && !extraPattern.test(title), ambiguous = possibleDifferentTitle(title,text,serial);
        const score = hits * 10 + (serial && ep === episode ? 30 : 0) + (serial && sn === season ? 15 : 0) + (duration > (serial ? 300 : 1800) ? 10 : 0) - (mismatch ? 100 : 0) - (extra ? 100 : 0) - (ambiguous ? 25 : 0);
        return { id:String(x.id), title:text.slice(0,220), channel, channelImage:String(x.author?.avatar_url||''), image:String(x.thumbnail_url||''), duration, voice, episode:ep, season:sn, mismatch, score, hits, extra, ambiguous };
      }).filter(x => !x.mismatch && x.hits >= Math.min(2, words.length) && (!clean(input.voice) || norm(`${x.title} ${x.channel}`).includes(norm(input.voice)))).sort((a,b)=>b.score-a.score).slice(0,16);
      return { items:candidates, query };
    } catch { return { error:'NETWORK', items:[] }; }
  });
};

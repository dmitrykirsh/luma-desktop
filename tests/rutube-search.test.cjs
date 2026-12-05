const assert = require('node:assert/strict');
const handlers = {};
require('../rutube')({ ipcMain:{ handle:(name, fn) => { handlers[name] = fn; } } });
global.fetch = async () => ({ ok:true, json:async () => ({ results:[
  { id:'1'.repeat(32), title:'Магическая битва 1 серия 1 сезона (AniLibria)', duration:1400, author:{ name:'Канал' } },
  { id:'2'.repeat(32), title:'Магическая битва 2 серия (AniLibria)', duration:1400, author:{ name:'Канал' } },
  { id:'3'.repeat(32), title:'Другое аниме 1 серия', duration:1400, author:{ name:'AniLibria' } },
  { id:'4'.repeat(32), title:'Магическая битва 1 серия', duration:1400, author:{ name:'Канал' } },
  { id:'5'.repeat(32), title:'Магическая битва 1 серия (AniLibria) — реакция', duration:1400, author:{ name:'Канал' } }
] }) });
(async () => {
 const result = await handlers['rutube:search'](null,{ title:'Магическая битва', episode:1, season:1, voice:'AniLibria' });
 assert.equal(result.items.length,2);
 assert.equal(result.items[0].id,'1'.repeat(32));
 assert.equal(result.items[0].voice,'AniLibria');
 assert.equal(result.items[1].extra,true);
 assert.ok(result.items[0].score > result.items[1].score);
 console.log('Rutube search: voice, title and episode filtering passed');
})().catch(e=>{ console.error(e); process.exitCode=1; });

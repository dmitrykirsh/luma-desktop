'use strict';

const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {test} = require('node:test');
const {runInNewContext} = require('node:vm');
const initBackup = require('../backup');

const source = readFileSync(join(__dirname,'../renderer/app.js'),'utf8');
const routeCode = source.slice(source.indexOf('function tmdbIdentity('),source.indexOf('function tmdbTitle('));

test('desktop TMDB cards and shared links preserve movie and series identities', () => {
  const fixture = { TMG:(path,size)=>size+path };
  runInNewContext(routeCode,fixture);
  const details = { id:42,title:'Одинаковое название',date:'2021-07-09',poster:'/image.jpg' };
  const movie = fixture.tmdbMediaCard({...details,kind:'movie'});
  const series = fixture.tmdbMediaCard({...details,kind:'tv'});
  assert.equal(movie.id,'tmdb:42');
  assert.equal(series.id,'tmdb:tv:42');
  for (const [key,kind] of [[movie.id,'movie'],['tmdb:movie:42','movie'],[series.id,'tv']]) {
    const route = fixture.tmdbIdentity(key);
    assert.equal(route?.kind,kind);
    assert.equal(route?.id,42);
  }
  assert.equal(fixture.tmdbIdentity('tmdb:movie:9007199254740992'),null);
  assert.equal(fixture.tmdbMediaCard({...details,kind:'tv',genreIds:[16],originCountry:['JP']}).type,7);
  assert.equal(fixture.tmdbMediaCard({...details,kind:'movie',genreIds:[16],originalLanguage:'ja'}).type,6);
  assert.equal(fixture.tmdbMediaCard({...details,kind:'tv',genreIds:[16],originalLanguage:'en'}).type,5);
});

test('Android movie aliases merge with desktop records, including source resume and deletion timestamps', () => {
  const now = Date.now();
  const store = {
    favs:[{id:'tmdb:42',name:'Сохранённый фильм',at:now-50}],
    history:[{id:'tmdb:42',ts:now-40},{id:'tmdb:tv:42',ts:now-30}],
    progress:{'rutube~video~tmdb:42':{ts:now-40,t:44}},
    sourceHistory:{'rutube~video~tmdb:42':{id:'tmdb:42',ts:now-40}}
  };
  const backup = initBackup({ ipcMain:{handle(){}},getStore:()=>store,saveStore(){},secrets:{} });
  backup.applyObj({app:'Luma',data:{
    favs:[{id:'tmdb:movie:42',at:now-20}],
    history:[{id:'tmdb:movie:42',routeId:'tmdb:movie:42',ts:now-10}],
    progress:{'rutube~video~tmdb:movie:42':{ts:now-10,t:91}},
    sourceHistory:{'rutube~video~tmdb:movie:42':{id:'tmdb:movie:42',routeId:'tmdb:movie:42',ts:now-10}},
    gone:{'f:tmdb:movie:42':now}
  }});
  assert.deepEqual(store.favs,[]);
  assert.deepEqual(store.history.map(x=>x.id),['tmdb:42','tmdb:tv:42']);
  assert.equal(store.history[0].routeId,'tmdb:42');
  assert.equal(store.progress['rutube~video~tmdb:42'].t,91);
  assert.equal(store.sourceHistory['rutube~video~tmdb:42'].id,'tmdb:42');
  assert.equal(store.gone['f:tmdb:42'],now);
});

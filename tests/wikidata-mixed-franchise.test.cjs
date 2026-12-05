const assert = require('node:assert/strict');
const { test } = require('node:test');
const { wikidataLinks } = require('../media-continuity');

const claim = value => ({ rank: 'normal', mainsnak: { snaktype: 'value', datavalue: { value } } });
const item = id => claim({ id });
const entity = claims => ({ claims });
const binding = (id, tmdb) => ({ work: { value: `http://www.wikidata.org/entity/${id}` }, tmdb: { value: String(tmdb) } });

test('links films and series only through a dual-typed root with two membership claims on each work', async t => {
  const root = 'Q910001';
  const tv = 'Q910002';
  const movie = 'Q910003';
  const movieListed = 'Q910004';
  const movieWeak = 'Q910005';
  const movieWrongId = 'Q910006';
  const missingMovieId = 'Q910007';
  const worldOnly = 'Q910008';
  const standalone = 'Q910009';
  const movieCredits = id => ({ P4947: [claim(String(id))], P31: [item('Q11424')] });
  const inFranchise = { P1434: [item(root)], P179: [item(root)] };
  const wikidata = {
    [root]: entity({ P31: [item('Q24856'), item('Q559618')], P527: [tv, movieListed, movieWeak, missingMovieId].map(item) }),
    [tv]: entity({ P4983: [claim('202411')], P31: [item('Q5398426')], P8345: [item(root)], P2512: [item(movieListed)] }),
    [movie]: entity({ ...movieCredits(124905), ...inFranchise }),
    [movieListed]: entity({ ...movieCredits(293167), P8345: [item(root)] }),
    [movieWeak]: entity({ ...movieCredits(399566), P1434: [item(root)] }),
    [movieWrongId]: entity({ ...movieCredits(317), ...inFranchise }),
    [missingMovieId]: entity({ P8345: [item(root)] }),
    [worldOnly]: entity({ P31: [item('Q559618')], P527: [item(standalone)] }),
    [standalone]: entity({ ...movieCredits(42), P8345: [item(worldOnly)] })
  };
  const mixedQueries = [];
  t.mock.method(globalThis, 'fetch', async input => {
    const url = new URL(input);
    if (url.hostname === 'query.wikidata.org') {
      const query = url.searchParams.get('query');
      let bindings = [];
      if (query.includes(`wdt:P1434 wd:${root}; wdt:P179 wd:${root}`)) {
        const property = query.includes('wdt:P4947 ?tmdb') ? 'movie' : 'tv';
        mixedQueries.push(property);
        if (property === 'movie') bindings = [binding(movie, 124905), binding(movieWeak, 399566), binding(movieWrongId, 318)];
      }
      return { ok: true, json: async () => ({ results: { bindings } }) };
    }
    const ids = url.searchParams.get('ids').split('|');
    return { ok: true, json: async () => ({ entities: Object.fromEntries(ids.map(id => [id, wikidata[id]])) }) };
  });

  assert.deepEqual(await wikidataLinks(tv), [
    { kind: 'movie', id: 293167, relation: 'spinoff', wikidataId: movieListed },
    { kind: 'movie', id: 124905, relation: 'universe', wikidataId: movie }
  ]);
  assert.deepEqual(await wikidataLinks(movie), [
    { kind: 'tv', id: 202411, relation: 'universe', wikidataId: tv }
  ]);
  assert.deepEqual(await wikidataLinks(movieWeak), []);
  assert.deepEqual(await wikidataLinks(standalone), []);
  assert.deepEqual(mixedQueries, ['movie', 'tv']);
});

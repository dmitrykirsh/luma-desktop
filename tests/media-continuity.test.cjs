const assert = require('node:assert/strict');
const { test } = require('node:test');
const { wikidataLinks, wikidataParallelCollections } = require('../media-continuity');

const claim = (value, rank = 'normal') => ({ rank, mainsnak: { snaktype: 'value', datavalue: { value } } });
const item = (id, rank) => claim({ id }, rank);
const entity = (claims, ru, en) => ({ claims, labels: { ru: { value: ru }, en: { value: en } } });

function stubWikidata(t, data) {
  const requests = [];
  t.mock.method(globalThis, 'fetch', async url => {
    const query = new URL(url);
    assert.equal(query.hostname, 'www.wikidata.org');
    assert.equal(query.searchParams.get('action'), 'wbgetentities');
    const ids = query.searchParams.get('ids').split('|');
    requests.push(ids);
    return { ok: true, json: async () => ({ entities: Object.fromEntries(ids.map(id => [id, data[id] || { missing: '' }])) }) };
  });
  return requests;
}

test('loads only explicit spin-offs with a single unambiguous typed TMDB ID', async t => {
  const requests = stubWikidata(t, {
    Q101: entity({
      P2512: [item('Q101'), item('Q102'), item('Q102'), item('Q103'), item('Q104'), item('Q105'), item('Q106'), item('Q107', 'deprecated'), item('Q108'), item('Q109'), item('Q110')],
      P155: [item('Q111')], P156: [item('Q112')], P4969: [item('Q113')]
    }),
    Q102: entity({ P4983: [claim('200'), claim('200'), claim('201', 'deprecated')] }),
    Q103: entity({ P4947: [claim('200')] }),
    Q104: entity({ P4983: [claim('201'), claim('202')] }),
    Q105: entity({ P4983: [claim('203')], P4947: [claim('204')] }),
    Q107: entity({ P4947: [claim('205')] }),
    Q108: entity({ P345: [claim('tt1111111')] }),
    Q109: entity({ P4983: [claim('206')] }),
    Q110: entity({ P4983: [claim('206')] })
  });
  const expected = [
    { kind: 'tv', id: 200, relation: 'spinoff', wikidataId: 'Q102' },
    { kind: 'movie', id: 200, relation: 'spinoff', wikidataId: 'Q103' }
  ];
  assert.deepEqual(await Promise.all([wikidataLinks('Q101'), wikidataLinks('Q101')]), [expected, expected]);
  assert.deepEqual(requests, [['Q101'], ['Q102', 'Q103', 'Q104', 'Q105', 'Q106', 'Q108', 'Q109', 'Q110']]);
});

test('verifies a shared universe with franchise or creator claims and preserves explicit relations', async t => {
  const series = (id, universe) => ({ P31: [item('Q5398426')], P4983: [claim(id)], P1434: [item(universe)] });
  const creator = [item('Q999')];
  const data = {
    Q911: entity({ ...series('11', 'Q901'), P2512: [item('Q912')], P144: [item('Q930')], P8345: [item('Q950')], P179: [item('Q951')] }),
    Q912: entity({ ...series('12', 'Q901'), P170: creator }),
    Q913: entity({ ...series('13', 'Q901'), P170: creator }),
    Q914: entity(series('14', 'Q902')),
    Q915: entity({ ...series('15', 'Q901'), P4947: [claim('15')] }),
    Q916: entity({ ...series('16', 'Q901'), P170: creator }),
    Q917: entity({ ...series('16', 'Q901'), P170: creator }),
    Q918: entity({ ...series('18', 'Q901'), P170: creator }),
    Q919: entity({ ...series('19', 'Q901'), P31: [item('Q117467246')], P179: [item('Q950')] }),
    Q920: entity({ P4947: [claim('13')], P1434: [item('Q901')], P144: [item('Q931')] }),
    Q921: entity({ ...series('21', 'Q901'), P179: [item('Q951')], P170: [item('Q998')] }),
    Q901: entity({ P31: [item('Q559618')], P170: creator }),
    Q930: entity({ P50: creator }),
    Q931: entity({ P50: creator }),
    Q950: entity({ P31: [item('Q196600')] }),
    Q951: entity({ P31: [item('Q7725634')] })
  };
  let searches = 0;
  t.mock.method(globalThis, 'fetch', async input => {
    const url = new URL(input);
    if (url.hostname === 'query.wikidata.org') {
      if (!url.searchParams.get('query').includes('wdt:P1434')) return { ok: true, json: async () => ({ results: { bindings: [] } }) };
      searches++;
      assert.match(url.searchParams.get('query'), /wdt:P1434 wd:Q901; \?property \?tmdb/);
      const rows = [[911, 11], [912, 12], [913, 13], [914, 14], [915, 15], [916, 16], [917, 16], [918, 19], [919, 19], [920, 13, 'movie'], [921, 21]];
      const bindings = rows.map(([qid, id, kind = 'tv']) => ({
        work: { value: `http://www.wikidata.org/entity/Q${qid}` }, tmdb: { value: String(id) }, kind: { value: kind }
      }));
      return { ok: true, json: async () => ({ results: { bindings } }) };
    }
    const ids = url.searchParams.get('ids').split('|');
    return { ok: true, json: async () => ({ entities: Object.fromEntries(ids.map(id => [id, data[id]])) }) };
  });
  assert.deepEqual(await wikidataLinks('Q911'), [
    { kind: 'tv', id: 12, relation: 'spinoff', wikidataId: 'Q912' },
    { kind: 'tv', id: 19, relation: 'universe', wikidataId: 'Q919' },
    { kind: 'tv', id: 13, relation: 'universe', wikidataId: 'Q913' },
    { kind: 'movie', id: 13, relation: 'universe', wikidataId: 'Q920' }
  ]);
  assert.deepEqual(await wikidataLinks('Q913'), [
    { kind: 'tv', id: 11, relation: 'universe', wikidataId: 'Q911' },
    { kind: 'tv', id: 12, relation: 'universe', wikidataId: 'Q912' },
    { kind: 'movie', id: 13, relation: 'universe', wikidataId: 'Q920' }
  ]);
  assert.deepEqual(await wikidataLinks('Q919'), [
    { kind: 'tv', id: 11, relation: 'universe', wikidataId: 'Q911' }
  ]);
  assert.deepEqual(await wikidataLinks('Q921'), []);
  assert.equal(searches, 1);
});

test('finds sibling collections only when their immediate parent lists the active collection too', async t => {
  const requests = stubWikidata(t, {
    Q200: entity({ P179: [item('Q201'), item('Q202')], P8345: [item('Q203')] }),
    Q201: entity({ P527: ['Q211', 'Q212', 'Q213', 'Q214', 'Q215', 'Q216', 'Q217', 'Q218'].map(id => item(id)) }),
    Q202: entity({ P527: [item('Q219'), item('Q220')] }),
    Q203: entity({ P527: [item('Q221')] }),
    Q211: entity({ P11805: [claim('301')] }),
    Q212: entity({ P11805: [claim('302')] }, 'Другая серия', 'Other series'),
    Q213: entity({ P11805: [claim('303'), claim('305', 'deprecated')] }, '', 'Third series'),
    Q214: entity({ P11805: [claim('304'), claim('305')] }, 'Ambiguous'),
    Q215: entity({ P4947: [claim('306')] }, 'Movie only'),
    Q216: entity({ P11805: [claim('307')] }, 'Ambiguous entity'),
    Q217: entity({ P11805: [claim('307')] }, 'Another ambiguous entity'),
    Q218: entity({ P11805: [claim('308')] }),
    Q219: entity({ P11805: [claim('309')] }, 'Unrelated'),
    Q220: entity({ P527: [item('Q211')] }),
    Q221: entity({ P11805: [claim('310')] }, 'Franchise-only')
  });
  assert.deepEqual(await wikidataParallelCollections('Q200', '301'), [
    { id: 302, name: 'Другая серия' }, { id: 303, name: 'Third series' }
  ]);
  assert.deepEqual(await wikidataParallelCollections('Q200', 399), []);
  assert.deepEqual(requests, [['Q200'], ['Q201', 'Q202'], ['Q211', 'Q212', 'Q213', 'Q214', 'Q215', 'Q216', 'Q217', 'Q218'], ['Q219', 'Q220']]);
});

test('rejects invalid inputs and retries a failed network request on the next call', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('Offline');
  });
  assert.deepEqual(await wikidataLinks('Q1|Q2'), []);
  assert.deepEqual(await wikidataParallelCollections('Q300', '301/2'), []);
  assert.equal(fetch.mock.callCount(), 0);
  assert.deepEqual(await wikidataLinks('Q300'), []);
  assert.deepEqual(await wikidataLinks('Q300'), []);
  assert.equal(fetch.mock.callCount(), 2);
});

test('relates a parent collection and its explicitly listed subcollection in either direction', async t => {
  stubWikidata(t, {
    Q400: entity({ P179: [item('Q401')] }),
    Q401: entity({ P11805: [claim('410')], P527: [item('Q402')] }, 'Франшиза'),
    Q402: entity({ P11805: [claim('420')] }, 'Цикл')
  });
  assert.deepEqual(await wikidataParallelCollections('Q400', 410), [{ id: 420, name: 'Цикл' }]);
  assert.deepEqual(await wikidataParallelCollections('Q400', 420), [{ id: 410, name: 'Франшиза' }]);
});

test('limits concurrent batch requests and preserves explicit links from successful batches', async t => {
  const targetIds = Array.from({ length: 18 }, (_, index) => `Q${501 + index}`);
  let active = 0;
  let peak = 0;
  const requests = [];
  t.mock.method(globalThis, 'fetch', async url => {
    const ids = new URL(url).searchParams.get('ids').split('|');
    requests.push(ids.length);
    active++;
    peak = Math.max(peak, active);
    await new Promise(resolve => setImmediate(resolve));
    active--;
    if (ids[0] === 'Q509') return { ok: false, status: 503 };
    const data = ids[0] === 'Q500'
      ? { Q500: entity({ P2512: targetIds.map(id => item(id)) }) }
      : Object.fromEntries(ids.map(id => [id, entity({ P4983: [claim(id.slice(1))] })]));
    return { ok: true, json: async () => ({ entities: data }) };
  });
  const linked = await wikidataLinks('Q500');
  assert.deepEqual(linked.map(entry => entry.wikidataId), [...targetIds.slice(0, 8), ...targetIds.slice(16)]);
  assert.deepEqual(requests, [1, 8, 8, 2]);
  assert.equal(peak, 2);
});

test('keeps confirmed collections on partial failure and requires proof of the current collection', async t => {
  const children = Array.from({ length: 9 }, (_, index) => `Q${611 + index}`);
  const data = {
    Q600: entity({ P179: [item('Q601')] }),
    Q601: entity({ P527: children.map(id => item(id)) }),
    Q611: entity({ P11805: [claim('610')] }, 'Текущий цикл'),
    Q612: entity({ P11805: [claim('620')] }, 'Другой цикл')
  };
  t.mock.method(globalThis, 'fetch', async url => {
    const ids = new URL(url).searchParams.get('ids').split('|');
    if (ids.includes('Q619')) return { ok: false, status: 503 };
    return { ok: true, json: async () => ({ entities: Object.fromEntries(ids.filter(id => data[id]).map(id => [id, data[id]])) }) };
  });
  assert.deepEqual(await wikidataParallelCollections('Q600', 610), [{ id: 620, name: 'Другой цикл' }]);
  assert.deepEqual(await wikidataParallelCollections('Q600', 630), []);
});

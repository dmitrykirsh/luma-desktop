const assert = require('node:assert/strict');
const { test } = require('node:test');
const { wikidataLinks } = require('../media-continuity');

const value = (v, rank = 'normal') => ({ rank, mainsnak: { snaktype: 'value', datavalue: { value: v } } });
const item = (id, rank) => value({ id }, rank);
const tv = (id, claims = {}) => ({ claims: { P4983: [value(String(id))], ...claims } });
const movie = (id, claims = {}) => ({ claims: { P4947: [value(String(id))], ...claims } });
const binding = (qid, property, kind, id) => ({
  work: { value: `http://www.wikidata.org/entity/${qid}` }, property: { value: property }, [kind]: { value: String(id) }
});

function stubWikibase(t, fixtures, inverseRows = {}, unavailable = false) {
  const inverseQueries = [];
  t.mock.method(globalThis, 'fetch', async input => {
    const url = new URL(input);
    if (url.hostname === 'query.wikidata.org') {
      const query = url.searchParams.get('query');
      const qid = /ps:P2512 wd:(Q[1-9]\d*)/.exec(query)?.[1];
      if (!qid) return { ok: true, json: async () => ({ results: { bindings: [] } }) };
      inverseQueries.push(qid);
      assert.match(query, new RegExp(`ps:P144 wd:${qid}`));
      assert.match(query, /wikibase:DeprecatedRank/);
      if (unavailable) return { ok: false, status: 503 };
      return { ok: true, json: async () => ({ results: { bindings: inverseRows[qid] || [] } }) };
    }
    assert.equal(url.hostname, 'www.wikidata.org');
    const ids = url.searchParams.get('ids').split('|');
    return { ok: true, json: async () => ({ entities: Object.fromEntries(ids.map(id => [id, fixtures[id] || { missing: '' }])) }) };
  });
  return inverseQueries;
}

test('uses exact directional spin-off and adaptation claims, preferring spin-offs when both apply', async t => {
  const queries = stubWikibase(t, {
    Q1501: tv(501, { P2512: [item('Q1502')], P144: [item('Q1502'), item('Q1503')] }),
    Q1502: tv(502),
    Q1503: movie(503),
    Q1504: tv(504, { P2512: [item('Q1501')], P144: [item('Q1501')] }),
    Q1505: movie(505, { P144: [item('Q1501')] }),
    Q1506: tv(506, { P144: [item('Q1501', 'deprecated')] }),
    Q1507: tv(507, { P2512: [item('Q1501')] }),
    Q1508: tv(508, { P2512: [item('Q1501')], P4947: [value('508')] }),
    Q1509: tv(509, { P144: [item('Q1599')] })
  }, {
    Q1501: [
      binding('Q1504', 'P2512', 'tv', 504), binding('Q1504', 'P144', 'tv', 504),
      binding('Q1505', 'P144', 'movie', 505), binding('Q1506', 'P144', 'tv', 506),
      binding('Q1507', 'P2512', 'tv', 999), binding('Q1508', 'P2512', 'tv', 508),
      binding('Q1509', 'P144', 'tv', 509)
    ],
    Q1502: [binding('Q1501', 'P2512', 'tv', 501), binding('Q1501', 'P144', 'tv', 501)]
  });
  assert.deepEqual(await wikidataLinks('Q1501'), [
    { kind: 'tv', id: 502, relation: 'spinoff', wikidataId: 'Q1502' },
    { kind: 'movie', id: 503, relation: 'basis', wikidataId: 'Q1503' },
    { kind: 'tv', id: 504, relation: 'origin', wikidataId: 'Q1504' },
    { kind: 'movie', id: 505, relation: 'adaptation', wikidataId: 'Q1505' }
  ]);
  assert.deepEqual(await wikidataLinks('Q1502'), [{ kind: 'tv', id: 501, relation: 'origin', wikidataId: 'Q1501' }]);
  assert.deepEqual(queries, ['Q1501', 'Q1502']);
});

test('retains independently verified inverse claims when the inverse query is unavailable', async t => {
  const queries = stubWikibase(t, {
    Q1601: tv(601, { P144: [item('Q1602'), item('Q1603')] }),
    Q1602: tv(602, { P2512: [item('Q1601')] }),
    Q1603: tv(603)
  }, {}, true);
  assert.deepEqual(await wikidataLinks('Q1601'), [
    { kind: 'tv', id: 602, relation: 'origin', wikidataId: 'Q1602' },
    { kind: 'tv', id: 603, relation: 'basis', wikidataId: 'Q1603' }
  ]);
  assert.deepEqual(queries, ['Q1601']);
});

test('requires a reciprocal TV sequence without conflicting explicit universes', async t => {
  stubWikibase(t, {
    Q1701: tv(701, { P156: ['Q1702', 'Q1703', 'Q1704', 'Q1705'].map(id => item(id)), P1434: [item('Q1790')] }),
    Q1702: tv(702, { P155: [item('Q1701')] }),
    Q1703: tv(703, { P155: [item('Q1701')], P1434: [item('Q1791')] }),
    Q1704: movie(704, { P155: [item('Q1701')] }),
    Q1705: tv(705, { P155: [item('Q1701', 'deprecated')] })
  });
  assert.deepEqual(await wikidataLinks('Q1701'), [{ kind: 'tv', id: 702, relation: 'sequence', wikidataId: 'Q1702' }]);
  assert.deepEqual(await wikidataLinks('Q1702'), [{ kind: 'tv', id: 701, relation: 'sequence', wikidataId: 'Q1701' }]);
});

test('returns explicitly reciprocal movie parts and combined movie without treating shows as parts', async t => {
  stubWikibase(t, {
    Q1801: movie(801, { P527: ['Q1802', 'Q1803', 'Q1804', 'Q1805'].map(id => item(id)) }),
    Q1802: movie(802, { P361: [item('Q1801')] }),
    Q1803: movie(803, { P361: [item('Q1801')] }),
    Q1804: movie(804),
    Q1805: tv(805, { P361: [item('Q1801')] })
  });
  assert.deepEqual(await wikidataLinks('Q1801'), [
    { kind: 'movie', id: 802, relation: 'parts', wikidataId: 'Q1802' },
    { kind: 'movie', id: 803, relation: 'parts', wikidataId: 'Q1803' }
  ]);
  assert.deepEqual(await wikidataLinks('Q1802'), [{ kind: 'movie', id: 801, relation: 'combined', wikidataId: 'Q1801' }]);
});

const assert = require('node:assert/strict');
const { test } = require('node:test');
const { wikidataFranchiseMembers } = require('../media-continuity');

const claim = (value, rank = 'normal') => ({ rank, mainsnak: { snaktype: 'value', datavalue: { value } } });
const item = id => claim({ id });
const film = (id, claims) => ({
  claims: { P31: [item('Q11424')], P4947: [claim(String(id))], ...claims }
});

function useWikidata(t, data, inverse) {
  const requests = [];
  t.mock.method(globalThis, 'fetch', async url => {
    const query = new URL(url);
    if (query.hostname === 'query.wikidata.org') {
      const specification = query.searchParams.get('query');
      const root = /wdt:P8345 wd:(Q\d+); wdt:P4947/.exec(specification)?.[1];
      assert.ok(root);
      if (!inverse?.[root]) return { ok: false, status: 503 };
      const bindings = inverse[root].map(([qid, id]) => ({
        work: { value: `http://www.wikidata.org/entity/${qid}` }, tmdb: { value: String(id) }
      }));
      return { ok: true, json: async () => ({ results: { bindings } }) };
    }
    assert.equal(query.hostname, 'www.wikidata.org');
    const ids = query.searchParams.get('ids').split('|');
    requests.push(ids);
    return { ok: true, json: async () => ({
      entities: Object.fromEntries(ids.map(id => [id, data[id] || { missing: '' }]))
    }) };
  });
  return requests;
}

test('resolves the Planet of the Apes film franchise from both series and franchise claims', async t => {
  const franchise = 'Q731663';
  const kingdom = 'Q114314695';
  const classic = 'Q59534';
  const remake = 'Q469624';
  const rise = 'Q243983';
  const children = [classic, remake, rise, 'Q24521674', 'Q700001', 'Q700002', 'Q700003', 'Q700004', 'Q700005'];
  const requests = useWikidata(t, {
    [kingdom]: film(653346, { P179: [item(franchise), item('Q700006')] }),
    [franchise]: { claims: { P31: [item('Q196600')], P527: children.map(item) } },
    [classic]: film(871, { P8345: [item(franchise)] }),
    [remake]: film(869, { P8345: [item(franchise)] }),
    [rise]: film(61791, { P8345: [item(franchise)] }),
    Q24521674: film(17244, { P31: [item('Q11424'), item('Q506240')], P8345: [item(franchise)] }),
    Q700001: film(10),
    Q700002: film(20, { P136: [item('Q93204')], P8345: [item(franchise)] }),
    Q700003: film(30, { P8345: [item(franchise)] }),
    Q700004: film(30, { P179: [item(franchise)] }),
    Q700005: film(40, { P4983: [claim('20')], P8345: [item(franchise)] }),
    Q700006: { claims: { P31: [item('Q7725634')], P527: [item('Q700007')] } },
    Q700007: film(50, { P179: [item('Q700006')] })
  });
  const row = (id, wikidataId, listed = true) => ({ kind: 'movie', id, wikidataId, franchiseId: franchise, listed });
  const siblings = [row(871, classic), row(869, remake), row(61791, rise)];
  assert.deepEqual(await wikidataFranchiseMembers(kingdom), [row(653346, kingdom, false), ...siblings]);
  assert.deepEqual(await wikidataFranchiseMembers(remake), [siblings[1], siblings[0], siblings[2]]);
  assert.ok(requests.every(ids => ids.length <= 8 && !ids.includes('Q700007')));
});

test('skips oversized franchise membership lists and rejects invalid source identifiers', async t => {
  const source = 'Q800001';
  const parent = 'Q800002';
  const children = Array.from({ length: 41 }, (_, index) => item(`Q${800003 + index}`));
  const requests = useWikidata(t, {
    [source]: film(10, { P179: [item(parent)] }),
    [parent]: { claims: { P31: [item('Q196600')], P527: children } }
  });
  assert.deepEqual(await wikidataFranchiseMembers('Q1|Q2'), []);
  assert.deepEqual(await wikidataFranchiseMembers(source), []);
  assert.deepEqual(requests, [[source], [parent]]);
});

test('accepts animated film and film franchise subclasses while keeping direct links when query fails', async t => {
  const source = 'Q801000';
  const next = 'Q801001';
  const root = 'Q801002';
  const wrongRoot = 'Q801003';
  useWikidata(t, {
    [source]: film(123025, { P31: [item('Q202866')], P8345: [item(root), item(wrongRoot)] }),
    [next]: film(142061, { P31: [item('Q202866')], P179: [item(root)] }),
    [root]: { claims: { P31: [item('Q801004')], P527: [item(source), item(next)] } },
    [wrongRoot]: { claims: { P31: [item('Q559618')], P527: [item(source), item('Q801007')] } },
    Q801004: { claims: { P279: [item('Q130371093')] } },
    Q130371093: { claims: { P279: [item('Q196600')] } },
    Q202866: { claims: { P279: [item('Q11424')] } },
    Q801007: film(94350, { P8345: [item(wrongRoot)] })
  });
  assert.deepEqual(await wikidataFranchiseMembers(source), [
    { kind: 'movie', id: 123025, wikidataId: source, franchiseId: root, listed: true },
    { kind: 'movie', id: 142061, wikidataId: next, franchiseId: root, listed: true }
  ]);
});

test('uses exact inverse membership for crossovers without adding unrelated or ambiguous entries', async t => {
  const source = 'Q802001';
  const sequel = 'Q802002';
  const root = 'Q802003';
  const crossover = 'Q802004';
  const crossoverRoot = 'Q802005';
  const crossoverSequel = 'Q802006';
  const candidate = (id, roots) => film(id, { P8345: roots.map(item) });
  useWikidata(t, {
    [source]: candidate(106, [root]),
    [sequel]: candidate(169, [root]),
    [root]: { claims: { P31: [item('Q24856')], P527: [item(source), item(sequel)] } },
    [crossoverRoot]: { claims: { P31: [item('Q196600')] } },
    [crossover]: candidate(395, [root, crossoverRoot]),
    [crossoverSequel]: candidate(440, [crossoverRoot, root]),
    Q802007: candidate(712, [root]),
    Q802008: candidate(713, [crossoverRoot]),
    Q802009: candidate(714, [root, crossoverRoot])
  }, {
    [root]: [[crossover, 395], [crossoverSequel, 440], ['Q802007', 712], ['Q802008', 713], ['Q802009', 714], ['Q802009', 715]],
    [crossoverRoot]: [[crossoverSequel, 440]]
  });
  const result = await wikidataFranchiseMembers(source);
  assert.deepEqual(result.map(({ id, listed }) => [id, listed]), [[106, true], [169, true], [395, false], [440, false]]);
  const reverse = await wikidataFranchiseMembers(crossover);
  assert.deepEqual(reverse.filter(row => row.franchiseId === crossoverRoot).map(({ id, listed }) => [id, listed]), [[395, false], [440, false]]);
});

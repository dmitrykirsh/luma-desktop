'use strict';
const norm = s => String(s || '').toLocaleLowerCase('ru').replace(/ё/g, 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

// Do not guess when remakes or different types have equally plausible matches.
function chooseExact(recommendation, candidates) {
  const names = [...new Set([recommendation.title, recommendation.original].map(norm).filter(Boolean))];
  const matches = new Map();
  for (const item of Array.isArray(candidates) ? candidates : []) {
    if (!item) continue;
    const year = Number(String(item.release_date || item.first_air_date || item.year || '').slice(0, 4));
    if (year !== recommendation.year) continue;
    const aliases = [item.title, item.name, item.original_title, item.original_name, item.origin_name].map(norm);
    const score = names.filter(name => aliases.includes(name)).length;
    if (!score) continue;
    const key = `${item.media_type || item.type || ''}:${item.id}`;
    if (score > (matches.get(key)?.score || 0)) matches.set(key, { item, score });
  }
  // A movie that matches both distinct names is stronger than one with only a shared alias.
  const [best, alternative] = [...matches.values()].sort((a, b) => b.score - a.score);
  return best && best.score > (alternative?.score || 0) ? best.item : null;
}

const romanization = {
  а:'a', б:'b', в:'v', г:'g', д:'d', е:'e', ж:'zh', з:'z', и:'i', й:'y', к:'k',
  л:'l', м:'m', н:'n', о:'o', п:'p', р:'r', с:'s', т:'t', у:'u', ф:'f', х:'h',
  ц:'ts', ч:'ch', ш:'sh', щ:'shch', ъ:'', ы:'y', ь:'', э:'e', ю:'yu', я:'ya'
};

function chooseTransliterated(recommendation, candidates) {
  const title = norm(recommendation.title);
  if (recommendation.original || !/^[а-я]+(?: [а-я0-9]+)*$/u.test(title)) return null;
  const fold = value => value.replace(/ph/g, 'f').replace(/ch|kh/g, 'h').replace(/iya\b/g, 'ia');
  const romanized = fold(title.replace(/[а-я]/gu, letter => romanization[letter]));
  if (romanized.length < 7) return null;
  const matches = new Map();
  for (const item of candidates) {
    const original = norm(item.original_title || item.original_name);
    if (/^[a-z0-9 ]+$/u.test(original) && fold(original) === romanized) matches.set(item.id, item);
  }
  return matches.size === 1 ? matches.values().next().value : null;
}

function partTitle(title) {
  const parts = /^([^:：]+)[:：](.+)$/u.exec(title);
  if (!parts) return null;
  const head = norm(parts[1]);
  const numbered = /^(.+?) (?:(?:season|сезон) ([1-9]\d?)|([1-9]))$/u.exec(head);
  const subtitle = norm(parts[2]);
  if (!head || !subtitle) return null;
  return { series: numbered?.[1] || head, number: numbered?.[2] || numbered?.[3], subtitle };
}

const animeOnAliases = new Map([
  ['2009:клинок королевы странствия воительниц', 'Клинок королевы: Странствующая воительница'],
  ['2009:клинок королевы наследница трона', 'Клинок королевы 2: Наследница престола'],
  ['2009:клинок королевы 2 наследница трона', 'Клинок королевы 2: Наследница престола']
]);

function animeOnSearchTitles(recommendation) {
  const names = new Map();
  for (const title of [recommendation?.title, recommendation?.original]) {
    const normalized = norm(title);
    if (!normalized) continue;
    const canonical = animeOnAliases.get(`${recommendation.year}:${normalized}`) || title;
    names.set(norm(canonical), canonical);
  }
  return [...names.values()];
}

// AnimeOn can number a TV season that Google names by subtitle alone.
function chooseAnimeOnExact(recommendation, candidates) {
  if (!Number.isInteger(recommendation?.year) || !Array.isArray(candidates)) return null;
  const names = animeOnSearchTitles(recommendation).map(title => ({ normalized: norm(title), part: partTitle(title) }));
  const expectedType = { movie: 6, tv: 7 }[recommendation.kind];
  const exact = new Map(), numberedAlias = new Map();
  for (const candidate of candidates) {
    if (typeof candidate?.slug !== 'string' || !candidate.slug || Number(candidate.year) !== recommendation.year) continue;
    const type = Number(candidate.type);
    if (![6, 7].includes(type) || (expectedType && type !== expectedType)) continue;
    const aliases = [candidate.title, candidate.titleOrig].filter(Boolean);
    let sameTitle = false, samePart = false, conflictingPart = false;
    for (const { normalized, part } of names) {
      for (const alias of aliases) {
        if (normalized === norm(alias) || (normalized.length >= 8 && norm(alias).startsWith(normalized + ' ') && String(alias).includes(':') && norm(String(alias).split(':')[0]) === normalized)) sameTitle = true;
        if (type !== 7 || !part) continue;
        const candidatePart = partTitle(alias);
        if (!candidatePart || part.series !== candidatePart.series) continue;
        if (part.number && candidatePart.number && part.number !== candidatePart.number) conflictingPart = true;
        if (part.subtitle === candidatePart.subtitle && Boolean(part.number) !== Boolean(candidatePart.number)) samePart = true;
      }
    }
    if (conflictingPart) continue;
    if (sameTitle) exact.set(candidate.slug, candidate);
    else if (samePart) numberedAlias.set(candidate.slug, candidate);
  }
  const matches = exact.size ? exact : numberedAlias;
  return matches.size === 1 ? matches.values().next().value : null;
}

module.exports = { chooseExact, chooseTransliterated, chooseAnimeOnExact, animeOnSearchTitles };

const MAX_FILMS = 10;
const MAX_ANSWER = 12000;
const MAX_DESCRIPTION = 500;
const MAX_LINES = 100;
const MAX_LINE_LENGTH = 1800;
const MAX_SOURCE = 24000;
const LIST_MARKER = /^(?:[-+*•]\s+|\d{1,2}[.)]\s+)/u;
const HEADER_MARKER = /^#{1,6}\s+/u;
const ENTRY = /^([^()\n]{1,150}?)\s*\((?:([^()\n]{1,150}?)\s*,\s*)?(\d{4})\s*\)\s*(.*)$/u;
const SEPARATOR = /^(?:[—–:]\s*|[-.](?:\s+|$))/u;
const PROSE_PREFIX = /^(?:вот|например|рекомендуем|в список|в подборк[еу]|для любителей|среди|одним из|лучшие фильмы|подойдут|обратите внимание|по данным|источники)(?:\s|:)/iu;

function cleanLine(input) {
  return input.trim()
    .replace(HEADER_MARKER, '')
    .replace(LIST_MARKER, '')
    // Keep link labels, apart from images and numbered references.
    .replace(/(!?)\[([^\]\n]{0,250})\]\((?:[^()\n]|\([^()\n]*\))*\)/gu,
      (_, image, label) => image || /^\d+$/u.test(label) ? '' : label)
    .replace(/\*\*|__|[\u200b-\u200f\u202a-\u202e\u2066-\u2069]/gu, '')
    .replace(/\s+/gu, ' ')
    .trim();
}

function blockLines(blocks) {
  const lines = [];
  let visited = 0;
  let remaining = MAX_SOURCE;

  function visit(items, depth) {
    if (!Array.isArray(items) || depth > 6) return;
    for (const block of items) {
      if (++visited > 150 || lines.length >= MAX_LINES || remaining <= 0) return;
      if (!block || typeof block !== 'object') continue;
      if (typeof block.answer === 'string') {
        const answer = block.answer.slice(0, remaining);
        remaining -= answer.length;
        for (const line of answer.split(/\r?\n/u)) {
          if (lines.length >= MAX_LINES) return;
          const text = cleanLine(line.slice(0, MAX_LINE_LENGTH));
          if (text) lines.push({ text, header: block.type === 'header' });
        }
      }
      visit(block.items, depth + 1);
    }
  }

  visit(blocks, 0);
  return lines;
}

function markdownLines(markdown) {
  if (typeof markdown !== 'string') return [];
  return markdown.slice(0, MAX_SOURCE).split(/\r?\n/u).slice(0, MAX_LINES)
    .map(line => ({ text: cleanLine(line.slice(0, MAX_LINE_LENGTH)), header: HEADER_MARKER.test(line.trim()) }))
    .filter(line => line.text);
}

function parseTitle(text) {
  const match = ENTRY.exec(text);
  if (!match) return null;
  const [, name, alternate, releaseYear, tail] = match;
  if (tail && !SEPARATOR.test(tail)) return null;
  const year = Number(releaseYear);
  if (year < 1888 || year > 2100) return null;

  const quoted = /^(?:«([^»]+)»|"([^"]+)"|„([^“]+)“|“([^”]+)”)$/u.exec(name.trim());
  const title = (quoted ? quoted[1] || quoted[2] || quoted[3] || quoted[4] : name).trim();
  if (!/\p{L}/u.test(title) || (!quoted && (/[«»"“”„]/u.test(title) || PROSE_PREFIX.test(title))) ||
      title.split(' ').length > 16) return null;
  const season = /^(?:[1-9]\d?\s*[-–]?\s*(?:й|я|е)?\s*сезон|сезон\s*[1-9]\d?)$/iu.test(String(alternate || '').trim());
  const original = season ? '' : String(alternate || '').trim();
  return { title, original, year, description: tail.replace(SEPARATOR, '').trim() || (season ? String(alternate).trim() : '') };
}

function filmEntries(lines) {
  const films = [];
  for (let index = 0; index < lines.length; index++) {
    const entry = parseTitle(lines[index].text);
    if (!entry) continue;
    const next = lines[index + 1];
    if (!entry.description && next && !next.header && !ENTRY.test(next.text) && !PROSE_PREFIX.test(next.text)) {
      entry.description = next.text.replace(SEPARATOR, '').trim();
    }
    if (entry.description.length < 8 || !/\p{L}/u.test(entry.description)) continue;
    entry.description = entry.description.slice(0, MAX_DESCRIPTION);
    films.push(entry);
  }
  return films;
}

const comparableTitle = title => title.normalize('NFKC').toLocaleLowerCase('ru')
  .replace(/ё/gu, 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

export function parseOverview(overview) {
  const structured = blockLines(overview?.text_blocks);
  const markdown = markdownLines(overview?.markdown);
  const descriptions = new Map();
  const conflicts = new Set();

  for (const entry of [...filmEntries(structured), ...filmEntries(markdown)]) {
    const key = comparableTitle(entry.title) + ':' + entry.year;
    if (conflicts.has(key)) continue;
    const existing = descriptions.get(key);
    if (!existing) {
      descriptions.set(key, entry);
    } else if (existing.original && entry.original &&
      comparableTitle(existing.original) !== comparableTitle(entry.original)) {
      descriptions.delete(key);
      conflicts.add(key);
    } else if (!existing.original && entry.original) {
      existing.original = entry.original;
    }
  }

  const answer = (structured.length ? structured : markdown).map(line => line.text).join('\n\n').slice(0, MAX_ANSWER);
  const films = [...descriptions.values()].slice(0, MAX_FILMS);
  // A direct identification often puts the title in a sentence, followed by
  // a parenthesis with the original title and year. Preserve that year so a
  // remake with the same Russian title cannot make the match ambiguous.
  {
    const named = /(?:фильм|картин[аы]|сериал|аниме)\s+(?:(?:называется|называют|носит название|под названием|—|это)\s*[:—-]?\s*)?«([^»\n]{2,100})»([^\n]{0,200})/giu;
    for (const match of answer.matchAll(named)) {
      const context = match[2].split(/[.!?](?:\s|$)/u)[0];
      const yearMatch = /(?:^|[^\d])((?:18|19|20|21)\d{2})(?!\d)/u.exec(context);
      if (!yearMatch) continue;
      const year = Number(yearMatch[1]);
      const originalMatch = /^\s*\((?:оригинальное название\s*[—:–-]\s*)?([A-Za-z][A-Za-z0-9 .:'!?-]{2,100}?)(?=\s*[,)]|\s+(?:18|19|20|21)\d{2})/iu.exec(context);
      const original = (originalMatch?.[1] || '').replace(/[,\s]+$/u, '').trim();
      const description = answer.slice(match.index, Math.min(answer.length, match.index + MAX_DESCRIPTION)).split(/\n\s*\n/u)[0].trim();
      const title = match[1].trim();
      // The following sections can contain trailers or sequels; a direct
      // identification is the answer, not those incidental year headings.
      films.splice(0, films.length, { title, original, year, description });
      break;
    }
  }
  if (!films.length) {
    // Google also returns plain lists of titles and years without summaries.
    // Require at least two consecutive entries to distinguish a list from an
    // incidental year heading or a source label.
    const lines = structured.length ? structured : markdown;
    for (let i = 0; i < lines.length; i++) {
      const group = [];
      while (i < lines.length) {
        const entry = parseTitle(lines[i].text);
        if (!entry) break;
        group.push(entry); i++;
      }
      if (group.length >= 2) { films.push(...group.slice(0, MAX_FILMS).map(entry => ({ ...entry, description: entry.description || 'По ответу Google' }))); break; }
    }
  }
  // Character-identification answers often name one work in prose without a year.
  // Treat these as search candidates, never as confirmed catalog identities.
  const candidates = [];
  if (!films.length) {
    const pattern = /(?:аниме(?:-франшиз[аеы]?)?|сериал[ае]?|фильм[ае]?)\s+(?:«([^»\n]{2,100})»|"([^"\n]{2,100})"|([\p{L}\p{N}][\p{L}\p{N} \t:!'-]{1,80}?)(?=\s*\(|[,.!?\n]|$))/giu;
    for (const match of answer.matchAll(pattern)) {
      const title = (match[1] || match[2] || match[3] || '').replace(/^и\s+(?:манг[аеы]|ранобэ)\s+/iu, '').trim();
      if (title && !/^(?:про|в жанре|вышел|вышла|это|где|о том|называется|на|и кто)(?:\s|$)/iu.test(title) && !candidates.some(item => comparableTitle(item) === comparableTitle(title))) candidates.push(title);
      if (candidates.length >= 5) break;
    }
    // Overview prose may list titles in quotes without repeating “anime” or “film”.
    // They still have to match an unambiguous catalogue entry before display.
    for (const match of answer.matchAll(/«([^»\n]{2,100})»/gu)) {
      const title = match[1].trim();
      if (!candidates.some(item => comparableTitle(item) === comparableTitle(title))) candidates.push(title);
      if (candidates.length >= 8) break;
    }
  }
  return candidates.length ? { answer, films, candidates } : { answer, films };
}

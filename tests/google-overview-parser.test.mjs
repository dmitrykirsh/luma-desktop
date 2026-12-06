import assert from 'node:assert/strict';
import test from 'node:test';
import { parseOverview } from '../cloudflare-worker/google-overview-parser.mjs';

test('keeps the year and original title from direct identification answers', () => {
  for (const [answer, title, original, year] of [
    ['Этот фильм называется «Поймай меня, если сможешь» (Catch Me If You Can, 2002).', 'Поймай меня, если сможешь', 'Catch Me If You Can', 2002],
    ['Этот фильм называется «Изгой» (Cast Away), он вышел в 2000 году.', 'Изгой', 'Cast Away', 2000],
    ['Это фильм «Матрица» (1999 год).', 'Матрица', '', 1999],
    ['Этот фильм называется «Парк Юрского периода» (Jurassic Park), он вышел в 1993 году.', 'Парк Юрского периода', 'Jurassic Park', 1993]
  ]) {
    const result = parseOverview({ text_blocks: [{ answer }, { answer: '«Продолжение» (2021) — подробное описание продолжения.' }] });
    assert.equal(result.films.length, 1);
    assert.deepEqual({ title: result.films[0].title, original: result.films[0].original, year: result.films[0].year }, { title, original, year });
  }
});

test('accepts a list of titles and years without invented descriptions', () => {
  const result = parseOverview({ text_blocks: [
    { answer: 'Фильмы в духе Интерстеллара:' },
    { answer: '2001 год: Космическая одиссея (1968)' },
    { answer: 'Солярис (1972)' },
    { answer: 'Контакт (1997)' }
  ] });
  assert.deepEqual(result.films.map(({title, year}) => ({title, year})), [
    { title: '2001 год: Космическая одиссея', year: 1968 },
    { title: 'Солярис', year: 1972 },
    { title: 'Контакт', year: 1997 }
  ]);
});

test('extracts a character identification as a candidate without inventing a year', () => {
  const result = parseOverview({ text_blocks: [{ answer: 'Риас Гремори — персонаж аниме «Старшая школа DxD» (High School DxD).' }] });
  assert.deepEqual(result.films, []);
  assert.deepEqual(result.candidates, ['Старшая школа DxD']);
});

test('recognises season labels without treating them as original titles', () => {
  const result = parseOverview({ text_blocks: [{ answer: 'Старшая школа DxD (1-й сезон, 2012)' }] });
  assert.deepEqual(result.films, [{ title: 'Старшая школа DxD', original: '', year: 2012, description: '1-й сезон' }]);
});

test('extracts separate movie recommendations from the Russian island overview', () => {
  const summary = 'В подборке об островах есть «Изгой» (2000), «Красная черепаха» (2016) и «Эдем» (2024).';
  const overview = {
    text_blocks: [
      { type: 'paragraph', answer: summary },
      { type: 'header', answer: 'Классика и драма' },
      { type: 'unordered_list', items: [
        { type: 'paragraph', answer: '«Изгой» (2000) — после авиакатастрофы герой выживает на острове в одиночку.' },
        { type: 'paragraph', answer: '«Красная черепаха» (2016) — история без слов о попытках выбраться с острова.' },
        { type: 'header', answer: '«Робинзон на Луне» (2009)' },
        { type: 'unordered_list', items: [
          { type: 'paragraph', answer: 'Необычная история выживания на речном острове посреди города.' }
        ] }
      ] },
      { type: 'header', answer: 'Сатира' },
      { type: 'paragraph', answer: '«Человек — швейцарский нож» (2016) — трагикомедия о выживании с необычным спутником.' }
    ],
    reference_links: [{ title: '«Лишний источник» (2025) — описание ссылки' }]
  };
  const result = parseOverview(overview);
  assert.ok(result.answer.startsWith(summary));
  assert.deepEqual(result.films, [
    { title: 'Изгой', original: '', year: 2000, description: 'после авиакатастрофы герой выживает на острове в одиночку.' },
    { title: 'Красная черепаха', original: '', year: 2016, description: 'история без слов о попытках выбраться с острова.' },
    { title: 'Робинзон на Луне', original: '', year: 2009, description: 'Необычная история выживания на речном острове посреди города.' },
    { title: 'Человек — швейцарский нож', original: '', year: 2016, description: 'трагикомедия о выживании с необычным спутником.' }
  ]);
});

test('uses Markdown entries, preserving link labels and removing citations', () => {
  const overview = {
    text_blocks: [{ type: 'paragraph', answer: 'Два фильма с разным настроением.' }],
    markdown: [
      '## Драма',
      '1. **[«Изгой»](https://example.com/Cast_Away_(film)) (Cast Away, 2000)**: Герой ждёт спасения. [0](https://example.com/ref)',
      '2. **«На помощь!» (2026)**',
      'Выжившие вынуждены действовать вместе.'
    ].join('\n')
  };
  const result = parseOverview(overview);
  assert.equal(result.answer, 'Два фильма с разным настроением.');
  assert.deepEqual(result.films, [
    { title: 'Изгой', original: 'Cast Away', year: 2000, description: 'Герой ждёт спасения.' },
    { title: 'На помощь!', original: '', year: 2026, description: 'Выжившие вынуждены действовать вместе.' }
  ]);
});

test('does not assign a separate list or section to a heading without a description', () => {
  const result = parseOverview({ markdown: [
    '### **«Эдем» (2024)**',
    '## Другая эпоха',
    'Эта категория представлена ниже.',
    '## **«Изгой» (2000)**',
    '«Красная черепаха» (2016), «Милая» (2019) и другие картины.',
    'По данным списка «Робинзон на Луне» (2009) — пример другой темы.'
  ].join('\n') });
  assert.deepEqual(result.films, []);
});

test('deduplicates alternate representations and drops conflicting translations', () => {
  const result = parseOverview({
    text_blocks: [
      { answer: 'Изгой (2000) — описание из основного блока.' },
      { answer: 'Пример (First Film, 2010) — описание первой картины.' }
    ],
    markdown: [
      '- **«Изгой» (Cast Away, 2000)** — то же кино в другой части ответа.',
      '- **Пример (Second Film, 2010)** — описание другой картины.'
    ].join('\n')
  });
  assert.deepEqual(result.films, [
    { title: 'Изгой', original: 'Cast Away', year: 2000, description: 'описание из основного блока.' }
  ]);
});

test('bounds the answer, per-film description and number of films', () => {
  const description = 'длинное описание '.repeat(100);
  const result = parseOverview({ text_blocks: Array.from({ length: 50 }, (_, index) => ({
    answer: 'Картина ' + index + ' (2000) — ' + description
  })) });
  assert.equal(result.answer.length, 12000);
  assert.equal(result.films.length, 10);
  assert.equal(result.films[0].description.length, 500);
  assert.deepEqual(parseOverview({ error: 'An AI Overview is not available', page_token: 'example' }), { answer: '', films: [] });
});

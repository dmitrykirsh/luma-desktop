'use strict';

// Runs in the isolated preload for the embedded Google results page.
function readOverviewPage() {
  if (location.origin !== 'https://www.google.com' || location.pathname !== '/search') return null;
  if (document.querySelector('#captcha-form, form[action^="/sorry/"]')) return { blocked: true };

  const visible = element => element.getClientRects().length > 0 &&
    getComputedStyle(element).visibility === 'visible' &&
    !element.closest('[hidden], [aria-hidden="true"]');
  const plain = value => String(value || '').replace(/\s+/gu, ' ').trim();
  const overviewHeading = [...document.querySelectorAll('[role="heading"]')].find(element =>
    visible(element) && /^(?:Обзор от ИИ|AI Overview)$/iu.test(plain(element.innerText)) &&
    element.closest('.CKgc1d'));
  const overviewBody = overviewHeading?.closest('.CKgc1d');
  if (!overviewBody) {
    const search_blocks = [...document.querySelectorAll('h3')].filter(visible).slice(0, 12)
      .map(element => plain(element.innerText)).filter(Boolean);
    return search_blocks.length ? { present: false, text_blocks: [], search_blocks } : null;
  }

  const answerArea = overviewBody.querySelector('.pWvJNd') || overviewBody;
  const content = [...answerArea.querySelectorAll('.mZJni')].find(visible) || answerArea;
  const normalizeLine = value => plain(value).replace(/\s+([.!?,:;])/gu, '$1');
  const inlineHighlight = /\s*\[(?:начало выделения|конец выделения|start highlight|end highlight)\]\s*/giu;
  const chrome = /^(?:Обзор от ИИ|AI Overview|ИИ может ошибаться[.!].*|AI can make mistakes[.!].*|(?:показать|развернуть|свернуть) (?:всё|[её]ще|обзор|краткий пересказ).*|show (?:more|less)|источники|sources|\+\s*\d{1,3})[.!:]?$/iu;
  const video = /^(?:просмотров|views)\s*:?\s*[\d.,]+|(?:просмотров|views)\s*:?\s*[\d.,]+.*(?:youtube|rutube)|(?:youtube|rutube)\s*[·•]/iu;
  const yearRow = /^\(\s*(?:18|19|20|21)\d{2}\s*\)\s*[—–:.-]/u;
  const titles = new Set();
  for (const element of content.querySelectorAll('h1,h2,h3,h4,h5,h6,[role="heading"],p > strong:only-child,p > b:only-child,div > strong:only-child,div > b:only-child')) {
    if (!visible(element) || element === overviewHeading) continue;
    const title = normalizeLine(element.innerText || element.textContent);
    const emphasis = element.matches('b,strong');
    if (title && title.length <= 120 && (!emphasis || (
      /^(?:block|flex|grid|flow-root)$/u.test(getComputedStyle(element.parentElement).display) &&
      normalizeLine(element.parentElement.innerText) === title && !/[.!?,:;]$/u.test(title)
    ))) titles.add(title);
  }

  // Read the rendered answer in document order. Movie titles are often inline
  // entity controls whose text must stay next to the year and commentary.
  const sourceLabels = new Set([...content.querySelectorAll('.Ioqnib, .ofHStc, cite, g-scrolling-carousel, [role="progressbar"]')]
    .flatMap(element => (element.innerText || element.textContent).split(/\r?\n/u).map(normalizeLine)).filter(Boolean));
  const splitLines = content.innerText.slice(0, 18000).replace(inlineHighlight, ' ')
    .split(/\r?\n/u).map(normalizeLine)
    .filter(line => line && !chrome.test(line) && !video.test(line) && !sourceLabels.has(line));

  const text_blocks = [];
  let hasAnswer = false;
  let remaining = 12000;
  for (let i = 0; i < splitLines.length && text_blocks.length < 60 && remaining > 0; i++) {
    let answer = splitLines[i];
    const type = titles.has(answer) ? 'header' : 'paragraph';
    if (type === 'paragraph' && answer.length <= 150 && !/[.!?;:]$/u.test(answer) && yearRow.test(splitLines[i + 1] || '')) {
      answer += ' ' + splitLines[++i];
    }
    if (type === 'paragraph' && answer.length >= 20) hasAnswer = true;
    const bounded = answer.slice(0, Math.min(1800, remaining));
    text_blocks.push({ type, answer: bounded });
    remaining -= bounded.length;
  }
  return { present: true, text_blocks: hasAnswer ? text_blocks : [] };
}

if (typeof module !== 'undefined') module.exports = { readOverviewPage };

if (typeof process !== 'undefined' && process.type === 'renderer') {
  const { ipcRenderer } = require('electron');
  let previous = '';
  let sent = '';
  let expanded = false;
  const scan = () => {
    const overview = readOverviewPage();
    if (overview?.present && !expanded) {
      const expand = [...document.querySelectorAll('[aria-expanded="false"][aria-label]')].find(element =>
        /^(?:Развернуть краткий пересказ от ИИ|Expand AI Overview)$/iu.test(element.getAttribute('aria-label')) &&
        element.getClientRects().length > 0);
      if (expand) {
        expanded = true;
        expand.click();
        return;
      }
    }
    if (!overview) return;
    if (!overview.blocked && [...document.querySelectorAll('[role="progressbar"]')].some(element =>
      /^(?:Генерация|Generating)$/iu.test(element.getAttribute('aria-label') || '') && element.getClientRects().length > 0)) return;
    const snapshot = JSON.stringify(overview);
    if (snapshot !== sent && (overview.blocked || snapshot === previous)) {
      ipcRenderer.send('google-overview:page', overview);
      sent = snapshot;
    }
    previous = snapshot;
  };
  document.addEventListener('DOMContentLoaded', scan);
  window.setInterval(scan, 350);
}

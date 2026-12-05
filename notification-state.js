'use strict';

const records = value => Array.isArray(value) ? value : [];
const objectEntries = value => value && typeof value === 'object' && !Array.isArray(value) ? Object.entries(value) : [];
const time = value => Number(value) || 0;

function episodeNoticeId(id) {
  const parts = /^(?:episodes:)?(?:(ao:[^:]+):(\d+(?:,\d+)*)|(luma:\d+):(\d+:\d+(?:,\d+:\d+)*))$/.exec(id);
  if (!parts) return id;
  const [source, episodes] = parts[1] ? parts.slice(1, 3) : parts.slice(3, 5);
  return `episodes:${source}:${[...new Set(episodes.split(','))].sort().join(',')}`;
}

function mergeNotifications(local, incoming) {
  const merged = new Map();
  for (const item of [...records(local), ...records(incoming)]) {
    if (typeof item?.id !== 'string' || !item.id) continue;
    const id = episodeNoticeId(item.id);
    const previous = merged.get(id);
    const current = previous && time(previous.at) >= time(item.at) ? previous : item;
    merged.set(id, { ...current, id, read: Boolean(previous?.read || item.read) });
  }
  return [...merged.values()].sort((a, b) => time(b.at) - time(a.at)).slice(0, 200);
}

function mergeNotificationSnapshots(local, incoming) {
  const merged = new Map(objectEntries(local));
  for (const [key, value] of objectEntries(incoming)) {
    if (['__proto__', 'constructor', 'prototype'].includes(key)) continue;
    const previous = merged.get(key);
    if (!merged.has(key)) merged.set(key, value);
    else if (Array.isArray(previous) && Array.isArray(value)) merged.set(key, [...new Set([...previous, ...value])]);
    else if (value && typeof value === 'object' && !Array.isArray(value) && time(value.checkedAt) > time(previous?.checkedAt)) {
      merged.set(key, value);
    }
  }
  return Object.fromEntries(merged);
}

module.exports = { mergeNotifications, mergeNotificationSnapshots };

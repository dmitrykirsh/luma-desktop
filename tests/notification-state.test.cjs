'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { mergeNotifications, mergeNotificationSnapshots } = require('../notification-state');

test('a notification stays read after merging an older unread copy or a duplicate', () => {
  const alreadyRead = { id: 'air:test:2026-12-05', at: 10, title: 'Тест', read: true };
  const stale = { ...alreadyRead, read: false };
  const newNotice = { id: 'reminder:tv:test', at: 20, title: 'Напоминание', read: false };
  assert.deepEqual(mergeNotifications([alreadyRead], [stale, stale, newNotice]), [newNotice, alreadyRead]);
  assert.deepEqual(mergeNotifications([stale], [alreadyRead]), [alreadyRead]);
});

test('legacy TV episode notices merge with their Windows counterparts and stay read', () => {
  const tv = [
    { id: 'ao:demo:4,3', at: 10, read: true, routeId: 'ao:demo' },
    { id: 'luma:12:2:4,2:3', at: 11, read: false, routeId: 12 },
  ];
  const pc = [
    { id: 'episodes:ao:demo:3,4', at: 13, read: false, slug: 'demo' },
    { id: 'episodes:luma:12:2:3,2:4', at: 14, read: true, routeId: 12 },
  ];
  assert.deepEqual(mergeNotifications(tv, pc), [pc[1], { ...pc[0], read: true }]);
});

test('a stale notification snapshot cannot discard aired episodes or restore a consumed reminder', () => {
  const local = { test: [1, 3], 'luma:12': ['1:1', '1:3'], 'air:test': '', 'schedule:luma:12': { none: true, checkedAt: 20 } };
  const incoming = { test: [1, 2], 'luma:12': ['1:1', '1:2'], 'air:test': '2026-12-01T12:00:00Z',
    'schedule:luma:12': { date: '2026-12-01', checkedAt: 10 }, 'premiere:tmdb:120': { date: '2026-12-30', checkedAt: 30 } };
  assert.deepEqual(mergeNotificationSnapshots(local, incoming), {
    test: [1, 3, 2], 'luma:12': ['1:1', '1:3', '1:2'], 'air:test': '', 'schedule:luma:12': { none: true, checkedAt: 20 },
    'premiere:tmdb:120': { date: '2026-12-30', checkedAt: 30 }
  });
});

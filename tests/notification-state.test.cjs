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

test('a stale notification snapshot cannot discard aired episodes or restore a consumed reminder', () => {
  const local = { test: [1, 3], 'luma:12': ['1:1', '1:3'], 'air:test': '', 'schedule:luma:12': { none: true, checkedAt: 20 } };
  const incoming = { test: [1, 2], 'luma:12': ['1:1', '1:2'], 'air:test': '2026-12-01T12:00:00Z',
    'schedule:luma:12': { date: '2026-12-01', checkedAt: 10 }, 'premiere:tmdb:120': { date: '2026-12-30', checkedAt: 30 } };
  assert.deepEqual(mergeNotificationSnapshots(local, incoming), {
    test: [1, 3, 2], 'luma:12': ['1:1', '1:3', '1:2'], 'air:test': '', 'schedule:luma:12': { none: true, checkedAt: 20 },
    'premiere:tmdb:120': { date: '2026-12-30', checkedAt: 30 }
  });
});

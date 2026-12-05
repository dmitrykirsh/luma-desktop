'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

test('removing desktop sport retains TV programme reminders and their legacy backing fields', () => {
  const source = fs.readFileSync(path.join(__dirname, '../renderer/tv.js'), 'utf8');
  const now = 1800000000000;
  const oldSport = { id: 'match:1', title: 'Match', on: true, startsAt: now + 120000 };
  const alreadySent = { id: 'tv:old:1', kind: 'tv', title: 'Previously delivered', on: true, startsAt: now + 120000 };
  const stored = new Map([['luma.sport.reminders.fired.v1', JSON.stringify({ [`${alreadySent.id}:${alreadySent.startsAt}`]: now - 60000 })]]);
  const context = vm.createContext({
    Date: class extends Date { static now() { return now; } },
    document: { hidden: false, addEventListener() {} },
    setInterval() {}, setTimeout() {},
    localStorage: { getItem: key => stored.get(key), setItem: (key, value) => stored.set(key, value) },
    store: { sportReminders: { [oldSport.id]: oldSport, [alreadySent.id]: alreadySent } },
    notifications: [], toast() {}, updateNotificationBadge() {},
    window: { lift: { setStore() {} } }
  });
  vm.runInContext(source.slice(source.indexOf('const hm ='), source.indexOf('const TVI =')), context);

  const channel = { id: 'fixture-tv', name: 'Test TV' };
  const programme = [now + 120000, now + 600000, 'News'];
  assert.equal(context.tvProgramReminderToggle(channel, programme, 'all'), true);
  assert.equal(context.tvProgramReminderOn(channel, programme), true);
  context.tvReminderTick(now);
  context.tvReminderTick(now + 1000);
  assert.equal(context.notifications.length, 1, 'legacy TV reminders are not sent twice, and match reminders never fire');
  assert.equal(context.notifications[0].tvReminder.channelId, channel.id);
  const item = context.tvActiveReminders(now).find(reminder => reminder.channelId === channel.id);
  assert.ok(item);
  assert.equal(context.tvActiveReminders(programme[1] + 1).some(reminder => reminder.id === item.id), false);
  context.tvRemoveReminder(item);
  assert.equal(context.tvProgramReminderOn(channel, programme), false);
  assert.equal(context.store.sportReminders[oldSport.id], oldSport, 'desktop preserves other devices’ persisted data');
});

test('Rutube and VK expose ordinary sources after removing sports providers', () => {
  const handles = new Set();
  const register = { ipcMain: { handle: name => handles.add(name) } };
  require('../rutube')(register);
  require('../vkvideo')(register);
  for (const channel of ['rutube:search', 'rutube:stream', 'rutube:show-groups', 'vk:search', 'vk:stream', 'vk:shows']) {
    assert.ok(handles.has(channel), channel);
  }
  assert.equal([...handles].some(channel => /sport|twitch/i.test(channel)), false);
});

'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { cleanLiftStreamUrl } = require('../lift-stream-guard');
test('removes only Lift promo flags and preserves signed query bytes', () => {
  assert.equal(cleanLiftStreamUrl('https://cdnr.interkh.com/a/2.webm?bare&ht=a%2Bb&fckz2=x&hu=a%2F&FCKZ2=y#part'), 'https://cdnr.interkh.com/a/2.webm?bare&ht=a%2Bb&hu=a%2F#part');
  assert.equal(cleanLiftStreamUrl('https://other.example/a?fckz2=x'), null);
  assert.equal(cleanLiftStreamUrl('https://interkh.com.evil.example/a?fckz2=x'), null);
  assert.equal(cleanLiftStreamUrl('https://cdnr.interkh.com/a?t=x'), null);
});

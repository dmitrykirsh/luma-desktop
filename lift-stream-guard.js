'use strict';

// Lift's media CDN interprets this flag as an instruction to inject its promo.
// Preserve the original encoded signature and parameter order byte-for-byte.
function cleanLiftStreamUrl(value) {
  let url;
  try { url = new URL(value); } catch { return null; }
  if (url.protocol !== 'https:' || !(url.hostname === 'interkh.com' || url.hostname.endsWith('.interkh.com'))) return null;
  const hashAt = value.indexOf('#');
  const beforeHash = hashAt < 0 ? value : value.slice(0, hashAt);
  const queryAt = beforeHash.indexOf('?');
  if (queryAt < 0) return null;
  const query = beforeHash.slice(queryAt + 1).split('&');
  const clean = query.filter(part => !/^fckz2$/i.test(part.split('=', 1)[0]));
  if (clean.length === query.length) return null;
  return beforeHash.slice(0, queryAt) + (clean.length ? '?' + clean.join('&') : '') + (hashAt < 0 ? '' : value.slice(hashAt));
}
module.exports = { cleanLiftStreamUrl };

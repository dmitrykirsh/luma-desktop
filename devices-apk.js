'use strict';

// Accept the precise Luma release format. Reject unsupported signature schemes, ZIP64,
// multiple signers and malformed data before the APK reaches Android Package Manager.
// https://source.android.com/docs/security/features/apksigning/v2
const { createHash, X509Certificate, verify } = require('node:crypto');
const { inflateRawSync } = require('node:zlib');

const targets = {
  tv: { package: 'ws.luma.tv', prefix: 'Luma-TV', signer: '45107c10a9a730cc91883e5d06a31b33d15e4b3bc39134d511f10d1fc4c6f9e1' },
  launcher: { package: 'ws.luma.launcher', prefix: 'Luma-Launcher', signer: 'bcc5e2a016d8babaf089ae74ef5149baed795f3fb0468852da19e8d0d384b507' }
};
const limit = 64 * 1024 * 1024;
const hash = data => createHash('sha256').update(data).digest();
function check(ok) { if (!ok) throw new Error('Invalid Luma release'); }
function exact(b, offset, n) {
  check(n >= 0 && offset >= 0 && n <= b.length - offset);
  return b.subarray(offset, offset + n);
}

function fields(data) {
  let offset = 0;
  return {
    next() {
      const field = exact(data, offset + 4, data.readUInt32LE(offset));
      offset += field.length + 4;
      return field;
    },
    end() { check(offset === data.length); }
  };
}
function single(data) {
  const values = fields(data), value = values.next();
  values.end();
  return value;
}

function contentsDigest(sections) {
  const prefixed = (type, n) => {
    const prefix = Buffer.alloc(5);
    prefix[0] = type;
    prefix.writeUInt32LE(n, 1);
    return createHash('sha256').update(prefix);
  };
  const max = 1024 * 1024;
  const outer = prefixed(0x5a, sections.reduce((count, b) => count + Math.ceil(b.length / max), 0));
  for (const section of sections) {
    for (let offset = 0; offset < section.length; offset += max) {
      const chunk = section.subarray(offset, offset + max);
      outer.update(prefixed(0xa5, chunk.length).update(chunk).digest());
    }
  }
  return outer.digest();
}

function authenticate(data, target) {
  check(Buffer.isBuffer(data) && data.length <= limit);
  const end = Buffer.from(exact(data, data.length - 22, 22));
  check(end.readUInt32LE(0) === 0x06054b50 && end.readUInt32LE(4) === 0 && !end.readUInt16LE(20));
  const central = end.readUInt32LE(16);
  check(central + end.readUInt32LE(12) === data.length - end.length);
  check(exact(data, central - 16, 16).toString('latin1') === 'APK Sig Block 42');
  const length = Number(data.readBigUInt64LE(central - 24));
  const start = central - length - 8;
  check(start > 0 && length >= 24 && data.readBigUInt64LE(start) === BigInt(length));
  let v2;
  for (let p = start + 8; p < central - 24;) {
    const size = Number(data.readBigUInt64LE(p));
    check(size >= 4 && p + 8 + size <= central - 24);
    const kind = data.readUInt32LE(p + 8);
    if (kind === 0x7109871a) {
      check(!v2);
      v2 = exact(data, p + 12, size - 4);
    } else {
      // Android Gradle dependency info and alignment padding only.
      check(kind === 0x504b4453 || kind === 0x42726577);
    }
    p += 8 + size;
  }
  check(v2);
  const signer = fields(single(single(v2)));
  const signed = signer.next(), signature = single(signer.next()), key = signer.next();
  signer.end();
  const content = fields(signed), digest = single(content.next()), certificate = single(content.next());
  check(!content.next().length && hash(certificate).toString('hex') === target.signer);
  // apksigner can append a reserved zero-length field inside signedData.
  check(signature.readUInt32LE() === 0x0103 && digest.readUInt32LE() === 0x0103);
  const publicKey = new X509Certificate(certificate).publicKey;
  check(publicKey.asymmetricKeyType === 'rsa' && publicKey.export({ type: 'spki', format: 'der' }).equals(key));
  check(verify('sha256', signed, publicKey, single(signature.subarray(4))));
  end.writeUInt32LE(start, 16);
  check(contentsDigest([data.subarray(0, start), data.subarray(central, -22), end]).equals(single(digest.subarray(4))));
  return { central, start, entries: end.readUInt16LE(10) };
}

// Read the signed binary AndroidManifest.xml directly. Only the root <manifest> and
// <uses-sdk> are needed. This runs after verification against the pinned certificate.
function manifest(xml) {
  check(xml.readUInt16LE() === 3 && xml.readUInt32LE(4) === xml.length);
  let str;
  const attrs = Object.create(null);
  for (let i = 8; i < xml.length;) {
    const type = xml.readUInt16LE(i), size = xml.readUInt32LE(i + 4);
    check(size >= 8);
    const b = exact(xml, i, size);
    i += size;
    if (type === 1) {
      const start = b.readUInt32LE(20), utf8 = b.readUInt32LE(16) & 0x100;
      str = index => {
        check(index < b.readUInt32LE(8));
        let p = start + b.readUInt32LE(b.readUInt16LE(2) + 4 * index);
        if (utf8) {
          const len = () => { const n = b.readUInt8(p++); return n & 128 ? ((n & 127) << 8) | b.readUInt8(p++) : n; };
          len();
          const bytes = len();
          return exact(b, p, bytes).toString('utf8');
        }
        return exact(b, p + 2, b.readUInt16LE(p) * 2).toString('utf16le');
      };
    } else if (type === 0x102) {
      const tag = str(b.readUInt32LE(20));
      if (tag !== 'manifest' && tag !== 'uses-sdk') continue;
      const count = b.readUInt16LE(28);
      check(b.readUInt16LE(26) === 20 && count < 256);
      for (let j = 0; j < count; j++) {
        const p = 16 + b.readUInt16LE(24) + j * 20;
        const key = str(b.readUInt32LE(p + 4)), value = b.readUInt32LE(p + 16);
        attrs[key] = b[p + 15] === 3 ? str(value) : value;
      }
    }
  }
  return attrs;
}

function verifyApk(data, app) {
  try {
    const target = targets[app];
    const { central, start, entries } = authenticate(data, target);
    let offset = central, meta;
    const abis = new Set();
    for (let i = 0; i < entries; i++) {
      check(data.readUInt32LE(offset) === 0x02014b50);
      const n = data.readUInt16LE(offset + 28);
      const name = exact(data, offset + 46, n).toString('utf8');
      if (name === 'AndroidManifest.xml') {
        check(!meta);
        const p = data.readUInt32LE(offset + 42), method = data.readUInt16LE(offset + 10);
        check(data.readUInt32LE(p) === 0x04034b50 && (method === 0 || method === 8));
        const body = p + 30 + data.readUInt16LE(p + 26) + data.readUInt16LE(p + 28);
        const bytes = data.readUInt32LE(offset + 20);
        check(bytes + body <= start && bytes <= 1024 * 1024);
        const packed = exact(data, body, bytes);
        meta = manifest(method === 8 ? inflateRawSync(packed, { maxOutputLength: 1024 * 1024 }) : packed);
      }
      const m = /^lib\/([^/]+)\/[^/]+\.so$/.exec(name);
      if (m) abis.add(m[1]);
      offset += 46 + n + data.readUInt16LE(offset + 30) + data.readUInt16LE(offset + 32);
    }
    check(offset === data.length - 22 && meta.package === target.package);
    check(Number.isInteger(meta.versionCode) && meta.versionCode > 0 && !meta.versionCodeMajor);
    check(Number.isInteger(meta.minSdkVersion) && meta.minSdkVersion >= 24 && /^\d+\.\d+\.\d+$/.test(meta.versionName));
    return { version: meta.versionName, code: meta.versionCode, minSdk: meta.minSdkVersion, abis: [...abis] };
  } catch {
    throw Object.assign(new Error('Не удалось подтвердить подпись, пакет или данные APK. Установка остановлена.'), { code: 'SIGNATURE_MISMATCH' });
  }
}
module.exports = { verifyApk, targets, limit };
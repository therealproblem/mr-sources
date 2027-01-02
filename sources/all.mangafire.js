"use strict";
var __extension = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // src/all/mangafire/index.ts
  var index_exports = {};
  __export(index_exports, {
    default: () => index_default
  });

  // sdk/helpers.ts
  function queryString(params) {
    return params.map(([name, value]) => `${encodeURIComponent(name)}=${encodeURIComponent(String(value))}`).join("&");
  }
  var base64Alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  function base64Decode(text) {
    const clean = text.replace(/[\s=]/g, "").replace(/-/g, "+").replace(/_/g, "/");
    const bytes = new Uint8Array(Math.floor(clean.length * 3 / 4));
    let buffer = 0, bits = 0, length = 0;
    for (const char of clean) {
      const value = base64Alphabet.indexOf(char);
      if (value < 0) throw new Error(`not base64: ${char}`);
      buffer = buffer << 6 | value;
      bits += 6;
      if (bits >= 8) {
        bits -= 8;
        bytes[length++] = buffer >> bits & 255;
      }
    }
    return bytes.subarray(0, length);
  }
  function base64Encode(bytes, options2 = {}) {
    let text = "";
    for (let i = 0; i < bytes.length; i += 3) {
      const chunk = bytes[i] << 16 | (bytes[i + 1] ?? 0) << 8 | (bytes[i + 2] ?? 0);
      const count = Math.min(3, bytes.length - i);
      for (let j = 0; j < 4; j++) {
        text += j <= count ? base64Alphabet[chunk >> 18 - 6 * j & 63] : options2.padding === false ? "" : "=";
      }
    }
    return options2.urlSafe ? text.replace(/\+/g, "-").replace(/\//g, "_") : text;
  }
  function utf8Encode(text) {
    const bytes = [];
    for (const char of text) {
      const code = char.codePointAt(0);
      if (code < 128) bytes.push(code);
      else if (code < 2048) bytes.push(192 | code >> 6, 128 | code & 63);
      else if (code < 65536) bytes.push(224 | code >> 12, 128 | code >> 6 & 63, 128 | code & 63);
      else bytes.push(240 | code >> 18, 128 | code >> 12 & 63, 128 | code >> 6 & 63, 128 | code & 63);
    }
    return new Uint8Array(bytes);
  }
  function utf8Decode(bytes) {
    let text = "";
    for (let i = 0; i < bytes.length; ) {
      const byte = bytes[i++];
      let code;
      if (byte < 128) code = byte;
      else if (byte < 224) code = (byte & 31) << 6 | bytes[i++] & 63;
      else if (byte < 240) code = (byte & 15) << 12 | (bytes[i++] & 63) << 6 | bytes[i++] & 63;
      else code = (byte & 7) << 18 | (bytes[i++] & 63) << 12 | (bytes[i++] & 63) << 6 | bytes[i++] & 63;
      text += String.fromCodePoint(code);
    }
    return text;
  }

  // sdk/dates.ts
  var relativeWords = [
    [words("year", "año", "ano", "năm", "yıl", "سنة", "سنوات"), 31536e6],
    [words("month", "mes", "tháng", "ay", "شهر", "أشهر", "شهور"), 2592e6],
    [words("week", "semana", "tuần", "hafta", "أسبوع", "أسابيع"), 6048e5],
    [words("day", "día", "dia", "jour", "hari", "gün", "ngày", "giorni", "giorno", "أيام", "天"), 864e5],
    [words("hour", "hora", "heure", "jam", "saat", "giờ", "ore", "ora", "ساعة", "ساعات", "小时"), 36e5],
    [words("minute", "minuto", "min", "menit", "dakika", "phút", "دقيقة", "دقائق"), 6e4],
    [words("second", "segundo", "sec", "detik", "saniye", "giây", "ثانية", "ثوان"), 1e3]
  ];
  function words(...list) {
    return new RegExp(`(?<!\\p{L})(?:${list.map(escape).join("|")})`, "u");
  }
  function escape(text) {
    return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  // sdk/crypto.ts
  var md5Constants = Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) >>> 0);
  function hexDecode(hex) {
    const bytes = new Uint8Array(hex.length >> 1);
    for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
    return bytes;
  }
  var sbox = new Uint8Array(256);
  var inverseSbox = new Uint8Array(256);
  {
    let p = 1, q = 1;
    const rotate = (x, n) => (x << n | x >> 8 - n) & 255;
    do {
      p = p ^ p << 1 & 255 ^ (p & 128 ? 27 : 0);
      q ^= q << 1;
      q ^= q << 2;
      q ^= q << 4;
      q &= 255;
      if (q & 128) q ^= 9;
      sbox[p] = q ^ rotate(q, 1) ^ rotate(q, 2) ^ rotate(q, 3) ^ rotate(q, 4) ^ 99;
    } while (p !== 1);
    sbox[0] = 99;
    for (let i = 0; i < 256; i++) inverseSbox[sbox[i]] = i;
  }

  // src/all/mangafire/crypto.ts
  var sha256K = new Uint32Array([
    1116352408,
    1899447441,
    3049323471,
    3921009573,
    961987163,
    1508970993,
    2453635748,
    2870763221,
    3624381080,
    310598401,
    607225278,
    1426881987,
    1925078388,
    2162078206,
    2614888103,
    3248222580,
    3835390401,
    4022224774,
    264347078,
    604807628,
    770255983,
    1249150122,
    1555081692,
    1996064986,
    2554220882,
    2821834349,
    2952996808,
    3210313671,
    3336571891,
    3584528711,
    113926993,
    338241895,
    666307205,
    773529912,
    1294757372,
    1396182291,
    1695183700,
    1986661051,
    2177026350,
    2456956037,
    2730485921,
    2820302411,
    3259730800,
    3345764771,
    3516065817,
    3600352804,
    4094571909,
    275423344,
    430227734,
    506948616,
    659060556,
    883997877,
    958139571,
    1322822218,
    1537002063,
    1747873779,
    1955562222,
    2024104815,
    2227730452,
    2361852424,
    2428436474,
    2756734187,
    3204031479,
    3329325298
  ]);
  var rotr = (x, n) => x >>> n | x << 32 - n;
  function sha256(input) {
    const bitLen = input.length * 8;
    const paddedLen = Math.ceil((input.length + 9) / 64) * 64;
    const padded = new Uint8Array(paddedLen);
    padded.set(input);
    padded[input.length] = 128;
    const view = new DataView(padded.buffer);
    view.setUint32(paddedLen - 8, Math.floor(bitLen / 4294967296), false);
    view.setUint32(paddedLen - 4, bitLen >>> 0, false);
    let h0 = 1779033703, h1 = 3144134277, h2 = 1013904242, h3 = 2773480762;
    let h4 = 1359893119, h5 = 2600822924, h6 = 528734635, h7 = 1541459225;
    const w = new Uint32Array(64);
    for (let offset = 0; offset < paddedLen; offset += 64) {
      for (let i = 0; i < 16; i++) w[i] = view.getUint32(offset + i * 4, false);
      for (let i = 16; i < 64; i++) {
        const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ w[i - 15] >>> 3;
        const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ w[i - 2] >>> 10;
        w[i] = w[i - 16] + s0 + w[i - 7] + s1 >>> 0;
      }
      let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
      for (let i = 0; i < 64; i++) {
        const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        const ch = e & f ^ ~e & g;
        const temp1 = h + S1 + ch + sha256K[i] + w[i] >>> 0;
        const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        const maj = a & b ^ a & c ^ b & c;
        const temp2 = S0 + maj >>> 0;
        h = g;
        g = f;
        f = e;
        e = d + temp1 >>> 0;
        d = c;
        c = b;
        b = a;
        a = temp1 + temp2 >>> 0;
      }
      h0 = h0 + a >>> 0;
      h1 = h1 + b >>> 0;
      h2 = h2 + c >>> 0;
      h3 = h3 + d >>> 0;
      h4 = h4 + e >>> 0;
      h5 = h5 + f >>> 0;
      h6 = h6 + g >>> 0;
      h7 = h7 + h >>> 0;
    }
    const out = new Uint8Array(32);
    const outView = new DataView(out.buffer);
    outView.setUint32(0, h0, false);
    outView.setUint32(4, h1, false);
    outView.setUint32(8, h2, false);
    outView.setUint32(12, h3, false);
    outView.setUint32(16, h4, false);
    outView.setUint32(20, h5, false);
    outView.setUint32(24, h6, false);
    outView.setUint32(28, h7, false);
    return out;
  }
  function hmacSha256(key, message) {
    const blockSize = 64;
    const k = new Uint8Array(blockSize);
    k.set(key.length > blockSize ? sha256(key) : key);
    const inner = new Uint8Array(blockSize + message.length);
    const outer = new Uint8Array(blockSize + 32);
    for (let i = 0; i < blockSize; i++) {
      inner[i] = k[i] ^ 54;
      outer[i] = k[i] ^ 92;
    }
    inner.set(message, blockSize);
    outer.set(sha256(inner), blockSize);
    return sha256(outer);
  }
  var aesSbox = new Uint8Array(256);
  {
    let p = 1, q = 1;
    const rotl = (x, n) => (x << n | x >>> 8 - n) & 255;
    do {
      p = p ^ p << 1 & 255 ^ (p & 128 ? 27 : 0);
      q ^= q << 1;
      q ^= q << 2;
      q ^= q << 4;
      q &= 255;
      if (q & 128) q ^= 9;
      aesSbox[p] = q ^ rotl(q, 1) ^ rotl(q, 2) ^ rotl(q, 3) ^ rotl(q, 4) ^ 99;
    } while (p !== 1);
    aesSbox[0] = 99;
  }
  function gf256Mul(a, b) {
    let res = 0;
    for (; b; b >>>= 1) {
      if (b & 1) res ^= a;
      a = (a << 1 ^ (a & 128 ? 27 : 0)) & 255;
    }
    return res;
  }
  function expandAesKey(key) {
    const nk = key.length >>> 2;
    if (nk !== 4 && nk !== 6 && nk !== 8) throw new Error("AES keys must be 16, 24, or 32 bytes");
    const rounds = nk + 6;
    const totalWords = 4 * (rounds + 1);
    const w = new Uint8Array(totalWords * 4);
    w.set(key);
    let rcon = 1;
    for (let i = nk; i < totalWords; i++) {
      let t0 = w[(i - 1) * 4], t1 = w[(i - 1) * 4 + 1], t2 = w[(i - 1) * 4 + 2], t3 = w[(i - 1) * 4 + 3];
      if (i % nk === 0) {
        const tmp = t0;
        t0 = aesSbox[t1] ^ rcon;
        t1 = aesSbox[t2];
        t2 = aesSbox[t3];
        t3 = aesSbox[tmp];
        rcon = gf256Mul(rcon, 2);
      } else if (nk > 6 && i % nk === 4) {
        t0 = aesSbox[t0];
        t1 = aesSbox[t1];
        t2 = aesSbox[t2];
        t3 = aesSbox[t3];
      }
      const prev = (i - nk) * 4;
      w[i * 4] = w[prev] ^ t0;
      w[i * 4 + 1] = w[prev + 1] ^ t1;
      w[i * 4 + 2] = w[prev + 2] ^ t2;
      w[i * 4 + 3] = w[prev + 3] ^ t3;
    }
    return w;
  }
  function aesEncryptBlock(input, roundKeys, out) {
    const rounds = (roundKeys.length >>> 4) - 1;
    const s = new Uint8Array(16);
    for (let i = 0; i < 16; i++) s[i] = input[i] ^ roundKeys[i];
    const tmp = new Uint8Array(16);
    for (let r = 1; r <= rounds; r++) {
      tmp[0] = aesSbox[s[0]];
      tmp[4] = aesSbox[s[4]];
      tmp[8] = aesSbox[s[8]];
      tmp[12] = aesSbox[s[12]];
      tmp[1] = aesSbox[s[5]];
      tmp[5] = aesSbox[s[9]];
      tmp[9] = aesSbox[s[13]];
      tmp[13] = aesSbox[s[1]];
      tmp[2] = aesSbox[s[10]];
      tmp[6] = aesSbox[s[14]];
      tmp[10] = aesSbox[s[2]];
      tmp[14] = aesSbox[s[6]];
      tmp[3] = aesSbox[s[15]];
      tmp[7] = aesSbox[s[3]];
      tmp[11] = aesSbox[s[7]];
      tmp[15] = aesSbox[s[11]];
      const kOff = r * 16;
      if (r < rounds) {
        for (let c = 0; c < 4; c++) {
          const i = c * 4;
          const a0 = tmp[i], a1 = tmp[i + 1], a2 = tmp[i + 2], a3 = tmp[i + 3];
          const x = a0 ^ a1 ^ a2 ^ a3;
          const x0 = gf256Mul(a0 ^ a1, 2), x1 = gf256Mul(a1 ^ a2, 2), x2 = gf256Mul(a2 ^ a3, 2), x3 = gf256Mul(a3 ^ a0, 2);
          s[i] = a0 ^ x ^ x0 ^ roundKeys[kOff + i];
          s[i + 1] = a1 ^ x ^ x1 ^ roundKeys[kOff + i + 1];
          s[i + 2] = a2 ^ x ^ x2 ^ roundKeys[kOff + i + 2];
          s[i + 3] = a3 ^ x ^ x3 ^ roundKeys[kOff + i + 3];
        }
      } else {
        for (let i = 0; i < 16; i++) out[i] = tmp[i] ^ roundKeys[kOff + i];
      }
    }
  }
  function ghashMul(x, y, out) {
    const z = new Uint8Array(16);
    const v = new Uint8Array(y);
    for (let i = 0; i < 16; i++) {
      const byte = x[i];
      for (let bit = 7; bit >= 0; bit--) {
        if (byte >>> bit & 1) {
          for (let k = 0; k < 16; k++) z[k] ^= v[k];
        }
        const lsb = v[15] & 1;
        for (let k = 15; k > 0; k--) v[k] = (v[k] >>> 1 | v[k - 1] << 7) & 255;
        v[0] = v[0] >>> 1 & 255;
        if (lsb) v[0] ^= 225;
      }
    }
    out.set(z);
  }
  function ghash(h, ciphertext) {
    const y = new Uint8Array(16);
    const block = new Uint8Array(16);
    for (let offset = 0; offset < ciphertext.length; offset += 16) {
      const end = Math.min(offset + 16, ciphertext.length);
      block.fill(0);
      block.set(ciphertext.subarray(offset, end));
      for (let i = 0; i < 16; i++) y[i] ^= block[i];
      ghashMul(y, h, y);
    }
    block.fill(0);
    const ctBits = ciphertext.length * 8;
    const view = new DataView(block.buffer);
    view.setUint32(8, Math.floor(ctBits / 4294967296), false);
    view.setUint32(12, ctBits >>> 0, false);
    for (let i = 0; i < 16; i++) y[i] ^= block[i];
    ghashMul(y, h, y);
    return y;
  }
  function aesGcmDecrypt(data, key, iv) {
    if (iv.length !== 12) throw new Error("AES-GCM expects a 12-byte IV");
    if (data.length < 16) throw new Error("AES-GCM data is shorter than the auth tag");
    const roundKeys = expandAesKey(key);
    const h = new Uint8Array(16);
    aesEncryptBlock(new Uint8Array(16), roundKeys, h);
    const ctLen = data.length - 16;
    const ciphertext = data.subarray(0, ctLen);
    const tag = data.subarray(ctLen);
    const j0 = new Uint8Array(16);
    j0.set(iv);
    j0[15] = 1;
    const expectedTag = new Uint8Array(16);
    aesEncryptBlock(j0, roundKeys, expectedTag);
    const s = ghash(h, ciphertext);
    let diff = 0;
    for (let i = 0; i < 16; i++) diff |= expectedTag[i] ^ s[i] ^ tag[i];
    if (diff !== 0) throw new Error("AES-GCM authentication failed");
    const counter = new Uint8Array(j0);
    const counterView = new DataView(counter.buffer);
    const keystream = new Uint8Array(16);
    const plaintext = new Uint8Array(ctLen);
    for (let offset = 0; offset < ctLen; offset += 16) {
      counterView.setUint32(12, counterView.getUint32(12, false) + 1 >>> 0, false);
      aesEncryptBlock(counter, roundKeys, keystream);
      const blockLen = Math.min(16, ctLen - offset);
      for (let i = 0; i < blockLen; i++) plaintext[offset + i] = ciphertext[offset + i] ^ keystream[i];
    }
    return plaintext;
  }
  var lengthBase = [
    3,
    4,
    5,
    6,
    7,
    8,
    9,
    10,
    11,
    13,
    15,
    17,
    19,
    23,
    27,
    31,
    35,
    43,
    51,
    59,
    67,
    83,
    99,
    115,
    131,
    163,
    195,
    227,
    258
  ];
  var lengthExtra = [
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    1,
    1,
    1,
    1,
    2,
    2,
    2,
    2,
    3,
    3,
    3,
    3,
    4,
    4,
    4,
    4,
    5,
    5,
    5,
    5,
    0
  ];
  var distBase = [
    1,
    2,
    3,
    4,
    5,
    7,
    9,
    13,
    17,
    25,
    33,
    49,
    65,
    97,
    129,
    193,
    257,
    385,
    513,
    769,
    1025,
    1537,
    2049,
    3073,
    4097,
    6145,
    8193,
    12289,
    16385,
    24577
  ];
  var distExtra = [
    0,
    0,
    0,
    0,
    1,
    1,
    2,
    2,
    3,
    3,
    4,
    4,
    5,
    5,
    6,
    6,
    7,
    7,
    8,
    8,
    9,
    9,
    10,
    10,
    11,
    11,
    12,
    12,
    13,
    13
  ];
  var codeLenOrder = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
  function buildHuffman(lengths, count) {
    let maxLen = 0;
    for (let i = 0; i < count; i++) if (lengths[i] > maxLen) maxLen = lengths[i];
    const counts = new Int32Array(maxLen + 1);
    for (let i = 0; i < count; i++) counts[lengths[i]]++;
    counts[0] = 0;
    const offsets = new Int32Array(maxLen + 1);
    let sum = 0;
    for (let len = 1; len <= maxLen; len++) {
      offsets[len] = sum;
      sum += counts[len];
    }
    const symbols = new Int32Array(sum);
    for (let sym = 0; sym < count; sym++) {
      const len = lengths[sym];
      if (len !== 0) symbols[offsets[len]++] = sym;
    }
    return { maxLen, counts, symbols };
  }
  var fixedLitLen = (() => {
    const lens = new Int32Array(288);
    for (let i = 0; i <= 143; i++) lens[i] = 8;
    for (let i = 144; i <= 255; i++) lens[i] = 9;
    for (let i = 256; i <= 279; i++) lens[i] = 7;
    for (let i = 280; i <= 287; i++) lens[i] = 8;
    return buildHuffman(lens, 288);
  })();
  var fixedDist = (() => {
    const lens = new Int32Array(32);
    lens.fill(5);
    return buildHuffman(lens, 32);
  })();
  function inflateRaw(input) {
    let pos = 0;
    let bitBuf = 0;
    let bitCount = 0;
    let out = new Uint8Array(Math.max(256, input.length * 4));
    let outLen = 0;
    const ensureOut = (extra) => {
      if (outLen + extra <= out.length) return;
      let nextSize = out.length * 2;
      while (nextSize < outLen + extra) nextSize *= 2;
      const next = new Uint8Array(nextSize);
      next.set(out.subarray(0, outLen));
      out = next;
    };
    const readBits = (n) => {
      while (bitCount < n) {
        if (pos >= input.length) throw new Error("Unexpected end of DEFLATE stream");
        bitBuf |= input[pos++] << bitCount;
        bitCount += 8;
      }
      const val = bitBuf & (1 << n) - 1;
      bitBuf >>>= n;
      bitCount -= n;
      return val;
    };
    const decode = (table) => {
      let code = 0;
      let first = 0;
      let index = 0;
      for (let len = 1; len <= table.maxLen; len++) {
        if (bitCount === 0) {
          if (pos >= input.length) throw new Error("Unexpected end of DEFLATE stream");
          bitBuf = input[pos++];
          bitCount = 8;
        }
        code |= bitBuf & 1;
        bitBuf >>>= 1;
        bitCount--;
        const count = table.counts[len];
        if (code - count < first) return table.symbols[index + (code - first)];
        index += count;
        first = first + count << 1;
        code <<= 1;
      }
      throw new Error("Invalid Huffman code in DEFLATE stream");
    };
    let bfinal = 0;
    do {
      bfinal = readBits(1);
      const btype = readBits(2);
      if (btype === 0) {
        bitBuf = 0;
        bitCount = 0;
        if (pos + 4 > input.length) throw new Error("Truncated stored DEFLATE block");
        const len = input[pos] | input[pos + 1] << 8;
        const nlen = input[pos + 2] | input[pos + 3] << 8;
        pos += 4;
        if ((len ^ nlen) !== 65535) throw new Error("Invalid stored DEFLATE block length");
        if (pos + len > input.length) throw new Error("Truncated stored DEFLATE data");
        ensureOut(len);
        out.set(input.subarray(pos, pos + len), outLen);
        pos += len;
        outLen += len;
        continue;
      }
      let litLenTable;
      let distTable;
      if (btype === 1) {
        litLenTable = fixedLitLen;
        distTable = fixedDist;
      } else if (btype === 2) {
        const hlit = readBits(5) + 257;
        const hdist = readBits(5) + 1;
        const hclen = readBits(4) + 4;
        const codeLens = new Int32Array(19);
        for (let i2 = 0; i2 < hclen; i2++) codeLens[codeLenOrder[i2]] = readBits(3);
        const codeLenTable = buildHuffman(codeLens, 19);
        const total = hlit + hdist;
        const lens = new Int32Array(total);
        let i = 0;
        while (i < total) {
          const sym = decode(codeLenTable);
          if (sym < 16) {
            lens[i++] = sym;
          } else {
            let repeat = 0;
            let value = 0;
            if (sym === 16) {
              if (i === 0) throw new Error("Invalid DEFLATE repeat code");
              value = lens[i - 1];
              repeat = 3 + readBits(2);
            } else if (sym === 17) {
              repeat = 3 + readBits(3);
            } else {
              repeat = 11 + readBits(7);
            }
            if (i + repeat > total) throw new Error("DEFLATE code length overflow");
            for (let r = 0; r < repeat; r++) lens[i++] = value;
          }
        }
        litLenTable = buildHuffman(lens, hlit);
        distTable = buildHuffman(lens.subarray(hlit), hdist);
      } else {
        throw new Error(`Invalid DEFLATE block type: ${btype}`);
      }
      for (; ; ) {
        const sym = decode(litLenTable);
        if (sym < 256) {
          ensureOut(1);
          out[outLen++] = sym;
        } else if (sym === 256) {
          break;
        } else {
          const lenIdx = sym - 257;
          if (lenIdx < 0 || lenIdx >= lengthBase.length) throw new Error("Invalid DEFLATE length symbol");
          const len = lengthBase[lenIdx] + (lengthExtra[lenIdx] ? readBits(lengthExtra[lenIdx]) : 0);
          const distSym = decode(distTable);
          if (distSym >= distBase.length) throw new Error("Invalid DEFLATE distance symbol");
          const dist = distBase[distSym] + (distExtra[distSym] ? readBits(distExtra[distSym]) : 0);
          if (dist > outLen) throw new Error("Invalid DEFLATE back-reference distance");
          ensureOut(len);
          for (let i = 0; i < len; i++) {
            out[outLen] = out[outLen - dist];
            outLen++;
          }
        }
      }
    } while (bfinal === 0);
    return out.subarray(0, outLen);
  }

  // src/all/mangafire/vrf.ts
  var polyfillRegex = /https:[^"]+\/polyfill-[^"]+\.js/;
  var tenMinutesMs = 10 * 60 * 1e3;
  var ivSize = 12;
  var keyRetiredMarker = '"key_retired"';
  var siteKeys = null;
  var pendingKeys = null;
  var serverTimeOffsetMs = 0;
  function syncServerTime(headers) {
    const dateHeader = headers["date"];
    if (!dateHeader) return;
    const serverMs = Date.parse(dateHeader);
    if (!Number.isNaN(serverMs)) {
      serverTimeOffsetMs = serverMs - Date.now();
    }
  }
  function keysPage(scriptUrl) {
    const safeUrl = JSON.stringify(scriptUrl);
    return `<!doctype html><html><head><meta charset="utf-8"></head><body><script type="module">
    try {
      const keys = {};
      const importKey = SubtleCrypto.prototype.importKey;
      SubtleCrypto.prototype.importKey = function (format, key, algorithm) {
        const name = algorithm?.name ?? algorithm;
        keys[name] = Array.from(new Uint8Array(key), (b) => b.toString(16).padStart(2, "0")).join("");
        return importKey.apply(this, arguments);
      };
      const site = await import(${safeUrl});
      const sign = Object.values(site).find((v) => typeof v === "function" && v.length === 2);
      if (!sign) throw new Error("MangaFire signing function not found.");
      const { url } = await sign({ url: location.origin + "/api/v2/me" }, (config) => config.url);
      const prefix = new URL(url).searchParams.get("vrf")?.split(".")[0];
      if (!prefix || !keys["HMAC"] || !keys["AES-GCM"]) {
        throw new Error("MangaFire keys incomplete.");
      }
      window.HonyaBridge.postMessage(JSON.stringify({ prefix, sign: keys["HMAC"], data: keys["AES-GCM"] }));
    } catch (error) {
      window.HonyaBridge.reject(String(error));
    }
  <\/script></body></html>`;
  }
  async function readKeys(baseUrl2, retiredKeys) {
    if (siteKeys && siteKeys !== retiredKeys) return siteKeys;
    if (!pendingKeys) {
      pendingKeys = (async () => {
        const home = await Honya.request({
          url: `${baseUrl2}/`,
          headers: {
            "Sec-Fetch-Dest": "document",
            "Sec-Fetch-Mode": "navigate",
            "Sec-Fetch-Site": "none"
          }
        });
        if (home.status < 200 || home.status > 299) {
          throw new Error(`HTTP ${home.status} for ${home.url}`);
        }
        syncServerTime(home.headers);
        const match = polyfillRegex.exec(home.body);
        if (!match) throw new Error("Could not find MangaFire's signing script.");
        const result = await Honya.runInWebView(`${baseUrl2}/`, keysPage(match[0]), { timeoutMs: 2e4 });
        if (!result) throw new Error("Timed out reading MangaFire's signing keys.");
        const parsed = JSON.parse(result);
        const keys = {
          prefix: parsed.prefix,
          sign: hexDecode(parsed.sign),
          data: hexDecode(parsed.data)
        };
        siteKeys = keys;
        return keys;
      })().finally(() => {
        pendingKeys = null;
      });
    }
    return pendingKeys;
  }
  function signUrl(baseUrl2, path, params, keys) {
    const query = queryString(params);
    const target = query ? `${path}?${query}` : path;
    const period = Math.floor((Date.now() + serverTimeOffsetMs) / tenMinutesMs).toString(36);
    const mac = hmacSha256(keys.sign, utf8Encode(`${period}
${target}`));
    const sig = base64Encode(mac, { urlSafe: true, padding: false }).slice(0, 16);
    const vrf = `${keys.prefix}.${period}.${sig}`;
    return `${baseUrl2}${target}${query ? "&" : "?"}vrf=${encodeURIComponent(vrf)}`;
  }
  async function api(baseUrl2, path, params = []) {
    let keys = siteKeys ?? await readKeys(baseUrl2);
    let response = await Honya.request({
      url: signUrl(baseUrl2, path, params, keys),
      headers: { Accept: "application/json" },
      responseType: "base64"
    });
    syncServerTime(response.headers);
    if (response.status === 403) {
      const errorText = utf8Decode(base64Decode(response.body));
      if (errorText.includes(keyRetiredMarker)) {
        keys = await readKeys(baseUrl2, keys);
        response = await Honya.request({
          url: signUrl(baseUrl2, path, params, keys),
          headers: { Accept: "application/json" },
          responseType: "base64"
        });
        syncServerTime(response.headers);
      }
    }
    const raw = base64Decode(response.body);
    if (response.status === 403) {
      const text = utf8Decode(raw);
      if (text.includes("captcha_required")) {
        throw new Error("MangaFire is asking for a captcha. Open MangaFire in the web view, solve it, then try again.");
      }
    }
    if (response.status < 200 || response.status > 299) {
      throw new Error(`HTTP ${response.status} for ${response.url}`);
    }
    if (response.headers["x-enc"] === "1") {
      const iv = raw.subarray(0, ivSize);
      const decrypted = aesGcmDecrypt(raw.subarray(ivSize), keys.data, iv);
      const jsonBytes = inflateRaw(decrypted);
      return JSON.parse(utf8Decode(jsonBytes));
    }
    return JSON.parse(utf8Decode(raw));
  }

  // src/all/mangafire/index.ts
  var baseUrl = "https://mangafire.to";
  var volumePrefix = "volume/";
  var languages = [
    ["6084907896154116083", "en"],
    ["8098539940032331958", "es"],
    ["3849324770075062403", "es-419"],
    ["6228021941803932286", "fr"],
    ["524110931382140732", "ja"],
    ["758400875161895515", "pt"],
    ["7842137233968841729", "pt-BR"]
  ];
  function makeSource([id, lang]) {
    const langCode = lang === "es-419" ? "es-la" : lang === "pt-BR" ? "pt-br" : lang;
    const pref = (key, fallback) => Honya.prefs.get(key) ?? fallback;
    const contentRating = () => pref("pref_content_rating", []);
    const authorTagCache = /* @__PURE__ */ new Map();
    async function titles(params) {
      const res = await api(baseUrl, "/api/v2/titles", params);
      return { mangas: res.data.map(toManga), hasNextPage: res.meta?.has_more ?? false };
    }
    async function fetchAllPages(path) {
      const page = (n) => api(baseUrl, path, [
        ["language", langCode],
        ["order", "desc"],
        ["page", String(n)],
        ["limit", "200"],
        ["with_total", "1"]
      ]);
      const first = await page(1);
      const lastPage = first.meta?.last_page ?? 1;
      const rest = await Promise.all(Array.from({ length: Math.max(0, lastPage - 1) }, (_, i) => page(i + 2)));
      return [first, ...rest].flatMap((res) => res.data);
    }
    return {
      info: {
        id,
        name: "MangaFire",
        lang,
        version: "1.1.0",
        baseUrl,
        supportsLatest: true,
        nsfw: true,
        icon: "https://cdn.jsdelivr.net/gh/keiyoushi/extensions-source@main/src/all/mangafire/res/mipmap-xhdpi/ic_launcher.png",
        rateLimits: [{ host: "mangafire.to", permits: 2, periodMs: 1e3 }]
      },
      getPopularManga(page) {
        return titles([
          ["order[views_30d]", "desc"],
          ["languages[]", langCode],
          ["page", String(page)],
          ["limit", "50"],
          ...contentRating().map((r) => ["content_ratings[]", r])
        ]);
      },
      getLatestUpdates(page) {
        return titles([
          ["order[chapter_updated_at]", "desc"],
          ["languages[]", langCode],
          ["page", String(page)],
          ["limit", "50"],
          ...contentRating().map((r) => ["content_ratings[]", r])
        ]);
      },
      async searchManga(page, query, filters) {
        if (filters.length === 0) filters = filterList(contentRating());
        const params = [];
        if (query.trim()) params.push(["keyword", query.trim()]);
        params.push(["languages[]", langCode], ["page", String(page)], ["limit", "50"]);
        const author = filters.find((f) => f.id === "author");
        const authorQuery = author?.type === "text" ? author.value.trim() : "";
        if (authorQuery) {
          let match = authorTagCache.get(authorQuery);
          if (match === void 0) {
            const tags = await api(baseUrl, "/api/v2/tags", [["keyword", authorQuery]]);
            match = tags.data.find((tag) => tag.type === "author" || tag.type === "artist") ?? null;
            if (authorTagCache.size >= 20) authorTagCache.delete(authorTagCache.keys().next().value);
            authorTagCache.set(authorQuery, match);
          }
          if (!match) return { mangas: [], hasNextPage: false };
          params.push([match.type === "artist" ? "artists[]" : "authors[]", String(match.id)]);
        }
        for (const filter of filters) params.push(...filterParams(filter));
        return titles(params);
      },
      async getMangaDetails(manga) {
        const res = await api(baseUrl, `/api/v2/titles/${hid(manga.url)}`);
        return toDetails(res.data);
      },
      async getChapterList(manga) {
        const id2 = hid(manga.url);
        const memo = JSON.stringify({ manga_url: manga.url });
        if (pref("show_as_volumes", false)) {
          const volumes = await fetchAllPages(`/api/v2/titles/${id2}/volumes`);
          if (volumes.length > 0) return volumes.map((v) => volumeChapter(v, memo));
        }
        let chapters = (await fetchAllPages(`/api/v2/titles/${id2}/chapters`)).map((c) => toChapter(c, memo));
        if (pref("merge_chapters", false)) {
          const preferOfficial = pref("prefer_official", true);
          const isOfficial = (c) => c.scanlator?.toLowerCase() === "official";
          const seen = /* @__PURE__ */ new Set();
          chapters = [...chapters].sort((a, b) => Number(preferOfficial ? !isOfficial(a) : isOfficial(a)) - Number(preferOfficial ? !isOfficial(b) : isOfficial(b))).filter((c) => seen.has(c.chapterNumber) ? false : (seen.add(c.chapterNumber), true)).sort((a, b) => (b.chapterNumber ?? 0) - (a.chapterNumber ?? 0));
        }
        return chapters;
      },
      async getPageList(chapter) {
        if (chapter.url.startsWith("/")) throw new Error("Refresh the chapter list.");
        const endpoint = chapter.url.startsWith(volumePrefix) ? `volumes/${chapter.url.slice(volumePrefix.length)}` : `chapters/${chapter.url}`;
        const res = await api(baseUrl, `/api/v2/${endpoint}`);
        return res.data.pages.items.map((p) => ({ url: p.url }));
      },
      async fetchFilterData() {
        const res = await api(baseUrl, "/api/v2/filter-options");
        return res.data;
      },
      getFilterList(data) {
        return filterList(contentRating(), data);
      }
    };
  }
  var index_default = languages.map(makeSource);
  function hid(url) {
    const last = url.replace(/\/$/, "").split("/").pop() ?? "";
    if (last.includes(".")) return last.slice(last.lastIndexOf(".") + 1);
    if (last.includes("-")) return last.slice(0, last.indexOf("-"));
    return last;
  }
  function toManga(dto) {
    return {
      url: dto.url,
      title: dto.title,
      thumbnailUrl: dto.poster?.large
    };
  }
  function toDetails(dto) {
    const statuses = {
      releasing: "ongoing",
      finished: "completed",
      on_hiatus: "onHiatus",
      discontinued: "cancelled"
    };
    return {
      url: dto.url,
      title: dto.title,
      thumbnailUrl: dto.poster?.large,
      author: dto.authors?.map((a) => a.name).join(", "),
      artist: dto.artists?.map((a) => a.name).join(", "),
      description: description(dto),
      genres: [
        ...dto.type ? [dto.type.charAt(0).toUpperCase() + dto.type.slice(1)] : [],
        ...(dto.genres ?? []).map((g) => g.name),
        ...(dto.demographics ?? []).map((d) => d.name),
        ...(dto.themes ?? []).map((t) => t.name),
        ...(dto.formats ?? []).map((f) => f.name)
      ],
      status: statuses[dto.status?.toLowerCase() ?? ""] ?? "unknown"
    };
  }
  function description(dto) {
    const average = dto.rating?.average;
    const count = dto.rating?.count ?? 0;
    const halves = Math.min(10, Math.max(0, Math.ceil((average ?? 0) - 0.5)));
    const stars = "★".repeat(halves >> 1) + "✬".repeat(halves % 2) + "☆".repeat(5 - (halves + 1 >> 1));
    const rating = average != null && count > 0 ? `${stars} ${Math.round(average * 100) / 100} (${count})` : "";
    const list = (label, items) => items.length ? `**${label}:**
${items.map((item) => `- ${item}`).join("\n")}` : "";
    const links = (dto.links ?? []).filter((link) => link.name && link.url).map((link) => `[${link.name}](${link.url.replace(/ /g, "%20").replace(/\(/g, "%28").replace(/\)/g, "%29")})`);
    return [
      [rating, dto.year].filter(Boolean).join("\n"),
      dto.synopsis_html ? Honya.parseHTML(`<body>${dto.synopsis_html}</body>`).text() : "",
      list("Alternative Names", [...new Set((dto.alt_titles ?? []).map((t) => t.trim()).filter(Boolean))]),
      list("Links", links)
    ].filter(Boolean).join("\n\n") || void 0;
  }
  function toChapter(dto, sourceData) {
    const number = String(dto.number);
    return {
      url: dto.id,
      name: dto.name?.trim() ? `Ch. ${number} - ${dto.name}` : `Ch. ${number}`,
      chapterNumber: dto.number,
      scanlator: dto.type,
      dateUpload: dto.created_at ? dto.created_at * 1e3 : void 0,
      sourceData
    };
  }
  function volumeChapter(dto, sourceData) {
    const number = String(dto.number);
    return {
      url: `${volumePrefix}${dto.id}`,
      name: dto.name?.trim() ? `Vol. ${number} - ${dto.name}` : `Vol. ${number}`,
      chapterNumber: dto.number,
      sourceData
    };
  }
  var options = (pairs) => pairs.map(([label, value]) => ({ label, value }));
  var dtoOptions = (items) => items.map((item) => ({ label: item.name, value: String(item.id) }));
  var sorts = [
    ["Latest update", "chapter_updated_at"],
    ["Best match", "relevance"],
    ["Recently added", "created_at"],
    ["Title", "title"],
    ["Year", "year"],
    ["Rating", "score"],
    ["Views 7 days", "views_7d"],
    ["Views 30 days", "views_30d"],
    ["Views all time", "views_total"],
    ["Follows", "follows_total"],
    ["Trending", "trending"],
    ["Rank", "rank"]
  ];
  function filterList(contentRating, data) {
    const filters = [
      {
        type: "checkboxes",
        id: "content_ratings[]",
        name: "Content Rating",
        options: options([["Safe", "safe"], ["Suggestive", "suggestive"], ["Erotica", "erotica"], ["Pornographic", "pornographic"]]),
        checked: contentRating
      },
      { type: "separator", id: "s1" },
      {
        type: "checkboxes",
        id: "types[]",
        name: "Type",
        options: options([["Manga", "manga"], ["Manhwa", "manhwa"], ["Manhua", "manhua"], ["Other", "other"]]),
        checked: []
      },
      { type: "separator", id: "s2" }
    ];
    if (data) {
      filters.push(
        { type: "select", id: "genres_mode", name: "Genre and theme match mode", options: options([["AND", "and"], ["OR", "or"]]), selected: 0 },
        { type: "tristates", id: "genres", name: "Genres", options: dtoOptions(data.genres ?? []), included: [], excluded: [] },
        { type: "separator", id: "s3" },
        { type: "checkboxes", id: "theme_ids[]", name: "Themes", options: dtoOptions(data.themes ?? []), checked: [] },
        { type: "separator", id: "s4" },
        { type: "checkboxes", id: "demographics[]", name: "Demographics", options: dtoOptions(data.demographics ?? []), checked: [] },
        { type: "separator", id: "s5" }
      );
    }
    filters.push(
      {
        type: "checkboxes",
        id: "statuses[]",
        name: "Status",
        options: options([
          ["Releasing", "releasing"],
          ["Finished", "finished"],
          ["On Hiatus", "on_hiatus"],
          ["Discontinued", "discontinued"],
          ["Not Yet Released", "not_yet_released"]
        ]),
        checked: []
      },
      { type: "separator", id: "s6" },
      { type: "text", id: "author", name: "Author / Artist", value: "" },
      { type: "text", id: "year_from", name: "Release year (From)", value: "" },
      { type: "text", id: "year_to", name: "Release year (To)", value: "" },
      { type: "text", id: "min_chap", name: "Minimum chapters", value: "" },
      { type: "separator", id: "s7" },
      {
        type: "sort",
        id: "sort",
        name: "Sort by",
        options: options(sorts),
        selected: 1,
        ascending: false,
        listings: { popular: "views_30d", latest: "chapter_updated_at" }
      }
    );
    return filters;
  }
  function filterParams(filter) {
    switch (filter.type) {
      case "checkboxes":
        return filter.options.filter((o) => filter.checked.includes(o.value)).map((o) => [filter.id, o.value]);
      case "tristates":
        return filter.options.flatMap((o) => filter.included.includes(o.value) ? [["genres_in[]", o.value]] : filter.excluded.includes(o.value) ? [["genres_ex[]", o.value]] : []);
      case "select":
        if (filter.id === "genres_mode") {
          const mode = filter.options[filter.selected]?.value ?? "and";
          return [["genres_mode", mode], ["theme_mode", mode]];
        }
        return [];
      case "sort":
        if (filter.id === "sort") {
          const field = filter.options[filter.selected ?? 1]?.value ?? "relevance";
          const ascending = filter.ascending !== (field === "rank");
          return [[`order[${field}]`, ascending ? "asc" : "desc"]];
        }
        return [];
      case "text": {
        const number = Number.parseInt(filter.value, 10);
        if (filter.id === "min_chap") return number > 0 ? [["min_chap", String(number)]] : [];
        if (filter.id === "year_from" || filter.id === "year_to") return Number.isNaN(number) ? [] : [[filter.id, String(number)]];
        return [];
      }
      default:
        return [];
    }
  }
  return __toCommonJS(index_exports);
})();
globalThis.source = __extension.default;

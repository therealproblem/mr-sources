// Pure TypeScript HMAC-SHA256, AES-GCM decryption, and raw DEFLATE inflation (RFC 1951).
// JavaScriptCore has no WebCrypto or DecompressionStream, so MangaFire's v2 request signing
// and encrypted (`x-enc: 1`) API responses use these implementations directly.

// MARK: SHA-256 & HMAC-SHA256

const sha256K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
])

const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n))

export function sha256(input: Uint8Array): Uint8Array {
  const bitLen = input.length * 8
  const paddedLen = Math.ceil((input.length + 9) / 64) * 64
  const padded = new Uint8Array(paddedLen)
  padded.set(input)
  padded[input.length] = 0x80
  const view = new DataView(padded.buffer)
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false)
  view.setUint32(paddedLen - 4, bitLen >>> 0, false)

  let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a
  let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19
  const w = new Uint32Array(64)

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(offset + i * 4, false)
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3)
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10)
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0
    }
    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)
      const ch = (e & f) ^ (~e & g)
      const temp1 = (h + S1 + ch + sha256K[i] + w[i]) >>> 0
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)
      const maj = (a & b) ^ (a & c) ^ (b & c)
      const temp2 = (S0 + maj) >>> 0
      h = g; g = f; f = e; e = (d + temp1) >>> 0
      d = c; c = b; b = a; a = (temp1 + temp2) >>> 0
    }
    h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0
    h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0
  }

  const out = new Uint8Array(32)
  const outView = new DataView(out.buffer)
  outView.setUint32(0, h0, false); outView.setUint32(4, h1, false)
  outView.setUint32(8, h2, false); outView.setUint32(12, h3, false)
  outView.setUint32(16, h4, false); outView.setUint32(20, h5, false)
  outView.setUint32(24, h6, false); outView.setUint32(28, h7, false)
  return out
}

export function hmacSha256(key: Uint8Array, message: Uint8Array): Uint8Array {
  const blockSize = 64
  const k = new Uint8Array(blockSize)
  k.set(key.length > blockSize ? sha256(key) : key)

  const inner = new Uint8Array(blockSize + message.length)
  const outer = new Uint8Array(blockSize + 32)
  for (let i = 0; i < blockSize; i++) {
    inner[i] = k[i] ^ 0x36
    outer[i] = k[i] ^ 0x5c
  }
  inner.set(message, blockSize)
  outer.set(sha256(inner), blockSize)
  return sha256(outer)
}

// MARK: AES-GCM (encrypt-only AES block + GHASH)

const aesSbox = new Uint8Array(256)
{
  let p = 1, q = 1
  const rotl = (x: number, n: number) => ((x << n) | (x >>> (8 - n))) & 0xff
  do {
    p = p ^ ((p << 1) & 0xff) ^ (p & 0x80 ? 0x1b : 0)
    q ^= q << 1; q ^= q << 2; q ^= q << 4; q &= 0xff
    if (q & 0x80) q ^= 0x09
    aesSbox[p] = q ^ rotl(q, 1) ^ rotl(q, 2) ^ rotl(q, 3) ^ rotl(q, 4) ^ 0x63
  } while (p !== 1)
  aesSbox[0] = 0x63
}

function gf256Mul(a: number, b: number): number {
  let res = 0
  for (; b; b >>>= 1) {
    if (b & 1) res ^= a
    a = ((a << 1) ^ (a & 0x80 ? 0x1b : 0)) & 0xff
  }
  return res
}

function expandAesKey(key: Uint8Array): Uint8Array {
  const nk = key.length >>> 2
  if (nk !== 4 && nk !== 6 && nk !== 8) throw new Error("AES keys must be 16, 24, or 32 bytes")
  const rounds = nk + 6
  const totalWords = 4 * (rounds + 1)
  const w = new Uint8Array(totalWords * 4)
  w.set(key)
  let rcon = 1
  for (let i = nk; i < totalWords; i++) {
    let t0 = w[(i - 1) * 4], t1 = w[(i - 1) * 4 + 1], t2 = w[(i - 1) * 4 + 2], t3 = w[(i - 1) * 4 + 3]
    if (i % nk === 0) {
      const tmp = t0
      t0 = aesSbox[t1] ^ rcon; t1 = aesSbox[t2]; t2 = aesSbox[t3]; t3 = aesSbox[tmp]
      rcon = gf256Mul(rcon, 2)
    } else if (nk > 6 && i % nk === 4) {
      t0 = aesSbox[t0]; t1 = aesSbox[t1]; t2 = aesSbox[t2]; t3 = aesSbox[t3]
    }
    const prev = (i - nk) * 4
    w[i * 4] = w[prev] ^ t0
    w[i * 4 + 1] = w[prev + 1] ^ t1
    w[i * 4 + 2] = w[prev + 2] ^ t2
    w[i * 4 + 3] = w[prev + 3] ^ t3
  }
  return w
}

function aesEncryptBlock(input: Uint8Array, roundKeys: Uint8Array, out: Uint8Array): void {
  const rounds = (roundKeys.length >>> 4) - 1
  const s = new Uint8Array(16)
  for (let i = 0; i < 16; i++) s[i] = input[i] ^ roundKeys[i]

  const tmp = new Uint8Array(16)
  for (let r = 1; r <= rounds; r++) {
    // SubBytes + ShiftRows
    tmp[0] = aesSbox[s[0]]; tmp[4] = aesSbox[s[4]]; tmp[8] = aesSbox[s[8]]; tmp[12] = aesSbox[s[12]]
    tmp[1] = aesSbox[s[5]]; tmp[5] = aesSbox[s[9]]; tmp[9] = aesSbox[s[13]]; tmp[13] = aesSbox[s[1]]
    tmp[2] = aesSbox[s[10]]; tmp[6] = aesSbox[s[14]]; tmp[10] = aesSbox[s[2]]; tmp[14] = aesSbox[s[6]]
    tmp[3] = aesSbox[s[15]]; tmp[7] = aesSbox[s[3]]; tmp[11] = aesSbox[s[7]]; tmp[15] = aesSbox[s[11]]

    const kOff = r * 16
    if (r < rounds) {
      for (let c = 0; c < 4; c++) {
        const i = c * 4
        const a0 = tmp[i], a1 = tmp[i + 1], a2 = tmp[i + 2], a3 = tmp[i + 3]
        const x = a0 ^ a1 ^ a2 ^ a3
        const x0 = gf256Mul(a0 ^ a1, 2), x1 = gf256Mul(a1 ^ a2, 2), x2 = gf256Mul(a2 ^ a3, 2), x3 = gf256Mul(a3 ^ a0, 2)
        s[i] = a0 ^ x ^ x0 ^ roundKeys[kOff + i]
        s[i + 1] = a1 ^ x ^ x1 ^ roundKeys[kOff + i + 1]
        s[i + 2] = a2 ^ x ^ x2 ^ roundKeys[kOff + i + 2]
        s[i + 3] = a3 ^ x ^ x3 ^ roundKeys[kOff + i + 3]
      }
    } else {
      for (let i = 0; i < 16; i++) out[i] = tmp[i] ^ roundKeys[kOff + i]
    }
  }
}

/** Multiplies two 128-bit elements in GF(2^128) for GHASH (NIST SP 800-38D §6.3). */
function ghashMul(x: Uint8Array, y: Uint8Array, out: Uint8Array): void {
  const z = new Uint8Array(16)
  const v = new Uint8Array(y)
  for (let i = 0; i < 16; i++) {
    const byte = x[i]
    for (let bit = 7; bit >= 0; bit--) {
      if ((byte >>> bit) & 1) {
        for (let k = 0; k < 16; k++) z[k] ^= v[k]
      }
      const lsb = v[15] & 1
      for (let k = 15; k > 0; k--) v[k] = ((v[k] >>> 1) | (v[k - 1] << 7)) & 0xff
      v[0] = (v[0] >>> 1) & 0xff
      if (lsb) v[0] ^= 0xe1
    }
  }
  out.set(z)
}

function ghash(h: Uint8Array, ciphertext: Uint8Array): Uint8Array {
  const y = new Uint8Array(16)
  const block = new Uint8Array(16)
  for (let offset = 0; offset < ciphertext.length; offset += 16) {
    const end = Math.min(offset + 16, ciphertext.length)
    block.fill(0)
    block.set(ciphertext.subarray(offset, end))
    for (let i = 0; i < 16; i++) y[i] ^= block[i]
    ghashMul(y, h, y)
  }
  // Length block: 64-bit AAD bit length (0) || 64-bit ciphertext bit length.
  block.fill(0)
  const ctBits = ciphertext.length * 8
  const view = new DataView(block.buffer)
  view.setUint32(8, Math.floor(ctBits / 0x100000000), false)
  view.setUint32(12, ctBits >>> 0, false)
  for (let i = 0; i < 16; i++) y[i] ^= block[i]
  ghashMul(y, h, y)
  return y
}

/** Decrypts AES-GCM `ciphertext || 16-byte tag` with a 12-byte IV and empty AAD. */
export function aesGcmDecrypt(data: Uint8Array, key: Uint8Array, iv: Uint8Array): Uint8Array {
  if (iv.length !== 12) throw new Error("AES-GCM expects a 12-byte IV")
  if (data.length < 16) throw new Error("AES-GCM data is shorter than the auth tag")

  const roundKeys = expandAesKey(key)
  const h = new Uint8Array(16)
  aesEncryptBlock(new Uint8Array(16), roundKeys, h)

  const ctLen = data.length - 16
  const ciphertext = data.subarray(0, ctLen)
  const tag = data.subarray(ctLen)

  const j0 = new Uint8Array(16)
  j0.set(iv)
  j0[15] = 1

  const expectedTag = new Uint8Array(16)
  aesEncryptBlock(j0, roundKeys, expectedTag)
  const s = ghash(h, ciphertext)
  let diff = 0
  for (let i = 0; i < 16; i++) diff |= (expectedTag[i] ^ s[i]) ^ tag[i]
  if (diff !== 0) throw new Error("AES-GCM authentication failed")

  const counter = new Uint8Array(j0)
  const counterView = new DataView(counter.buffer)
  const keystream = new Uint8Array(16)
  const plaintext = new Uint8Array(ctLen)
  for (let offset = 0; offset < ctLen; offset += 16) {
    counterView.setUint32(12, (counterView.getUint32(12, false) + 1) >>> 0, false)
    aesEncryptBlock(counter, roundKeys, keystream)
    const blockLen = Math.min(16, ctLen - offset)
    for (let i = 0; i < blockLen; i++) plaintext[offset + i] = ciphertext[offset + i] ^ keystream[i]
  }
  return plaintext
}

// MARK: Raw DEFLATE inflate (RFC 1951)

const lengthBase = [
  3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31,
  35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258,
]
const lengthExtra = [
  0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2,
  3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0,
]
const distBase = [
  1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193,
  257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577,
]
const distExtra = [
  0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6,
  7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13,
]
const codeLenOrder = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15]

interface HuffmanTable {
  maxLen: number
  counts: Int32Array
  symbols: Int32Array
}

function buildHuffman(lengths: Int32Array, count: number): HuffmanTable {
  let maxLen = 0
  for (let i = 0; i < count; i++) if (lengths[i] > maxLen) maxLen = lengths[i]
  const counts = new Int32Array(maxLen + 1)
  for (let i = 0; i < count; i++) counts[lengths[i]]++
  counts[0] = 0

  const offsets = new Int32Array(maxLen + 1)
  let sum = 0
  for (let len = 1; len <= maxLen; len++) {
    offsets[len] = sum
    sum += counts[len]
  }
  const symbols = new Int32Array(sum)
  for (let sym = 0; sym < count; sym++) {
    const len = lengths[sym]
    if (len !== 0) symbols[offsets[len]++] = sym
  }
  return { maxLen, counts, symbols }
}

const fixedLitLen = (() => {
  const lens = new Int32Array(288)
  for (let i = 0; i <= 143; i++) lens[i] = 8
  for (let i = 144; i <= 255; i++) lens[i] = 9
  for (let i = 256; i <= 279; i++) lens[i] = 7
  for (let i = 280; i <= 287; i++) lens[i] = 8
  return buildHuffman(lens, 288)
})()

const fixedDist = (() => {
  const lens = new Int32Array(32)
  lens.fill(5)
  return buildHuffman(lens, 32)
})()

/** Inflates raw DEFLATE data (zlib nowrap = true). */
export function inflateRaw(input: Uint8Array): Uint8Array {
  let pos = 0
  let bitBuf = 0
  let bitCount = 0

  let out = new Uint8Array(Math.max(256, input.length * 4))
  let outLen = 0

  const ensureOut = (extra: number) => {
    if (outLen + extra <= out.length) return
    let nextSize = out.length * 2
    while (nextSize < outLen + extra) nextSize *= 2
    const next = new Uint8Array(nextSize)
    next.set(out.subarray(0, outLen))
    out = next
  }

  const readBits = (n: number): number => {
    while (bitCount < n) {
      if (pos >= input.length) throw new Error("Unexpected end of DEFLATE stream")
      bitBuf |= input[pos++] << bitCount
      bitCount += 8
    }
    const val = bitBuf & ((1 << n) - 1)
    bitBuf >>>= n
    bitCount -= n
    return val
  }

  const decode = (table: HuffmanTable): number => {
    let code = 0
    let first = 0
    let index = 0
    for (let len = 1; len <= table.maxLen; len++) {
      if (bitCount === 0) {
        if (pos >= input.length) throw new Error("Unexpected end of DEFLATE stream")
        bitBuf = input[pos++]
        bitCount = 8
      }
      code |= bitBuf & 1
      bitBuf >>>= 1
      bitCount--
      const count = table.counts[len]
      if (code - count < first) return table.symbols[index + (code - first)]
      index += count
      first = (first + count) << 1
      code <<= 1
    }
    throw new Error("Invalid Huffman code in DEFLATE stream")
  }

  let bfinal = 0
  do {
    bfinal = readBits(1)
    const btype = readBits(2)

    if (btype === 0) {
      bitBuf = 0
      bitCount = 0
      if (pos + 4 > input.length) throw new Error("Truncated stored DEFLATE block")
      const len = input[pos] | (input[pos + 1] << 8)
      const nlen = input[pos + 2] | (input[pos + 3] << 8)
      pos += 4
      if ((len ^ nlen) !== 0xffff) throw new Error("Invalid stored DEFLATE block length")
      if (pos + len > input.length) throw new Error("Truncated stored DEFLATE data")
      ensureOut(len)
      out.set(input.subarray(pos, pos + len), outLen)
      pos += len
      outLen += len
      continue
    }

    let litLenTable: HuffmanTable
    let distTable: HuffmanTable
    if (btype === 1) {
      litLenTable = fixedLitLen
      distTable = fixedDist
    } else if (btype === 2) {
      const hlit = readBits(5) + 257
      const hdist = readBits(5) + 1
      const hclen = readBits(4) + 4
      const codeLens = new Int32Array(19)
      for (let i = 0; i < hclen; i++) codeLens[codeLenOrder[i]] = readBits(3)
      const codeLenTable = buildHuffman(codeLens, 19)

      const total = hlit + hdist
      const lens = new Int32Array(total)
      let i = 0
      while (i < total) {
        const sym = decode(codeLenTable)
        if (sym < 16) {
          lens[i++] = sym
        } else {
          let repeat = 0
          let value = 0
          if (sym === 16) {
            if (i === 0) throw new Error("Invalid DEFLATE repeat code")
            value = lens[i - 1]
            repeat = 3 + readBits(2)
          } else if (sym === 17) {
            repeat = 3 + readBits(3)
          } else {
            repeat = 11 + readBits(7)
          }
          if (i + repeat > total) throw new Error("DEFLATE code length overflow")
          for (let r = 0; r < repeat; r++) lens[i++] = value
        }
      }
      litLenTable = buildHuffman(lens, hlit)
      distTable = buildHuffman(lens.subarray(hlit), hdist)
    } else {
      throw new Error(`Invalid DEFLATE block type: ${btype}`)
    }

    for (;;) {
      const sym = decode(litLenTable)
      if (sym < 256) {
        ensureOut(1)
        out[outLen++] = sym
      } else if (sym === 256) {
        break
      } else {
        const lenIdx = sym - 257
        if (lenIdx < 0 || lenIdx >= lengthBase.length) throw new Error("Invalid DEFLATE length symbol")
        const len = lengthBase[lenIdx] + (lengthExtra[lenIdx] ? readBits(lengthExtra[lenIdx]) : 0)
        const distSym = decode(distTable)
        if (distSym >= distBase.length) throw new Error("Invalid DEFLATE distance symbol")
        const dist = distBase[distSym] + (distExtra[distSym] ? readBits(distExtra[distSym]) : 0)
        if (dist > outLen) throw new Error("Invalid DEFLATE back-reference distance")
        ensureOut(len)
        for (let i = 0; i < len; i++) {
          out[outLen] = out[outLen - dist]
          outLen++
        }
      }
    }
  } while (bfinal === 0)

  return out.subarray(0, outLen)
}

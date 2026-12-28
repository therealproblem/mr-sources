// Ported from the Keiyoushi "MangaFire" extension's VrfSigner.kt (Apache License 2.0).
// Commit: a8f1fea0d8e43c73ad87c4cd2bb986a464fd162c (versionCode 45).
// Reads daily-rotating HMAC/AES-GCM keys from the site's polyfill module in a hidden web view,
// signs `/api/v2/*` requests with the server's 10-minute epoch bucket, retries once on
// `key_retired`, and decrypts `x-enc: 1` responses (12-byte IV + AES-GCM + raw DEFLATE).

import { base64Decode, base64Encode, hexDecode, queryString, utf8Decode, utf8Encode } from "../../../sdk"
import { aesGcmDecrypt, hmacSha256, inflateRaw } from "./crypto"

interface SiteKeys {
  prefix: string
  sign: Uint8Array
  data: Uint8Array
}

interface RawKeys {
  prefix: string
  sign: string
  data: string
}

const polyfillRegex = /https:[^"]+\/polyfill-[^"]+\.js/
const tenMinutesMs = 10 * 60 * 1000
const ivSize = 12
const keyRetiredMarker = "\"key_retired\""

// Shared by the sources of every language.
let siteKeys: SiteKeys | null = null
let pendingKeys: Promise<SiteKeys> | null = null
// The site rejects requests signed with a time more than one 10-minute period off its own.
let serverTimeOffsetMs = 0

function syncServerTime(headers: Record<string, string>): void {
  const dateHeader = headers["date"]
  if (!dateHeader) return
  const serverMs = Date.parse(dateHeader)
  if (!Number.isNaN(serverMs)) {
    serverTimeOffsetMs = serverMs - Date.now()
  }
}

function keysPage(scriptUrl: string): string {
  const safeUrl = JSON.stringify(scriptUrl)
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
  </script></body></html>`
}

async function readKeys(baseUrl: string, retiredKeys?: SiteKeys): Promise<SiteKeys> {
  if (siteKeys && siteKeys !== retiredKeys) return siteKeys
  if (!pendingKeys) {
    pendingKeys = (async () => {
      const home = await Honya.request({
        url: `${baseUrl}/`,
        headers: {
          "Sec-Fetch-Dest": "document",
          "Sec-Fetch-Mode": "navigate",
          "Sec-Fetch-Site": "none",
        },
      })
      if (home.status < 200 || home.status > 299) {
        throw new Error(`HTTP ${home.status} for ${home.url}`)
      }
      syncServerTime(home.headers)
      const match = polyfillRegex.exec(home.body)
      if (!match) throw new Error("Could not find MangaFire's signing script.")
      const result = await Honya.runInWebView(`${baseUrl}/`, keysPage(match[0]), { timeoutMs: 20_000 })
      if (!result) throw new Error("Timed out reading MangaFire's signing keys.")
      const parsed = JSON.parse(result) as RawKeys
      const keys: SiteKeys = {
        prefix: parsed.prefix,
        sign: hexDecode(parsed.sign),
        data: hexDecode(parsed.data),
      }
      siteKeys = keys
      return keys
    })().finally(() => {
      pendingKeys = null
    })
  }
  return pendingKeys
}

function signUrl(baseUrl: string, path: string, params: [string, string][], keys: SiteKeys): string {
  const query = queryString(params)
  const target = query ? `${path}?${query}` : path
  const period = Math.floor((Date.now() + serverTimeOffsetMs) / tenMinutesMs).toString(36)
  const mac = hmacSha256(keys.sign, utf8Encode(`${period}\n${target}`))
  const sig = base64Encode(mac, { urlSafe: true, padding: false }).slice(0, 16)
  const vrf = `${keys.prefix}.${period}.${sig}`
  return `${baseUrl}${target}${query ? "&" : "?"}vrf=${encodeURIComponent(vrf)}`
}

/** Sends a signed `/api/v2` GET request, refreshing retired keys once and decrypting `x-enc: 1`. */
export async function api<T>(baseUrl: string, path: string, params: [string, string][] = []): Promise<T> {
  let keys = siteKeys ?? await readKeys(baseUrl)
  let response = await Honya.request({
    url: signUrl(baseUrl, path, params, keys),
    headers: { Accept: "application/json" },
    responseType: "base64",
  })
  syncServerTime(response.headers)

  if (response.status === 403) {
    const errorText = utf8Decode(base64Decode(response.body))
    if (errorText.includes(keyRetiredMarker)) {
      keys = await readKeys(baseUrl, keys)
      response = await Honya.request({
        url: signUrl(baseUrl, path, params, keys),
        headers: { Accept: "application/json" },
        responseType: "base64",
      })
      syncServerTime(response.headers)
    }
  }

  const raw = base64Decode(response.body)
  if (response.status === 403) {
    const text = utf8Decode(raw)
    if (text.includes("captcha_required")) {
      throw new Error("MangaFire is asking for a captcha. Open MangaFire in the web view, solve it, then try again.")
    }
  }
  if (response.status < 200 || response.status > 299) {
    throw new Error(`HTTP ${response.status} for ${response.url}`)
  }

  if (response.headers["x-enc"] === "1") {
    const iv = raw.subarray(0, ivSize)
    const decrypted = aesGcmDecrypt(raw.subarray(ivSize), keys.data, iv)
    const jsonBytes = inflateRaw(decrypted)
    return JSON.parse(utf8Decode(jsonBytes)) as T
  }
  return JSON.parse(utf8Decode(raw)) as T
}

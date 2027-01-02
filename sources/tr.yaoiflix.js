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

  // src/tr/yaoiflix/index.ts
  var index_exports = {};
  __export(index_exports, {
    default: () => index_default
  });

  // sdk/helpers.ts
  async function send(request) {
    const response = await Honya.request(request);
    if (response.status < 200 || response.status > 299) {
      throw new Error(`HTTP ${response.status} for ${response.url}`);
    }
    return response;
  }
  async function fetchHTML(request) {
    const response = await send(request);
    return Honya.parseHTML(response.body, response.url);
  }
  function queryString(params) {
    return params.map(([name, value]) => `${encodeURIComponent(name)}=${encodeURIComponent(String(value))}`).join("&");
  }
  function absoluteUrl(path, base) {
    if (/^[a-z][a-z\d+.-]*:/i.test(path)) return path;
    const origin = /^[a-z][a-z\d+.-]*:\/\/[^/?#]*/i.exec(base)?.[0] ?? "";
    if (path.startsWith("//")) return (/^[a-z][a-z\d+.-]*:/i.exec(base)?.[0] ?? "https:") + path;
    if (path.startsWith("/")) return origin + path;
    const directory = base.replace(/[?#].*$/, "").replace(/[^/]*$/, "");
    return directory + path;
  }
  function queryParams(url) {
    const query = /\?([^#]*)/.exec(url)?.[1] ?? "";
    return query.split("&").filter(Boolean).map((pair) => {
      const [name, value = ""] = pair.split("=");
      const decode = (text) => {
        try {
          return decodeURIComponent(text.replace(/\+/g, " "));
        } catch {
          return text;
        }
      };
      return [decode(name), decode(value)];
    });
  }
  function queryParam(url, name) {
    return queryParams(url).find(([key]) => key === name)?.[1];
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
  function parseDate(text) {
    if (!text) return void 0;
    const time = Date.parse(text);
    return Number.isNaN(time) ? void 0 : time;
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

  // sdk/nextjs.ts
  function extractNextJs(document, predicate) {
    const chunks = /* @__PURE__ */ new Map();
    const models = /* @__PURE__ */ new Map();
    let stream = "";
    let bytes = [];
    const flush = () => {
      if (bytes.length) stream += utf8Decode(new Uint8Array(bytes));
      bytes = [];
    };
    for (const script of document.select("script:not([src])")) {
      const data = script.data();
      if (!data.includes("self.__next_f.push")) continue;
      const raw = /self\.__next_f\.push\(\s*(\[[\s\S]*\])\s*\)\s*;?\s*$/.exec(data)?.[1];
      try {
        const push = JSON.parse(raw ?? "null");
        if (typeof push?.[1] !== "string") continue;
        if (push[0] === 1) {
          flush();
          stream += push[1];
        } else if (push[0] === 3) for (const byte of base64Decode(push[1])) bytes.push(byte);
      } catch {
      }
    }
    flush();
    const payloads = rscPayloads(stream, chunks, models);
    if (payloads.length === 0) {
      try {
        const root = JSON.parse(document.selectFirst("script#__NEXT_DATA__")?.data() ?? "null");
        if (root) payloads.push(...[root.props?.pageProps, root].filter((v) => v != null));
      } catch {
      }
    }
    for (const payload of payloads) {
      const found = find(resolve(payload, chunks, models, /* @__PURE__ */ new Set()), predicate);
      if (found !== void 0) return found;
    }
    return void 0;
  }
  function find(value, predicate) {
    if (value === null || typeof value !== "object") return void 0;
    if (predicate(value)) return value;
    for (const child of Array.isArray(value) ? value : Object.values(value)) {
      const found = find(child, predicate);
      if (found !== void 0) return found;
    }
    return void 0;
  }
  function rscPayloads(body, chunks, models) {
    const results = [];
    let position = 0;
    while (position < body.length) {
      const colon = body.indexOf(":", position);
      if (colon < 0) break;
      const id = body.slice(position, colon);
      if (!id || !/^[\da-f]+$/i.test(id)) {
        position++;
        continue;
      }
      position = colon + 1;
      if (position >= body.length) break;
      if (body[position] === "T") {
        const comma = body.indexOf(",", position);
        if (comma < 0) break;
        const byteLength = parseInt(body.slice(position + 1, comma), 16);
        if (Number.isNaN(byteLength)) break;
        let bytes = 0;
        const start = position = comma + 1;
        while (position < body.length && bytes < byteLength) {
          const code = body.charCodeAt(position);
          if (code < 128) bytes += 1;
          else if (code < 2048) bytes += 2;
          else if (code >= 55296 && code <= 56319) {
            bytes += 4;
            position++;
          } else bytes += 3;
          position++;
        }
        const text = body.slice(start, position);
        chunks.set(id, text);
        try {
          results.push(JSON.parse(text));
        } catch {
        }
      } else {
        const [value, end] = jsonAt(body, position);
        if (value !== void 0) {
          results.push(value);
          models.set(id, value);
        }
        position = end;
      }
    }
    return results;
  }
  function jsonAt(body, start) {
    let depth = 0, inString = false, escaped = false;
    const parse = (end) => {
      try {
        return JSON.parse(body.slice(start, end));
      } catch {
        return void 0;
      }
    };
    for (let i = start; i < body.length; ) {
      const char = body[i++];
      if (escaped) {
        escaped = false;
        continue;
      }
      if (char === "\\" && inString) {
        escaped = true;
        continue;
      }
      if (char === '"') {
        inString = !inString;
        continue;
      }
      if (inString) continue;
      if (char === "{" || char === "[") depth++;
      else if ((char === "}" || char === "]") && --depth === 0) return [parse(i), i];
      if (depth === 0 && /\s/.test(char)) return [parse(i - 1), i];
    }
    return [void 0, body.length];
  }
  function resolve(value, chunks, models, resolving) {
    if (Array.isArray(value)) return value.map((v) => resolve(v, chunks, models, resolving));
    if (value !== null && typeof value === "object") {
      return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, resolve(v, chunks, models, resolving)]));
    }
    if (typeof value !== "string" || !value.startsWith("$") || value.length < 2) return value;
    if (value === "$undefined") return null;
    if (["$Infinity", "$-Infinity", "$NaN", "$-0"].includes(value)) return value.slice(1);
    const marker = value[1];
    if (marker === "$") return value.slice(1);
    if (marker === "D" || marker === "n") return value.slice(2);
    if (marker === "Q") return resolveMap(value.slice(2), chunks, models, resolving) ?? value;
    if (marker === "W") return resolveSet(value.slice(2), chunks, models, resolving) ?? value;
    if (marker === "L" || marker === "@") return resolveModel(value.slice(2), chunks, models, resolving) ?? value;
    return resolveModel(value.slice(1), chunks, models, resolving) ?? value;
  }
  function resolveModel(reference, chunks, models, resolving) {
    const [id, ...path] = reference.split(":");
    if (path.length === 0 && chunks.has(id)) return chunks.get(id);
    if (resolving.has(id) || !models.has(id)) return void 0;
    const guard = new Set(resolving).add(id);
    let value = models.get(id);
    for (const segment of path) {
      if (typeof value === "string" && value.startsWith("$")) value = resolve(value, chunks, models, guard);
      value = walk(value, segment);
      if (value === void 0) return void 0;
    }
    return resolve(value, chunks, models, guard);
  }
  function walk(value, segment) {
    if (Array.isArray(value)) {
      if (value.length >= 4 && value[0] === "$") {
        const named = { type: 1, key: 2, props: 3 }[segment];
        if (named !== void 0) return value[named];
      }
      const index = Number(segment);
      return Number.isInteger(index) ? value[index] : void 0;
    }
    if (value !== null && typeof value === "object") return value[segment];
    return void 0;
  }
  function resolveMap(id, chunks, models, resolving) {
    const entries = models.get(id);
    if (resolving.has(id) || !Array.isArray(entries)) return void 0;
    const resolved = resolve(entries, chunks, models, new Set(resolving).add(id));
    return Object.fromEntries(resolved.filter((pair) => Array.isArray(pair) && pair.length === 2).map(([key, value]) => [typeof key === "string" ? key : JSON.stringify(key), value]));
  }
  function resolveSet(id, chunks, models, resolving) {
    const values = models.get(id);
    if (resolving.has(id) || !Array.isArray(values)) return void 0;
    return resolve(values, chunks, models, new Set(resolving).add(id));
  }

  // src/tr/yaoiflix/index.ts
  var baseUrl = "https://yaoiflix.nl";
  var sorts = [
    ["En popüler", "populer"],
    ["En çok görüntülenen", "goruntulenme"],
    ["En yüksek puanlı", "puan"],
    ["En yeni eklenen", "yeni"],
    ["Son güncellenen", "guncel"],
    ["En çok takip edilen", "takip"],
    ["Alfabetik (A-Z)", "a-z"],
    ["Alfabetik (Z-A)", "z-a"]
  ];
  function mangaPath(manga) {
    if (!/^\d+$/.test(manga.url)) return manga.url;
    try {
      return JSON.parse(manga.sourceData ?? "{}").path ?? manga.url;
    } catch {
      return manga.url;
    }
  }
  async function mangaList(url, page) {
    const document = await fetchHTML(url);
    const mangas = document.select("main a[href^=/manga/]:has(h3)").map((card) => ({
      url: card.attr("href"),
      title: card.selectFirst("h3").text(),
      thumbnailUrl: card.selectFirst("img") ? coverUrl(card.selectFirst("img")) : void 0
    }));
    return { mangas, hasNextPage: document.selectFirst(`a[href*=page=${page + 1}]`) != null };
  }
  var browse = (sort, page) => mangaList(`${baseUrl}/manga?${queryString([["sirala", sort], ["page", page]])}`, page);
  function coverUrl(img) {
    const src = img.absUrl("src");
    const original = queryParam(src, "url");
    return original ? absoluteUrl(original, src) : src;
  }
  function status(badges) {
    const text = badges?.toLowerCase() ?? "";
    if (text.includes("devam ediyor")) return "ongoing";
    if (text.includes("tamamlandı")) return "completed";
    if (text.includes("ara verdi")) return "onHiatus";
    if (text.includes("ptal edildi")) return "cancelled";
    return "unknown";
  }
  function details(document) {
    const series = JSON.parse(document.select("script[type=application/ld+json]").find((s) => s.data().includes('"ComicSeries"')).data());
    const info = {};
    for (const row of document.select("main dl > div")) {
      const value = row.selectFirst("dd")?.text();
      if (value && value !== "—") info[row.selectFirst("dt")?.text() ?? ""] = value;
    }
    const heading = document.selectFirst("main h1");
    return {
      title: heading.text(),
      thumbnailUrl: series.image ?? void 0,
      description: series.description ?? void 0,
      genres: series.genre ?? [],
      author: info["Yazar"],
      artist: info["Çizer"],
      status: status(heading.previousElementSibling()?.text())
    };
  }
  var source = {
    info: {
      id: "9083257818102461515",
      name: "Yaoi Flix",
      lang: "tr",
      version: "2.0.0",
      baseUrl,
      supportsLatest: true,
      nsfw: true,
      icon: "https://cdn.jsdelivr.net/gh/keiyoushi/extensions-source@main/src/tr/yaoiflix/res/mipmap-xhdpi/ic_launcher.png",
      rateLimits: [{ host: "yaoiflix.nl", permits: 3, periodMs: 1e3 }]
    },
    getPopularManga: (page) => browse("populer", page),
    getLatestUpdates: (page) => browse("guncel", page),
    searchManga(page, query, filters) {
      if (!query.trim()) {
        const sort = filters.find((f) => f.id === "sort");
        return browse(sort?.type === "select" ? sort.options[sort.selected]?.value ?? "populer" : "populer", page);
      }
      return mangaList(`${baseUrl}/arama?${queryString([["q", query.trim()], ["page", page]])}`, page);
    },
    getMangaUrl: (manga) => baseUrl + mangaPath(manga),
    async getMangaDetails(manga) {
      return details(await fetchHTML(baseUrl + mangaPath(manga)));
    },
    async getChapterList(manga) {
      const document = await fetchHTML(baseUrl + mangaPath(manga));
      const list = extractNextJs(document, (v) => !Array.isArray(v) && typeof v.mangaSlug === "string" && Array.isArray(v.chapters));
      if (!list) throw new Error("No chapter list found on the page.");
      return list.chapters.slice().reverse().map((c) => ({
        url: `/manga/${list.mangaSlug}/${c.slug}`,
        name: `Bölüm ${c.number}${c.title?.trim() ? `: ${c.title}` : ""}`,
        chapterNumber: c.number,
        dateUpload: parseDate(c.publishedAt)
      }));
    },
    async getPageList(chapter) {
      const document = await fetchHTML(baseUrl + chapter.url);
      const pages = extractNextJs(document, (v) => !Array.isArray(v) && typeof v.slug === "string" && Array.isArray(v.images));
      if (!pages) throw new Error("No pages found; refresh the chapter list.");
      return pages.images.slice().sort((a, b) => a.position - b.position).map((image) => ({ url: image.url }));
    },
    getFilterList: () => [
      { type: "select", id: "sort", name: "Sırala", options: sorts.map(([label, value]) => ({ label, value })), selected: 0, listings: { popular: "populer", latest: "guncel" } }
    ]
  };
  var index_default = source;
  return __toCommonJS(index_exports);
})();
globalThis.source = __extension.default;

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

  // src/id/kumapoi/index.ts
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
  async function fetchText(request) {
    return (await send(request)).body;
  }
  async function fetchJSON(request) {
    return JSON.parse(await fetchText(request));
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

  // themes/webkomik.ts
  var statuses = { Ongoing: "ongoing", Completed: "completed", Hiatus: "onHiatus" };
  var select = (id, name, options) => ({ type: "select", id, name, options: [{ label: "Semua", value: "" }, ...options.map((o) => ({ label: o, value: o }))], selected: 0 });
  function webkomik(info, options = {}) {
    const { baseUrl } = info;
    const toManga = (m) => ({ url: `/manga/${m.slug}${options.trailingSlash ? "/" : ""}`, title: m.title, thumbnailUrl: absoluteUrl(m.cover_image, baseUrl) });
    const slugOf = (url) => url.replace(/\/+$/, "").split("/").pop();
    const series = (slug) => fetchJSON(`${baseUrl}/api/series/${encodeURIComponent(slug)}`);
    const bootstrap = () => fetchJSON(`${baseUrl}/api/bootstrap`);
    return {
      info: { ...info, supportsLatest: true },
      async getPopularManga() {
        return { mangas: (await bootstrap()).popularSidebar.all.map(toManga), hasNextPage: false };
      },
      getLatestUpdates(page) {
        return this.searchManga(page, "", []);
      },
      async searchManga(page, query, filters) {
        const params = [["page", String(page)], ["limit", "24"]];
        if (query.trim()) params.push(["q", query.trim()]);
        for (const f of filters) if (f.type === "select" && f.options[f.selected]?.value) params.push([f.id, f.options[f.selected].value]);
        const result = await fetchJSON(`${baseUrl}/api/latest?${queryString(params)}`);
        return { mangas: result.items.map(toManga), hasNextPage: page < result.totalPages };
      },
      async getMangaDetails(manga) {
        const s = (await series(slugOf(manga.url))).series;
        const alt = (s.alt_title ?? "").split(options.altTitleSeparator ?? ",").map((t) => t.trim()).filter(Boolean);
        const real = (name) => name && name !== "-" && name !== "N/A" ? name : void 0;
        return {
          title: s.title,
          thumbnailUrl: absoluteUrl(s.cover_image, baseUrl),
          author: real(s.author),
          artist: real(s.artist),
          genres: [...new Set([s.type ?? "", ...(s.genres ?? "").split(",")].map((g) => g.trim()).filter(Boolean))],
          status: statuses[s.status ?? ""] ?? "unknown",
          description: [s.synopsis ?? "", alt.length ? `Judul Alternatif:
${alt.map((t) => `- ${t}`).join("\n")}` : ""].filter(Boolean).join("\n\n")
        };
      },
      async getChapterList(manga) {
        const slug = slugOf(manga.url);
        return (await series(slug)).chapters.map((c) => {
          const number = /\d+(\.\d+)?/.exec(c.chapter_number);
          return { url: `/read/${slug}/chapter-${c.chapter_number}`, name: c.title, chapterNumber: number ? Number(number[0]) : void 0, dateUpload: parseDate(c.published_at) };
        });
      },
      async getPageList(chapter) {
        const [, , slug, number] = chapter.url.split("/");
        if (!number?.startsWith("chapter-")) throw new Error("Refresh the chapter list.");
        const result = await fetchJSON({
          url: `${baseUrl}/api/read/${slug}/${encodeURIComponent(number.slice("chapter-".length))}`,
          headers: { Referer: baseUrl + chapter.url }
        });
        return result.chapter.images.map((url) => ({ url }));
      },
      async fetchFilterData() {
        return (await bootstrap()).genres.map((g) => g.name);
      },
      getFilterList(data) {
        return [
          ...Array.isArray(data) ? [select("genre", "Genre", data)] : [],
          select("type", "Tipe", ["Manhwa", "Manga", "Manhua", "Doujinshi"]),
          select("status", "Status", ["Ongoing", "Completed", "Hiatus"])
        ];
      }
    };
  }

  // src/id/kumapoi/index.ts
  var index_default = webkomik({
    id: "5075847076783200426",
    name: "KumaPoi",
    lang: "id",
    version: "2.0.0",
    baseUrl: "https://kumapoi.cc",
    nsfw: true,
    icon: "https://cdn.jsdelivr.net/gh/keiyoushi/extensions-source@main/src/id/kumapoi/res/mipmap-xhdpi/ic_launcher.png",
    rateLimits: [{ host: "kumapoi.cc", permits: 4, periodMs: 1e3 }]
  }, { trailingSlash: true, altTitleSeparator: /[/,]/ });
  return __toCommonJS(index_exports);
})();
globalThis.source = __extension.default;

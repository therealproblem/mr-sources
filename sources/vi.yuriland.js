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

  // src/vi/yuriland/index.ts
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
  async function fetchHTML(request) {
    const response = await send(request);
    return Honya.parseHTML(response.body, response.url);
  }
  function relativeUrl(url) {
    const match = /^[a-z][a-z\d+.-]*:\/\/[^/?#]*(.*)$/i.exec(url);
    const path = match ? match[1] || "/" : url;
    try {
      return decodeURI(path);
    } catch {
      return path;
    }
  }
  function queryString(params) {
    return params.map(([name, value]) => `${encodeURIComponent(name)}=${encodeURIComponent(String(value))}`).join("&");
  }
  function pathSegments(url) {
    return relativeUrl(url).replace(/[?#].*$/, "").split("/").filter(Boolean).map((segment) => {
      try {
        return decodeURIComponent(segment);
      } catch {
        return segment;
      }
    });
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
  var arabicDuals = [
    ["ثانيتين", "2 ثوان"],
    ["دقيقتين", "2 دقائق"],
    ["ساعتين", "2 ساعات"],
    ["يومين", "2 أيام"],
    ["أسبوعين", "2 أسابيع"],
    ["شهرين", "2 أشهر"],
    ["سنتين", "2 سنوات"]
  ];
  function parseRelativeOrAbsolute(text, parse, now = Date.now()) {
    if (!text) return void 0;
    const lower = arabicDuals.reduce((t, [dual, plural]) => t.replace(dual, plural), text.toLowerCase());
    const startOfDay = new Date(now);
    startOfDay.setUTCHours(0, 0, 0, 0);
    if (["today", "hoje", "hoy"].some((w) => lower.startsWith(w))) return startOfDay.getTime();
    if (["yesterday", "ontem", "ayer", "يوم واحد"].some((w) => lower.startsWith(w))) return startOfDay.getTime() - 864e5;
    const amount = Number(/\d+/.exec(lower)?.[0]);
    if (Number.isFinite(amount)) {
      const unit = relativeWords.find(([pattern]) => pattern.test(lower));
      if (unit) return now - amount * unit[1];
    }
    return parse(text);
  }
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

  // src/vi/yuriland/index.ts
  var baseUrl = "https://yuriland.com";
  var mangaUrl = (manga) => `${baseUrl}/manga/${manga.url}`;
  async function parseList(path, page, params) {
    const document = await fetchHTML(`${baseUrl}/${path}${page > 1 ? `/${page}` : ""}?${queryString(params)}`);
    const mangas = document.select("article.book").flatMap((item) => {
      const link = item.selectFirst("h3 a");
      const url = link ? pathSegments(link.absUrl("href"))[1] : void 0;
      const title = link?.text();
      return url && title ? [{ url, title, thumbnailUrl: item.selectFirst("a.cover img")?.absUrl("src") || void 0 }] : [];
    });
    return { mangas, hasNextPage: document.selectFirst("ul.pagination a[rel=next]") != null };
  }
  function metaValue(document, label) {
    const value = document.select("dl.meta-rows > div").find((row) => row.selectFirst("dt")?.text() === label)?.selectFirst("dd")?.text();
    return value && value.toLowerCase() !== "đang cập nhật" ? value : void 0;
  }
  function parseStatus(text) {
    if (text.includes("hoàn thành")) return "completed";
    if (text.includes("tiến hành")) return "ongoing";
    if (text.includes("tạm ngưng") || text.includes("tạm dừng")) return "onHiatus";
    if (text.includes("hủy")) return "cancelled";
    return "unknown";
  }
  var imageUrls = (node) => node.select("img").map((img) => ({ url: img.absUrl("src") })).filter((page) => page.url);
  var source = {
    info: {
      id: "4068579916267769630",
      name: "YuriLand",
      lang: "vi",
      version: "1.0.0",
      baseUrl,
      supportsLatest: true,
      nsfw: true,
      icon: "https://cdn.jsdelivr.net/gh/keiyoushi/extensions-source@main/src/vi/yuriland/res/mipmap-xhdpi/ic_launcher.png",
      rateLimits: [{ host: "yuriland.com", permits: 3, periodMs: 1e3 }]
    },
    getPopularManga(page) {
      return parseList("filter", page, [["sort", "views"]]);
    },
    getLatestUpdates(page) {
      return parseList("latest-updated", page, [["sort", ""], ["status", ""]]);
    },
    searchManga(page, query, filters) {
      if (query.trim()) return parseList("search", page, [["keyword", query.trim()]]);
      const params = [];
      for (const filter of filters) {
        if (filter.type === "select") {
          const value = filter.options[filter.selected]?.value;
          if (value) params.push([filter.id, value]);
        } else if (filter.type === "tristates") {
          if (filter.included.length) params.push(["genres", filter.included.join(",")]);
          if (filter.excluded.length) params.push(["notGenres", filter.excluded.join(",")]);
        }
      }
      return parseList("filter", page, params);
    },
    async getMangaDetails(manga) {
      const document = await fetchHTML(mangaUrl(manga));
      const authors = metaValue(document, "Tác giả")?.split(",").map((name) => name.trim()).filter(Boolean);
      const alternative = document.selectFirst("p.alt-names")?.text().replace(/^.*?Tên khác:/, "").trim();
      const body = document.selectFirst("div.desc > div.desc-body");
      const paragraphs = body?.select("p").map((p) => p.text()).filter(Boolean) ?? [];
      const synopsis = paragraphs.length ? paragraphs.join("\n\n") : body?.text();
      return {
        title: document.selectFirst("article.detail h1")?.text() || manga.title,
        thumbnailUrl: document.selectFirst("article.detail div.cover img")?.absUrl("src") || void 0,
        author: authors?.length ? [...new Set(authors)].join(", ") : void 0,
        status: parseStatus(document.selectFirst("article.detail .stats > span")?.text().toLowerCase() ?? ""),
        genres: document.select("div.genre-tags a").map((a) => a.text()).filter(Boolean),
        description: [synopsis, alternative ? `**Alternative Names:**
- ${alternative}` : ""].filter(Boolean).join("\n\n") || void 0
      };
    },
    async getChapterList(manga) {
      const document = await fetchHTML(mangaUrl(manga));
      const scanlator = metaValue(document, "Nhóm dịch");
      return document.select("ul#chapter-list a.listrow").flatMap((link) => {
        const url = pathSegments(link.absUrl("href")).pop();
        const name = link.selectFirst("span.ch-name")?.text();
        if (!url || !name) return [];
        const time = link.selectFirst("time");
        return [{
          url,
          name,
          scanlator,
          dateUpload: parseDate(time?.attr("datetime")) ?? parseRelativeOrAbsolute(time?.text(), () => void 0),
          sourceData: manga.url
        }];
      });
    },
    async getPageList(chapter) {
      if (!chapter.sourceData) throw new Error("Refresh the chapter list.");
      const chapterUrl = `${baseUrl}/manga/${chapter.sourceData}/${chapter.url}`;
      const container = (await fetchHTML(chapterUrl)).selectFirst("div[data-chapter-images]");
      if (!container) return [];
      if (container.hasAttr("data-loaded")) return imageUrls(container);
      const { html } = await fetchJSON({
        url: `${baseUrl}/ajax/image/list/chap/${container.attr("data-chapter-images")}`,
        headers: { "X-Requested-With": "XMLHttpRequest", Accept: "application/json", Referer: chapterUrl }
      });
      return html ? imageUrls(Honya.parseHTML(html, baseUrl)) : [];
    },
    async fetchFilterData() {
      const document = await fetchHTML(`${baseUrl}/filter`);
      const legend = document.selectFirst("p.filter-legend");
      return {
        selects: document.select("form.filter-panel select[name]").map((select) => ({
          param: select.attr("name"),
          label: select.parent()?.ownText() || select.attr("name"),
          options: select.select("option").map((option) => ({ label: option.text(), value: option.attr("value") }))
        })),
        genreLabel: legend?.ownText() || "Thể loại",
        genreHint: legend?.selectFirst("span.sub")?.text() ?? "",
        genres: document.select("form.filter-panel label.genre-check").flatMap((label) => {
          const value = label.selectFirst("input")?.attr("value");
          const name = label.selectFirst("span")?.text();
          return value && name ? [{ label: name, value }] : [];
        })
      };
    },
    getFilterList(data) {
      if (!data) return [];
      const { selects, genreLabel, genreHint, genres } = data;
      const filters = selects.filter((select) => select.options.length).map(({ param, label, options }) => ({
        type: "select",
        id: param,
        name: label,
        options,
        selected: 0,
        ...param === "sort" ? { listings: { popular: "views", latest: "" } } : {}
      }));
      if (genres.length) {
        filters.push(
          { type: "header", id: "genres-hint", name: `${genreLabel} ${genreHint}`.trim() },
          { type: "tristates", id: "genres", name: genreLabel, options: genres, included: [], excluded: [] }
        );
      }
      return filters;
    },
    getMangaUrl: mangaUrl
  };
  var index_default = source;
  return __toCommonJS(index_exports);
})();
globalThis.source = __extension.default;

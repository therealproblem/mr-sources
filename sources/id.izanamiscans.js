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

  // src/id/izanamiscans/index.ts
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
  async function fetchPage(request) {
    const response = await send(request);
    return { document: Honya.parseHTML(response.body, response.url), url: response.url };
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

  // src/id/izanamiscans/index.ts
  var baseUrl = "https://asmori.my.id";
  var statuses = {
    Ongoing: "ongoing",
    Completed: "completed",
    Hiatus: "onHiatus",
    Cancelled: "cancelled"
  };
  var options = (pairs) => pairs.map(([label, value]) => ({ label, value }));
  var sortOptions = [
    ["Latest Update", "latest_update"],
    ["Populer", "popular"],
    ["New Series", "new_series"],
    ["Rating", "rating"],
    ["A-Z", "az"]
  ];
  function savedUrl(url) {
    const slug = pathSegments(url)[1];
    return slug ? `/manga/${slug}/` : void 0;
  }
  function mangaPageUrl(manga) {
    return `${baseUrl}${manga.url.replace("/manga/", "/komik/")}`;
  }
  function chapterPageUrl(chapter) {
    return `${baseUrl}/baca${chapter.url}`;
  }
  function fact(document, label) {
    const text = document.selectFirst(`.series-info-modal span:containsOwn(${label}) + strong`)?.text().trim();
    return text || void 0;
  }
  function filterList(genres) {
    const list = [
      {
        type: "select",
        id: "browse_sort",
        name: "Urutkan",
        options: options(sortOptions),
        selected: 0,
        listings: { popular: "popular", latest: "latest_update" }
      },
      {
        type: "select",
        id: "browse_status",
        name: "Status",
        options: options([["All Status", ""], ["Ongoing", "ongoing"], ["Completed", "completed"], ["Hiatus", "hiatus"], ["Cancelled", "cancelled"]]),
        selected: 0
      },
      {
        type: "select",
        id: "browse_format",
        name: "Format",
        options: options([["All Format", ""], ["Manga", "manga"], ["Manhwa", "manhwa"], ["Manhua", "manhua"], ["Lainnya", "other"]]),
        selected: 0
      },
      {
        type: "select",
        id: "browse_type",
        name: "Type",
        options: options([["All Type", "all"], ["Mirror", "mirror"], ["Project", "project"]]),
        selected: 0
      }
    ];
    if (genres && genres.length > 0) {
      list.push({
        type: "checkboxes",
        id: "browse_genres[]",
        name: "Genres",
        options: genres.map((g) => ({ label: g.name, value: g.slug })),
        checked: []
      });
    }
    return list;
  }
  var source = {
    info: {
      // Kept from "Izanami Scans"
      id: "831567442922111170",
      name: "Asmori",
      lang: "id",
      version: "2.0.0",
      baseUrl,
      supportsLatest: true,
      nsfw: true,
      icon: "https://cdn.jsdelivr.net/gh/keiyoushi/extensions-source@main/src/id/izanamiscans/res/mipmap-xhdpi/ic_launcher.png",
      rateLimits: [{ host: "asmori.my.id", permits: 3, periodMs: 1e3 }]
    },
    getPopularManga(page) {
      return this.searchManga(page, "", [{ type: "select", id: "browse_sort", name: "Urutkan", options: options(sortOptions), selected: 1 }]);
    },
    getLatestUpdates(page) {
      return this.searchManga(page, "", [{ type: "select", id: "browse_sort", name: "Urutkan", options: options(sortOptions), selected: 0 }]);
    },
    async searchManga(page, query, filters) {
      const params = [
        ["browse_page", String(page)],
        ["browse_search", query.trim()]
      ];
      for (const filter of filters) {
        if (filter.type === "select") {
          const value = filter.options[filter.selected]?.value;
          if (value !== void 0) params.push([filter.id, value]);
        } else if (filter.type === "checkboxes" && filter.id === "browse_genres[]") {
          for (const slug of filter.checked) params.push(["browse_genres[]", slug]);
        }
      }
      const { document } = await fetchPage(`${baseUrl}/komik/?${queryString(params)}`);
      const mangas = document.select("article.series-card > a").flatMap((card) => {
        const url = savedUrl(card.absUrl("href"));
        const title = card.selectFirst(".card-title")?.text();
        if (!url || !title) return [];
        return [{ url, title, thumbnailUrl: card.selectFirst(".cover-wrap img")?.absUrl("src") || void 0 }];
      });
      return { mangas, hasNextPage: document.selectFirst("a.next.page-numbers") !== null };
    },
    async getMangaDetails(manga) {
      const { document } = await fetchPage(mangaPageUrl(manga));
      const type = document.selectFirst(".series-type-badge")?.text();
      const alt = document.selectFirst(".series-alternative-title")?.text().trim();
      const synopsis = document.selectFirst(".series-synopsis-full")?.text().trim();
      return {
        title: document.selectFirst("h1.series-detail-title")?.text() ?? manga.title,
        thumbnailUrl: document.selectFirst(".series-detail-poster img")?.absUrl("src") || void 0,
        author: fact(document, "Author"),
        status: statuses[fact(document, "Status") ?? ""] ?? "unknown",
        genres: [...type ? [type] : [], ...document.select(".series-modal-genres a").map((a) => a.text())],
        description: [synopsis, alt ? `**Alternative Names:**
- ${alt}` : ""].filter(Boolean).join("\n\n") || void 0
      };
    },
    async getChapterList(manga) {
      const { document } = await fetchPage(mangaPageUrl(manga));
      return document.select("a.series-chapter-row").flatMap((row) => {
        const slug = pathSegments(row.absUrl("href"))[1];
        const name = row.selectFirst(".series-chapter-name strong")?.ownText();
        if (!slug || !name) return [];
        const locked = row.selectFirst(".chapter-lock-icon") !== null;
        const date = Number(row.attr("data-date"));
        return [{
          url: `/${slug}/`,
          name: locked ? `🔒 ${name}` : name,
          dateUpload: Number.isFinite(date) && date > 0 ? date * 1e3 : void 0
        }];
      });
    },
    async getPageList(chapter) {
      const { document } = await fetchPage(chapterPageUrl(chapter));
      return document.select("#comic-reader-content img[data-reader-src]").map((img) => ({ url: img.absUrl("data-reader-src") }));
    },
    async fetchFilterData() {
      const { document } = await fetchPage(`${baseUrl}/komik/`);
      return document.select(".browse-genre-option input[name]").flatMap((input) => {
        const name = input.parent()?.text().trim();
        const slug = input.attr("value");
        return name && slug ? [{ name, slug }] : [];
      });
    },
    getFilterList(data) {
      return filterList(Array.isArray(data) ? data : void 0);
    },
    getMangaUrl: mangaPageUrl
  };
  var index_default = source;
  return __toCommonJS(index_exports);
})();
globalThis.source = __extension.default;

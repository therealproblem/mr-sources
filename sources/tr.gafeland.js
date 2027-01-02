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

  // src/tr/gafeland/index.ts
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

  // src/tr/gafeland/index.ts
  var baseUrl = "https://gafeland.com";
  var genres = [
    ["Tüm Türler", ""],
    ["Adaptasyon", "adaptasyon"],
    ["Aksiyon", "aksiyon"],
    ["Baba-kız serisi", "baba-kiz-serisi"],
    ["BilimKurgu", "bilimkurgu"],
    ["Büyü", "buyu"],
    ["Çocukluk aşkı", "cocukluk-aski"],
    ["Çok yakında", "yakinda"],
    ["Doğaüstü", "dogaustu"],
    ["Dövüş sanatları", "dovus-sanatlari"],
    ["Dram", "dram"],
    ["Drama", "drama"],
    ["Fantastik", "fantastik"],
    ["Fantezi", "fantezi"],
    ["Gerilim", "gerilim"],
    ["Gizem", "gizem"],
    ["Hayatta kalma", "hayatta-kalma"],
    ["Hayattan kesitler", "hayattan-kesitler"],
    ["İsekai", "isekai"],
    ["Komedi", "komedi"],
    ["Comedy", "comedy"],
    ["Macera", "macera"],
    ["Modern", "modern"],
    ["Murim", "murim"],
    ["Okul hayatı", "okul-hayati"],
    ["Oneshot", "oneshot"],
    ["Psikolojik", "psikolojik"],
    ["Reenkarnasyon", "reenkarnasyon"],
    ["Reverse Harem", "reverse-harem"],
    ["Romantik", "romantik"],
    ["Romantizm", "romantizm"],
    ["Sahte Evlilik", "sahte-evlilik"],
    ["School Life", "school-life"],
    ["Sci-fi", "sci-fi"],
    ["Shoujo", "shoujo"],
    ["Shouju", "shouju"],
    ["Sistem", "sistem"],
    ["Slice of Life", "slice-of-life"],
    ["Tarihî", "tarihi"],
    ["Ters Harem", "ters-harem"],
    ["Trajedi", "trajedi"],
    ["Webtoon", "webtoon"],
    ["Zamanda Yolculuk", "zamanda-yolculuk"],
    ["Zindan / Kule", "zindan"]
  ];
  var statuses = {
    "Devam Ediyor": "ongoing",
    "Yeni Başladı": "ongoing",
    "Güncel": "ongoing",
    "Tamamlandı": "completed",
    "Ara Verildi": "onHiatus",
    "Sezon Finali": "onHiatus",
    "Bırakıldı": "cancelled"
  };
  function cover(img) {
    if (!img) return void 0;
    const srcset = img.attr("data-srcset") || img.attr("srcset");
    if (srcset) return srcset.split(", ").pop().split(" ")[0];
    return img.attr("data-src") || img.absUrl("src");
  }
  function relativeDate(text) {
    const match = /(\d+)\s+(saniye|dakika|saat|gün|hafta|ay|yıl)/.exec(text ?? "");
    if (!match) return void 0;
    const n = Number(match[1]), date = /* @__PURE__ */ new Date();
    switch (match[2]) {
      case "saniye":
        date.setSeconds(date.getSeconds() - n);
        break;
      case "dakika":
        date.setMinutes(date.getMinutes() - n);
        break;
      case "saat":
        date.setHours(date.getHours() - n);
        break;
      case "gün":
        date.setDate(date.getDate() - n);
        break;
      case "hafta":
        date.setDate(date.getDate() - 7 * n);
        break;
      case "ay":
        date.setMonth(date.getMonth() - n);
        break;
      default:
        date.setFullYear(date.getFullYear() - n);
    }
    return date.getTime();
  }
  async function archive(url, page) {
    const document = await fetchHTML(page > 1 ? `${url}${url.includes("?") ? "&" : "?"}pg=${page}` : url);
    const seen = /* @__PURE__ */ new Set();
    const mangas = [];
    for (const card of document.select("article.ymk-card-view")) {
      const link = card.selectFirst("a.ymk-card-title-link");
      const manga = { url: relativeUrl(link.absUrl("href")), title: link.text(), thumbnailUrl: cover(card.selectFirst("img.ymk-card-poster-img")) };
      if (!seen.has(manga.url)) seen.add(manga.url), mangas.push(manga);
    }
    return { mangas, hasNextPage: document.selectFirst("a.next.page-numbers") !== null };
  }
  function infoValue(info, label) {
    const value = info?.selectFirst(`div:has(> span:containsOwn(${label})) > strong`)?.text();
    return value && value !== "Belirtilmedi" && value !== "—" ? value : void 0;
  }
  var source = {
    info: {
      id: "3266930735690843593",
      name: "gafeland",
      lang: "tr",
      version: "2.0.0",
      baseUrl,
      supportsLatest: true,
      icon: "https://cdn.jsdelivr.net/gh/keiyoushi/extensions-source@main/src/tr/gafeland/res/mipmap-xhdpi/ic_launcher.png"
    },
    async getPopularManga() {
      const document = await fetchHTML(`${baseUrl}/siralamalar/?rank_tab=views`);
      const mangas = document.select("li.ymk-rank-row").map((row) => {
        const link = row.selectFirst("h2 a");
        return { url: relativeUrl(link.absUrl("href")), title: link.text(), thumbnailUrl: cover(row.selectFirst("a.ymk-rank-cover img")) };
      });
      return { mangas, hasNextPage: false };
    },
    getLatestUpdates(page) {
      return archive(`${baseUrl}/manga/`, page);
    },
    searchManga(page, query, filters) {
      const genreFilter = filters.find((f) => f.id === "genre");
      const genre = genreFilter?.type === "select" ? genreFilter.options[genreFilter.selected]?.value : "";
      if (query.trim()) return archive(`${baseUrl}/?${queryString([["s", query.trim()]])}`, page);
      return archive(genre ? `${baseUrl}/genres/${genre}/` : `${baseUrl}/manga/`, page);
    },
    async getMangaDetails(manga) {
      const document = await fetchHTML(baseUrl + manga.url);
      const hero = document.selectFirst(".ymk-series-hero-card");
      const info = document.selectFirst("#ymkSeriesTab-info");
      const alternative = hero.selectFirst("h1 + div:has(i.fa-globe)")?.text().trim();
      const synopsis = document.selectFirst(".ymk-series-synopsis-content")?.text().trim() ?? "";
      return {
        title: hero.selectFirst("h1").text(),
        thumbnailUrl: cover(hero.selectFirst("img.ymk-card-poster-img")),
        author: infoValue(info, "Yazar"),
        artist: infoValue(info, "Çizer"),
        status: statuses[document.selectFirst(".ymk-qm-item:has(.ymk-qm-label:contains(Durum)) .ymk-qm-value")?.text() ?? ""] ?? "unknown",
        genres: document.select(".ymk-series-genre-pill span").map((g) => g.text()),
        description: [synopsis, alternative ? `Alternatif isim:
- ${alternative}` : ""].filter(Boolean).join("\n\n")
      };
    },
    async getChapterList(manga) {
      const document = await fetchHTML(baseUrl + manga.url);
      return document.select("#ymkSeriesChapterListContainer a.ymk-chapter-item").map((item) => {
        const title = item.attr("data-ch-title");
        const label = item.selectFirst(".ymk-ch-num-label");
        const number = Number.parseFloat(item.attr("data-ch-num"));
        return {
          url: relativeUrl(item.absUrl("href")),
          name: title.trim() ? `${label.text()} - ${title}` : label.text(),
          chapterNumber: Number.isNaN(number) ? void 0 : number,
          dateUpload: relativeDate(label.parent()?.nextElementSibling()?.text())
        };
      });
    },
    async getPageList(chapter) {
      const document = await fetchHTML(baseUrl + chapter.url);
      return document.select("#ymkReaderPages img.ymk-chapter-img").map((img) => ({ url: img.attr("data-src") || img.absUrl("src") }));
    },
    getFilterList() {
      return [
        { type: "header", id: "note", name: "Arama metni türü yok sayar" },
        { type: "select", id: "genre", name: "Tür", options: genres.map(([label, value]) => ({ label, value })), selected: 0 }
      ];
    }
  };
  var index_default = source;
  return __toCommonJS(index_exports);
})();
globalThis.source = __extension.default;

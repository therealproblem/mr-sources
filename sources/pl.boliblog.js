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

  // src/pl/boliblog/index.ts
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
  function parseDate(text) {
    if (!text) return void 0;
    const time = Date.parse(text);
    return Number.isNaN(time) ? void 0 : time;
  }
  var namedEntities = {
    amp: "&",
    lt: "<",
    gt: ">",
    quot: '"',
    apos: "'",
    nbsp: " ",
    hearts: "♥",
    hellip: "…",
    mdash: "—",
    ndash: "–",
    lsquo: "‘",
    rsquo: "’",
    ldquo: "“",
    rdquo: "”"
  };
  function unescapeEntities(text) {
    return text.replace(/&(?:#(\d+)|#x([\da-f]+)|([a-z][a-z\d]*));/gi, (entity, decimal, hex, name) => {
      if (name) return namedEntities[name] ?? (Honya.parseHTML(entity).text() || entity);
      const code = decimal ? Number(decimal) : parseInt(hex, 16);
      return code > 0 && code <= 1114111 ? String.fromCodePoint(code) : entity;
    });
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

  // src/pl/boliblog/index.ts
  var baseUrl = "https://boli-blog.pl";
  var blog = {
    url: "",
    title: "Boli Blog - Blog o cycuszkach",
    thumbnailUrl: "https://2.bp.blogspot.com/-3CAtxKVS5SQ/U-luSVUbLkI/AAAAAAAAA0s/QQUn74smth0/s1600/apples.png",
    author: "AU",
    status: "ongoing",
    description: "Blog o cycuszkach"
  };
  function linkAround(node) {
    for (let parent = node.parent(); parent; parent = parent.parent()) if (parent.tagName === "a") return parent.absUrl("href");
    return void 0;
  }
  var source = {
    info: {
      id: "598707873076825459",
      name: "Boli Blog",
      lang: "pl",
      version: "1.0.0",
      baseUrl,
      supportsLatest: false,
      nsfw: true,
      icon: "https://cdn.jsdelivr.net/gh/keiyoushi/extensions-source@main/src/pl/boliblog/res/mipmap-xhdpi/ic_launcher.png"
    },
    async getPopularManga() {
      return { mangas: [blog], hasNextPage: false };
    },
    async searchManga(_page, query) {
      const found = blog.title.toLowerCase().includes(query.trim().toLowerCase());
      return { mangas: found ? [blog] : [], hasNextPage: false };
    },
    async getMangaDetails() {
      return blog;
    },
    async getChapterList() {
      const posts = [];
      for (let page = 1, pages = 1; page <= pages; page++) {
        const response = await send(`${baseUrl}/wp-json/wp/v2/posts?per_page=100&page=${page}&_fields=link,date_gmt,title,content`);
        posts.push(...JSON.parse(response.body));
        pages = Number(response.headers["x-wp-totalpages"]);
        if (!pages) throw new Error("The blog didn't say how many posts it has.");
      }
      const comics = posts.filter((post) => post.content.rendered.includes("<img"));
      return comics.map((post, index) => {
        const url = post.link.replace(/^https?:\/\/[^/]+/, "");
        return {
          url,
          // A few posts have no title: "/2009/03/02/post-30/" gives "post-30".
          name: unescapeEntities(post.title.rendered).trim() || url.split("/").filter(Boolean).pop(),
          chapterNumber: comics.length - index,
          dateUpload: parseDate(`${post.date_gmt}Z`)
        };
      });
    },
    async getPageList(chapter) {
      const document = await fetchHTML(`${baseUrl}${chapter.url}`);
      return document.select("div.entry-content img").flatMap((img) => {
        const link = linkAround(img);
        const urls = [img.absUrl("src"), link && /\.(?:jpe?g|png|gif|bmp|webp)/i.test(link) ? link : ""];
        return urls.filter((url) => url && !url.includes("imageshack.us")).map((url) => ({ url }));
      });
    },
    // `url` is empty, as upstream's is, and the app can't make an address of that.
    getMangaUrl() {
      return baseUrl;
    }
  };
  var index_default = source;
  return __toCommonJS(index_exports);
})();
globalThis.source = __extension.default;

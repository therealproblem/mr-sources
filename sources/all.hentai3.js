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

  // src/all/hentai3/index.ts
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

  // src/all/hentai3/index.ts
  var baseUrl = "https://3hentai.net";
  var languages = [
    ["6915411826598362561", "all", ""],
    ["7819216870104067677", "en", "english"],
    ["2859097949969075077", "ja", "japanese"],
    ["1633661983859923604", "ko", "korean"],
    ["6260479722543828095", "zh", "chinese"],
    ["373755159908438683", "es", "spanish"],
    ["1132983959765816866", "pt", "portuguese"],
    ["49558592523574241", "id", "indonesian"],
    ["7615826761003926053", "jv", "javanese"],
    ["3940534831604021485", "tl", "tagalog"],
    ["6096870058125388335", "vi", "vietnamese"],
    ["3039466073711396152", "th", "thai"],
    ["3523364768003208635", "my", "burmese"],
    ["359674482170560410", "tr", "turkish"],
    ["4917651850397277037", "ru", "russian"],
    ["3501213105339612791", "uk", "ukrainian"],
    ["7940950215101782907", "pl", "polish"],
    ["7057309244033446342", "de", "german"],
    ["419728421305339582", "it", "italian"],
    ["4290439286788644779", "fr", "french"],
    ["7640863230103182507", "nl", "dutch"],
    ["3862668659803323645", "cs", "czech"],
    ["8643172240389130297", "hu", "hungarian"],
    ["2158865776377405902", "bg", "bulgarian"],
    ["8884989104958593922", "is", "icelandic"],
    ["5003216810967182175", "la", "latin"],
    ["1533969146563051444", "ar", "arabic"],
    ["8630005846383434774", "ceb", "cebuano"]
  ];
  var popularSorts = [["Popular: All Time", "popular"], ["Popular: Month", "popular-30d"], ["Popular: Week", "popular-7d"], ["Popular: Today", "popular-24h"]];
  var popularSort = () => String(Honya.prefs.get("default_popular_sort") ?? "popular-7d");
  var shortTitle = (title) => Honya.prefs.get("full_title") === true ? title.trim() : title.replace(/(\[(?:[^[\]]|\[[^[\]]*])*]|[({][^)}]*[)}])/g, "").trim() || title.trim();
  var capitalizeEach = (text) => text.split(" ").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
  var imageOf = (img) => (img.absUrl("data-src") || img.absUrl("src")).replaceAll("t.", ".");
  var cleanTag = (element) => capitalizeEach(element.text().replaceAll("(female)", "♀").replaceAll("(male)", "♂").replace(/\([^)]*\)/g, "")).trim();
  var escapeMarkdown = (text) => text.replace(/[\\*_[\]<`]/g, "\\$&");
  async function parseList(url) {
    const { document, url: landed } = await fetchPage(url);
    if (landed.includes("/login") && document.selectFirst("input[value=Login to my account]")) throw new Error("Log in through the web view to see favorites.");
    const mangas = document.select("a[href*=/d/]").flatMap((a) => {
      const title = a.selectFirst(".title")?.ownText();
      if (title == null) return [];
      const cover = a.selectFirst(".cover img");
      return [{ title: shortTitle(title), url: relativeUrl(a.absUrl("href")), thumbnailUrl: cover ? imageOf(cover) : void 0 }];
    });
    return { mangas, hasNextPage: document.selectFirst("a[rel=next]") != null };
  }
  function details(document) {
    const fullTitle = document.select("#main-info h1").map((h) => h.text()).join(" ").trim();
    const title = shortTitle(fullTitle);
    const names = (path) => document.select(`#main-info a[href*=/${path}/]`).map(cleanTag).join(", ");
    const groups = names("groups");
    const artists = names("artists");
    const pages = document.selectFirst("#main-info div.tag-container:containsOwn(Pages:) > span")?.text().trim();
    const fields = [["Pages", pages], ["Categories", names("category")], ["Groups", groups], ["Series", names("series")], ["Characters", names("characters")], ["Languages", names("language")]];
    const codes = document.select("#main-info h3 > strong").map((s) => s.text()).flatMap((code) => {
      const id = code.slice(1);
      return code[0] === "d" ? [`- [3Hentai #${id}](${baseUrl}/d/${id})`] : code[0] === "g" ? [`- [nhentai #${id}](https://nhentai.net/g/${id})`] : [];
    });
    const description = [
      fields.filter(([, value]) => value).map(([label, value]) => `**${label}:** ${escapeMarkdown(value)}`).join(" · "),
      codes.length ? `**Code:**
${codes.join("\n")}` : "",
      fullTitle !== title ? `**Full Title:**
- ${escapeMarkdown(fullTitle)}` : ""
    ].filter(Boolean).join("\n\n");
    const cover = document.selectFirst("#main-info img");
    return {
      title,
      author: groups || artists || void 0,
      artist: artists || groups || void 0,
      description: description || void 0,
      // Everything under "Tags:", the language and search links the site puts there included.
      genres: document.select("#main-info .tag-tags a.name").map(cleanTag).sort(),
      thumbnailUrl: cover ? imageOf(cover) : void 0,
      status: "completed"
    };
  }
  var textFilters = [
    ["tags", "Tags", "tag", ""],
    ["male_tags", "Male Tags", "tag", "male"],
    ["female_tags", "Female Tags", "tag", "female"],
    ["series", "Series", "series", ""],
    ["characters", "Characters", "character", ""],
    ["artist", "Artists", "artist", ""],
    ["groups", "Groups", "group", ""],
    ["language", "Languages", "language", ""],
    ["category", "Categories", "category", ""],
    ["added", "Uploaded", "added", ""],
    ["page", "Pages", "pages", ""]
  ];
  function makeSource([id, lang, searchLang]) {
    const text = (fid) => ({ type: "text", id: fid, name: textFilters.find(([f]) => f === fid)[1], value: "" });
    return {
      info: {
        id,
        name: "3Hentai",
        lang,
        version: "1.0.5",
        baseUrl,
        supportsLatest: true,
        nsfw: true,
        icon: "https://cdn.jsdelivr.net/gh/keiyoushi/extensions-source@main/src/all/hentai3/res/mipmap-xhdpi/ic_launcher.png"
      },
      getPopularManga(page) {
        const sort = popularSort();
        return parseList(!searchLang ? `${baseUrl}/search?q=pages%3A>0&sort=${sort}&page=${page}` : `${baseUrl}/language/${searchLang}${page > 1 ? `/${page}` : ""}?sort=${sort}`);
      },
      getLatestUpdates(page) {
        return parseList(searchLang ? `${baseUrl}/language/${searchLang}/${page}` : `${baseUrl}/search?q=pages%3A>0&page=${page}`);
      },
      async searchManga(page, query, filters) {
        if (query.startsWith("id:")) {
          const code = query.slice(3).trim();
          if (!/^\d+$/.test(code)) throw new Error("Incorrect ID");
          const { document, url } = await fetchPage(`${baseUrl}/d/${code}`);
          return { mangas: [{ url: relativeUrl(url), ...details(document) }], hasNextPage: false };
        }
        let sort = "";
        let offset = 0;
        let favorites = false;
        const terms = [query.replaceAll("♀", "female").replaceAll("♂", "male"), searchLang ? `language:${searchLang}` : ""];
        for (const filter of filters) {
          if (filter.type === "select" && filter.id === "sort") sort = filter.options[filter.selected]?.value ?? "";
          if (filter.type === "checkboxes" && filter.id === "favorites") favorites = filter.checked.length > 0;
          if (filter.type !== "text") continue;
          if (filter.id === "offset") offset = Math.max(0, parseInt(filter.value, 10) || 0);
          const spec = textFilters.find(([fid]) => fid === filter.id);
          if (!spec) continue;
          const [, , keyword, specific] = spec;
          for (const raw of filter.value.split(",").map((t) => t.trim()).filter(Boolean)) {
            const tag = raw.toLowerCase().replace(/^-/, "");
            if (!tag.trim()) continue;
            const value = keyword === "pages" || keyword === "added" ? tag : `'${tag}${specific ? ` (${specific})` : ""}'`;
            terms.push(`${raw.startsWith("-") ? "-" : ""}${keyword}:${value}`);
          }
        }
        const q = terms.map((t) => t.trim()).join(" ").trim() || "pages:>0";
        return parseList(`${baseUrl}${favorites ? "/user/panel/favorites" : "/search"}?${queryString([["q", q], ["page", page + offset], ["sort", sort]])}`);
      },
      async getMangaDetails(manga) {
        return details((await fetchPage(baseUrl + manga.url)).document);
      },
      async getChapterList(manga) {
        const { document, url } = await fetchPage(baseUrl + manga.url);
        const time = document.selectFirst("#main-info time")?.attr("datetime");
        return [{ name: "Chapter", url: relativeUrl(url), dateUpload: time ? Date.parse(time) || void 0 : void 0 }];
      },
      async getPageList(chapter) {
        const { document } = await fetchPage(baseUrl + chapter.url);
        return document.select("#thumbnail-gallery .single-thumb a > img").map((img) => ({ url: imageOf(img) }));
      },
      getFilterList() {
        return [
          { type: "header", id: "h0", name: 'Add quote ("...") for exact search query match' },
          { type: "select", id: "sort", name: "Sort by", options: [["Recent", ""], ...popularSorts].map(([label, value]) => ({ label, value })), selected: 0, listings: { popular: popularSort(), latest: "" } },
          { type: "separator", id: "s1" },
          { type: "header", id: "h1", name: "Separate tags with commas (,)" },
          { type: "header", id: "h2", name: "Prepend with dash (-) to exclude" },
          { type: "header", id: "h3", name: "Use 'Male Tags' or 'Female Tags' for specific categories. 'Tags' searches all other categories." },
          ...["tags", "male_tags", "female_tags", "series", "characters", "artist", "groups", ...searchLang ? [] : ["language"], "category"].map(text),
          { type: "header", id: "h4", name: "Uploaded valid units are h, d, w, m, y." },
          { type: "header", id: "h5", name: "example: >20d or <20d" },
          text("added"),
          { type: "separator", id: "s2" },
          { type: "header", id: "h6", name: "Filter by pages, for example: 20 or >20 or <20" },
          text("page"),
          { type: "text", id: "offset", name: "Offset results by # pages", value: "" },
          { type: "checkboxes", id: "favorites", name: "Favorites", options: [{ label: "Favorites only", value: "fav" }], checked: [] },
          { type: "separator", id: "s3" },
          { type: "header", id: "h7", name: "Search manga directly with `id:<code>`" }
        ];
      }
    };
  }
  var index_default = languages.map(makeSource);
  return __toCommonJS(index_exports);
})();
globalThis.source = __extension.default;

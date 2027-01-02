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

  // src/all/hdoujin/index.ts
  var index_exports = {};
  __export(index_exports, {
    default: () => index_default
  });

  // sdk/helpers.ts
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

  // themes/koakuma.ts
  var baseUrl = "https://koakuma.moe";
  var pref = (key, fallback) => Honya.prefs.get(key) ?? fallback;
  var commaList = (text) => text.split(",").map((t) => t.trim()).filter(Boolean);
  var isSavedSearch = (url) => !/^\d/.test(url);
  var pageUrl = (url) => isSavedSearch(url) ? `${baseUrl}/${url}` : `${baseUrl}/g/${url}`;
  async function fetchPage(sourceName, url) {
    for (let attempt = 0; attempt < 2; attempt++) {
      let response = await Honya.request(url);
      const wait = Number(response.headers["retry-after"]);
      if (response.status === 429 && wait > 0 && wait <= 10) {
        await Honya.sleep(wait * 1e3);
        response = await Honya.request(url);
      }
      const document = Honya.parseHTML(response.body, response.url);
      const needsBrowserCheck = document.selectFirst("#anubis_challenge, form[action=/age]") != null;
      const needsClearance = document.selectFirst("form[action=/clearance]") != null;
      if (needsBrowserCheck || needsClearance) {
        if (attempt === 0) {
          await Honya.openWebView(response.url || url, {
            message: needsClearance ? "The site checks readers once a day. Start reading this title below, then tap Done." : "Wait for the browser check and choose Enter site below, then tap Done."
          });
          continue;
        }
        throw new Error(needsClearance ? "The site checks readers once a day. Open this title in the web view, start reading it there, then try again." : `Open ${sourceName} in the web view, wait for its browser check and choose Enter site, then try again.`);
      }
      const alert = response.status === 400 ? document.selectFirst("[data-alert-message]")?.text() : void 0;
      if (alert) throw new Error(alert);
      if (response.status < 200 || response.status > 299) throw new Error(`HTTP error ${response.status}`);
      return { document, url: response.url };
    }
    throw new Error(`Open ${sourceName} in the web view, wait for its browser check and choose Enter site, then try again.`);
  }
  function term(keyword, value, quoted = true) {
    const name = value.replace(/^-/, "").trim();
    return `${value.startsWith("-") ? "-" : ""}${keyword}:${quoted ? `"${name}"` : name}`;
  }
  function tagPreference() {
    const tags = [...commaList(pref("pref_include_tags", "")), ...commaList(`${pref("pref_exclude_tags", "")},${pref("pref_excluded_tags", "")}`).map((t) => `-${t.replace(/^-/, "")}`)];
    return tags.map((tag) => {
      const [, minus, keyword, name] = /^(-?)(?:([^:]*):)?(.*)$/.exec(tag);
      return term(keyword?.trim() || "tag", minus + name);
    });
  }
  var brackets = /(\[[^\]]*]|[({][^)}]*[)}])/g;
  var shorten = (title) => pref("pref_remove_additional", false) || pref("pref_short_titles", false) ? title.replace(brackets, "").trim() || title : title;
  function searchTerm(query) {
    const match = /^(.*?)\s*([♀♂])$/.exec(query);
    return match ? `${match[2] === "♀" ? "female" : "male"}:"${match[1].toLowerCase()}$"` : query;
  }
  function parseList(document) {
    return {
      mangas: document.select("article[data-gallery-card]").flatMap((card) => {
        const link = card.selectFirst("figure a[title]");
        if (!link) return [];
        return [{ url: pathSegments(link.absUrl("href"))[1], title: shorten(link.attr("title")), thumbnailUrl: card.selectFirst("figure img")?.absUrl("src") }];
      }),
      hasNextPage: document.selectFirst("a[rel=next]") != null
    };
  }
  var capitalizeEach = (text) => text.split(" ").map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
  var posted = (document) => parseDate(document.selectFirst("#gallery-head time[datetime]")?.attr("datetime"));
  function toDetails(document) {
    const title = document.selectFirst("#gallery-title")?.text();
    if (!title) throw new Error("This gallery isn't on the site any more.");
    const tags = (namespace, suffix = "") => document.select(`#gallery-tags ul[data-namespace=${namespace}] a[title]`).map((a) => capitalizeEach(a.attr("title").replace(/^[^:]*:/, "")) + suffix);
    const artists = tags("artist"), circles = tags("group"), parodies = tags("parody"), characters = tags("character");
    const uploader = document.selectFirst("#gallery-box dt:containsOwn(Uploader) + dd")?.text();
    let description = "";
    for (const [label, names] of [["Circles", circles], ["Uploaders", uploader ? [uploader] : []], ["Parodies", parodies], ["Characters", characters]]) {
      if (names.length) description += `${label}: ${names.join(", ")}
`;
    }
    if (description) description += "\n";
    const date = posted(document);
    if (date) description += `Posted: ${new Date(date).toUTCString()}
`;
    const pages = document.selectFirst("#gallery-head div[title$=pages]")?.text();
    if (pages) description += `Pages: ${parseInt(pages, 10) || pages}
`;
    const alternative = document.selectFirst("#gallery-title + div[lang] span")?.text();
    if (alternative) description += `
Alternative Title(s): 
- ${alternative}
`;
    return {
      title: shorten(title),
      thumbnailUrl: document.selectFirst("section[aria-labelledby=gallery-title] > header figure img")?.absUrl("src"),
      author: (circles.length ? circles : artists).join(", "),
      artist: artists.join(", "),
      genres: [...artists, ...circles, ...parodies, ...characters, ...tags("tag"), ...tags("female", " ♀"), ...tags("male", " ♂"), ...tags("mixed"), ...tags("other")],
      description,
      status: "completed"
    };
  }
  function titleNumber(title) {
    const match = [...title.replace(brackets, " ").matchAll(/(?:\b(?:ch(?:apter)?|vol(?:ume)?|part|ep(?:isode)?)\.?\s*|#)(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*$/gi)].pop();
    return match ? Number(match[1] ?? match[2]) : void 0;
  }
  var titleOrder = (title) => title.replace(brackets, " ").toLowerCase().replace(/\d+/g, (digits) => digits.padStart(10, "0"));
  var maxSavedPages = 20;
  async function savedSearchChapters(sourceName, manga) {
    const chapters = [];
    for (let page = 1; ; page++) {
      if (page > maxSavedPages) throw new Error(`Over ${maxSavedPages} pages of results, narrow the search`);
      const { document } = await fetchPage(sourceName, page === 1 ? pageUrl(manga.url) : `${pageUrl(manga.url)}${manga.url.includes("?") ? "&" : "?"}page=${page}`);
      for (const card of document.select("article[data-gallery-card]")) {
        const link = card.selectFirst("figure a[title]");
        if (!link) continue;
        const name = shorten(link.attr("title"));
        chapters.push({ url: pathSegments(link.absUrl("href"))[1], name, chapterNumber: titleNumber(name), dateUpload: parseDate(card.selectFirst("time[datetime]")?.attr("datetime")) });
      }
      if (!document.selectFirst("a[rel=next]")) break;
    }
    const sort = queryParam(manga.url, "sort");
    if (sort === "title" || sort === "title-desc") {
      const direction = sort === "title" ? 1 : -1;
      chapters.sort((a, b) => titleOrder(a.name) < titleOrder(b.name) ? -direction : direction);
    }
    if (chapters.some((c) => c.chapterNumber === void 0)) chapters.forEach((c, index) => {
      c.chapterNumber = index + 1;
    });
    return chapters.reverse();
  }
  var keywords = [
    ["tag", "Tags"],
    ["male", "Male Tags"],
    ["female", "Female Tags"],
    ["mixed", "Mixed Tags"],
    ["other", "Other Tags"],
    ["artist", "Artists"],
    ["parody", "Parodies"],
    ["character", "Characters"],
    ["group", "Circles"],
    ["magazine", "Magazines"],
    ["cosplayer", "Cosplayers"]
  ];
  var siteLanguages = [["No Text", "zxx"], ["Japanese", "ja"], ["English", "en"], ["Chinese", "zh"], ["French", "fr"], ["Italian", "it"], ["Korean", "ko"], ["Portuguese", "pt"]];
  var comparisons = [["pages", "Pages (>20)"], ["rating", "Rating (>=4)"], ["uploaded", "Uploaded (<7d)"]];
  function koakuma(source, popularSort) {
    const { name, lang } = source;
    const defaultLanguages = () => pref("pref_languages", []);
    const searchPath = (page, sort, terms, params = [], chosen = defaultLanguages()) => {
      const popular = /^popular:(.*)$/.exec(sort);
      if (popular && terms.length) throw new Error("The site can't search its Popular lists. Choose another sort.");
      const q = [...terms, ...popular ? [] : tagPreference(), ...lang === "es" ? [`language:"spanish"`] : []].join(" ");
      if (q) params.push(["q", q]);
      if (popular ? popular[1] : sort !== "best") params.push(popular ? ["window", popular[1]] : ["sort", sort]);
      const languages2 = lang === "all" ? chosen : lang === "es" ? [] : [lang];
      if (languages2.length) params.push(["lang", languages2.join(",")]);
      if (page > 1) params.push(["page", String(page)]);
      const query = queryString(params).replace(/%2C/g, ",");
      return (popular ? "popular" : "browse") + (query && `?${query}`);
    };
    const list = async (path) => parseList((await fetchPage(name, `${baseUrl}/${path}`)).document);
    return {
      info: {
        ...source,
        baseUrl,
        supportsLatest: true,
        nsfw: true,
        icon: "https://cdn.jsdelivr.net/gh/keiyoushi/extensions-source@main/src/all/koakuma/res/mipmap-xhdpi/ic_launcher.png",
        // The site allows 120 pages a minute.
        rateLimits: [{ host: "koakuma.moe", permits: 2, periodMs: 1e3 }]
      },
      getPopularManga(page) {
        return list(searchPath(page, popularSort, []));
      },
      getLatestUpdates(page) {
        return list(searchPath(page, "newest", []));
      },
      async searchManga(page, query, filters) {
        const terms = query.trim() ? [searchTerm(query.trim())] : [];
        const params = [];
        let sort = "best", entryName = "", chosen;
        for (const filter of filters) {
          if (filter.type === "select" && filter.id === "sort") {
            sort = filter.options[filter.selected]?.value ?? sort;
          } else if (filter.type === "checkboxes" && filter.id === "lang") {
            chosen = filter.options.map((o) => o.value).filter((value) => filter.checked.includes(value));
          } else if (filter.type === "checkboxes") {
            const sum = filter.checked.reduce((total, value) => total + Number(value), 0);
            if (sum > 0) params.push([filter.id, String(sum)]);
          } else if (filter.type === "text" && filter.id === "save") {
            entryName = filter.value.trim();
          } else if (filter.type === "text") {
            const quoted = !comparisons.some(([keyword]) => keyword === filter.id);
            terms.push(...commaList(filter.value).map((value) => term(filter.id, value, quoted)));
          }
        }
        if (!entryName) return list(searchPath(page, sort, terms, params, chosen));
        const url = searchPath(1, sort, terms, params, chosen);
        return { mangas: [{ url, title: entryName, thumbnailUrl: (await list(url)).mangas[0]?.thumbnailUrl }], hasNextPage: false };
      },
      getMangaUrl(manga) {
        return pageUrl(manga.url);
      },
      async getMangaDetails(manga) {
        if (!isSavedSearch(manga.url)) return toDetails((await fetchPage(name, pageUrl(manga.url))).document);
        const first = (await list(manga.url)).mangas[0];
        const { author, artist, genres } = first ? toDetails((await fetchPage(name, pageUrl(first.url))).document) : {};
        const q = queryParam(manga.url, "q");
        return { thumbnailUrl: first?.thumbnailUrl, author, artist, genres, description: q && `Search: ${q}`, status: "ongoing" };
      },
      async getChapterList(manga) {
        if (isSavedSearch(manga.url)) return savedSearchChapters(name, manga);
        const { document } = await fetchPage(name, pageUrl(manga.url));
        return [{ url: manga.url, name: "Chapter", dateUpload: posted(document) }];
      },
      async getPageList(chapter) {
        const gallery = chapter.url.includes("/") ? pathSegments((await fetchPage(name, pageUrl(chapter.url))).url)[1] : chapter.url;
        const { document } = await fetchPage(name, `${pageUrl(gallery)}/read/1`);
        const pages = document.select("a[data-reader-preview][data-src]").map((a) => ({ url: a.absUrl("data-src") }));
        if (pages.length === 0) throw new Error("No Images Found");
        return pages;
      },
      getFilterList() {
        const text = ([fid, name2]) => ({ type: "text", id: fid, name: name2, value: "" });
        return [
          {
            type: "select",
            id: "sort",
            name: "Sort by",
            selected: 0,
            listings: { popular: popularSort, latest: "newest" },
            options: [
              ["Best Match", "best"],
              ["Newest", "newest"],
              ["Oldest", "oldest"],
              ["Favourites", "favorites"],
              ["Views", "views"],
              ["Rating", "rating"],
              ["Pages", "pages"],
              ["Title A–Z", "title"],
              ["Title Z–A", "title-desc"],
              ["Popular Today", "popular:day"],
              ["Popular This Week", "popular:"],
              ["Popular This Month", "popular:month"],
              ["Popular, 6 Months", "popular:halfyear"],
              ["Popular This Year", "popular:year"]
            ].map(([label, value]) => ({ label, value }))
          },
          { type: "checkboxes", id: "cat", name: "Categories", options: [["Manga", "1"], ["Doujinshi", "2"], ["Artist CG", "4"], ["Non-H", "8"], ["Cosplay", "16"]].map(([label, value]) => ({ label, value })), checked: [] },
          { type: "checkboxes", id: "part", name: "Partitions", options: [["Koharu", "1"], ["Sukebe", "2"], ["Koakuma", "4"]].map(([label, value]) => ({ label, value })), checked: [] },
          ...lang === "all" ? [{ type: "checkboxes", id: "lang", name: "Languages", options: siteLanguages.map(([label, value]) => ({ label, value })), checked: defaultLanguages() }] : [],
          { type: "separator", id: "s1" },
          { type: "header", id: "h1", name: "Separate tags with commas (,)" },
          { type: "header", id: "h2", name: "Prepend with dash (-) to exclude" },
          ...keywords.map(text),
          { type: "separator", id: "s2" },
          ...comparisons.map(text),
          { type: "separator", id: "s3" },
          { type: "header", id: "h3", name: "Name this search to save it as one entry, with its galleries as chapters in the sort's order" },
          text(["save", "Save as Entry Named"])
        ];
      }
    };
  }

  // src/all/hdoujin/index.ts
  var languages = [
    ["2220258354919443918", "all"],
    ["3677056573528884471", "en"],
    ["6580865433441960135", "es"],
    ["4628927315861565171", "ja"],
    ["8377507648400729012", "ko"],
    ["2603728112834757616", "zh"]
  ];
  var index_default = languages.map(([id, lang]) => koakuma({ id, name: "HDoujin", lang, version: "1.1.1" }, "views"));
  return __toCommonJS(index_exports);
})();
globalThis.source = __extension.default;

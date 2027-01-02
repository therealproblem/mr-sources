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

  // src/all/twitter/index.ts
  var index_exports = {};
  __export(index_exports, {
    default: () => index_default
  });

  // sdk/helpers.ts
  function queryString(params) {
    return params.map(([name, value]) => `${encodeURIComponent(name)}=${encodeURIComponent(String(value))}`).join("&");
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

  // src/all/twitter/index.ts
  var baseUrl = "https://x.com";
  var apiUrl = "https://api.x.com/graphql";
  var bearerToken = "AAAAAAAAAAAAAAAAAAAAANRILgAAAAAAnNwIzUejRCOuH5E6I8xnZz4puTs%3D1Zv7ttfk8LF81IUq16cHjhLTvJu4FA33AGWWjCpTnA";
  var loginMessage = "Log in to X in the web view, then try again.";
  var searchLimit = 40;
  var searchPeriodMs = 15 * 6e4;
  var minSearchPage = 20;
  var csrfToken;
  async function readCSRFToken() {
    const page = "<script>HonyaBridge.postMessage((/(?:^|;\\s*)ct0=([^;]+)/.exec(document.cookie) || [])[1])<\/script>";
    return await Honya.runInWebView(`${baseUrl}/`, page, { timeoutMs: 15e3 }) ?? void 0;
  }
  async function query(operation, variables) {
    const send = async (token2) => {
      const response2 = await Honya.request({
        url: `${apiUrl}/${operation}?${queryString([["variables", JSON.stringify(variables)]])}`,
        headers: { Authorization: `Bearer ${bearerToken}`, "x-csrf-token": token2, Referer: `${baseUrl}/` }
      });
      csrfToken = /(?:^|[\s,;])ct0=([^;,\s]+)/.exec(response2.headers["set-cookie"] ?? "")?.[1] ?? token2;
      return response2;
    };
    const token = csrfToken ?? await readCSRFToken();
    if (!token) throw new Error(loginMessage);
    let response = await send(token);
    if (response.status === 401 || response.status === 403) {
      const renewed = csrfToken !== token ? csrfToken : await readCSRFToken();
      if (renewed && renewed !== token) response = await send(renewed);
    }
    if (response.status === 401 || response.status === 403) {
      csrfToken = void 0;
      throw new Error(loginMessage);
    }
    if (response.status === 429) throw new Error("X is limiting this account's requests. Try again in 15 minutes.");
    let body;
    try {
      body = JSON.parse(response.body);
    } catch {
    }
    if (body?.data) return body.data;
    if (body?.errors?.length) throw new Error(body.errors.map((error) => error.message).join("\n"));
    if (response.status === 404) {
      csrfToken = void 0;
      throw new Error(`${loginMessage} If you're logged in, this source needs an update.`);
    }
    throw new Error(`HTTP ${response.status} for ${operation}`);
  }
  function countSearch() {
    const now = Date.now();
    const saved = Honya.prefs.get("recent_searches");
    const recent = (Array.isArray(saved) ? saved : []).filter((time) => now - Number(time) < searchPeriodMs);
    if (recent.length >= searchLimit) {
      const minutes = Math.ceil((Number(recent[0]) + searchPeriodMs - now) / 6e4);
      throw new Error(`Too many searches for X's limit. Try again in ${minutes} min.`);
    }
    Honya.prefs.set("recent_searches", [...recent, String(now)]);
  }
  var timelineFlags = Object.fromEntries([
    "xclientsfeaturesappviewerisloggedin",
    "xclientsfeaturestweetcomponentssupplementaryframeenabled",
    "xclientsfeaturestranslationgroktranslatedpostenabled",
    "replydownvoteenabled",
    "xclientsfeaturestweetcomponentspostctapostctafetchenabled",
    "xclientsfeaturestweetcomponentsgrokanalyzepost",
    "xclientsfeaturestranslationnoteautotranslationenabled",
    "brandpartnerlabelenabled",
    "brandpartnerreviewenabled",
    "xclientsfeaturestweetcomponentsmediavideochaptersfetchenabled",
    "brandpartnertaggingenabled",
    "composerv2enabled",
    "xclientsfeaturestweetliveeventpostcontextliveeventpostcontextenabled",
    "xclientsfeaturestweetsportspostcontextenabled",
    "timelineuserbioautotranslation"
  ].map((name) => [`__relay_internal__pv__${name}relayprovider`, false]));
  var entriesOf = (timeline) => timeline.instructions.flatMap((i) => [...i.entries ?? [], ...i.entry ? [i.entry] : []]).map((entry) => entry.content);
  function itemsOf(timeline) {
    const entries = entriesOf(timeline);
    const modules = [...entries.flatMap((e) => e.items ?? []), ...timeline.instructions.flatMap((i) => i.moduleItems ?? [])];
    return [...entries.map((e) => e.itemContent), ...modules.map((m) => m.item.itemContent)].filter((item) => item != null);
  }
  var cursorOf = (timeline) => entriesOf(timeline).find((e) => (e.cursorType ?? e.cursor_type) === "Bottom")?.value;
  var tweetOf = (results) => results?.result?.tweet ?? results?.result;
  var photosOf = (tweet) => (tweet?.legacy?.extended_entities?.media ?? []).filter((media) => media.type === "photo");
  function parseDate(text) {
    const [, month, day, time, , year] = text.split(" ");
    const date = Date.parse(`${day} ${month} ${year} ${time} GMT`);
    return Number.isNaN(date) ? void 0 : date;
  }
  function toManga(user) {
    if (!user?.core) return void 0;
    const { core, legacy } = user;
    const bio = (legacy?.entities?.description?.urls ?? []).reduce((text, link) => text.replace(link.url, () => link.expanded_url ?? link.url), legacy?.description ?? "");
    const website = legacy?.entities?.url?.urls?.[0]?.expanded_url;
    const joined = core.created_at?.split(" ");
    return {
      url: user.rest_id,
      title: core.name,
      author: `@${core.screen_name}`,
      thumbnailUrl: user.avatar?.image_url?.replace("_normal.", "."),
      description: [
        unescapeEntities(bio),
        website ? `**Website:** ${website}` : "",
        user.location?.location ? `**Location:** ${user.location.location}` : "",
        joined ? `**Joined:** ${joined[2]} ${joined[1]} ${joined[5]}` : ""
      ].filter(Boolean).join("\n\n") || void 0
    };
  }
  function toChapter(tweet) {
    if (!tweet.legacy || photosOf(tweet).length === 0) return void 0;
    const text = unescapeEntities(tweet.legacy.full_text.replace(/https:\/\/t\.co\/\w+/g, "")).replace(/\s+/g, " ").trim();
    return { url: tweet.rest_id, name: text || `Post #${tweet.rest_id}`, dateUpload: parseDate(tweet.legacy.created_at) };
  }
  var listings = {};
  async function nextPage(kind, key, page, load) {
    let listing = listings[kind];
    if (page === 1 || listing?.key !== key) {
      if (page > 1) return { list: { mangas: [], hasNextPage: false }, items: 0 };
      listing = listings[kind] = { key, seen: /* @__PURE__ */ new Set() };
    }
    const timeline = await load(listing.cursor);
    const items = itemsOf(timeline);
    const mangas = /* @__PURE__ */ new Map();
    for (const item of items) {
      const tweet = tweetOf(item.tweet_results);
      const user = item.user_results?.result ?? (tweet?.media_entities2?.some((media) => media.type === "photo") ? tweet.core?.user_results?.result : void 0);
      const manga = toManga(user);
      if (manga && !mangas.has(manga.url)) mangas.set(manga.url, manga);
    }
    const known = listing.seen.size;
    for (const url of mangas.keys()) listing.seen.add(url);
    listing.cursor = cursorOf(timeline);
    return { list: { mangas: [...mangas.values()], hasNextPage: listing.seen.size > known && listing.cursor !== void 0 }, items: items.length };
  }
  var readChapters = /* @__PURE__ */ new Map();
  var newestFirst = (a, b) => b.url.length - a.url.length || (a.url < b.url ? 1 : a.url > b.url ? -1 : 0);
  var source = {
    info: {
      id: "9059534917929344604",
      name: "X/Twitter",
      lang: "all",
      version: "1.0.0",
      baseUrl,
      supportsLatest: false,
      nsfw: true,
      icon: "https://cdn.jsdelivr.net/gh/keiyoushi/extensions-source@main/src/all/twitter/res/mipmap-xhdpi/ic_launcher.png",
      rateLimits: [{ host: "api.x.com", permits: 2, periodMs: 1e3 }]
    },
    /** The "For you" timeline, which repeats itself after a while. */
    async getPopularManga(page) {
      const { list } = await nextPage("home", "", page, async (cursor) => (await query("u6gNT28_o4QnTUuNDtg0ow/HomeTimeline", { ...timelineFlags, count: 20, cursor })).home.home_timeline_urt);
      return list;
    },
    async searchManga(page, text) {
      const rawQuery = text.trim();
      if (!rawQuery) return this.getPopularManga(page);
      const { list, items } = await nextPage("search", rawQuery, page, async (cursor) => {
        countSearch();
        const { search_by_raw_query: search } = await query(
          "WZB0Wu6rk1me5i7dClnTDw/SearchByRawQuery",
          { ...timelineFlags, rawQuery, product: "People", count: 50, cursor, querySource: "typed_query", withMediaGridTweet: false }
        );
        if (!search.search_timeline.timeline) throw new Error("X refused the search. Try again later.");
        return search.search_timeline.timeline;
      });
      return { ...list, hasNextPage: list.hasNextPage && items >= minSearchPage };
    },
    async getMangaDetails(manga) {
      const { user } = await query("8r5oa_2vD0WkhIAOkY4TTA/UserByRestId", { userId: manga.url });
      const details = toManga(user?.result);
      if (!details) throw new Error("This account doesn't exist or is suspended.");
      return details;
    },
    async getChapterList(manga) {
      const known = readChapters.get(manga.url) ?? [];
      const chapters = new Map(known.map((chapter) => [chapter.url, chapter]));
      let cursor;
      for (; ; ) {
        const { user } = await query(
          "jCRhbOzdgOHp6u9H4g2tEg/UserMedia",
          { userId: manga.url, count: 100, includePromotedContent: false, cursor }
        );
        const timeline = user?.result?.timeline?.timeline;
        if (!timeline) throw new Error("X didn't return this account's posts. It may be private, suspended or gone.");
        const tweets = itemsOf(timeline).map((item) => tweetOf(item.tweet_results)).filter((tweet) => tweet != null);
        const reachedKnown = tweets.some((tweet) => known.some((chapter) => chapter.url === tweet.rest_id));
        for (const tweet of tweets) {
          const chapter = toChapter(tweet);
          if (chapter) chapters.set(chapter.url, chapter);
        }
        const next = cursorOf(timeline);
        if (tweets.length === 0 || reachedKnown || !next || next === cursor) break;
        cursor = next;
      }
      const list = [...chapters.values()].sort(newestFirst);
      readChapters.set(manga.url, list);
      return list;
    },
    async getPageList(chapter) {
      const { tweetResult } = await query(
        "qxWQxcMLiTPcavz9Qy5hwQ/TweetResultByRestId",
        { tweetId: chapter.url, includePromotedContent: false, withCommunity: false, withVoice: false }
      );
      return photosOf(tweetOf(tweetResult)).map((photo) => ({ url: `${photo.media_url_https}?name=orig` }));
    },
    getMangaUrl(manga) {
      return `${baseUrl}/i/user/${manga.url}`;
    }
  };
  var index_default = source;
  return __toCommonJS(index_exports);
})();
globalThis.source = __extension.default;

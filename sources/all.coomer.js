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

  // src/all/coomer/index.ts
  var index_exports = {};
  __export(index_exports, {
    default: () => index_default
  });

  // sdk/helpers.ts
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

  // themes/kemono.ts
  var creatorsPerPage = 50;
  var postsPerPage = 50;
  var prompt = "You can change how many posts to load in the extension's settings.";
  var apiHeaders = { Accept: "text/css" };
  var serviceName = (service) => ({ fanbox: "Pixiv Fanbox", subscribestar: "SubscribeStar", dlsite: "DLsite", onlyfans: "OnlyFans" })[service] ?? service.charAt(0).toUpperCase() + service.slice(1);
  var escapeMarkdown = (text) => text.replace(/[\\*_[\]<`]/g, "\\$&");
  var htmlText = (html) => Honya.parseHTML(`<body>${html}</body>`).text();
  function parseKemonoDate(text, japan = false) {
    if (typeof text === "number") return text * 1e3;
    if (!text) return void 0;
    const date = Date.parse(/(?:Z|[+-]\d\d:?\d\d)$/.test(text) ? text : `${text}${japan ? "+09:00" : "Z"}`);
    return Number.isNaN(date) ? void 0 : date;
  }
  var postPath = (post) => `/${post.service}/user/${post.user}/post/${post.id}`;
  function images(post) {
    const seen = /* @__PURE__ */ new Set();
    return [post.file, ...post.attachments ?? []].filter((f) => !!f?.path && /\.(png|jpe?g|gif|webp)$/i.test(f.path) && !seen.has(f.path) && !!seen.add(f.path));
  }
  function textImagePaths(post) {
    if (!post.content) return [];
    return Honya.parseHTML(post.content).select("img[src^=/]").map((img) => img.attr("src"));
  }
  function hasContent(post) {
    if (images(post).length) return true;
    return post.content != null ? textImagePaths(post).length > 0 : /<img|data-image-container/.test(post.substring ?? "");
  }
  function postDate(post) {
    const pref = Honya.prefs.get("POST_DATE_PREF");
    const text = pref === "added" ? post.added ?? post.published ?? post.edited : pref === "edited" ? post.edited ?? post.published ?? post.added : post.published ?? post.added ?? post.edited;
    return parseKemonoDate(text, post.service === "fanbox" || post.service === "fantia");
  }
  var pad = (n) => String(n).padStart(2, "0");
  function displayTitle(post, date) {
    const title = post.title?.trim();
    if (title) return title;
    if (date == null) return "Post from unknown date";
    const d = new Date(date);
    return `Post from ${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} at ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }
  function toChapter(post) {
    const date = postDate(post);
    return { url: postPath(post), name: displayTitle(post, date), dateUpload: date };
  }
  function parseTags(tags) {
    if (Array.isArray(tags)) return tags.map((tag) => tag.trim()).filter(Boolean);
    const inner = typeof tags === "string" ? tags.trim().replace(/^\{|\}$/g, "") : "";
    if (!inner) return [];
    return [...inner.matchAll(/(?:^|,)\s*(?:"((?:[^"\\]|\\.)*)"\s*|([^,]*))/g)].map((m) => (m[1]?.replace(/\\(.)/g, "$1") ?? m[2] ?? "").trim()).filter(Boolean);
  }
  function kemono(info, types) {
    const baseUrl = info.baseUrl;
    const api = `${baseUrl}/api/v1`;
    const imgUrl = baseUrl.replace("//", "//img.");
    let fileServersUnreachable = false;
    let creators;
    async function allCreators() {
      if (!creators || Date.now() - creators.at > 30 * 6e4) {
        const response = await getWithRetry(`${api}/creators`);
        creators = { list: JSON.parse(response).filter((c) => c.service.toLowerCase() !== "discord"), at: Date.now() };
      }
      return creators.list;
    }
    async function getWithRetry(url) {
      let status = 0;
      for (let attempt = 0; attempt < 5; attempt++) {
        const response = await Honya.request({ url, headers: apiHeaders });
        if (response.status >= 200 && response.status < 300) return response.body;
        status = response.status;
        if (status === 429) await Honya.sleep(1e4);
      }
      throw new Error(`HTTP error ${status}`);
    }
    async function optional(path) {
      const response = await Honya.request({ url: `${api}${path}`, headers: apiHeaders });
      return response.status >= 200 && response.status < 300 ? JSON.parse(response.body) : void 0;
    }
    async function favorites(type) {
      const response = await Honya.request({ url: `${api}/account/favorites?type=${type}`, headers: apiHeaders });
      if (response.status < 200 || response.status > 299) {
        throw new Error(`Failed to fetch favorites: ${response.status === 401 ? "You are not logged in (log in through the web view)" : `HTTP error ${response.status}`}`);
      }
      return JSON.parse(response.body);
    }
    async function fetchPost(path) {
      const answer = JSON.parse(await getWithRetry(`${api}${path}`));
      if (!("post" in answer)) return answer;
      const servers = new Map([...answer.previews ?? [], ...answer.attachments ?? []].flatMap((f) => f.path && f.server ? [[f.path, f.server]] : []));
      for (const file of [answer.post.file, ...answer.post.attachments ?? []]) if (file?.path && !file.server) file.server = servers.get(file.path);
      return answer.post;
    }
    const toManga = (c) => ({
      url: `/${c.service}/user/${c.id}`,
      title: c.name,
      author: serviceName(c.service),
      thumbnailUrl: `${imgUrl}/icons/${c.service}/${c.id}`,
      description: prompt
    });
    function postManga(post, creator) {
      const first = images(post)[0];
      const content = post.content ?? post.substring;
      return {
        url: postPath(post),
        title: displayTitle(post, postDate(post)),
        author: creator ?? serviceName(post.service),
        // shortcut: plain text where Kotlin keeps the post's formatting as Markdown; port toMarkdown if it matters.
        description: content ? htmlText(content) || void 0 : void 0,
        genres: [...new Set(parseTags(post.tags))],
        thumbnailUrl: first ? `${imgUrl}/thumbnail/data${first.path}` : `${imgUrl}/icons/${post.service}/${post.user}`
      };
    }
    async function search(page, title = "", filters = [], sortBy = ["", ""]) {
      let sort = sortBy;
      let postsMode = false;
      const included = [];
      const excluded = [];
      let favoritesOnly;
      for (const filter of filters) {
        if (filter.type === "sort") sort = [filter.options[filter.selected ?? 0].value, filter.ascending ? "asc" : "desc"];
        if (filter.type === "select" && filter.id === "mode") postsMode = filter.options[filter.selected]?.value === "posts";
        if (filter.type === "tristates" && filter.id === "types") {
          included.push(...filter.included);
          excluded.push(...filter.excluded);
        }
        if (filter.type === "tristates" && filter.id === "favorites") favoritesOnly = filter.included.length ? true : filter.excluded.length ? false : void 0;
      }
      const listedType = (service) => {
        const type = serviceName(service).toLowerCase();
        return (included.length === 0 || included.includes(type)) && !excluded.includes(type);
      };
      const query = title.trim();
      return postsMode ? searchPosts(page, query, listedType, favoritesOnly) : searchCreators(page, query, sort, listedType, favoritesOnly);
    }
    async function searchCreators(page, query, sort, listedType, favoritesOnly) {
      const favorited = favoritesOnly == null ? [] : await favorites("artist");
      const favedSeq = new Map(favorited.map((f) => [`${f.service}/${f.id}`, f.faved_seq]));
      const lower = query.toLowerCase();
      const matches = (await allCreators()).filter((c) => listedType(c.service) && (!query || c.name.toLowerCase().includes(lower) || c.public_id?.toLowerCase().includes(lower) || c.id === query) && (favoritesOnly == null || favedSeq.has(`${c.service}/${c.id}`) === favoritesOnly));
      const direction = sort[1] === "desc" ? -1 : 1;
      const key = (() => {
        switch (sort[0]) {
          case "pop":
            return (c) => c.favorited ?? -1;
          case "tit":
            return (c) => c.name.toLowerCase();
          case "serv":
            return (c) => c.service;
          case "new":
            return (c) => parseKemonoDate(c.indexed) ?? 0;
          case "fav":
            if (favoritesOnly !== true) throw new Error("Please check the 'Favorites Only' filter");
            return (c) => favedSeq.get(`${c.service}/${c.id}`) ?? 0;
          default:
            return (c) => parseKemonoDate(c.updated) ?? 0;
        }
      })();
      const sorted = [...matches].sort((a, b) => {
        const x = key(a), y = key(b);
        return (x < y ? -1 : x > y ? 1 : 0) * direction;
      });
      const from = (page - 1) * creatorsPerPage;
      const to = Math.min(sorted.length, from + creatorsPerPage);
      return { mangas: sorted.slice(from, to).map(toManga), hasNextPage: to < sorted.length };
    }
    async function searchPosts(page, query, listedType, favoritesOnly) {
      const listed = (post) => listedType(post.service) && hasContent(post);
      if (favoritesOnly === true) {
        const lower = query.toLowerCase();
        const matches = (await favorites("post")).filter((p) => listed(p) && (!query || [p.title, p.content ?? p.substring].some((text) => text?.toLowerCase().includes(lower)))).sort((a, b) => (b.faved_seq ?? 0) - (a.faved_seq ?? 0));
        const from = (page - 1) * postsPerPage;
        return { mangas: matches.slice(from, from + postsPerPage).map((p) => postManga(p)), hasNextPage: from + postsPerPage < matches.length };
      }
      const params = [["o", (page - 1) * postsPerPage], ...query ? [["q", query]] : []];
      const [answer, favorited] = await Promise.all([
        getWithRetry(`${api}/posts?${queryString(params)}`),
        favoritesOnly === false ? favorites("post").then((list) => new Set(list.map(postPath))) : /* @__PURE__ */ new Set()
      ]);
      const parsed = JSON.parse(answer);
      const posts = Array.isArray(parsed) ? parsed : parsed.posts ?? [];
      return { mangas: posts.filter((p) => listed(p) && !favorited.has(postPath(p))).map((p) => postManga(p)), hasNextPage: posts.length === postsPerPage };
    }
    return {
      info: { ...info, supportsLatest: true, rateLimits: info.rateLimits ?? [{ host: baseUrl.replace(/^https?:\/\//, ""), permits: 1, periodMs: 1e3 }] },
      getPopularManga(page) {
        return search(page, "", [], ["pop", "desc"]);
      },
      getLatestUpdates(page) {
        return search(page, "", [], ["lat", "desc"]);
      },
      searchManga(page, query, filters) {
        return search(page, query, filters.length ? filters : this.getFilterList());
      },
      async getMangaDetails(manga) {
        const [service, , user, , postId] = manga.url.split("/").filter(Boolean);
        const profile = `/${service}/user/${user}`;
        if (postId) {
          const [post, creator2] = await Promise.all([fetchPost(manga.url), optional(`${profile}/profile`)]);
          return postManga(post, creator2?.name ?? manga.author);
        }
        const [creator, tags, announcements, links] = await Promise.all([
          optional(`${profile}/profile`),
          optional(`${profile}/tags`),
          optional(`${profile}/announcements`),
          optional(`${profile}/links`)
        ]);
        const thumbnailUrl = `${imgUrl}/icons/${service}/${user}`;
        if (!creator) return { thumbnailUrl };
        const handle = creator.public_id && creator.public_id.toLowerCase() !== creator.name.toLowerCase() ? creator.public_id : void 0;
        const linked = (links ?? []).filter((l) => l.service !== "discord").map((l) => `- [${escapeMarkdown(`${l.name} (${serviceName(l.service)})`)}](${baseUrl}/${l.service}/user/${encodeURIComponent(l.id)})`);
        const latest = (announcements ?? []).reduce(
          (newest, a) => !newest || (parseKemonoDate(a.added) ?? 0) > (parseKemonoDate(newest.added) ?? 0) ? a : newest,
          void 0
        );
        const description = [
          [`**Service:** ${serviceName(creator.service)}`, handle && `**Handle:** ${escapeMarkdown(handle)}`].filter(Boolean).join(" · "),
          linked.length ? `**Linked Accounts:**
${linked.join("\n")}` : "",
          latest ? `---

${htmlText(latest.content)}` : "",
          `---

${prompt}`
        ].filter(Boolean).join("\n\n");
        const genres = [...new Set([...tags ?? []].sort((a, b) => (b.post_count ?? 0) - (a.post_count ?? 0)).map((t) => t.tag.trim()).filter(Boolean))];
        return { title: creator.name, author: serviceName(creator.service), description, genres, thumbnailUrl };
      },
      async getChapterList(manga) {
        if (manga.url.includes("/post/")) {
          const post = await fetchPost(manga.url);
          return hasContent(post) ? [{ ...toChapter(post), name: "Post", chapterNumber: 1 }] : [];
        }
        const maxPosts = Math.min(Number(Honya.prefs.get("POST_PAGES") ?? "1") || 1, 75) * postsPerPage;
        const chapters = [];
        for (let offset = 0; offset < maxPosts; offset += postsPerPage) {
          const posts = JSON.parse(await getWithRetry(`${api}${manga.url}/posts?o=${offset}`));
          for (const post of posts) if (hasContent(post)) chapters.push(toChapter(post));
          if (posts.length !== postsPerPage) break;
        }
        return chapters.map((chapter, index) => ({ ...chapter, chapterNumber: chapters.length - index }));
      },
      async getPageList(chapter) {
        const post = await fetchPost(chapter.url);
        const lowRes = Honya.prefs.get("USE_LOW_RES_IMG") === true;
        const fallback = Honya.prefs.get("FALLBACK_LOW_RES_IMG") !== false;
        const thumbnail = (file) => `${imgUrl}/thumbnail/data${file.path}`;
        const full = (file) => file.server && (post.has_full !== false || !fallback) ? `${file.server}/data${file.path}` : file.temp_url || void 0;
        const files = images(post);
        const probeUrl = files.map(full).find(Boolean);
        if (!lowRes && fallback && !fileServersUnreachable && probeUrl) {
          const probe = await Honya.request({ url: probeUrl, method: "HEAD", timeoutMs: 8e3 }).catch(() => void 0);
          if (!probe || probe.status >= 400) fileServersUnreachable = true;
        }
        return [
          ...textImagePaths(post).map((path) => ({ url: `${baseUrl}/data${path}` })),
          ...files.map((file) => ({ url: !lowRes && !fileServersUnreachable && full(file) || thumbnail(file) }))
        ];
      },
      getFilterList() {
        const sorts = [["Popularity", "pop"], ["Date Indexed", "new"], ["Date Updated", "lat"], ["Alphabetical Order", "tit"], ["Service", "serv"], ["Date Favorited", "fav"]];
        return [
          { type: "select", id: "mode", name: "Search Mode", options: [{ label: "Creators", value: "creators" }, { label: "Posts", value: "posts" }], selected: 0 },
          { type: "sort", id: "sort", name: "Sort by", options: sorts.map(([label, value]) => ({ label, value })), selected: 0, ascending: false, listings: { popular: "pop", latest: "lat" } },
          { type: "tristates", id: "types", name: "Types", options: types.map((t) => ({ label: t, value: t.toLowerCase() })), included: [], excluded: [] },
          { type: "tristates", id: "favorites", name: "Favorites", options: [{ label: "Favorites Only", value: "fav" }], included: [], excluded: [] }
        ];
      }
    };
  }

  // src/all/coomer/index.ts
  var index_default = kemono({
    id: "8715899195746116471",
    name: "Coomer",
    lang: "all",
    version: "1.0.4",
    baseUrl: "https://coomer.st",
    nsfw: true,
    icon: "https://cdn.jsdelivr.net/gh/keiyoushi/extensions-source@main/src/all/coomer/res/mipmap-xhdpi/ic_launcher.png"
  }, ["OnlyFans", "Fansly", "CandFans"]);
  return __toCommonJS(index_exports);
})();
globalThis.source = __extension.default;

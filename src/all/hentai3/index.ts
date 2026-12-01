// Ported from the Keiyoushi "3Hentai" extension (v1.6.9):
// https://github.com/keiyoushi/extensions-source/tree/main/src/all/hentai3
// Licensed under the Apache License, Version 2.0.
// Not here: related galleries and opening a gallery from its link.

import { fetchPage, queryString, relativeUrl, type Filter, type HTMLNode, type Manga, type MangasPage, type Source } from "../../../sdk"

const baseUrl = "https://3hentai.net"

// [Mihon source ID, language, the site's language name]
const languages: [string, string, string][] = [
  ["6915411826598362561", "all", ""], ["7819216870104067677", "en", "english"], ["2859097949969075077", "ja", "japanese"],
  ["1633661983859923604", "ko", "korean"], ["6260479722543828095", "zh", "chinese"],
  ["373755159908438683", "es", "spanish"], ["1132983959765816866", "pt", "portuguese"], ["49558592523574241", "id", "indonesian"],
  ["7615826761003926053", "jv", "javanese"], ["3940534831604021485", "tl", "tagalog"], ["6096870058125388335", "vi", "vietnamese"],
  ["3039466073711396152", "th", "thai"], ["3523364768003208635", "my", "burmese"], ["359674482170560410", "tr", "turkish"],
  ["4917651850397277037", "ru", "russian"], ["3501213105339612791", "uk", "ukrainian"], ["7940950215101782907", "pl", "polish"],
  ["7057309244033446342", "de", "german"], ["419728421305339582", "it", "italian"],
  ["4290439286788644779", "fr", "french"], ["7640863230103182507", "nl", "dutch"], ["3862668659803323645", "cs", "czech"],
  ["8643172240389130297", "hu", "hungarian"], ["2158865776377405902", "bg", "bulgarian"], ["8884989104958593922", "is", "icelandic"],
  ["5003216810967182175", "la", "latin"], ["1533969146563051444", "ar", "arabic"], ["8630005846383434774", "ceb", "cebuano"],
]

const popularSorts: [string, string][] = [["Popular: All Time", "popular"], ["Popular: Month", "popular-30d"], ["Popular: Week", "popular-7d"], ["Popular: Today", "popular-24h"]]
/** The "Default popular" setting: the past week unless changed. */
const popularSort = () => String(Honya.prefs.get("default_popular_sort") ?? "popular-7d")

// Brackets may nest one level ("[Circle [Artist]]"); a title that is only tags stays whole.
const shortTitle = (title: string) => Honya.prefs.get("full_title") === true ? title.trim() : title.replace(/(\[(?:[^[\]]|\[[^[\]]*])*]|[({][^)}]*[)}])/g, "").trim() || title.trim()
const capitalizeEach = (text: string) => text.split(" ").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ")
// Covers and pages are the lazy-loaded thumbnails, full size without the "t".
const imageOf = (img: HTMLNode) => (img.absUrl("data-src") || img.absUrl("src")).replaceAll("t.", ".")
/** A tag as the site names it, with ♀/♂ for (female)/(male) and other brackets dropped. */
const cleanTag = (element: HTMLNode) => capitalizeEach(element.text().replaceAll("(female)", "♀").replaceAll("(male)", "♂").replace(/\([^)]*\)/g, "")).trim()
const escapeMarkdown = (text: string) => text.replace(/[\\*_[\]<`]/g, "\\$&")

async function parseList(url: string): Promise<MangasPage> {
  const { document, url: landed } = await fetchPage(url)
  // Favorites send guests to the login page.
  if (landed.includes("/login") && document.selectFirst("input[value=Login to my account]")) throw new Error("Log in through the web view to see favorites.")
  const mangas = document.select("a[href*=/d/]").flatMap((a): Manga[] => {
    const title = a.selectFirst(".title")?.ownText()
    if (title == null) return []
    const cover = a.selectFirst(".cover img")
    return [{ title: shortTitle(title), url: relativeUrl(a.absUrl("href")), thumbnailUrl: cover ? imageOf(cover) : undefined }]
  })
  return { mangas, hasNextPage: document.selectFirst("a[rel=next]") != null }
}

function details(document: HTMLNode): Partial<Manga> & { title: string } {
  const fullTitle = document.select("#main-info h1").map((h) => h.text()).join(" ").trim()
  const title = shortTitle(fullTitle)
  const names = (path: string) => document.select(`#main-info a[href*=/${path}/]`).map(cleanTag).join(", ")
  const groups = names("groups")
  const artists = names("artists")
  const pages = document.selectFirst("#main-info div.tag-container:containsOwn(Pages:) > span")?.text().trim()
  const fields: [string, string | undefined][] = [["Pages", pages], ["Categories", names("category")], ["Groups", groups], ["Series", names("series")], ["Characters", names("characters")], ["Languages", names("language")]]
  const codes = document.select("#main-info h3 > strong").map((s) => s.text()).flatMap((code) => {
    const id = code.slice(1)
    return code[0] === "d" ? [`- [3Hentai #${id}](${baseUrl}/d/${id})`] : code[0] === "g" ? [`- [nhentai #${id}](https://nhentai.net/g/${id})`] : []
  })
  // As Kotlin's MarkdownDescription lays it out.
  const description = [
    fields.filter(([, value]) => value).map(([label, value]) => `**${label}:** ${escapeMarkdown(value!)}`).join(" · "),
    codes.length ? `**Code:**\n${codes.join("\n")}` : "",
    fullTitle !== title ? `**Full Title:**\n- ${escapeMarkdown(fullTitle)}` : "",
  ].filter(Boolean).join("\n\n")
  const cover = document.selectFirst("#main-info img")
  return {
    title,
    author: groups || artists || undefined,
    artist: artists || groups || undefined,
    description: description || undefined,
    // Everything under "Tags:", the language and search links the site puts there included.
    genres: document.select("#main-info .tag-tags a.name").map(cleanTag).sort(),
    thumbnailUrl: cover ? imageOf(cover) : undefined,
    status: "completed",
  }
}

// [filter id, name, the site's search keyword, its category]; page counts and upload ages go unquoted.
const textFilters: [string, string, string, string][] = [
  ["tags", "Tags", "tag", ""], ["male_tags", "Male Tags", "tag", "male"], ["female_tags", "Female Tags", "tag", "female"],
  ["series", "Series", "series", ""], ["characters", "Characters", "character", ""], ["artist", "Artists", "artist", ""],
  ["groups", "Groups", "group", ""], ["language", "Languages", "language", ""], ["category", "Categories", "category", ""],
  ["added", "Uploaded", "added", ""], ["page", "Pages", "pages", ""],
]

function makeSource([id, lang, searchLang]: [string, string, string]): Source {
  const text = (fid: string): Filter => ({ type: "text", id: fid, name: textFilters.find(([f]) => f === fid)![1], value: "" })
  return {
    info: {
      id, name: "3Hentai", lang, version: "1.0.5", baseUrl, supportsLatest: true, nsfw: true,
      icon: "https://cdn.jsdelivr.net/gh/keiyoushi/extensions-source@main/src/all/hentai3/res/mipmap-xhdpi/ic_launcher.png",
    },

    getPopularManga(page) {
      const sort = popularSort()
      return parseList(!searchLang ? `${baseUrl}/search?q=pages%3A>0&sort=${sort}&page=${page}`
        : `${baseUrl}/language/${searchLang}${page > 1 ? `/${page}` : ""}?sort=${sort}`)
    },

    getLatestUpdates(page) {
      return parseList(searchLang ? `${baseUrl}/language/${searchLang}/${page}` : `${baseUrl}/search?q=pages%3A>0&page=${page}`)
    },

    async searchManga(page, query, filters) {
      if (query.startsWith("id:")) {
        const code = query.slice(3).trim()
        if (!/^\d+$/.test(code)) throw new Error("Incorrect ID")
        const { document, url } = await fetchPage(`${baseUrl}/d/${code}`)
        return { mangas: [{ url: relativeUrl(url), ...details(document) }], hasNextPage: false }
      }
      let sort = ""
      let offset = 0
      let favorites = false
      const terms = [query.replaceAll("♀", "female").replaceAll("♂", "male"), searchLang ? `language:${searchLang}` : ""]
      for (const filter of filters) {
        if (filter.type === "select" && filter.id === "sort") sort = filter.options[filter.selected]?.value ?? ""
        if (filter.type === "checkboxes" && filter.id === "favorites") favorites = filter.checked.length > 0
        if (filter.type !== "text") continue
        if (filter.id === "offset") offset = Math.max(0, parseInt(filter.value, 10) || 0)
        const spec = textFilters.find(([fid]) => fid === filter.id)
        if (!spec) continue
        const [, , keyword, specific] = spec
        for (const raw of filter.value.split(",").map((t) => t.trim()).filter(Boolean)) {
          const tag = raw.toLowerCase().replace(/^-/, "")
          if (!tag.trim()) continue
          const value = keyword === "pages" || keyword === "added" ? tag : `'${tag}${specific ? ` (${specific})` : ""}'`
          terms.push(`${raw.startsWith("-") ? "-" : ""}${keyword}:${value}`)
        }
      }
      const q = terms.map((t) => t.trim()).join(" ").trim() || "pages:>0"
      return parseList(`${baseUrl}${favorites ? "/user/panel/favorites" : "/search"}?${queryString([["q", q], ["page", page + offset], ["sort", sort]])}`)
    },

    async getMangaDetails(manga) {
      return details((await fetchPage(baseUrl + manga.url)).document)
    },

    async getChapterList(manga) {
      const { document, url } = await fetchPage(baseUrl + manga.url)
      const time = document.selectFirst("#main-info time")?.attr("datetime")
      return [{ name: "Chapter", url: relativeUrl(url), dateUpload: time ? Date.parse(time) || undefined : undefined }]
    },

    async getPageList(chapter) {
      const { document } = await fetchPage(baseUrl + chapter.url)
      return document.select("#thumbnail-gallery .single-thumb a > img").map((img) => ({ url: imageOf(img) }))
    },

    getFilterList(): Filter[] {
      return [
        { type: "header", id: "h0", name: "Add quote (\"...\") for exact search query match" },
        { type: "select", id: "sort", name: "Sort by", options: [["Recent", ""], ...popularSorts].map(([label, value]) => ({ label, value })), selected: 0, listings: { popular: popularSort(), latest: "" } },
        { type: "separator", id: "s1" },
        { type: "header", id: "h1", name: "Separate tags with commas (,)" },
        { type: "header", id: "h2", name: "Prepend with dash (-) to exclude" },
        { type: "header", id: "h3", name: "Use 'Male Tags' or 'Female Tags' for specific categories. 'Tags' searches all other categories." },
        ...["tags", "male_tags", "female_tags", "series", "characters", "artist", "groups", ...(searchLang ? [] : ["language"]), "category"].map(text),
        { type: "header", id: "h4", name: "Uploaded valid units are h, d, w, m, y." },
        { type: "header", id: "h5", name: "example: >20d or <20d" },
        text("added"),
        { type: "separator", id: "s2" },
        { type: "header", id: "h6", name: "Filter by pages, for example: 20 or >20 or <20" },
        text("page"),
        { type: "text", id: "offset", name: "Offset results by # pages", value: "" },
        { type: "checkboxes", id: "favorites", name: "Favorites", options: [{ label: "Favorites only", value: "fav" }], checked: [] },
        { type: "separator", id: "s3" },
        { type: "header", id: "h7", name: "Search manga directly with `id:<code>`" },
      ]
    },
  }
}

export default languages.map(makeSource)

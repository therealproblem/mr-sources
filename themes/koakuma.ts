// Koakuma (koakuma.moe), which HDoujin and NiyaNiya both moved to. Ported from the Keiyoushi
// "Koakuma" extension (versionCode 8, Apache License 2.0):
// https://github.com/keiyoushi/extensions-source/tree/main/src/all/koakuma
// Not here: solving the site's browser checks (the web view is where the user passes them), the
// original-quality setting (the site's own settings have it), the koakuma.si mirror, and the
// rating, favorites and related galleries, which the app has no fields for.
//
// Galleries are kept by ID. HDoujin's older entries are the old site's "id/key", which the site
// redirects to the gallery's new ID; saved searches are kept by their URL.

import { parseDate, pathSegments, queryParam, queryString, type Chapter, type Filter, type HTMLNode, type Manga, type MangasPage, type Source, type SourceInfo } from "../sdk"

const baseUrl = "https://koakuma.moe"

const pref = <T>(key: string, fallback: T): T => (Honya.prefs.get(key) as T | null | undefined) ?? fallback
const commaList = (text: string) => text.split(",").map((t) => t.trim()).filter(Boolean)
const isSavedSearch = (url: string) => !/^\d/.test(url)
const pageUrl = (url: string) => isSavedSearch(url) ? `${baseUrl}/${url}` : `${baseUrl}/g/${url}`

/** A page of the site, opening a visible web view if the site asks for a browser check, age confirmation, or daily clearance. */
async function fetchPage(sourceName: string, url: string): Promise<{ document: HTMLNode; url: string }> {
  for (let attempt = 0; attempt < 2; attempt++) {
    let response = await Honya.request(url)
    // Searches that follow each other too closely get a 429 that says how long to wait.
    const wait = Number(response.headers["retry-after"])
    if (response.status === 429 && wait > 0 && wait <= 10) {
      await Honya.sleep(wait * 1000)
      response = await Honya.request(url)
    }
    const document = Honya.parseHTML(response.body, response.url)
    const needsBrowserCheck = document.selectFirst("#anubis_challenge, form[action=/age]") != null
    const needsClearance = document.selectFirst("form[action=/clearance]") != null
    if (needsBrowserCheck || needsClearance) {
      if (attempt === 0) {
        await Honya.openWebView(response.url || url, {
          message: needsClearance
            ? "The site checks readers once a day. Start reading this title below, then tap Done."
            : "Wait for the browser check and choose Enter site below, then tap Done.",
        })
        continue
      }
      throw new Error(needsClearance
        ? "The site checks readers once a day. Open this title in the web view, start reading it there, then try again."
        : `Open ${sourceName} in the web view, wait for its browser check and choose Enter site, then try again.`)
    }
    // A search the site can't read.
    const alert = response.status === 400 ? document.selectFirst("[data-alert-message]")?.text() : undefined
    if (alert) throw new Error(alert)
    if (response.status < 200 || response.status > 299) throw new Error(`HTTP error ${response.status}`)
    return { document, url: response.url }
  }
  throw new Error(`Open ${sourceName} in the web view, wait for its browser check and choose Enter site, then try again.`)
}

/** One search term: `-female:"glasses"`. */
function term(keyword: string, value: string, quoted = true): string {
  const name = value.replace(/^-/, "").trim()
  return `${value.startsWith("-") ? "-" : ""}${keyword}:${quoted ? `"${name}"` : name}`
}

/** The include and exclude tag settings (HDoujin's and Koakuma's keys), as search terms; "female:glasses" names its keyword. */
function tagPreference(): string[] {
  const tags = [...commaList(pref("pref_include_tags", "")), ...commaList(`${pref("pref_exclude_tags", "")},${pref("pref_excluded_tags", "")}`).map((t) => `-${t.replace(/^-/, "")}`)]
  return tags.map((tag) => {
    const [, minus, keyword, name] = /^(-?)(?:([^:]*):)?(.*)$/.exec(tag)!
    return term(keyword?.trim() || "tag", minus + name)
  })
}

const brackets = /(\[[^\]]*]|[({][^)}]*[)}])/g
const shorten = (title: string) => pref("pref_remove_additional", false) || pref("pref_short_titles", false) ? title.replace(brackets, "").trim() || title : title

/** A genre tapped in the details ("Glasses ♀") as the search term for it. */
function searchTerm(query: string): string {
  const match = /^(.*?)\s*([♀♂])$/.exec(query)
  return match ? `${match[2] === "♀" ? "female" : "male"}:"${match[1].toLowerCase()}$"` : query
}

function parseList(document: HTMLNode): MangasPage {
  return {
    mangas: document.select("article[data-gallery-card]").flatMap((card) => {
      const link = card.selectFirst("figure a[title]")
      if (!link) return []
      return [{ url: pathSegments(link.absUrl("href"))[1], title: shorten(link.attr("title")), thumbnailUrl: card.selectFirst("figure img")?.absUrl("src") }]
    }),
    hasNextPage: document.selectFirst("a[rel=next]") != null,
  }
}

const capitalizeEach = (text: string) => text.split(" ").map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" ")
const posted = (document: HTMLNode) => parseDate(document.selectFirst("#gallery-head time[datetime]")?.attr("datetime"))

function toDetails(document: HTMLNode): Partial<Manga> {
  const title = document.selectFirst("#gallery-title")?.text()
  if (!title) throw new Error("This gallery isn't on the site any more.")
  // The names under one of the site's tag namespaces; each link's title is "namespace:name".
  const tags = (namespace: string, suffix = "") => document.select(`#gallery-tags ul[data-namespace=${namespace}] a[title]`)
    .map((a) => capitalizeEach(a.attr("title").replace(/^[^:]*:/, "")) + suffix)
  const artists = tags("artist"), circles = tags("group"), parodies = tags("parody"), characters = tags("character")
  const uploader = document.selectFirst("#gallery-box dt:containsOwn(Uploader) + dd")?.text()

  let description = ""
  for (const [label, names] of [["Circles", circles], ["Uploaders", uploader ? [uploader] : []], ["Parodies", parodies], ["Characters", characters]] as [string, string[]][]) {
    if (names.length) description += `${label}: ${names.join(", ")}\n`
  }
  if (description) description += "\n"
  const date = posted(document)
  if (date) description += `Posted: ${new Date(date).toUTCString()}\n`
  const pages = document.selectFirst("#gallery-head div[title$=pages]")?.text()
  if (pages) description += `Pages: ${parseInt(pages, 10) || pages}\n`
  const alternative = document.selectFirst("#gallery-title + div[lang] span")?.text()
  if (alternative) description += `\nAlternative Title(s): \n- ${alternative}\n`

  return {
    title: shorten(title),
    thumbnailUrl: document.selectFirst("section[aria-labelledby=gallery-title] > header figure img")?.absUrl("src"),
    author: (circles.length ? circles : artists).join(", "),
    artist: artists.join(", "),
    genres: [...artists, ...circles, ...parodies, ...characters, ...tags("tag"), ...tags("female", " ♀"), ...tags("male", " ♂"), ...tags("mixed"), ...tags("other")],
    description,
    status: "completed",
  }
}

/** The number a gallery's title gives it: "Ch. 3", "#3", "Vol. 2", or one at its end. */
function titleNumber(title: string): number | undefined {
  const match = [...title.replace(brackets, " ").matchAll(/(?:\b(?:ch(?:apter)?|vol(?:ume)?|part|ep(?:isode)?)\.?\s*|#)(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*$/gi)].pop()
  return match ? Number(match[1] ?? match[2]) : undefined
}

/** Titles with their numbers padded, so "Ch. 2" sorts before "Ch. 10". */
const titleOrder = (title: string) => title.replace(brackets, " ").toLowerCase().replace(/\d+/g, (digits) => digits.padStart(10, "0"))

const maxSavedPages = 20

/** A saved search's galleries as chapters: the first result is the first chapter, so it comes last. */
async function savedSearchChapters(sourceName: string, manga: Manga): Promise<Chapter[]> {
  const chapters: Chapter[] = []
  for (let page = 1; ; page++) {
    if (page > maxSavedPages) throw new Error(`Over ${maxSavedPages} pages of results, narrow the search`)
    const { document } = await fetchPage(sourceName, page === 1 ? pageUrl(manga.url) : `${pageUrl(manga.url)}${manga.url.includes("?") ? "&" : "?"}page=${page}`)
    for (const card of document.select("article[data-gallery-card]")) {
      const link = card.selectFirst("figure a[title]")
      if (!link) continue
      const name = shorten(link.attr("title"))
      chapters.push({ url: pathSegments(link.absUrl("href"))[1], name, chapterNumber: titleNumber(name), dateUpload: parseDate(card.selectFirst("time[datetime]")?.attr("datetime")) })
    }
    if (!document.selectFirst("a[rel=next]")) break
  }
  const sort = queryParam(manga.url, "sort")
  // The site sorts titles as text, which puts "Ch. 10" before "Ch. 2".
  if (sort === "title" || sort === "title-desc") {
    const direction = sort === "title" ? 1 : -1
    chapters.sort((a, b) => titleOrder(a.name) < titleOrder(b.name) ? -direction : direction)
  }
  // Their own numbers only help when every gallery has one.
  if (chapters.some((c) => c.chapterNumber === undefined)) chapters.forEach((c, index) => { c.chapterNumber = index + 1 })
  return chapters.reverse()
}

const keywords: [string, string][] = [
  ["tag", "Tags"], ["male", "Male Tags"], ["female", "Female Tags"], ["mixed", "Mixed Tags"], ["other", "Other Tags"],
  ["artist", "Artists"], ["parody", "Parodies"], ["character", "Characters"], ["group", "Circles"], ["magazine", "Magazines"], ["cosplayer", "Cosplayers"],
]
const siteLanguages: [string, string][] = [["No Text", "zxx"], ["Japanese", "ja"], ["English", "en"], ["Chinese", "zh"], ["French", "fr"], ["Italian", "it"], ["Korean", "ko"], ["Portuguese", "pt"]]
const comparisons: [string, string][] = [["pages", "Pages (>20)"], ["rating", "Rating (>=4)"], ["uploaded", "Uploaded (<7d)"]]

/** @param popularSort The sort behind Popular: the site's Popular lists ("popular:…") can't be searched or take the tag settings. */
export function koakuma(source: Pick<SourceInfo, "id" | "name" | "lang" | "version">, popularSort: "views" | "popular:"): Source {
  const { name, lang } = source
  const defaultLanguages = () => pref<string[]>("pref_languages", [])

  /** A search's address below baseUrl. */
  const searchPath = (page: number, sort: string, terms: string[], params: [string, string][] = [], chosen = defaultLanguages()) => {
    const popular = /^popular:(.*)$/.exec(sort)
    if (popular && terms.length) throw new Error("The site can't search its Popular lists. Choose another sort.")
    // Spanish isn't among the site's languages, only its tags.
    const q = [...terms, ...(popular ? [] : tagPreference()), ...(lang === "es" ? [`language:"spanish"`] : [])].join(" ")
    if (q) params.push(["q", q])
    if (popular ? popular[1] : sort !== "best") params.push(popular ? ["window", popular[1]] : ["sort", sort])
    const languages = lang === "all" ? chosen : lang === "es" ? [] : [lang]
    if (languages.length) params.push(["lang", languages.join(",")])
    if (page > 1) params.push(["page", String(page)])
    const query = queryString(params).replace(/%2C/g, ",")
    return (popular ? "popular" : "browse") + (query && `?${query}`)
  }
  const list = async (path: string) => parseList((await fetchPage(name, `${baseUrl}/${path}`)).document)

  return {
    info: {
      ...source, baseUrl, supportsLatest: true, nsfw: true,
      icon: "https://cdn.jsdelivr.net/gh/keiyoushi/extensions-source@main/src/all/koakuma/res/mipmap-xhdpi/ic_launcher.png",
      // The site allows 120 pages a minute.
      rateLimits: [{ host: "koakuma.moe", permits: 2, periodMs: 1000 }],
    },

    getPopularManga(page) {
      return list(searchPath(page, popularSort, []))
    },

    getLatestUpdates(page) {
      return list(searchPath(page, "newest", []))
    },

    async searchManga(page, query, filters) {
      const terms = query.trim() ? [searchTerm(query.trim())] : []
      const params: [string, string][] = []
      let sort = "best", entryName = "", chosen: string[] | undefined
      for (const filter of filters) {
        if (filter.type === "select" && filter.id === "sort") {
          sort = filter.options[filter.selected]?.value ?? sort
        } else if (filter.type === "checkboxes" && filter.id === "lang") {
          chosen = filter.options.map((o) => o.value).filter((value) => filter.checked.includes(value))
        } else if (filter.type === "checkboxes") {
          const sum = filter.checked.reduce((total, value) => total + Number(value), 0)
          if (sum > 0) params.push([filter.id, String(sum)])
        } else if (filter.type === "text" && filter.id === "save") {
          entryName = filter.value.trim()
        } else if (filter.type === "text") {
          const quoted = !comparisons.some(([keyword]) => keyword === filter.id)
          terms.push(...commaList(filter.value).map((value) => term(filter.id, value, quoted)))
        }
      }
      if (!entryName) return list(searchPath(page, sort, terms, params, chosen))
      const url = searchPath(1, sort, terms, params, chosen)
      return { mangas: [{ url, title: entryName, thumbnailUrl: (await list(url)).mangas[0]?.thumbnailUrl }], hasNextPage: false }
    },

    getMangaUrl(manga) {
      return pageUrl(manga.url)
    },

    async getMangaDetails(manga) {
      if (!isSavedSearch(manga.url)) return toDetails((await fetchPage(name, pageUrl(manga.url))).document)
      // The cards carry no tags, so a saved search takes its artists and tags from its first gallery.
      const first = (await list(manga.url)).mangas[0]
      const { author, artist, genres } = first ? toDetails((await fetchPage(name, pageUrl(first.url))).document) : {}
      const q = queryParam(manga.url, "q")
      return { thumbnailUrl: first?.thumbnailUrl, author, artist, genres, description: q && `Search: ${q}`, status: "ongoing" }
    },

    async getChapterList(manga) {
      if (isSavedSearch(manga.url)) return savedSearchChapters(name, manga)
      const { document } = await fetchPage(name, pageUrl(manga.url))
      return [{ url: manga.url, name: "Chapter", dateUpload: posted(document) }]
    },

    async getPageList(chapter) {
      // An old "id/key" leads to the gallery's new ID, which the reader needs.
      const gallery = chapter.url.includes("/") ? pathSegments((await fetchPage(name, pageUrl(chapter.url))).url)[1] : chapter.url
      const { document } = await fetchPage(name, `${pageUrl(gallery)}/read/1`)
      const pages = document.select("a[data-reader-preview][data-src]").map((a) => ({ url: a.absUrl("data-src") }))
      if (pages.length === 0) throw new Error("No Images Found")
      return pages
    },

    getFilterList(): Filter[] {
      const text = ([fid, name]: [string, string]): Filter => ({ type: "text", id: fid, name, value: "" })
      return [
        {
          type: "select", id: "sort", name: "Sort by", selected: 0, listings: { popular: popularSort, latest: "newest" },
          options: [
            ["Best Match", "best"], ["Newest", "newest"], ["Oldest", "oldest"], ["Favourites", "favorites"], ["Views", "views"], ["Rating", "rating"],
            ["Pages", "pages"], ["Title A–Z", "title"], ["Title Z–A", "title-desc"], ["Popular Today", "popular:day"], ["Popular This Week", "popular:"],
            ["Popular This Month", "popular:month"], ["Popular, 6 Months", "popular:halfyear"], ["Popular This Year", "popular:year"],
          ].map(([label, value]) => ({ label, value })),
        },
        { type: "checkboxes", id: "cat", name: "Categories", options: [["Manga", "1"], ["Doujinshi", "2"], ["Artist CG", "4"], ["Non-H", "8"], ["Cosplay", "16"]].map(([label, value]) => ({ label, value })), checked: [] },
        { type: "checkboxes", id: "part", name: "Partitions", options: [["Koharu", "1"], ["Sukebe", "2"], ["Koakuma", "4"]].map(([label, value]) => ({ label, value })), checked: [] },
        ...(lang === "all" ? [{ type: "checkboxes", id: "lang", name: "Languages", options: siteLanguages.map(([label, value]) => ({ label, value })), checked: defaultLanguages() } satisfies Filter] : []),
        { type: "separator", id: "s1" },
        { type: "header", id: "h1", name: "Separate tags with commas (,)" },
        { type: "header", id: "h2", name: "Prepend with dash (-) to exclude" },
        ...keywords.map(text),
        { type: "separator", id: "s2" },
        ...comparisons.map(text),
        { type: "separator", id: "s3" },
        { type: "header", id: "h3", name: "Name this search to save it as one entry, with its galleries as chapters in the sort's order" },
        text(["save", "Save as Entry Named"]),
      ]
    },
  }
}

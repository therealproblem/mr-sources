// Ported from the Keiyoushi "MangaFire" extension (all/mangafire, versionCode 45):
// https://github.com/keiyoushi/extensions-source/tree/a8f1fea0d8e43c73ad87c4cd2bb986a464fd162c/src/all/mangafire
// Licensed under the Apache License, Version 2.0.
// Not here: the automatic OpenCV shape-selecting captcha solver and its client hints, related titles,
// and deep-link/getMangaByUrl resolution which the Source API doesn't expose.

import { type Chapter, type Filter, type FilterOption, type Manga, type MangaStatus, type MangasPage, type Source } from "../../../sdk"
import { api } from "./vrf"

const baseUrl = "https://mangafire.to"
const volumePrefix = "volume/"

// [Mihon source ID, language]
const languages: [string, string][] = [
  ["6084907896154116083", "en"],
  ["8098539940032331958", "es"],
  ["3849324770075062403", "es-419"],
  ["6228021941803932286", "fr"],
  ["524110931382140732", "ja"],
  ["758400875161895515", "pt"],
  ["7842137233968841729", "pt-BR"],
]

interface ApiResponse<T> { data: T[]; meta?: { last_page?: number; has_more?: boolean } }
interface FilterOptionDto { id: number; name: string }
interface FilterOptionsDto {
  genres?: FilterOptionDto[]
  themes?: FilterOptionDto[]
  demographics?: FilterOptionDto[]
}
interface TagDto { id: number; type: string }
interface PosterDto { large?: string }
interface EntityDto { name: string }
interface RatingDto { average?: number; count: number }
interface LinkDto { site: string; name: string; url: string }

interface MangaDto {
  url: string
  title: string
  poster?: PosterDto
}

interface MangaDetailsDto extends MangaDto {
  type?: string
  status?: string
  synopsis_html?: string
  authors?: EntityDto[]
  artists?: EntityDto[]
  genres?: EntityDto[]
  themes?: EntityDto[]
  demographics?: EntityDto[]
  formats?: EntityDto[]
  year?: number
  rating?: RatingDto
  alt_titles?: string[]
  links?: LinkDto[]
}

interface VolumeDto {
  id: string
  number: number
  name?: string
}

interface ChapterDto {
  id: string
  number: number
  name?: string
  created_at?: number
  type?: string
}

interface PagesResponse {
  data: {
    pages: {
      items: { url: string }[]
    }
  }
}

function makeSource([id, lang]: [string, string]): Source {
  const langCode = lang === "es-419" ? "es-la" : lang === "pt-BR" ? "pt-br" : lang
  const pref = <T>(key: string, fallback: T): T => (Honya.prefs.get(key) as T | null | undefined) ?? fallback
  const contentRating = () => pref<string[]>("pref_content_rating", [])

  const authorTagCache = new Map<string, TagDto | null>()

  async function titles(params: [string, string][]): Promise<MangasPage> {
    const res = await api<ApiResponse<MangaDto>>(baseUrl, "/api/v2/titles", params)
    return { mangas: res.data.map(toManga), hasNextPage: res.meta?.has_more ?? false }
  }

  async function fetchAllPages<T>(path: string): Promise<T[]> {
    const page = (n: number) => api<ApiResponse<T>>(baseUrl, path, [
      ["language", langCode],
      ["order", "desc"],
      ["page", String(n)],
      ["limit", "200"],
      ["with_total", "1"],
    ])
    const first = await page(1)
    const lastPage = first.meta?.last_page ?? 1
    const rest = await Promise.all(Array.from({ length: Math.max(0, lastPage - 1) }, (_, i) => page(i + 2)))
    return [first, ...rest].flatMap((res) => res.data)
  }

  return {
    info: {
      id,
      name: "MangaFire",
      lang,
      version: "1.1.0",
      baseUrl,
      supportsLatest: true,
      nsfw: true,
      icon: "https://cdn.jsdelivr.net/gh/keiyoushi/extensions-source@main/src/all/mangafire/res/mipmap-xhdpi/ic_launcher.png",
      rateLimits: [{ host: "mangafire.to", permits: 2, periodMs: 1000 }],
    },

    getPopularManga(page) {
      return titles([
        ["order[views_30d]", "desc"],
        ["languages[]", langCode],
        ["page", String(page)],
        ["limit", "50"],
        ...contentRating().map((r): [string, string] => ["content_ratings[]", r]),
      ])
    },

    getLatestUpdates(page) {
      return titles([
        ["order[chapter_updated_at]", "desc"],
        ["languages[]", langCode],
        ["page", String(page)],
        ["limit", "50"],
        ...contentRating().map((r): [string, string] => ["content_ratings[]", r]),
      ])
    },

    async searchManga(page, query, filters) {
      if (filters.length === 0) filters = filterList(contentRating())
      const params: [string, string][] = []
      if (query.trim()) params.push(["keyword", query.trim()])
      params.push(["languages[]", langCode], ["page", String(page)], ["limit", "50"])

      const author = filters.find((f) => f.id === "author")
      const authorQuery = author?.type === "text" ? author.value.trim() : ""
      if (authorQuery) {
        let match = authorTagCache.get(authorQuery)
        if (match === undefined) {
          const tags = await api<{ data: TagDto[] }>(baseUrl, "/api/v2/tags", [["keyword", authorQuery]])
          match = tags.data.find((tag) => tag.type === "author" || tag.type === "artist") ?? null
          if (authorTagCache.size >= 20) authorTagCache.delete(authorTagCache.keys().next().value!)
          authorTagCache.set(authorQuery, match)
        }
        if (!match) return { mangas: [], hasNextPage: false }
        params.push([match.type === "artist" ? "artists[]" : "authors[]", String(match.id)])
      }

      for (const filter of filters) params.push(...filterParams(filter))
      return titles(params)
    },

    async getMangaDetails(manga) {
      const res = await api<{ data: MangaDetailsDto }>(baseUrl, `/api/v2/titles/${hid(manga.url)}`)
      return toDetails(res.data)
    },

    async getChapterList(manga) {
      const id = hid(manga.url)
      const memo = JSON.stringify({ manga_url: manga.url })
      if (pref("show_as_volumes", false)) {
        // Titles without volumes in this language fall back to chapters.
        const volumes = await fetchAllPages<VolumeDto>(`/api/v2/titles/${id}/volumes`)
        if (volumes.length > 0) return volumes.map((v) => volumeChapter(v, memo))
      }
      let chapters = (await fetchAllPages<ChapterDto>(`/api/v2/titles/${id}/chapters`)).map((c) => toChapter(c, memo))
      if (pref("merge_chapters", false)) {
        const preferOfficial = pref("prefer_official", true)
        const isOfficial = (c: Chapter) => c.scanlator?.toLowerCase() === "official"
        const seen = new Set<number | undefined>()
        chapters = [...chapters]
          .sort((a, b) => Number(preferOfficial ? !isOfficial(a) : isOfficial(a)) - Number(preferOfficial ? !isOfficial(b) : isOfficial(b)))
          .filter((c) => (seen.has(c.chapterNumber) ? false : (seen.add(c.chapterNumber), true)))
          .sort((a, b) => (b.chapterNumber ?? 0) - (a.chapterNumber ?? 0))
      }
      return chapters
    },

    async getPageList(chapter) {
      // Older versions saved the chapter's web path.
      if (chapter.url.startsWith("/")) throw new Error("Refresh the chapter list.")
      const endpoint = chapter.url.startsWith(volumePrefix)
        ? `volumes/${chapter.url.slice(volumePrefix.length)}`
        : `chapters/${chapter.url}`
      const res = await api<PagesResponse>(baseUrl, `/api/v2/${endpoint}`)
      return res.data.pages.items.map((p) => ({ url: p.url }))
    },

    async fetchFilterData() {
      const res = await api<{ data: FilterOptionsDto }>(baseUrl, "/api/v2/filter-options")
      return res.data
    },

    getFilterList(data) {
      return filterList(contentRating(), data as FilterOptionsDto | undefined)
    },
  }
}

export default languages.map(makeSource)

/** The title's hid: from /title/<hid>-<slug>, or the old /manga/<slug>.<hid>. */
function hid(url: string): string {
  const last = url.replace(/\/$/, "").split("/").pop() ?? ""
  if (last.includes(".")) return last.slice(last.lastIndexOf(".") + 1)
  if (last.includes("-")) return last.slice(0, last.indexOf("-"))
  return last
}

function toManga(dto: MangaDto): Manga {
  return {
    url: dto.url,
    title: dto.title,
    thumbnailUrl: dto.poster?.large,
  }
}

function toDetails(dto: MangaDetailsDto): Partial<Manga> {
  const statuses: Record<string, MangaStatus> = {
    releasing: "ongoing",
    finished: "completed",
    on_hiatus: "onHiatus",
    discontinued: "cancelled",
  }
  return {
    url: dto.url,
    title: dto.title,
    thumbnailUrl: dto.poster?.large,
    author: dto.authors?.map((a) => a.name).join(", "),
    artist: dto.artists?.map((a) => a.name).join(", "),
    description: description(dto),
    genres: [
      ...(dto.type ? [dto.type.charAt(0).toUpperCase() + dto.type.slice(1)] : []),
      ...(dto.genres ?? []).map((g) => g.name),
      ...(dto.demographics ?? []).map((d) => d.name),
      ...(dto.themes ?? []).map((t) => t.name),
      ...(dto.formats ?? []).map((f) => f.name),
    ],
    status: statuses[dto.status?.toLowerCase() ?? ""] ?? "unknown",
  }
}

function description(dto: MangaDetailsDto): string | undefined {
  const average = dto.rating?.average
  const count = dto.rating?.count ?? 0
  const halves = Math.min(10, Math.max(0, Math.ceil((average ?? 0) - 0.5)))
  const stars = "★".repeat(halves >> 1) + "✬".repeat(halves % 2) + "☆".repeat(5 - ((halves + 1) >> 1))
  const rating = average != null && count > 0 ? `${stars} ${Math.round(average * 100) / 100} (${count})` : ""
  const list = (label: string, items: string[]) => items.length ? `**${label}:**\n${items.map((item) => `- ${item}`).join("\n")}` : ""
  const links = (dto.links ?? [])
    .filter((link) => link.name && link.url)
    .map((link) => `[${link.name}](${link.url.replace(/ /g, "%20").replace(/\(/g, "%28").replace(/\)/g, "%29")})`)
  return [
    [rating, dto.year].filter(Boolean).join("\n"),
    dto.synopsis_html ? Honya.parseHTML(`<body>${dto.synopsis_html}</body>`).text() : "",
    list("Alternative Names", [...new Set((dto.alt_titles ?? []).map((t) => t.trim()).filter(Boolean))]),
    list("Links", links),
  ].filter(Boolean).join("\n\n") || undefined
}

function toChapter(dto: ChapterDto, sourceData: string): Chapter {
  const number = String(dto.number)
  return {
    url: dto.id,
    name: dto.name?.trim() ? `Ch. ${number} - ${dto.name}` : `Ch. ${number}`,
    chapterNumber: dto.number,
    scanlator: dto.type,
    dateUpload: dto.created_at ? dto.created_at * 1000 : undefined,
    sourceData,
  }
}

function volumeChapter(dto: VolumeDto, sourceData: string): Chapter {
  const number = String(dto.number)
  return {
    url: `${volumePrefix}${dto.id}`,
    name: dto.name?.trim() ? `Vol. ${number} - ${dto.name}` : `Vol. ${number}`,
    chapterNumber: dto.number,
    sourceData,
  }
}

// Filters: the extension's own `id`s are the query parameter each one sets.

const options = (pairs: [string, string][]): FilterOption[] => pairs.map(([label, value]) => ({ label, value }))
const dtoOptions = (items: FilterOptionDto[]): FilterOption[] => items.map((item) => ({ label: item.name, value: String(item.id) }))

const sorts: [string, string][] = [
  ["Latest update", "chapter_updated_at"],
  ["Best match", "relevance"],
  ["Recently added", "created_at"],
  ["Title", "title"],
  ["Year", "year"],
  ["Rating", "score"],
  ["Views 7 days", "views_7d"],
  ["Views 30 days", "views_30d"],
  ["Views all time", "views_total"],
  ["Follows", "follows_total"],
  ["Trending", "trending"],
  ["Rank", "rank"],
]

function filterList(contentRating: string[], data?: FilterOptionsDto): Filter[] {
  const filters: Filter[] = [
    {
      type: "checkboxes",
      id: "content_ratings[]",
      name: "Content Rating",
      options: options([["Safe", "safe"], ["Suggestive", "suggestive"], ["Erotica", "erotica"], ["Pornographic", "pornographic"]]),
      checked: contentRating,
    },
    { type: "separator", id: "s1" },
    {
      type: "checkboxes",
      id: "types[]",
      name: "Type",
      options: options([["Manga", "manga"], ["Manhwa", "manhwa"], ["Manhua", "manhua"], ["Other", "other"]]),
      checked: [],
    },
    { type: "separator", id: "s2" },
  ]

  if (data) {
    filters.push(
      { type: "select", id: "genres_mode", name: "Genre and theme match mode", options: options([["AND", "and"], ["OR", "or"]]), selected: 0 },
      { type: "tristates", id: "genres", name: "Genres", options: dtoOptions(data.genres ?? []), included: [], excluded: [] },
      { type: "separator", id: "s3" },
      { type: "checkboxes", id: "theme_ids[]", name: "Themes", options: dtoOptions(data.themes ?? []), checked: [] },
      { type: "separator", id: "s4" },
      { type: "checkboxes", id: "demographics[]", name: "Demographics", options: dtoOptions(data.demographics ?? []), checked: [] },
      { type: "separator", id: "s5" },
    )
  }

  filters.push(
    {
      type: "checkboxes",
      id: "statuses[]",
      name: "Status",
      options: options([
        ["Releasing", "releasing"],
        ["Finished", "finished"],
        ["On Hiatus", "on_hiatus"],
        ["Discontinued", "discontinued"],
        ["Not Yet Released", "not_yet_released"],
      ]),
      checked: [],
    },
    { type: "separator", id: "s6" },
    { type: "text", id: "author", name: "Author / Artist", value: "" },
    { type: "text", id: "year_from", name: "Release year (From)", value: "" },
    { type: "text", id: "year_to", name: "Release year (To)", value: "" },
    { type: "text", id: "min_chap", name: "Minimum chapters", value: "" },
    { type: "separator", id: "s7" },
    {
      type: "sort",
      id: "sort",
      name: "Sort by",
      options: options(sorts),
      selected: 1,
      ascending: false,
      listings: { popular: "views_30d", latest: "chapter_updated_at" },
    },
  )
  return filters
}

function filterParams(filter: Filter): [string, string][] {
  switch (filter.type) {
    case "checkboxes":
      return filter.options.filter((o) => filter.checked.includes(o.value)).map((o) => [filter.id, o.value])
    case "tristates":
      return filter.options.flatMap((o): [string, string][] =>
        filter.included.includes(o.value) ? [["genres_in[]", o.value]] : filter.excluded.includes(o.value) ? [["genres_ex[]", o.value]] : [])
    case "select":
      if (filter.id === "genres_mode") {
        const mode = filter.options[filter.selected]?.value ?? "and"
        return [["genres_mode", mode], ["theme_mode", mode]]
      }
      return []
    case "sort":
      if (filter.id === "sort") {
        const field = filter.options[filter.selected ?? 1]?.value ?? "relevance"
        // Rank 1 is the best, so the descending choice lists it first.
        const ascending = filter.ascending !== (field === "rank")
        return [[`order[${field}]`, ascending ? "asc" : "desc"]]
      }
      return []
    case "text": {
      const number = Number.parseInt(filter.value, 10)
      if (filter.id === "min_chap") return number > 0 ? [["min_chap", String(number)]] : []
      if (filter.id === "year_from" || filter.id === "year_to") return Number.isNaN(number) ? [] : [[filter.id, String(number)]]
      return []
    }
    default:
      return []
  }
}

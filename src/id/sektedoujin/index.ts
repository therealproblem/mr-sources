// Ported from the Keiyoushi "Sekte Doujin" extension (v1.6.9):
// https://github.com/keiyoushi/extensions-source/tree/main/src/id/sektedoujin
// Licensed under the Apache License, Version 2.0.
// Everything is ported; only Fetch.XHR's request headers are left out (the API answers without them).

import { absoluteUrl, fetchJSON, parseDate, queryString, type Chapter, type Filter, type Manga, type MangaStatus, type Source } from "../../../sdk"

const baseUrl = "https://sektedoujin.cc"

interface MangaDto { slug: string; title: string; cover_image: string }
interface SeriesDto {
  series: MangaDto & { alt_title?: string | null; status?: string | null; type?: string | null; author?: string | null; artist?: string | null; genres?: string | null; synopsis?: string | null }
  chapters: { chapter_number: string; title: string; published_at?: string | null }[]
}

const statuses: Record<string, MangaStatus> = { Ongoing: "ongoing", Completed: "completed", Hiatus: "onHiatus" }
const toManga = (m: MangaDto): Manga => ({ url: `/manga/${m.slug}`, title: m.title, thumbnailUrl: absoluteUrl(m.cover_image, baseUrl) })
// Entries from the old WordPress (MangaThemesia) site are stored as "/manga/<slug>/".
const slugOf = (url: string) => url.replace(/\/+$/, "").split("/").pop()!
const series = (slug: string) => fetchJSON<SeriesDto>(`${baseUrl}/api/series/${encodeURIComponent(slug)}`)
const bootstrap = () => fetchJSON<{ popularSidebar: { all: MangaDto[] }; genres: { name: string }[] }>(`${baseUrl}/api/bootstrap`)

const select = (id: string, name: string, options: string[]): Filter =>
  ({ type: "select", id, name, options: [{ label: "Semua", value: "" }, ...options.map((o) => ({ label: o, value: o }))], selected: 0 })

const source: Source = {
  info: {
    id: "7949854430526190429", name: "Sekte Doujin", lang: "id", version: "2.0.0", baseUrl, supportsLatest: true, nsfw: true,
    icon: "https://cdn.jsdelivr.net/gh/keiyoushi/extensions-source@main/src/id/sektedoujin/res/mipmap-xhdpi/ic_launcher.png",
    rateLimits: [{ host: "sektedoujin.cc", permits: 4, periodMs: 1000 }],
  },

  async getPopularManga() {
    return { mangas: (await bootstrap()).popularSidebar.all.map(toManga), hasNextPage: false }
  },

  getLatestUpdates(page) {
    return this.searchManga(page, "", [])
  },

  async searchManga(page, query, filters) {
    const params: [string, string][] = [["page", String(page)], ["limit", "24"]]
    if (query.trim()) params.push(["q", query.trim()])
    for (const f of filters) if (f.type === "select" && f.options[f.selected]?.value) params.push([f.id, f.options[f.selected].value])
    const result = await fetchJSON<{ items: MangaDto[]; totalPages: number }>(`${baseUrl}/api/latest?${queryString(params)}`)
    return { mangas: result.items.map(toManga), hasNextPage: page < result.totalPages }
  },

  async getMangaDetails(manga) {
    const s = (await series(slugOf(manga.url))).series
    const alt = (s.alt_title ?? "").split(",").map((t) => t.trim()).filter(Boolean)
    const real = (name?: string | null) => (name && name !== "-" ? name : undefined)
    return {
      title: s.title,
      thumbnailUrl: absoluteUrl(s.cover_image, baseUrl),
      author: real(s.author),
      artist: real(s.artist),
      genres: [...(s.type ? [s.type] : []), ...(s.genres ?? "").split(",").map((g) => g.trim()).filter(Boolean)],
      status: statuses[s.status ?? ""] ?? "unknown",
      description: [s.synopsis ?? "", alt.length ? `Judul Alternatif:\n${alt.map((t) => `- ${t}`).join("\n")}` : ""].filter(Boolean).join("\n\n"),
    }
  },

  async getChapterList(manga) {
    const slug = slugOf(manga.url)
    return (await series(slug)).chapters.map((c): Chapter => {
      const number = /\d+(\.\d+)?/.exec(c.chapter_number)
      return { url: `/read/${slug}/chapter-${c.chapter_number}`, name: c.title, chapterNumber: number ? Number(number[0]) : undefined, dateUpload: parseDate(c.published_at) }
    })
  },

  async getPageList(chapter) {
    const [, , slug, number] = chapter.url.split("/")
    if (!number?.startsWith("chapter-")) throw new Error("Refresh the chapter list.") // an old MangaThemesia chapter URL
    const result = await fetchJSON<{ chapter: { images: string[] } }>({
      url: `${baseUrl}/api/read/${slug}/${number.slice("chapter-".length)}`,
      headers: { Referer: baseUrl + chapter.url },
    })
    return result.chapter.images.map((url) => ({ url }))
  },

  async fetchFilterData() {
    return (await bootstrap()).genres.map((g) => g.name)
  },

  getFilterList(data) {
    return [
      ...(Array.isArray(data) ? [select("genre", "Genre", data as string[])] : []),
      select("type", "Tipe", ["Manhwa", "Manga", "Manhua", "Doujinshi"]),
      select("status", "Status", ["Ongoing", "Completed", "Hiatus"]),
    ]
  },
}

export default source

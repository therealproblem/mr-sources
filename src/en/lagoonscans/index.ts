// Ported from the Keiyoushi "Lagoon Scans" extension (mangathemesia theme, versionCode 2):
// https://github.com/keiyoushi/extensions-source/tree/main/src/en/lagoonscans
// Licensed under the Apache License, Version 2.0.

import { fetchJSON, parseDate, relativeUrl, type Filter } from "../../../sdk"
import { mangathemesia } from "../../../themes/mangathemesia"

const baseUrl = "https://lagoonscans.com"
const pageSize = 40

const theme = mangathemesia({
  info: {
    id: "7925933833035450162",
    name: "Lagoon Scans",
    lang: "en",
    version: "1.1.2",
    baseUrl,
    icon: "https://cdn.jsdelivr.net/gh/keiyoushi/extensions-source@main/src/en/lagoonscans/res/mipmap-xhdpi/ic_launcher.png",
  },
  seriesDetailsSelector: "div#lgs",
  seriesTitleSelector: "#ti h1",
  seriesArtistSelector: "dl div:has(> dt:containsOwn(Artist)) > dd",
  seriesAuthorSelector: "dl div:has(> dt:containsOwn(Author)) > dd",
  seriesDescriptionSelector: "#syn",
  seriesAltNameSelector: "#ti .al",
  seriesGenreSelector: "#ti .gn a",
  seriesTypeSelector: "dl div:has(> dt:containsOwn(Type)) > dd",
  seriesStatusSelector: "dl div:has(> dt:containsOwn(Status)) > dd",
  seriesThumbnailSelector: "img.cvr",
  chapterListSelector: "#cl li",
  chapterFromElement(chapter, element) {
    const number = parseFloat(element.attr("data-n"))
    return {
      ...chapter,
      name: element.selectFirst(".n")?.text() || chapter.name,
      chapterNumber: Number.isNaN(number) ? undefined : number,
      dateUpload: parseDate(element.selectFirst("time[datetime]")?.attr("datetime")),
    }
  },
})

/** The whole catalogue, which the site lists and searches in the browser. Rows are positional. */
interface Catalogue { genres: [name: string, slug: unknown, count: number, id: number][]; series: unknown[][] }

// The site's own cache-busting: a new address every five minutes.
const catalogue = () => fetchJSON<Catalogue>(`${baseUrl}/wp-content/uploads/lagoon/all.js?t=${Math.floor(Date.now() / 300_000)}`)

const normalize = (text: string) => text.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
  .replace(/['’`]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim()

async function search(page: number, query: string, filters: Filter[]) {
  const { genres, series } = await catalogue()
  const chosen = (id: string) => {
    const filter = filters.find((f) => f.id === id)
    return filter?.type === "select" ? filter.options[filter.selected]?.value.toLowerCase() ?? "" : ""
  }
  const status = chosen("status"), type = chosen("type"), order = chosen("order")
  const genreFilter = filters.find((f) => f.id === "genres")
  const { included, excluded } = genreFilter?.type === "tristates" ? genreFilter : { included: [], excluded: [] }
  const words = normalize(query).split(" ").filter(Boolean)

  const rows = series.map((row) => ({
    title: String(row[1]),
    text: normalize(`${row[1]} ${row[2]}`),
    updated: Number(row[4]),
    url: relativeUrl(String(row[5])),
    thumbnailUrl: String(row[8] || row[6] || "") || undefined,
    genres: (row[7] as number[]).map((index) => String(genres[index]?.[3])),
    rating: Number(row[9]) || 0,
    status: String(row[11]).toLowerCase(),
    type: String(row[12]).toLowerCase(),
    added: Number(row[13]),
  })).filter((row) => (!status || row.status === status) && (!type || row.type === type) &&
    included.every((id) => row.genres.includes(id)) && !excluded.some((id) => row.genres.includes(id)) &&
    words.every((word) => row.text.includes(word)))

  const byTitle = (a: { title: string }, b: { title: string }) => a.title < b.title ? -1 : a.title > b.title ? 1 : 0
  rows.sort((a, b) => {
    switch (order) {
      case "popular": case "rating": return b.rating - a.rating || b.updated - a.updated
      case "title": return byTitle(a, b)
      case "titlereverse": return byTitle(b, a)
      case "latest": return b.added - a.added
      default: return b.updated - a.updated
    }
  })
  const start = (page - 1) * pageSize
  return {
    mangas: rows.slice(start, start + pageSize).map(({ url, title, thumbnailUrl }) => ({ url, title, thumbnailUrl })),
    hasNextPage: start + pageSize < rows.length,
  }
}

const sortedBy = (value: string): Filter[] => [{ type: "select", id: "order", name: "", options: [{ label: "", value }], selected: 0 }]

export default {
  ...theme,
  getPopularManga: (page: number) => search(page, "", sortedBy("popular")),
  getLatestUpdates: (page: number) => search(page, "", sortedBy("update")),
  searchManga: search,
  async fetchFilterData() {
    return (await catalogue()).genres.sort((a, b) => b[2] - a[2])
      .map(([name, , , id]) => ({ name: name.charAt(0).toUpperCase() + name.slice(1), value: String(id) }))
  },
  // The catalogue has no authors or years.
  getFilterList: (data?: unknown) => theme.getFilterList!(data).filter((f) => f.id !== "author" && f.id !== "year"),
}

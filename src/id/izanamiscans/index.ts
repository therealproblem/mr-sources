// Ported from the Keiyoushi "Asmori" (formerly "Izanami Scans") extension (versionCode 5, c53b06a40):
// https://github.com/keiyoushi/extensions-source/tree/main/src/id/izanamiscans
// Licensed under the Apache License, Version 2.0.

import { fetchPage, pathSegments, queryString, type Chapter, type Filter, type FilterOption, type HTMLNode, type Manga, type MangaStatus, type MangasPage, type Source } from "../../../sdk"

const baseUrl = "https://asmori.my.id"

interface GenreDto { name: string; slug: string }

const statuses: Record<string, MangaStatus> = {
  Ongoing: "ongoing",
  Completed: "completed",
  Hiatus: "onHiatus",
  Cancelled: "cancelled",
}

const options = (pairs: [string, string][]): FilterOption[] => pairs.map(([label, value]) => ({ label, value }))

const sortOptions: [string, string][] = [
  ["Latest Update", "latest_update"],
  ["Populer", "popular"],
  ["New Series", "new_series"],
  ["Rating", "rating"],
  ["A-Z", "az"],
]

// Libraries keep the addresses the site had as Izanami Scans: /manga/<slug>/ and /<chapter slug>/.
function savedUrl(url: string): string | undefined {
  const slug = pathSegments(url)[1]
  return slug ? `/manga/${slug}/` : undefined
}

function mangaPageUrl(manga: Manga): string {
  return `${baseUrl}${manga.url.replace("/manga/", "/komik/")}`
}

function chapterPageUrl(chapter: Chapter): string {
  return `${baseUrl}/baca${chapter.url}`
}

function fact(document: HTMLNode, label: string): string | undefined {
  const text = document.selectFirst(`.series-info-modal span:containsOwn(${label}) + strong`)?.text().trim()
  return text || undefined
}

function filterList(genres?: GenreDto[]): Filter[] {
  const list: Filter[] = [
    {
      type: "select",
      id: "browse_sort",
      name: "Urutkan",
      options: options(sortOptions),
      selected: 0,
      listings: { popular: "popular", latest: "latest_update" },
    },
    {
      type: "select",
      id: "browse_status",
      name: "Status",
      options: options([["All Status", ""], ["Ongoing", "ongoing"], ["Completed", "completed"], ["Hiatus", "hiatus"], ["Cancelled", "cancelled"]]),
      selected: 0,
    },
    {
      type: "select",
      id: "browse_format",
      name: "Format",
      options: options([["All Format", ""], ["Manga", "manga"], ["Manhwa", "manhwa"], ["Manhua", "manhua"], ["Lainnya", "other"]]),
      selected: 0,
    },
    {
      type: "select",
      id: "browse_type",
      name: "Type",
      options: options([["All Type", "all"], ["Mirror", "mirror"], ["Project", "project"]]),
      selected: 0,
    },
  ]
  if (genres && genres.length > 0) {
    list.push({
      type: "checkboxes",
      id: "browse_genres[]",
      name: "Genres",
      options: genres.map((g) => ({ label: g.name, value: g.slug })),
      checked: [],
    })
  }
  return list
}

const source: Source = {
  info: {
    // Kept from "Izanami Scans"
    id: "831567442922111170",
    name: "Asmori",
    lang: "id",
    version: "2.0.0",
    baseUrl,
    supportsLatest: true,
    nsfw: true,
    icon: "https://cdn.jsdelivr.net/gh/keiyoushi/extensions-source@main/src/id/izanamiscans/res/mipmap-xhdpi/ic_launcher.png",
    rateLimits: [{ host: "asmori.my.id", permits: 3, periodMs: 1000 }],
  },

  getPopularManga(page) {
    return this.searchManga(page, "", [{ type: "select", id: "browse_sort", name: "Urutkan", options: options(sortOptions), selected: 1 }])
  },

  getLatestUpdates(page) {
    return this.searchManga(page, "", [{ type: "select", id: "browse_sort", name: "Urutkan", options: options(sortOptions), selected: 0 }])
  },

  async searchManga(page, query, filters): Promise<MangasPage> {
    const params: [string, string][] = [
      ["browse_page", String(page)],
      ["browse_search", query.trim()],
    ]
    for (const filter of filters) {
      if (filter.type === "select") {
        const value = filter.options[filter.selected]?.value
        if (value !== undefined) params.push([filter.id, value])
      } else if (filter.type === "checkboxes" && filter.id === "browse_genres[]") {
        for (const slug of filter.checked) params.push(["browse_genres[]", slug])
      }
    }
    const { document } = await fetchPage(`${baseUrl}/komik/?${queryString(params)}`)
    const mangas = document.select("article.series-card > a").flatMap((card): Manga[] => {
      const url = savedUrl(card.absUrl("href"))
      const title = card.selectFirst(".card-title")?.text()
      if (!url || !title) return []
      return [{ url, title, thumbnailUrl: card.selectFirst(".cover-wrap img")?.absUrl("src") || undefined }]
    })
    return { mangas, hasNextPage: document.selectFirst("a.next.page-numbers") !== null }
  },

  async getMangaDetails(manga) {
    const { document } = await fetchPage(mangaPageUrl(manga))
    const type = document.selectFirst(".series-type-badge")?.text()
    const alt = document.selectFirst(".series-alternative-title")?.text().trim()
    const synopsis = document.selectFirst(".series-synopsis-full")?.text().trim()
    return {
      title: document.selectFirst("h1.series-detail-title")?.text() ?? manga.title,
      thumbnailUrl: document.selectFirst(".series-detail-poster img")?.absUrl("src") || undefined,
      author: fact(document, "Author"),
      status: statuses[fact(document, "Status") ?? ""] ?? "unknown",
      genres: [...(type ? [type] : []), ...document.select(".series-modal-genres a").map((a) => a.text())],
      description: [synopsis, alt ? `**Alternative Names:**\n- ${alt}` : ""].filter(Boolean).join("\n\n") || undefined,
    }
  },

  async getChapterList(manga) {
    const { document } = await fetchPage(mangaPageUrl(manga))
    return document.select("a.series-chapter-row").flatMap((row): Chapter[] => {
      const slug = pathSegments(row.absUrl("href"))[1]
      const name = row.selectFirst(".series-chapter-name strong")?.ownText()
      if (!slug || !name) return []
      const locked = row.selectFirst(".chapter-lock-icon") !== null
      const date = Number(row.attr("data-date"))
      return [{
        url: `/${slug}/`,
        name: locked ? `🔒 ${name}` : name,
        dateUpload: Number.isFinite(date) && date > 0 ? date * 1000 : undefined,
      }]
    })
  },

  async getPageList(chapter) {
    const { document } = await fetchPage(chapterPageUrl(chapter))
    return document.select("#comic-reader-content img[data-reader-src]").map((img) => ({ url: img.absUrl("data-reader-src") }))
  },

  async fetchFilterData() {
    const { document } = await fetchPage(`${baseUrl}/komik/`)
    return document.select(".browse-genre-option input[name]").flatMap((input): GenreDto[] => {
      const name = input.parent()?.text().trim()
      const slug = input.attr("value")
      return name && slug ? [{ name, slug }] : []
    })
  },

  getFilterList(data) {
    return filterList(Array.isArray(data) ? data as GenreDto[] : undefined)
  },

  getMangaUrl: mangaPageUrl,
}

export default source

// Ported from the Keiyoushi "YuriLand" extension (versionCode 1):
// https://github.com/keiyoushi/extensions-source/tree/1dea1ccd57d97af9ff37b1ab66b62ad1d599df87/src/vi/yuriland
// Licensed under the Apache License, Version 2.0.
// Not here: view and follower counts and opening by URL, which a Honya source has no place for.

import {
  fetchHTML, fetchJSON, parseDate, parseRelativeOrAbsolute, pathSegments, queryString,
  type Chapter, type Filter, type FilterOption, type HTMLNode, type Manga, type MangasPage, type MangaStatus, type Source,
} from "../../../sdk"

const baseUrl = "https://yuriland.com"

interface FilterData {
  selects: { param: string; label: string; options: FilterOption[] }[]
  genreLabel: string
  genreHint: string
  genres: FilterOption[]
}

const mangaUrl = (manga: Manga) => `${baseUrl}/manga/${manga.url}`

async function parseList(path: string, page: number, params: [string, string][]): Promise<MangasPage> {
  const document = await fetchHTML(`${baseUrl}/${path}${page > 1 ? `/${page}` : ""}?${queryString(params)}`)
  const mangas = document.select("article.book").flatMap((item): Manga[] => {
    const link = item.selectFirst("h3 a")
    const url = link ? pathSegments(link.absUrl("href"))[1] : undefined
    const title = link?.text()
    return url && title ? [{ url, title, thumbnailUrl: item.selectFirst("a.cover img")?.absUrl("src") || undefined }] : []
  })
  return { mangas, hasNextPage: document.selectFirst("ul.pagination a[rel=next]") != null }
}

function metaValue(document: HTMLNode, label: string): string | undefined {
  const value = document.select("dl.meta-rows > div").find((row) => row.selectFirst("dt")?.text() === label)?.selectFirst("dd")?.text()
  return value && value.toLowerCase() !== "đang cập nhật" ? value : undefined
}

function parseStatus(text: string): MangaStatus {
  if (text.includes("hoàn thành")) return "completed"
  if (text.includes("tiến hành")) return "ongoing"
  if (text.includes("tạm ngưng") || text.includes("tạm dừng")) return "onHiatus"
  if (text.includes("hủy")) return "cancelled"
  return "unknown"
}

const imageUrls = (node: HTMLNode) => node.select("img").map((img) => ({ url: img.absUrl("src") })).filter((page) => page.url)

const source: Source = {
  info: {
    id: "4068579916267769630",
    name: "YuriLand",
    lang: "vi",
    version: "1.0.0",
    baseUrl,
    supportsLatest: true,
    nsfw: true,
    icon: "https://cdn.jsdelivr.net/gh/keiyoushi/extensions-source@main/src/vi/yuriland/res/mipmap-xhdpi/ic_launcher.png",
    rateLimits: [{ host: "yuriland.com", permits: 3, periodMs: 1000 }],
  },

  getPopularManga(page) {
    // Not upstream's /latest-updated?sort=views: the site ignores the sort there.
    return parseList("filter", page, [["sort", "views"]])
  },

  getLatestUpdates(page) {
    return parseList("latest-updated", page, [["sort", ""], ["status", ""]])
  },

  searchManga(page, query, filters) {
    if (query.trim()) return parseList("search", page, [["keyword", query.trim()]])
    const params: [string, string][] = []
    for (const filter of filters) {
      if (filter.type === "select") {
        const value = filter.options[filter.selected]?.value
        if (value) params.push([filter.id, value])
      } else if (filter.type === "tristates") {
        if (filter.included.length) params.push(["genres", filter.included.join(",")])
        if (filter.excluded.length) params.push(["notGenres", filter.excluded.join(",")])
      }
    }
    return parseList("filter", page, params)
  },

  async getMangaDetails(manga) {
    const document = await fetchHTML(mangaUrl(manga))
    const authors = metaValue(document, "Tác giả")?.split(",").map((name) => name.trim()).filter(Boolean)
    const alternative = document.selectFirst("p.alt-names")?.text().replace(/^.*?Tên khác:/, "").trim()
    const body = document.selectFirst("div.desc > div.desc-body")
    const paragraphs = body?.select("p").map((p) => p.text()).filter(Boolean) ?? []
    const synopsis = paragraphs.length ? paragraphs.join("\n\n") : body?.text()
    return {
      title: document.selectFirst("article.detail h1")?.text() || manga.title,
      thumbnailUrl: document.selectFirst("article.detail div.cover img")?.absUrl("src") || undefined,
      author: authors?.length ? [...new Set(authors)].join(", ") : undefined,
      status: parseStatus(document.selectFirst("article.detail .stats > span")?.text().toLowerCase() ?? ""),
      genres: document.select("div.genre-tags a").map((a) => a.text()).filter(Boolean),
      description: [synopsis, alternative ? `**Alternative Names:**\n- ${alternative}` : ""].filter(Boolean).join("\n\n") || undefined,
    }
  },

  async getChapterList(manga) {
    const document = await fetchHTML(mangaUrl(manga))
    const scanlator = metaValue(document, "Nhóm dịch")
    return document.select("ul#chapter-list a.listrow").flatMap((link): Chapter[] => {
      const url = pathSegments(link.absUrl("href")).pop()
      const name = link.selectFirst("span.ch-name")?.text()
      if (!url || !name) return []
      const time = link.selectFirst("time")
      return [{
        url,
        name,
        scanlator,
        dateUpload: parseDate(time?.attr("datetime")) ?? parseRelativeOrAbsolute(time?.text(), () => undefined),
        sourceData: manga.url,
      }]
    })
  },

  async getPageList(chapter) {
    if (!chapter.sourceData) throw new Error("Refresh the chapter list.")
    const chapterUrl = `${baseUrl}/manga/${chapter.sourceData}/${chapter.url}`
    const container = (await fetchHTML(chapterUrl)).selectFirst("div[data-chapter-images]")
    if (!container) return []
    if (container.hasAttr("data-loaded")) return imageUrls(container)
    const { html } = await fetchJSON<{ html?: string | null }>({
      url: `${baseUrl}/ajax/image/list/chap/${container.attr("data-chapter-images")}`,
      headers: { "X-Requested-With": "XMLHttpRequest", Accept: "application/json", Referer: chapterUrl },
    })
    return html ? imageUrls(Honya.parseHTML(html, baseUrl)) : []
  },

  async fetchFilterData(): Promise<FilterData> {
    const document = await fetchHTML(`${baseUrl}/filter`)
    const legend = document.selectFirst("p.filter-legend")
    return {
      selects: document.select("form.filter-panel select[name]").map((select) => ({
        param: select.attr("name"),
        label: select.parent()?.ownText() || select.attr("name"),
        options: select.select("option").map((option) => ({ label: option.text(), value: option.attr("value") })),
      })),
      genreLabel: legend?.ownText() || "Thể loại",
      genreHint: legend?.selectFirst("span.sub")?.text() ?? "",
      genres: document.select("form.filter-panel label.genre-check").flatMap((label): FilterOption[] => {
        const value = label.selectFirst("input")?.attr("value")
        const name = label.selectFirst("span")?.text()
        return value && name ? [{ label: name, value }] : []
      }),
    }
  },

  getFilterList(data) {
    if (!data) return []
    const { selects, genreLabel, genreHint, genres } = data as FilterData
    const filters: Filter[] = selects.filter((select) => select.options.length).map(({ param, label, options }) => ({
      type: "select", id: param, name: label, options, selected: 0,
      ...(param === "sort" ? { listings: { popular: "views", latest: "" } } : {}),
    }))
    if (genres.length) {
      filters.push(
        { type: "header", id: "genres-hint", name: `${genreLabel} ${genreHint}`.trim() },
        { type: "tristates", id: "genres", name: genreLabel, options: genres, included: [], excluded: [] },
      )
    }
    return filters
  },

  getMangaUrl: mangaUrl,
}

export default source

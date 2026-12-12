// Ported from the Keiyoushi "Yaoihub" extension (v1.6.67):
// https://github.com/keiyoushi/extensions-source/tree/main/src/en/yaoihub
// Licensed under the Apache License, Version 2.0.
// Not ported: opening a pasted site URL (getMangaByUrl), and the rate limit's exemption for /uploads/ images.

import { absoluteUrl, extractNextJs, fetchHTML, parseDate, queryParam, queryString, type Chapter, type HTMLNode, type Manga, type MangaStatus, type MangasPage, type Source } from "../../../sdk"

const baseUrl = "https://yaoihub.io"

interface SeriesDto { name: string; alternateName?: string[]; description?: string | null; image?: string | null; genre?: string[] }
interface ChapterDto { number: number; slug: string; title?: string | null; publishedAt: string }

const statuses: Record<string, MangaStatus> = { "Ongoing": "ongoing", "Completed": "completed", "On hiatus": "onHiatus", "Cancelled": "cancelled" }

/**
 * Entries saved before the site left Madara hold /manga/<slug>/ (or, from this app's Madara
 * port, a post ID with that path in sourceData); new ones hold the bare slug.
 */
function mangaSlug(manga: Manga): string {
  let url = manga.url
  if (/^\d+$/.test(url)) try { url = JSON.parse(manga.sourceData ?? "{}").path ?? url } catch { /* keep the ID */ }
  return url.replace(/\/+$/, "").split("/").pop() ?? url
}

/** Old chapter URLs are /manga/<slug>/<chapter>/; new ones <slug>/<chapter>. */
const chapterPath = (chapter: Chapter) => chapter.url.replace(/^\/+|\/+$/g, "").split("/").slice(-2).join("/")

async function mangasPage(url: string, page: number): Promise<MangasPage> {
  const document = await fetchHTML(url)
  const mangas = document.select("a[href^=/read/]:has(h3)").map((card): Manga => {
    // Covers go through Next.js's resizer; its `url` parameter is the original file.
    const original = queryParam(card.selectFirst("img")?.absUrl("src") ?? "", "url")
    return {
      url: card.attr("href").split("/read/")[1],
      title: card.selectFirst("h3")!.text(),
      thumbnailUrl: original ? absoluteUrl(original, baseUrl) : undefined,
    }
  })
  const hasNextPage = document.select("a[href*=page=]").some((a) => queryParam(a.absUrl("href"), "page") === String(page + 1))
  return { mangas, hasNextPage }
}

const browse = (sort: string, page: number) => mangasPage(`${baseUrl}/manga?${queryString([["sort", sort], ["page", page]])}`, page)

const mangaDocument = (manga: Manga) => fetchHTML(`${baseUrl}/read/${mangaSlug(manga)}`)

function details(document: HTMLNode): Partial<Manga> {
  const series = JSON.parse(document.selectFirst("script[type=application/ld+json]")!.data()) as SeriesDto
  const badges = document.selectFirst("main h1:not(.sr-only)")?.previousElementSibling()
  const type = badges?.selectFirst("a")?.text()
  const alternatives = [...new Set((series.alternateName ?? []).map((t) => t.trim()).filter(Boolean))]
  return {
    title: series.name,
    thumbnailUrl: series.image ?? undefined,
    genres: [...(type ? [type] : []), ...(series.genre ?? [])],
    status: badges?.select("span").map((s) => statuses[s.text()]).find(Boolean) ?? "unknown",
    description: [series.description?.trim(), alternatives.length ? `Alternative Names:\n${alternatives.map((t) => `- ${t}`).join("\n")}` : ""].filter(Boolean).join("\n\n") || undefined,
  }
}

const source: Source = {
  info: {
    id: "6718273076571980404",
    name: "Yaoihub",
    lang: "en",
    version: "2.0.0",
    baseUrl,
    supportsLatest: true,
    nsfw: true,
    icon: "https://cdn.jsdelivr.net/gh/keiyoushi/extensions-source@main/src/en/yaoihub/res/mipmap-xhdpi/ic_launcher.png",
    rateLimits: [{ host: "yaoihub.io", permits: 1, periodMs: 2000 }],
  },

  getPopularManga: (page) => browse("popular", page),

  getLatestUpdates: (page) => browse("updated", page),

  searchManga(page, query) {
    if (!query.trim()) return browse("popular", page)
    return mangasPage(`${baseUrl}/search?${queryString([["q", query.trim()], ["page", page]])}`, page)
  },

  getMangaUrl: (manga) => `${baseUrl}/read/${mangaSlug(manga)}`,

  async getMangaDetails(manga) {
    return details(await mangaDocument(manga))
  },

  async getChapterList(manga) {
    const slug = mangaSlug(manga)
    // The chapter list component's props, there with an empty list when a series has none.
    const list = extractNextJs<{ chapters: ChapterDto[] }>(await mangaDocument(manga), (v) => !Array.isArray(v) && typeof (v as { mangaSlug?: unknown }).mangaSlug === "string" && Array.isArray((v as { chapters?: unknown }).chapters))
    if (!list) throw new Error("No chapter list found on the page.")
    return list.chapters.slice().reverse().map((c): Chapter => ({
      url: `${slug}/${c.slug}`,
      name: [`Chapter ${c.number}`, c.title].filter(Boolean).join(" - "),
      chapterNumber: c.number,
      dateUpload: parseDate(c.publishedAt),
    }))
  },

  async getPageList(chapter) {
    const document = await fetchHTML(`${baseUrl}/read/${chapterPath(chapter)}`)
    const reader = extractNextJs<{ images: { url: string }[] }>(document, (v) => !Array.isArray(v) && Array.isArray((v as { images?: unknown }).images))
    if (!reader) throw new Error("No pages found; refresh the chapter list.")
    return reader.images.map((image) => ({ url: image.url }))
  },
}

export default source

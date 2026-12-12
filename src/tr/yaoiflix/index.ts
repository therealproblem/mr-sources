// Ported from the Keiyoushi "Yaoi Flix" extension (v1.6.69):
// https://github.com/keiyoushi/extensions-source/tree/main/src/tr/yaoiflix
// Licensed under the Apache License, Version 2.0.
// Not ported: opening a pasted site URL (getMangaByUrl).

import { absoluteUrl, extractNextJs, fetchHTML, parseDate, queryParam, queryString, type Chapter, type Filter, type HTMLNode, type Manga, type MangaStatus, type MangasPage, type Source } from "../../../sdk"

const baseUrl = "https://yaoiflix.nl"

interface SeriesDto { image?: string | null; description?: string | null; genre?: string[] }
interface ChapterDto { number: number; slug: string; title?: string | null; publishedAt?: string | null }

const sorts: [string, string][] = [
  ["En popüler", "populer"], ["En çok görüntülenen", "goruntulenme"], ["En yüksek puanlı", "puan"], ["En yeni eklenen", "yeni"],
  ["Son güncellenen", "guncel"], ["En çok takip edilen", "takip"], ["Alfabetik (A-Z)", "a-z"], ["Alfabetik (Z-A)", "z-a"],
]

/**
 * New entries hold /manga/<slug>. Madara-era ones hold /manga/<old slug>/, which the site
 * redirects to the new slug, or (from this app's Madara port) a post ID with that path in sourceData.
 */
function mangaPath(manga: Manga): string {
  if (!/^\d+$/.test(manga.url)) return manga.url
  try { return JSON.parse(manga.sourceData ?? "{}").path ?? manga.url } catch { return manga.url }
}

async function mangaList(url: string, page: number): Promise<MangasPage> {
  const document = await fetchHTML(url)
  const mangas = document.select("main a[href^=/manga/]:has(h3)").map((card): Manga => ({
    url: card.attr("href"),
    title: card.selectFirst("h3")!.text(),
    thumbnailUrl: card.selectFirst("img") ? coverUrl(card.selectFirst("img")!) : undefined,
  }))
  return { mangas, hasNextPage: document.selectFirst(`a[href*=page=${page + 1}]`) != null }
}

const browse = (sort: string, page: number) => mangaList(`${baseUrl}/manga?${queryString([["sirala", sort], ["page", page]])}`, page)

/** Covers go through Next's image optimizer; its `url` parameter is the original upload. */
function coverUrl(img: HTMLNode): string {
  const src = img.absUrl("src")
  const original = queryParam(src, "url")
  return original ? absoluteUrl(original, src) : src
}

function status(badges: string | undefined): MangaStatus {
  const text = badges?.toLowerCase() ?? ""
  if (text.includes("devam ediyor")) return "ongoing"
  if (text.includes("tamamlandı")) return "completed"
  if (text.includes("ara verdi")) return "onHiatus"
  // "İptal" lowercases to a dotted i outside a Turkish locale.
  if (text.includes("ptal edildi")) return "cancelled"
  return "unknown"
}

function details(document: HTMLNode): Partial<Manga> {
  const series = JSON.parse(document.select("script[type=application/ld+json]").find((s) => s.data().includes("\"ComicSeries\""))!.data()) as SeriesDto
  const info: Record<string, string> = {}
  for (const row of document.select("main dl > div")) {
    const value = row.selectFirst("dd")?.text()
    if (value && value !== "—") info[row.selectFirst("dt")?.text() ?? ""] = value
  }
  const heading = document.selectFirst("main h1")!
  return {
    title: heading.text(),
    thumbnailUrl: series.image ?? undefined,
    description: series.description ?? undefined,
    genres: series.genre ?? [],
    author: info["Yazar"],
    artist: info["Çizer"],
    status: status(heading.previousElementSibling()?.text()),
  }
}

const source: Source = {
  info: {
    id: "9083257818102461515",
    name: "Yaoi Flix",
    lang: "tr",
    version: "2.0.0",
    baseUrl,
    supportsLatest: true,
    nsfw: true,
    icon: "https://cdn.jsdelivr.net/gh/keiyoushi/extensions-source@main/src/tr/yaoiflix/res/mipmap-xhdpi/ic_launcher.png",
    rateLimits: [{ host: "yaoiflix.nl", permits: 3, periodMs: 1000 }],
  },

  getPopularManga: (page) => browse("populer", page),

  getLatestUpdates: (page) => browse("guncel", page),

  searchManga(page, query, filters) {
    if (!query.trim()) {
      const sort = filters.find((f) => f.id === "sort")
      return browse(sort?.type === "select" ? sort.options[sort.selected]?.value ?? "populer" : "populer", page)
    }
    return mangaList(`${baseUrl}/arama?${queryString([["q", query.trim()], ["page", page]])}`, page)
  },

  getMangaUrl: (manga) => baseUrl + mangaPath(manga),

  async getMangaDetails(manga) {
    return details(await fetchHTML(baseUrl + mangaPath(manga)))
  },

  async getChapterList(manga) {
    const document = await fetchHTML(baseUrl + mangaPath(manga))
    const list = extractNextJs<{ mangaSlug: string; chapters: ChapterDto[] }>(document, (v) => !Array.isArray(v) && typeof (v as { mangaSlug?: unknown }).mangaSlug === "string" && Array.isArray((v as { chapters?: unknown }).chapters))
    if (!list) throw new Error("No chapter list found on the page.")
    return list.chapters.slice().reverse().map((c): Chapter => ({
      url: `/manga/${list.mangaSlug}/${c.slug}`,
      name: `Bölüm ${c.number}${c.title?.trim() ? `: ${c.title}` : ""}`,
      chapterNumber: c.number,
      dateUpload: parseDate(c.publishedAt),
    }))
  },

  async getPageList(chapter) {
    const document = await fetchHTML(baseUrl + chapter.url)
    const pages = extractNextJs<{ images: { position: number; url: string }[] }>(document, (v) => !Array.isArray(v) && typeof (v as { slug?: unknown }).slug === "string" && Array.isArray((v as { images?: unknown }).images))
    if (!pages) throw new Error("No pages found; refresh the chapter list.")
    return pages.images.slice().sort((a, b) => a.position - b.position).map((image) => ({ url: image.url }))
  },

  getFilterList: (): Filter[] => [
    { type: "select", id: "sort", name: "Sırala", options: sorts.map(([label, value]) => ({ label, value })), selected: 0, listings: { popular: "populer", latest: "guncel" } },
  ],
}

export default source

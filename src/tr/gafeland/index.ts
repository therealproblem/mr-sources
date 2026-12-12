// Ported from the Keiyoushi "gafeland" extension (v1.6.3):
// https://github.com/keiyoushi/extensions-source/tree/main/src/tr/gafeland
// Licensed under the Apache License, Version 2.0.
// Everything is ported; the synopsis is plain text rather than Markdown.

import { fetchHTML, queryString, relativeUrl, type Chapter, type HTMLNode, type Manga, type MangaStatus, type MangasPage, type Source } from "../../../sdk"

const baseUrl = "https://gafeland.com"

const genres: [string, string][] = [
  ["Tüm Türler", ""], ["Adaptasyon", "adaptasyon"], ["Aksiyon", "aksiyon"], ["Baba-kız serisi", "baba-kiz-serisi"], ["BilimKurgu", "bilimkurgu"],
  ["Büyü", "buyu"], ["Çocukluk aşkı", "cocukluk-aski"], ["Çok yakında", "yakinda"], ["Doğaüstü", "dogaustu"], ["Dövüş sanatları", "dovus-sanatlari"],
  ["Dram", "dram"], ["Drama", "drama"], ["Fantastik", "fantastik"], ["Fantezi", "fantezi"], ["Gerilim", "gerilim"], ["Gizem", "gizem"],
  ["Hayatta kalma", "hayatta-kalma"], ["Hayattan kesitler", "hayattan-kesitler"], ["İsekai", "isekai"], ["Komedi", "komedi"], ["Comedy", "comedy"],
  ["Macera", "macera"], ["Modern", "modern"], ["Murim", "murim"], ["Okul hayatı", "okul-hayati"], ["Oneshot", "oneshot"], ["Psikolojik", "psikolojik"],
  ["Reenkarnasyon", "reenkarnasyon"], ["Reverse Harem", "reverse-harem"], ["Romantik", "romantik"], ["Romantizm", "romantizm"],
  ["Sahte Evlilik", "sahte-evlilik"], ["School Life", "school-life"], ["Sci-fi", "sci-fi"], ["Shoujo", "shoujo"], ["Shouju", "shouju"],
  ["Sistem", "sistem"], ["Slice of Life", "slice-of-life"], ["Tarihî", "tarihi"], ["Ters Harem", "ters-harem"], ["Trajedi", "trajedi"],
  ["Webtoon", "webtoon"], ["Zamanda Yolculuk", "zamanda-yolculuk"], ["Zindan / Kule", "zindan"],
]

const statuses: Record<string, MangaStatus> = {
  "Devam Ediyor": "ongoing", "Yeni Başladı": "ongoing", "Güncel": "ongoing", "Tamamlandı": "completed",
  "Ara Verildi": "onHiatus", "Sezon Finali": "onHiatus", "Bırakıldı": "cancelled",
}

// LiteSpeed lazy-loads covers: src may be a placeholder, and srcset ends with the full-size cover
function cover(img: HTMLNode | null): string | undefined {
  if (!img) return undefined
  const srcset = img.attr("data-srcset") || img.attr("srcset")
  if (srcset) return srcset.split(", ").pop()!.split(" ")[0]
  return img.attr("data-src") || img.absUrl("src")
}

// Chapters only carry a relative age ("3 hafta önce")
function relativeDate(text: string | undefined): number | undefined {
  const match = /(\d+)\s+(saniye|dakika|saat|gün|hafta|ay|yıl)/.exec(text ?? "")
  if (!match) return undefined
  const n = Number(match[1]), date = new Date()
  switch (match[2]) {
    case "saniye": date.setSeconds(date.getSeconds() - n); break
    case "dakika": date.setMinutes(date.getMinutes() - n); break
    case "saat": date.setHours(date.getHours() - n); break
    case "gün": date.setDate(date.getDate() - n); break
    case "hafta": date.setDate(date.getDate() - 7 * n); break
    case "ay": date.setMonth(date.getMonth() - n); break
    default: date.setFullYear(date.getFullYear() - n)
  }
  return date.getTime()
}

// The archive's sort and filter parameters (/seriler/?orderby=...) answer 429 after a few requests
async function archive(url: string, page: number): Promise<MangasPage> {
  const document = await fetchHTML(page > 1 ? `${url}${url.includes("?") ? "&" : "?"}pg=${page}` : url)
  // Search lists a series once for every chapter that matches
  const seen = new Set<string>()
  const mangas: Manga[] = []
  for (const card of document.select("article.ymk-card-view")) {
    const link = card.selectFirst("a.ymk-card-title-link")!
    const manga = { url: relativeUrl(link.absUrl("href")), title: link.text(), thumbnailUrl: cover(card.selectFirst("img.ymk-card-poster-img")) }
    if (!seen.has(manga.url)) seen.add(manga.url), mangas.push(manga)
  }
  return { mangas, hasNextPage: document.selectFirst("a.next.page-numbers") !== null }
}

// The site writes "Belirtilmedi" (not specified) where it has no name
function infoValue(info: HTMLNode | null, label: string): string | undefined {
  const value = info?.selectFirst(`div:has(> span:containsOwn(${label})) > strong`)?.text()
  return value && value !== "Belirtilmedi" && value !== "—" ? value : undefined
}

const source: Source = {
  info: {
    id: "3266930735690843593", name: "gafeland", lang: "tr", version: "2.0.0", baseUrl, supportsLatest: true,
    icon: "https://cdn.jsdelivr.net/gh/keiyoushi/extensions-source@main/src/tr/gafeland/res/mipmap-xhdpi/ic_launcher.png",
  },

  async getPopularManga() {
    const document = await fetchHTML(`${baseUrl}/siralamalar/?rank_tab=views`)
    const mangas = document.select("li.ymk-rank-row").map((row): Manga => {
      const link = row.selectFirst("h2 a")!
      return { url: relativeUrl(link.absUrl("href")), title: link.text(), thumbnailUrl: cover(row.selectFirst("a.ymk-rank-cover img")) }
    })
    return { mangas, hasNextPage: false }
  },

  getLatestUpdates(page) {
    return archive(`${baseUrl}/manga/`, page)
  },

  searchManga(page, query, filters) {
    const genreFilter = filters.find((f) => f.id === "genre")
    const genre = genreFilter?.type === "select" ? genreFilter.options[genreFilter.selected]?.value : ""
    if (query.trim()) return archive(`${baseUrl}/?${queryString([["s", query.trim()]])}`, page)
    return archive(genre ? `${baseUrl}/genres/${genre}/` : `${baseUrl}/manga/`, page)
  },

  async getMangaDetails(manga) {
    const document = await fetchHTML(baseUrl + manga.url)
    const hero = document.selectFirst(".ymk-series-hero-card")!
    const info = document.selectFirst("#ymkSeriesTab-info")
    const alternative = hero.selectFirst("h1 + div:has(i.fa-globe)")?.text().trim()
    const synopsis = document.selectFirst(".ymk-series-synopsis-content")?.text().trim() ?? ""
    return {
      title: hero.selectFirst("h1")!.text(),
      thumbnailUrl: cover(hero.selectFirst("img.ymk-card-poster-img")),
      author: infoValue(info, "Yazar"),
      artist: infoValue(info, "Çizer"),
      status: statuses[document.selectFirst(".ymk-qm-item:has(.ymk-qm-label:contains(Durum)) .ymk-qm-value")?.text() ?? ""] ?? "unknown",
      genres: document.select(".ymk-series-genre-pill span").map((g) => g.text()),
      description: [synopsis, alternative ? `Alternatif isim:\n- ${alternative}` : ""].filter(Boolean).join("\n\n"),
    }
  },

  async getChapterList(manga) {
    const document = await fetchHTML(baseUrl + manga.url)
    return document.select("#ymkSeriesChapterListContainer a.ymk-chapter-item").map((item): Chapter => {
      const title = item.attr("data-ch-title")
      const label = item.selectFirst(".ymk-ch-num-label")!
      const number = Number.parseFloat(item.attr("data-ch-num"))
      return {
        url: relativeUrl(item.absUrl("href")),
        name: title.trim() ? `${label.text()} - ${title}` : label.text(),
        chapterNumber: Number.isNaN(number) ? undefined : number,
        dateUpload: relativeDate(label.parent()?.nextElementSibling()?.text()),
      }
    })
  },

  async getPageList(chapter) {
    const document = await fetchHTML(baseUrl + chapter.url)
    return document.select("#ymkReaderPages img.ymk-chapter-img").map((img) => ({ url: img.attr("data-src") || img.absUrl("src") }))
  },

  getFilterList() {
    return [
      { type: "header", id: "note", name: "Arama metni türü yok sayar" },
      { type: "select", id: "genre", name: "Tür", options: genres.map(([label, value]) => ({ label, value })), selected: 0 },
    ]
  },
}

export default source

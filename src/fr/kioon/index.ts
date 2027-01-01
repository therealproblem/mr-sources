// Ported from the Keiyoushi "Ki-oon" extension (versionCode 0):
// https://github.com/keiyoushi/extensions-source/tree/de7742e161c23445efffa8891caeefe93f9a9784/src/fr/kioon
// Licensed under the Apache License, Version 2.0.
// The publisher's free previews. Not here: related series, opening by URL, and the reading direction
// of its four left-to-right series, which a Honya source can't set.

import { extractNextJs, fetchHTML, fetchJSON, type Chapter, type Filter, type Manga, type MangasPage, type Source } from "../../../sdk"

const baseUrl = "https://ki-oon.com"

interface SeriesDto { title: string; slug: string; poster_url: string; author_list: string; date: string; year: number }

interface SeriesDetailsDto extends SeriesDto {
  synopsis: string
  scenariste: string
  dessinateur: string
  traducteur: string
  collection: string
  format: string
  status: number
  volumes_fr: number
  volumes_jp: number
  market_url: string
  volumes: { date: string }[]
  trailers: { youtube_url: string }[]
  previews: { label: string; volume_id: number | null }[]
}

const has = (key: string, test: (value: unknown) => boolean) => (value: unknown) =>
  !Array.isArray(value) && test((value as Record<string, unknown>)[key])

const getCatalogue = async () => (await fetchJSON<{ series: SeriesDto[] }>("https://api.ki-oon.com/catalogue/")).series

async function getSeries(slug: string): Promise<SeriesDetailsDto> {
  const document = await fetchHTML(`${baseUrl}/series/${slug}`)
  // An unknown series is a page without one, not a 404.
  const page = extractNextJs<{ serie: SeriesDetailsDto }>(document, has("serie", (v) => v != null && typeof v === "object"))
  if (!page) throw new Error("Series not found.")
  return page.serie
}

const toMangasPage = (series: SeriesDto[]): MangasPage => ({
  mangas: series.map((s): Manga => ({ url: s.slug, title: s.title, thumbnailUrl: s.poster_url })),
  hasNextPage: false,
})

const newestFirst = (a: SeriesDto, b: SeriesDto) => b.date.localeCompare(a.date)

const source: Source = {
  info: {
    id: "7307748918891881761",
    name: "Ki-oon",
    lang: "fr",
    version: "1.0.0",
    baseUrl,
    supportsLatest: true,
    nsfw: true,
    icon: "https://cdn.jsdelivr.net/gh/keiyoushi/extensions-source@main/src/fr/kioon/res/mipmap-xhdpi/ic_launcher.png",
  },

  async getPopularManga() {
    return toMangasPage(await getCatalogue())
  },

  async getLatestUpdates() {
    return toMangasPage((await getCatalogue()).sort(newestFirst))
  },

  async searchManga(_page, query, filters) {
    const chosen = (id: string) => {
      const filter = filters.find((f) => f.id === id)
      return filter?.type === "select" ? filter.options[filter.selected]?.value : undefined
    }
    const text = query.trim().toLowerCase()
    const year = chosen("year")
    const sort = chosen("sort")
    const series = (await getCatalogue())
      .filter((s) => !year || String(s.year) === year)
      .filter((s) => s.title.toLowerCase().includes(text) || s.author_list.toLowerCase().includes(text))
    if (sort === "newest") series.sort(newestFirst)
    if (sort === "oldest") series.sort((a, b) => newestFirst(b, a))
    return toMangasPage(series)
  },

  async getMangaDetails(manga) {
    const series = await getSeries(manga.url)
    const released = series.volumes.map((volume) => volume.date).sort()[0]?.split("-")[0]
    const facts: [string, string | number | undefined][] = [
      ["Traduction", series.traducteur],
      ["Parution en France", released],
      ["Format", series.format],
      ["Volumes au Japon", series.volumes_jp],
      ["Volumes en France", series.volumes_fr],
    ]
    const links: [string, string | undefined][] = [["Acheter", series.market_url], ["Trailer", series.trailers[0]?.youtube_url]]
    return {
      title: series.title,
      thumbnailUrl: series.poster_url,
      author: series.scenariste || series.author_list,
      artist: series.dessinateur || series.author_list,
      description: [
        series.synopsis.split("\n").map((line) => Honya.parseHTML(line).text()).join("\n").trim(),
        facts.filter(([, value]) => value).map(([label, value]) => `**${label}:** ${value}`).join("\n"),
        links.filter(([, url]) => url).map(([label, url]) => `[${label}](${url})`).join("\n"),
      ].filter(Boolean).join("\n\n") || undefined,
      genres: series.collection ? [series.collection] : [],
      status: series.status === 0 ? "ongoing" : series.volumes_jp > series.volumes_fr ? "publishingFinished" : "completed",
    }
  },

  async getChapterList(manga) {
    const { slug, previews } = await getSeries(manga.url)
    return previews.map(({ label, volume_id: volume }): Chapter => ({
      url: volume === null ? slug : String(volume),
      name: volume === null ? "Extrait" : `Extrait — ${label}`,
      sourceData: `${slug}/chapitre/1${volume === null ? "" : `?volume=${volume}`}`,
    })).reverse()
  },

  async getPageList(chapter) {
    if (!chapter.sourceData) throw new Error("Refresh the chapter list.")
    const document = await fetchHTML(`${baseUrl}/lecture-en-ligne/${chapter.sourceData}`)
    const reader = extractNextJs<{ images: { image: string }[] }>(document, has("images", Array.isArray))
    return (reader?.images ?? []).map(({ image }) => ({ url: image }))
  },

  async fetchFilterData(): Promise<number[]> {
    return [...new Set((await getCatalogue()).map((s) => s.year))].sort((a, b) => b - a)
  },

  getFilterList(data) {
    const filters: Filter[] = [{
      type: "select", id: "sort", name: "Trier par", selected: 0,
      options: [{ label: "A à Z", value: "title" }, { label: "Du plus récent", value: "newest" }, { label: "Du plus ancien", value: "oldest" }],
      listings: { popular: "title", latest: "newest" },
    }]
    if (Array.isArray(data)) {
      filters.push({
        type: "select", id: "year", name: "Année", selected: 0,
        options: [{ label: "Toutes", value: "" }, ...data.map((year) => ({ label: String(year), value: String(year) }))],
      })
    }
    return filters
  },

  getMangaUrl(manga) {
    return `${baseUrl}/series/${manga.url}`
  },
}

export default source

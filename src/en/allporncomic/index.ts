// Ported from the Keiyoushi "AllPornComic" extension (madara theme, versionCode 6):
// https://github.com/keiyoushi/extensions-source/tree/main/src/en/allporncomic
// Licensed under the Apache License, Version 2.0.
// Its search (sort, and the genre through the site's Ajax Search Pro form) and its genre list,
// from the site's own genres endpoint, are here; the theme handles everything else.

import { fetchJSON, relativeUrl, type Filter, type Source } from "../../../sdk"
import { madara } from "../../../themes/madara"

const baseUrl = "https://allporncomic.com"

/** A genre filter option's value: "<term id> <archive path>". */
const genreOf = (filters: Filter[]) => {
  const genre = filters.find((f) => f.id === "genre")
  const value = genre?.type === "select" ? genre.options[genre.selected]?.value : undefined
  if (!value) return undefined
  const space = value.indexOf(" ")
  return { id: value.slice(0, space), path: value.slice(space + 1) }
}

const source = madara({
  info: {
    id: "8547397037512613554",
    name: "AllPornComic",
    lang: "en",
    version: "1.6.6",
    baseUrl,
    nsfw: true,
    icon: "https://cdn.jsdelivr.net/gh/keiyoushi/extensions-source@main/src/en/allporncomic/res/mipmap-xhdpi/ic_launcher.png",
  },
  ajax: false,
  mangaSubString: "porncomic",
  supportsPostId: false,
  archiveSelector: "div.page-item-detail, .mdr-sr-card",
  archiveUrlSelector: ".mdr-cg-title a, .mdr-sr-title a",
  mangaDetailsSelectorTitle: ".mdr-ci-title",
  mangaDetailsSelectorThumbnail: ".mdr-ci-cover img",
  mangaDetailsSelectorStatus: ".mdr-ci-pill[class*=status-]",
  mangaDetailsSelectorGenre: ".mdr-ci-details dt:contains(Genre) + dd a",
  mangaDetailsSelectorArtist: ".mdr-ci-details dt:contains(Artist) + dd a",
  seriesTypeSelector: ".mdr-ci-pill:not([class*=status-])",
  chapterNameSelector: ".mdr-ct-name",
  async getSearchMangaList(page, query, filters, theme) {
    const sortFilter = filters.find((f) => f.id === "sort")
    const sort = sortFilter?.type === "select" ? sortFilter.options[sortFilter.selected]?.value ?? "" : ""
    const genre = genreOf(filters)
    if (!query.trim()) return theme.archivePage(page, sort, genre?.path ?? "/porncomic/")
    const params: [string, string][] = [["s", query], ["post_type", "wp-manga"]]
    if (sort) params.push(["m_orderby", sort])
    if (genre) params.push(["asp_active", "1"], ["p_asid", "2"], ["p_asp_data", "1"], ["termset[wp-manga-genre][]", genre.id])
    return theme.archiveList(theme.searchUrl(page, params))
  },
})

const allPornComic: Source = {
  ...source,
  getFilterList(data) {
    const genres = Array.isArray(data) ? (data as { id: number; name: string; path: string }[]) : []
    // The theme's list without genre data is just its sort filter.
    const list = source.getFilterList!(undefined)
    if (genres.length) list.push({ type: "select", id: "genre", name: "Genres", options: [{ label: "All", value: "" }, ...genres.map((g) => ({ label: g.name, value: `${g.id} ${g.path}` }))], selected: 0 })
    return list
  },
  // Rows are [id, name, count, url].
  async fetchFilterData() {
    const rows = await fetchJSON<[number, string, number, string][]>({ url: `${baseUrl}/wp-json/madara-child/v1/genres`, headers: { "X-Requested-With": "XMLHttpRequest" } })
    return rows.map(([id, name, , url]) => ({ id, name, path: relativeUrl(url).replace(/[?#].*$/, "") }))
  },
}

export default allPornComic

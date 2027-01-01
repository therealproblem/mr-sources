// Ported from the Keiyoushi "MangaBlaze" extension (madara theme, versionCode 0):
// https://github.com/keiyoushi/extensions-source/tree/de7742e161c23445efffa8891caeefe93f9a9784/src/en/mangablaze
// Licensed under the Apache License, Version 2.0.
// Not here: views and the release year, which the app has no fields for.

import { fetchPage, queryParam, queryString, type Filter, type FilterOption, type Source } from "../../../sdk"
import { madara } from "../../../themes/madara"

const baseUrl = "https://mangablaze.com"

const base = madara({
  info: {
    id: "6145388266378605164",
    name: "MangaBlaze",
    lang: "en",
    version: "1.6.0",
    baseUrl,
    nsfw: true,
    icon: "https://cdn.jsdelivr.net/gh/keiyoushi/extensions-source@main/src/en/mangablaze/res/mipmap-xhdpi/ic_launcher.png",
  },
  ajax: false,
  supportsPostId: false,
  chapterMode: "MangaAjax",
  popularOrder: "popular",
  latestOrder: "",
  orderQueryParameter: "orderby",
  archiveSelector: "a.acard",
  archiveUrlSelector: "a.acard",
  archiveTitleSelector: ".ac-t",
  nextPageSelector: ".pager a.next",
  fullSizeCovers: true,
  mangaDetailsSelectorTitle: "h1.htitle",
  mangaDetailsSelectorAuthor: ".sir:contains(Author) a",
  mangaDetailsSelectorArtist: ".sir:contains(Artist) a",
  mangaDetailsSelectorStatus: ".sir:contains(Status) .v",
  mangaDetailsSelectorDescription: ".syn",
  mangaDetailsSelectorThumbnail: ".poster img",
  mangaDetailsSelectorGenre: ".genres a.genre",
  seriesTypeSelector: ".sir:contains(Type) .v",
  pageListParseSelector: "div.pg",
  searchUrl: (page, params) => `${baseUrl}/manga/${page > 1 ? `page/${page}/` : ""}${params.length ? `?${queryString(params)}` : ""}`,
  getSearchMangaList(page, query, filters, theme) {
    const params: [string, string][] = query.trim() ? [["q", query.trim()]] : []
    // Each filter's id is the site's query parameter.
    for (const filter of filters) {
      const value = filter.type === "select" ? filter.options[filter.selected]?.value : undefined
      if (value) params.push([filter.id, value])
    }
    return theme.archiveList(theme.searchUrl(page, params))
  },
  details(document, details) {
    const names = document.select(".halt-tag").map((tag) => `- ${tag.text()}`)
    if (!names.length) return details
    return { ...details, description: [details.description, `**Alternative Names:**\n${names.join("\n")}`].filter(Boolean).join("\n\n") }
  },
})

const select = (id: string, name: string, options: FilterOption[]): Filter & { type: "select" } => ({ type: "select", id, name, options, selected: 0 })

const source: Source = {
  ...base,

  getFilterList(data) {
    const genres = Array.isArray(data) ? (data as FilterOption[]) : []
    return [
      {
        ...select("orderby", "Sort", [
          { label: "Latest", value: "" }, { label: "Popular", value: "popular" }, { label: "Top rated", value: "rating" },
          { label: "Newest", value: "new" }, { label: "A-Z", value: "alphabet" },
        ]),
        listings: { popular: "popular", latest: "" },
      },
      select("status", "Status", [{ label: "All", value: "" }, { label: "Ongoing", value: "ongoing" }, { label: "Completed", value: "completed" }]),
      ...(genres.length ? [select("genre", "Genre", [{ label: "All", value: "" }, ...genres])] : []),
    ]
  },

  async fetchFilterData() {
    const { document } = await fetchPage(`${baseUrl}/manga/`)
    return document.select("a.gchip:not(.on)").flatMap((link): FilterOption[] => {
      const value = queryParam(link.absUrl("href"), "genre")
      return value ? [{ label: link.text(), value }] : []
    })
  },
}

export default source

// Ported from the Keiyoushi "Solo Scanlator" extension (zeistmanga theme, versionCode 0):
// https://github.com/keiyoushi/extensions-source/tree/de7742e161c23445efffa8891caeefe93f9a9784/src/pt/soloscanlator
// Licensed under the Apache License, Version 2.0.
// Not here: the rating and publication date, which the app has no fields for.

import type { Source } from "../../../sdk"
import { zeistmanga } from "../../../themes/zeistmanga"

const known = (text: string | undefined) => text?.trim() && text.trim() !== "?" ? text : undefined

const base = zeistmanga({
  info: {
    id: "2243251765512433603",
    name: "Solo Scanlator",
    lang: "pt-BR",
    version: "1.3.0",
    baseUrl: "https://solooscan.blogspot.com",
    icon: "https://cdn.jsdelivr.net/gh/keiyoushi/extensions-source@main/src/pt/soloscanlator/res/mipmap-xhdpi/ic_launcher.png",
  },
  popularMangaSelector: "div.PopularPosts article",
  popularMangaSelectorTitle: "h3 a",
  popularMangaSelectorUrl: "h3 a",
  mangaDetailsSelector: "#Blog1",
  mangaDetailsSelectorThumbnail: "img[itemprop=image]",
  mangaDetailsSelectorGenres: "dt:contains(Type) + dd a, dt:contains(Genre) + dd a",
  mangaDetailsSelectorInfo: "#extra-info > *",
  mangaDetailsSelectorInfoTitle: "dt",
  mangaDetailsSelectorInfoDescription: "dd, .dt",
  pageListSelector: "#reader div.separator",
  details(document, details) {
    // The id isn't spelled the same from one series to the next, and some have the summary twice.
    const summary = document.select("[id]").filter((element) => /^(sinop|synop|descri)/i.test(element.attr("id"))).pop()?.text()
    const names = document.selectFirst("#extra-info > :contains(Alternativo)")?.select("dd, .dt").map((e) => e.text()).join(" ").trim()
    return {
      ...details,
      author: known(details.author),
      artist: known(details.artist),
      description: [summary, names && `Alternative names: ${names}`].filter(Boolean).join("\n\n") || undefined,
    }
  },
})

const source: Source = {
  ...base,

  // Blogger adds ?m=1 to the links of its mobile pages.
  async getPopularManga(page) {
    const { mangas, hasNextPage } = await base.getPopularManga(page)
    return { mangas: mangas.map((manga) => ({ ...manga, url: manga.url.replace(/\?.*$/, "") })), hasNextPage }
  },
}

export default source

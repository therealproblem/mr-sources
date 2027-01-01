// Ported from the Keiyoushi "Comici Manga" extension (comiciviewer theme, versionCode 0):
// https://github.com/keiyoushi/extensions-source/tree/de7742e161c23445efffa8891caeefe93f9a9784/src/en/comicimanga
// Licensed under the Apache License, Version 2.0.

import { fetchText, type MangasPage, type Source } from "../../../sdk"
import { comiciviewer } from "../../../themes/comiciviewer"

const baseUrl = "https://manga.comici.jp"

const base = comiciviewer({
  info: {
    id: "2508161185079893589",
    name: "Comici Manga",
    lang: "en",
    version: "1.1.0",
    baseUrl,
    icon: "https://cdn.jsdelivr.net/gh/keiyoushi/extensions-source@main/src/en/comicimanga/res/mipmap-xhdpi/ic_launcher.png",
  },
  listTitleSelector: "div.series-list-item-h",
  filterOptions: [
    ["Ranking", "/ranking/manga"],
    ["Latest updates", "/series/list/up"],
    ["New", "/series/list/new"],
    ["Ongoing", "/category/manga"],
    ["One shot", "/category/manga/oneShot"],
    ["Completed", "/category/manga/complete"],
  ],
})

/** In regions it doesn't serve, the site answers everything with a notice, which reads as an empty list. */
async function inRegion(list: Promise<MangasPage>): Promise<MangasPage> {
  const result = await list.catch((error: Error) => error)
  if ("mangas" in result && result.mangas.length) return result
  if ((await fetchText(baseUrl)).includes("restricted in your region")) throw new Error("Comici Manga isn't available in your region.")
  if ("mangas" in result) return result
  throw result
}

const source: Source = {
  ...base,
  getPopularManga: (page) => inRegion(base.getPopularManga(page)),
  getLatestUpdates: (page) => inRegion(base.getLatestUpdates!(page)),
  searchManga: (page, query, filters) => inRegion(base.searchManga(page, query, filters)),
}

export default source

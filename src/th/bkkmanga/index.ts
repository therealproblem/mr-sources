// Ported from the Keiyoushi "Bkkmanga" extension (madara theme, versionCode 0):
// https://github.com/keiyoushi/extensions-source/tree/de7742e161c23445efffa8891caeefe93f9a9784/src/th/bkkmanga
// Licensed under the Apache License, Version 2.0.
// Leaves out the site's shotacon genre, as upstream does.

import type { Filter, MangasPage, Source } from "../../../sdk"
import { madara } from "../../../themes/madara"

const leftOutGenre = "/manga-genre/shotacon/"

const base = madara({
  info: {
    id: "8087490071554603231",
    name: "Bkkmanga",
    lang: "th",
    version: "1.6.0",
    baseUrl: "https://bkkmanga.com",
    nsfw: true,
    icon: "https://cdn.jsdelivr.net/gh/keiyoushi/extensions-source@main/src/th/bkkmanga/res/mipmap-xhdpi/ic_launcher.png",
  },
  ajax: false,
  supportsPostId: false,
  chapterMode: "MangaAjax",
  chapterDateFormat: { pattern: "yyyy-MM-dd" },
  filterGenresSelector: `div.genres li:not(:has(a[href$=${leftOutGenre}]))`,
  fullSizeCovers: true,
  details(document, details) {
    if (document.selectFirst(`div.genres-content a[href$=${leftOutGenre}]`) != null) throw new Error("This series is not available.")
    return details
  },
})

let leftOut: Promise<Set<string>> | undefined

/** The left-out genre's series, from its own archive: the cards of the lists don't show genres. */
async function fetchLeftOut(): Promise<Set<string>> {
  const genre: Filter = { type: "select", id: "genre", name: "", options: [{ label: "", value: leftOutGenre }], selected: 0 }
  const urls = new Set<string>()
  for (let page = 1; ; page++) {
    const { mangas, hasNextPage } = await base.searchManga(page, "", [genre])
    for (const manga of mangas) urls.add(manga.url)
    if (!hasNextPage) return urls
  }
}

/** The list without that genre. It fails when the genre can't be read, rather than show everything. */
async function filtered(list: Promise<MangasPage>): Promise<MangasPage> {
  leftOut ??= fetchLeftOut().catch((error) => { leftOut = undefined; throw error })
  const [{ mangas, hasNextPage }, urls] = await Promise.all([list, leftOut])
  return { mangas: mangas.filter((manga) => !urls.has(manga.url)), hasNextPage }
}

const source: Source = {
  ...base,
  getPopularManga: (page) => filtered(base.getPopularManga(page)),
  getLatestUpdates: (page) => filtered(base.getLatestUpdates!(page)),
  searchManga: (page, query, filters) => filtered(base.searchManga(page, query, filters)),
}

export default source

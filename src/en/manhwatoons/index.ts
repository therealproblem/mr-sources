// Ported from the Keiyoushi "Manhwa Toons" extension (madara theme, versionCode 0):
// https://github.com/keiyoushi/extensions-source/tree/de7742e161c23445efffa8891caeefe93f9a9784/src/en/manhwatoons
// Licensed under the Apache License, Version 2.0.
// Not here: the rating, views and release year, which the app has no fields for.

import { fetchPage, type Source } from "../../../sdk"
import { madara } from "../../../themes/madara"

const baseUrl = "https://www.manhwatoons.com"

const base = madara({
  info: {
    id: "9049145405790091763",
    name: "Manhwa Toons",
    lang: "en",
    version: "1.6.0",
    baseUrl,
    nsfw: true,
    icon: "https://cdn.jsdelivr.net/gh/keiyoushi/extensions-source@main/src/en/manhwatoons/res/mipmap-xhdpi/ic_launcher.png",
  },
  mangaSubString: "webtoon",
  genreDirectory: "webtoon-genre",
  chapterMode: "MangaAjax",
  mangaDetailsSelectorTitle: ".mt-detail-info h1",
  mangaDetailsSelectorThumbnail: ".mt-detail-cover img",
  mangaDetailsSelectorAuthor: ".mt-creators a[href*=/webtoon-author/]",
  mangaDetailsSelectorArtist: ".mt-creators a[href*=/webtoon-artist/]",
  mangaDetailsSelectorStatus: ".mt-information dt:containsOwn(Status) + dd",
  mangaDetailsSelectorGenre: ".mt-detail-genres a",
  seriesTypeSelector: ".mt-information dt:containsOwn(Type) + dd:not(:containsOwn(Updating))",
  // Leaves out the banner around some chapters, which is a dead link.
  pageListParseSelector: "div.page-break:has(img[data-src*=/WP-manga/data/])",
  fullSizeCovers: true,
  details(document, details) {
    // Doujinshi summaries end with an advert for the site.
    const paragraphs = details.description?.split("\n\n").map((p) => p.split("Discover and read your favorite doujinshi")[0].trim()) ?? []
    const names = document.selectFirst(".mt-alternative p")?.text().split(" / ").filter((name) => name && name !== "N/A") ?? []
    if (names.length) paragraphs.push(`**Alternative Names:**\n${names.map((name) => `- ${name}`).join("\n")}`)
    return { ...details, description: paragraphs.filter(Boolean).join("\n\n") || undefined }
  },
})

// The site sends placeholder images from the 16th chapter opened within a minute.
const chaptersPerMinute = 14
const opened: number[] = []
async function waitForTurn() {
  const now = Date.now()
  const start = opened.length < chaptersPerMinute ? now : Math.max(now, opened[opened.length - chaptersPerMinute] + 60_000)
  opened.push(start)
  // sleep waits a minute at most.
  for (let left = start - now; left > 0; left = start - Date.now()) await Honya.sleep(Math.min(left, 60_000))
}

const source: Source = {
  ...base,

  async getPageList(chapter) {
    await waitForTurn()
    return base.getPageList(chapter)
  },

  async fetchFilterData() {
    const { document } = await fetchPage(`${baseUrl}/?s=&post_type=wp-manga`)
    return document.select("select[name='genre[]'] option:not([value=''])").map((option) => {
      const slug = option.attr("value")
      return { name: option.text(), slug, path: `/webtoon-genre/${slug}/` }
    })
  },
}

export default source

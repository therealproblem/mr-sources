// Ported from the Keiyoushi "Hentai-Scantrad" extension (madara theme, v1.5.3):
// https://github.com/keiyoushi/extensions-source/tree/main/src/fr/hentaiscantrad
// Licensed under the Apache License, Version 2.0.

import { absoluteUrl, fetchHTML, fetchJSON } from "../../../sdk"
import { madara } from "../../../themes/madara"

const baseUrl = "https://hentai-scantrad.org"

/** `url` resolved against the site, kept on the site's own host. */
const onSite = (url: string) => baseUrl + absoluteUrl(url, `${baseUrl}/`).replace(/^[a-z][a-z\d+.-]*:\/\/[^/?#]*/i, "").replace(/#.*$/, "")

export default madara({
  info: {
    id: "6747208512135394944",
    name: "Hentai-Scantrad",
    lang: "fr",
    version: "1.5.3",
    baseUrl,
    nsfw: true,
    icon: "https://cdn.jsdelivr.net/gh/keiyoushi/extensions-source@main/src/fr/hentaiscantrad/res/mipmap-xhdpi/ic_launcher.png",
  },
  chapterDateFormat: { pattern: "d MMMM, yyyy", locale: "fr" },
  mangaDetailsSelectorStatus: "div.summary-heading:contains(État) + .summary-content",
  chapterMode: "MangaAjax",
  // A progressive reader's pages come from the fallback page its endpoint hands out.
  async fetchChapterDocument(chapterUrl, fetch) {
    const document = await fetch(chapterUrl)
    const reader = document.selectFirst("[data-reader-progressive]")
    if (!reader) return document
    const body = JSON.stringify({
      schema: "manga-reader-fallback/v1",
      chapterId: Number(reader.attr("data-fallback-chapter-id")),
      generation: reader.attr("data-generation"),
      grant: reader.attr("data-fallback-grant"),
      reason: "reader_fallback",
    })
    const { url } = await fetchJSON<{ url: string }>({
      url: onSite(reader.absUrl("data-fallback-endpoint")),
      method: "POST",
      body,
      headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest", Referer: chapterUrl },
    })
    return fetchHTML({ url: onSite(url), headers: { Referer: chapterUrl } })
  },
})

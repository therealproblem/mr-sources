// Ported from the Keiyoushi "ManhwaDesu" extension (mangathemesia theme, versionCode 16):
// https://github.com/keiyoushi/extensions-source/tree/main/src/id/manhwadesu
// Licensed under the Apache License, Version 2.0.
// Not here: the rating, views and release year, which the app has no fields for.

import { parseDate } from "../../../sdk"
import { mangathemesia } from "../../../themes/mangathemesia"

export default mangathemesia({
  info: {
    id: "8258394658125354785",
    name: "ManhwaDesu",
    lang: "id",
    version: "1.1.16",
    baseUrl: "https://manhwadesu.email",
    nsfw: true,
    icon: "https://cdn.jsdelivr.net/gh/keiyoushi/extensions-source@main/src/id/manhwadesu/res/mipmap-xhdpi/ic_launcher.png",
    rateLimits: [{ host: "manhwadesu.email", permits: 4, periodMs: 1000 }],
  },
  mangaUrlDirectory: "/komik",
  imageAttributes: ["*original-src", "data-lazy-src", "data-src", "src"],
  searchMangaSelector: ".listupd article.md-card",
  seriesDetailsSelector: "article.md-series",
  seriesAuthorSelector: ".md-sh-by strong",
  seriesArtistSelector: ".md-dl dt:contains(Artist) + dd",
  seriesAltNameSelector: ".md-sh-alt",
  seriesGenreSelector: ".md-sh-genres a",
  seriesStatusSelector: ".md-pill-st",
  seriesThumbnailSelector: ".md-sh-cover img",
  // The header's synopsis cuts long descriptions.
  seriesDescriptionSelector: ".md-syn",
  // The page also has a hidden template row outside #chapterlist.
  chapterListSelector: "#chapterlist li",
  // The date's text is relative ("3 mgg lalu").
  chapterFromElement: (chapter, element) => ({ ...chapter, dateUpload: parseDate(element.selectFirst("time.chapterdate")?.attr("datetime")) }),
})

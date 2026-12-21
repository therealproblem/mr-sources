// Ported from the Keiyoushi "TopComicPorno" extension (madara theme, versionCode 1):
// https://github.com/keiyoushi/extensions-source/tree/main/src/es/topcomicporno
// Licensed under the Apache License, Version 2.0.
// The site's own design on Madara. Genres and alternative names are read from where the site
// keeps them as of 2026-12-21, after upstream's port.

import { madara } from "../../../themes/madara"

const adMarkers = ["topcomicporno", "manhwas.es", "telegram"]

export default madara({
  info: {
    id: "6716313068102878996",
    name: "TopComicPorno",
    lang: "es",
    version: "1.6.1",
    baseUrl: "https://topcomicporno.com",
    nsfw: true,
    icon: "https://cdn.jsdelivr.net/gh/keiyoushi/extensions-source@main/src/es/topcomicporno/res/mipmap-xhdpi/ic_launcher.png",
  },
  ajax: false,
  supportsPostId: false,
  chapterDateFormat: { pattern: "MMM dd, yy", locale: "es" },
  chapterMode: "MangaAjax",
  archiveSelector: "div.page-item-detail, .manga__item, .c-tabs-item__content, article.mq-card",
  searchCardSelector: "article.mq-card",
  archiveUrlSelector: ".post-title a, a.mq-card-story",
  archiveTitleSelector: "a.mq-card-story h3",
  nextPageSelector: "a.next.page-numbers",
  mangaDetailsSelectorTitle: "header.mq-series-heading h1",
  mangaDetailsSelectorThumbnail: "a.mq-series-cover img",
  mangaDetailsSelectorDescription: "#mq-synopsis",
  mangaDetailsSelectorStatus: "span.mq-series-status",
  mangaDetailsSelectorGenre: "div.mq-series-genres a",
  altNameSelector: "p.mq-series-alternative",
  pageListParseSelector: "img.wp-manga-chapter-img",
  details: (_, details) => ({
    ...details,
    description: details.description?.split("\n\n").filter((p) => !adMarkers.some((ad) => p.toLowerCase().includes(ad))).join("\n\n"),
  }),
})

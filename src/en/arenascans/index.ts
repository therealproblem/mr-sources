// Ported from the Keiyoushi "Arena Scans" extension (mangathemesia theme, versionCode 1, 1c5f74795):
// https://github.com/keiyoushi/extensions-source/tree/main/src/en/arenascans
// Licensed under the Apache License, Version 2.0.

import { mangathemesia } from "../../../themes/mangathemesia"

export default mangathemesia({
  info: {
    id: "8861274191478178487",
    name: "Arena Scans",
    lang: "en",
    version: "1.1.1",
    baseUrl: "https://arenascan.com",
    nsfw: true,
    icon: "https://cdn.jsdelivr.net/gh/keiyoushi/extensions-source@main/src/en/arenascans/res/mipmap-xhdpi/ic_launcher.png",
  },
  datePattern: "MMM d, yyyy",
  searchMangaSelector: ".mrc-title, .mrc-panel--related .mrc-card",
  seriesDetailsSelector: ".mrc-series",
  seriesArtistSelector: ".tsinfo .imptdt:contains(Artist) i",
  seriesAuthorSelector: ".tsinfo .imptdt:contains(Author) i",
  seriesGenreSelector: ".mgen a",
})

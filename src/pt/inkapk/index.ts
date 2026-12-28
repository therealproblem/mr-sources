// Ported from the Keiyoushi "Inkapk" extension (madara theme, versionCode 4, cd0873fb1):
// https://github.com/keiyoushi/extensions-source/tree/main/src/pt/inkapk
// Licensed under the Apache License, Version 2.0.

import { madara } from "../../../themes/madara"

export default madara({
  info: {
    id: "8541224312340631016",
    name: "Inkapk",
    lang: "pt-BR",
    version: "1.6.4",
    baseUrl: "https://inka.noveltraduz.com",
    nsfw: true,
    icon: "https://cdn.jsdelivr.net/gh/keiyoushi/extensions-source@main/src/pt/inkapk/res/mipmap-xhdpi/ic_launcher.png",
    rateLimits: [{ host: "inka.noveltraduz.com", permits: 2, periodMs: 1000 }],
  },
  chapterDateFormat: { pattern: "MMMM d, yyyy", locale: "pt-BR" },
  mangaSubString: "obras",
  filterGenresSelector: ".ink-genre-bar",
  genreDirectory: "obras-genre",
  chapterMode: "MangaAjax",
  mangaDetailsSelectorTitle: ".ink-det-title",
  mangaDetailsSelectorThumbnail: ".ink-det-cover img",
  mangaDetailsSelectorDescription: ".ink-det-desc",
  mangaDetailsSelectorGenre: ".ink-det-genres .ink-genre-pill",
  mangaDetailsSelectorStatus: ".lbl:contains(Status) + span",
  mangaDetailsSelectorAuthor: ".lbl:contains(Autor) + span",
  mangaDetailsSelectorArtist: ".lbl:contains(Arte) + span",
})

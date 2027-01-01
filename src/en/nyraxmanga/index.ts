// Ported from the Keiyoushi "Nyrax Manga" extension (mangathemesia theme, versionCode 28):
// https://github.com/keiyoushi/extensions-source/tree/de7742e161c23445efffa8891caeefe93f9a9784/src/en/nyraxmanga
// Licensed under the Apache License, Version 2.0.
// Not here: the rating, which the app has no field for.

import { mangathemesia } from "../../../themes/mangathemesia"

export default mangathemesia({
  info: {
    id: "475657908968876226",
    name: "Nyrax Manga",
    lang: "en",
    version: "1.1.28",
    baseUrl: "https://nyraxmanga.com",
    icon: "https://cdn.jsdelivr.net/gh/keiyoushi/extensions-source@main/src/en/nyraxmanga/res/mipmap-xhdpi/ic_launcher.png",
  },
  // PLUS membership chapters have no pages for anyone else.
  chapterFromElement: (chapter, element) => element.is(".chapter-is-locked") ? { ...chapter, name: `🔒 ${chapter.name}` } : chapter,
  details: (document, details) => document.selectFirst(".thumb .colored") != null ? { ...details, genres: [...details.genres ?? [], "Color"] } : details,
})

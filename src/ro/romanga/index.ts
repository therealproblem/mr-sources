// Ported from the Keiyoushi "RoManga" extension (madara theme, versionCode 0):
// https://github.com/keiyoushi/extensions-source/tree/de7742e161c23445efffa8891caeefe93f9a9784/src/ro/romanga
// Licensed under the Apache License, Version 2.0.
// Not here: the rating and release year, which the app has no fields for.
// Upstream leaves a chapter unnumbered when the number is part of its title; the app reads one there
// anyway ("Nord 2 - partea 1" is chapter 1).

import type { Source } from "../../../sdk"
import { madara } from "../../../themes/madara"

const base = madara({
  info: {
    id: "64420152768409117",
    name: "RoManga",
    lang: "ro",
    version: "1.6.0",
    baseUrl: "https://reader.romanga.ro",
    nsfw: true,
    icon: "https://cdn.jsdelivr.net/gh/keiyoushi/extensions-source@main/src/ro/romanga/res/mipmap-xhdpi/ic_launcher.png",
  },
  ajax: false,
  chapterMode: "MangaAjax",
  chapterDateFormat: { pattern: "d MMMM yyyy", locale: "ro" },
  fullSizeCovers: true,
})

const source: Source = {
  ...base,

  // The site lists the first chapter at the top.
  async getChapterList(manga) {
    return (await base.getChapterList(manga)).reverse()
  },
}

export default source

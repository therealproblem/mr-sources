// Ported from the Keiyoushi "Singmanga" extension (mangathemesia theme, versionCode 2, 1674f660f):
// https://github.com/keiyoushi/extensions-source/tree/main/src/th/singmanga
// Licensed under the Apache License, Version 2.0.

import type { Source } from "../../../sdk"
import { mangathemesia } from "../../../themes/mangathemesia"

const base = mangathemesia({
  info: {
    id: "834994810873638550",
    name: "SingManga",
    lang: "th",
    version: "1.1.2",
    baseUrl: "https://www.sing-manga.com",
    icon: "https://cdn.jsdelivr.net/gh/keiyoushi/extensions-source@main/src/th/singmanga/res/mipmap-xhdpi/ic_launcher.png",
  },
})

const source: Source = {
  ...base,
  async getChapterList(manga) {
    return (await base.getChapterList(manga)).reverse()
  },
  async getPageList(chapter) {
    // Old chapters link images to the former domain of Flash-Manga, now parked.
    return (await base.getPageList(chapter)).map((page) => ({
      url: page.url.replace("flash-manga.com/", "flash-manga.net/"),
    }))
  },
}

export default source

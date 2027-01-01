// Ported from the Keiyoushi "Nox Subs" extension (mangathemesia theme, versionCode 0):
// https://github.com/keiyoushi/extensions-source/tree/de7742e161c23445efffa8891caeefe93f9a9784/src/tr/noxsubs
// Licensed under the Apache License, Version 2.0.

import type { Source } from "../../../sdk"
import { mangathemesia } from "../../../themes/mangathemesia"

const base = mangathemesia({
  info: {
    id: "7074430816112739416",
    name: "Nox Subs",
    lang: "tr",
    version: "1.1.0",
    baseUrl: "https://noxsubs.net",
    nsfw: true,
    icon: "https://cdn.jsdelivr.net/gh/keiyoushi/extensions-source@main/src/tr/noxsubs/res/mipmap-xhdpi/ic_launcher.png",
  },
  datePattern: "dd.MM.yyyy",
  seriesTypeSelector: ".infotable tr:contains(Tür) td:last-child",
})

const source: Source = {
  ...base,

  // The site lists chapters from the first to the last.
  async getChapterList(manga) {
    return (await base.getChapterList(manga)).reverse()
  },
}

export default source

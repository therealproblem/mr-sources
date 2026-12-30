// Ported from the Keiyoushi "Ragnarok Scanlation" extension (madara theme, versionCode 4):
// https://github.com/keiyoushi/extensions-source/tree/1dea1ccd57d97af9ff37b1ab66b62ad1d599df87/src/es/ragnarokscanlation
// Licensed under the Apache License, Version 2.0.
// Not here: the web view upstream shows for the ads in front of newer chapters. The site asks for
// them on each visit, so those chapters only open on the site itself.

import { madara } from "../../../themes/madara"

export default madara({
  info: {
    id: "1348827658894665970",
    name: "Ragnarok Scanlation",
    lang: "es",
    version: "1.6.4",
    baseUrl: "https://ragnarokscanlation.org",
    icon: "https://cdn.jsdelivr.net/gh/keiyoushi/extensions-source@main/src/es/ragnarokscanlation/res/mipmap-xhdpi/ic_launcher.png",
  },
  mangaSubString: "series",
  chapterMode: "MangaAjax",
  async fetchChapterDocument(chapterUrl, fetch) {
    const document = await fetch(chapterUrl)
    if (document.selectFirst(".velnio-gate") != null) throw new Error("The site shows ads before this chapter. Open it in the web view to read it there.")
    return document
  },
})

// Ported from the Keiyoushi "Manraku" extension (mangathemesia theme, versionCode 0):
// https://github.com/keiyoushi/extensions-source/tree/de7742e161c23445efffa8891caeefe93f9a9784/src/ka/manraku
// Licensed under the Apache License, Version 2.0.
// Not here: the rating, which the app has no field for.

import { mangathemesia } from "../../../themes/mangathemesia"

export default mangathemesia({
  info: {
    id: "6561636924115595290",
    name: "Manraku",
    lang: "ka",
    version: "1.1.0",
    baseUrl: "https://manraku.ge",
    nsfw: true,
    icon: "https://cdn.jsdelivr.net/gh/keiyoushi/extensions-source@main/src/ka/manraku/res/mipmap-xhdpi/ic_launcher.png",
  },
  // Novel chapters have no images.
  searchMangaSelector: ".listupd .bs .bsx:not(:has(.novelabel))",
  seriesStatusSelector: ".tsinfo .imptdt:contains(სტატუსი) i",
  seriesTypeSelector: ".tsinfo .imptdt:contains(ტიპი) a",
  seriesAuthorSelector: ".tsinfo .imptdt:contains(ავტორი) i",
  seriesArtistSelector: ".tsinfo .imptdt:contains(მხატვარი) i",
  details(document, details) {
    // The "Start from the first chapter" link.
    const links = document.select(".entry-content[itemprop=description] > p:has(a)").map((p) => p.text())
    return { ...details, description: links.reduce((text, link) => text?.replace(link, ""), details.description)?.trim() || undefined }
  },
})

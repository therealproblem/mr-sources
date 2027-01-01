// Ported from the Keiyoushi "Lethe Scans" extension (mangathemesia theme, versionCode 0):
// https://github.com/keiyoushi/extensions-source/tree/de7742e161c23445efffa8891caeefe93f9a9784/src/tr/lethescans
// Licensed under the Apache License, Version 2.0.

import { fetchPage, fetchText, type Source } from "../../../sdk"
import { mangathemesia } from "../../../themes/mangathemesia"

const baseUrl = "https://www.lethescans.com"

const base = mangathemesia({
  info: {
    id: "4079395921229265979",
    name: "Lethe Scans",
    lang: "tr",
    version: "1.1.0",
    baseUrl,
    nsfw: true,
    icon: "https://cdn.jsdelivr.net/gh/keiyoushi/extensions-source@main/src/tr/lethescans/res/mipmap-xhdpi/ic_launcher.png",
  },
  // The site also has two novels, which are text only.
  searchMangaSelector: ".listupd .bs .bsx:not(:has(.type.Novel))",
})

const source: Source = {
  ...base,

  // LiteSpeed moves the reader's data to a script made for each page.
  async getPageList(chapter) {
    const { document, url } = await fetchPage(baseUrl + chapter.url)
    const script = document.selectFirst("script[data-src*=/litespeed/js/]")?.absUrl("data-src")
    if (!script) throw new Error("The chapter's page has no reader script.")
    const images = /"images"\s*:\s*(\[.*?])/.exec(await fetchText({ url: script, headers: { Referer: url } }))?.[1]
    if (!images) throw new Error("The reader script lists no pages.")
    return (JSON.parse(images) as string[]).map((url) => ({ url }))
  },
}

export default source

// Ported from the Keiyoushi "SNSCOEUR" extension (zeistmanga theme, versionCode 0):
// https://github.com/keiyoushi/extensions-source/tree/de7742e161c23445efffa8891caeefe93f9a9784/src/tr/snscoeur
// Licensed under the Apache License, Version 2.0.
// Not here: the rating and upload year, which the app has no fields for.

import type { FilterOption, MangaStatus, Source } from "../../../sdk"
import { zeistmanga } from "../../../themes/zeistmanga"

const statuses: Record<string, MangaStatus> = {
  "devam ediyor": "ongoing", "devam eden": "ongoing",
  "tamamlandı": "completed", final: "completed",
  "ara verildi": "onHiatus",
}

const base = zeistmanga({
  info: {
    id: "5426521468161236780",
    name: "SNSCOEUR",
    lang: "tr",
    version: "1.3.0",
    baseUrl: "https://snscoeurturkey.blogspot.com",
    nsfw: true,
    icon: "https://cdn.jsdelivr.net/gh/keiyoushi/extensions-source@main/src/tr/snscoeur/res/mipmap-xhdpi/ic_launcher.png",
  },
  includedCategories: ["Seriler"],
  useNewChapterFeed: true,
  details(document, details) {
    const info = new Map(document.select("#extra-info .y6x11p").map((row) => [row.ownText().trim(), row.select(".dt").map((e) => e.text()).join(" ").trim()]))
    return {
      ...details,
      // The translation's status: chapters keep coming after the original has ended.
      status: statuses[info.get("Çeviri Durumu:")?.toLowerCase() ?? ""] ?? "unknown",
      genres: info.get("Tür:")?.split(",").map((genre) => genre.trim()).filter(Boolean),
    }
  },
})

const labels = (values: string[]): FilterOption[] => values.map((value) => ({ label: value, value }))
const all: FilterOption = { label: "Tümü", value: "" }

const source: Source = {
  ...base,

  getFilterList() {
    return [
      { type: "header", id: "warning", name: "Filters are ignored when searching by text" },
      { type: "separator", id: "separator" },
      { type: "select", id: "status", name: "Status", options: [all, ...labels(["Devam Eden", "Güncel", "Final", "Ara Verilen", "Yakında"])], selected: 0 },
      { type: "select", id: "type", name: "Type", options: [all, ...labels(["Webtoon", "Manga"]), { label: "Doujinshi", value: "DJ" }], selected: 0 },
      {
        type: "checkboxes", id: "genres", name: "Genre", checked: [],
        options: labels([
          "BL", "Dram", "Fantastik", "Gizem", "GL", "Komedi", "Korku", "Oneshot", "Romantik", "Shoujo Ai", "Shounen Ai", "Slice of Life",
          "Smut", "Tarihi", "Trajedi", "Yaoi", "Yetişkin", "Yuri",
        ]),
      },
    ]
  },
}

export default source

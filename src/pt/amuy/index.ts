// Ported from the Keiyoushi "Amuy" extension (madara theme, versionCode 3, e7e896d01):
// https://github.com/keiyoushi/extensions-source/tree/main/src/pt/amuy
// Licensed under the Apache License, Version 2.0.

import { madara } from "../../../themes/madara"

export default madara({
  info: {
    id: "3779964038011510018",
    name: "Amuy",
    lang: "pt-BR",
    version: "1.6.4",
    baseUrl: "https://apenasmaisumyaoi.com",
    nsfw: true,
    icon: "https://cdn.jsdelivr.net/gh/keiyoushi/extensions-source@main/src/pt/amuy/res/mipmap-xhdpi/ic_launcher.png",
    rateLimits: [{ host: "apenasmaisumyaoi.com", permits: 1, periodMs: 2000 }],
  },
  ajax: false,
  hasNextPageByTotal: true,
  chapterDateFormat: { pattern: "d 'de' MMMM 'de' yyyy", locale: "pt-BR" },
  chapterMode: "MangaAjax",
})

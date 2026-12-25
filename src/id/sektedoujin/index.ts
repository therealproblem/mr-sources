// Ported from the Keiyoushi "Sekte Doujin" extension (versionCode 10):
// https://github.com/keiyoushi/extensions-source/tree/main/src/id/sektedoujin
// Licensed under the Apache License, Version 2.0.

import { webkomik } from "../../../themes/webkomik"

export default webkomik({
  id: "7949854430526190429", name: "Sekte Doujin", lang: "id", version: "2.0.1", baseUrl: "https://sektedoujin.cc", nsfw: true,
  icon: "https://cdn.jsdelivr.net/gh/keiyoushi/extensions-source@main/src/id/sektedoujin/res/mipmap-xhdpi/ic_launcher.png",
  rateLimits: [{ host: "sektedoujin.cc", permits: 4, periodMs: 1000 }],
})

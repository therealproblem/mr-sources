// Ported from the Keiyoushi "KumaPoi" extension (versionCode 8):
// https://github.com/keiyoushi/extensions-source/tree/main/src/id/kumapoi
// Licensed under the Apache License, Version 2.0.

import { webkomik } from "../../../themes/webkomik"

export default webkomik({
  id: "5075847076783200426", name: "KumaPoi", lang: "id", version: "2.0.0", baseUrl: "https://kumapoi.cc", nsfw: true,
  icon: "https://cdn.jsdelivr.net/gh/keiyoushi/extensions-source@main/src/id/kumapoi/res/mipmap-xhdpi/ic_launcher.png",
  rateLimits: [{ host: "kumapoi.cc", permits: 4, periodMs: 1000 }],
}, { trailingSlash: true, altTitleSeparator: /[/,]/ })

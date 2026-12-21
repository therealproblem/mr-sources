// Ported from the Keiyoushi "Vortex Scans" extension (iken theme):
// https://github.com/keiyoushi/extensions-source/tree/main/src/en/vortexscans
// Licensed under the Apache License, Version 2.0.

import { iken } from "../../../themes/iken"

export default iken({
  id: "2559570015828016575", name: "Vortex Scans", lang: "en", version: "1.0.4", baseUrl: "https://vortexscans.org",
  icon: "https://cdn.jsdelivr.net/gh/keiyoushi/extensions-source@main/src/en/vortexscans/res/mipmap-xhdpi/ic_launcher.png",
}, { hideNovelsListedAsComics: true, chapterPagesSelector: "figure.image-container img" })

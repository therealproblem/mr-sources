// HDoujin moved to Koakuma (see themes/koakuma.ts). Its name and IDs stay so library entries do.

import { koakuma } from "../../../themes/koakuma"

// [Mihon source ID, language]
const languages: [string, string][] = [
  ["2220258354919443918", "all"], ["3677056573528884471", "en"], ["6580865433441960135", "es"],
  ["4628927315861565171", "ja"], ["8377507648400729012", "ko"], ["2603728112834757616", "zh"],
]

export default languages.map(([id, lang]) => koakuma({ id, name: "HDoujin", lang, version: "1.1.0" }, "views"))

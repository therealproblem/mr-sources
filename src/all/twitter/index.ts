// Ported from the Keiyoushi "X/Twitter" extension (versionCode 0):
// https://github.com/keiyoushi/extensions-source/tree/1dea1ccd57d97af9ff37b1ab66b62ad1d599df87/src/all/twitter
// Licensed under the Apache License, Version 2.0.
// Accounts are the manga, posts with photos the chapters. Needs the user signed in to X in the web view.
// Not here: opening by URL, and banners, follower and like counts, post languages and thumbnails,
// which a Honya source has no place for. The "Search in" filter is left out: it has one option.

import { queryString, unescapeEntities, type Chapter, type HTTPResponse, type Manga, type MangasPage, type Source } from "../../../sdk"

const baseUrl = "https://x.com"
const apiUrl = "https://api.x.com/graphql"
// The web client's own token, the same for everyone.
const bearerToken = "AAAAAAAAAAAAAAAAAAAAANRILgAAAAAAnNwIzUejRCOuH5E6I8xnZz4puTs%3D1Zv7ttfk8LF81IUq16cHjhLTvJu4FA33AGWWjCpTnA"
const loginMessage = "Log in to X in the web view, then try again."

// X allows an account 50 searches per 15 minutes, and may suspend one that keeps hitting the limit.
const searchLimit = 40
const searchPeriodMs = 15 * 60_000
const minSearchPage = 20

interface User {
  rest_id: string
  core?: { name: string; screen_name: string; created_at?: string }
  avatar?: { image_url?: string }
  location?: { location?: string }
  legacy?: { description?: string; entities?: { description?: { urls?: Link[] }; url?: { urls?: Link[] } } }
}
interface Link { url: string; expanded_url?: string }
interface Media { type: string; media_url_https: string }
interface Tweet {
  rest_id: string
  core?: { user_results?: { result?: User } }
  media_entities2?: Media[]
  legacy?: { full_text: string; created_at: string; extended_entities?: { media?: Media[] } }
}
interface TweetResults { result?: Tweet & { tweet?: Tweet } }
interface Item { user_results?: { result?: User }; tweet_results?: TweetResults }
interface ModuleItem { item: { itemContent?: Item } }
interface Entry { content: { cursorType?: string; cursor_type?: string; value?: string; itemContent?: Item; items?: ModuleItem[] } }
interface Timeline { instructions: { entries?: Entry[]; entry?: Entry; moduleItems?: ModuleItem[] }[] }

// MARK: Requests

let csrfToken: string | undefined

/** The `ct0` cookie of the web view's session, which X wants repeated in a header. */
async function readCSRFToken(): Promise<string | undefined> {
  const page = "<script>HonyaBridge.postMessage((/(?:^|;\\s*)ct0=([^;]+)/.exec(document.cookie) || [])[1])</script>"
  // The timeout is spelled out because host API 5 fails without the options argument.
  return await Honya.runInWebView(`${baseUrl}/`, page, { timeoutMs: 15_000 }) ?? undefined
}

async function query<T>(operation: string, variables: Record<string, unknown>): Promise<T> {
  const send = async (token: string): Promise<HTTPResponse> => {
    const response = await Honya.request({
      url: `${apiUrl}/${operation}?${queryString([["variables", JSON.stringify(variables)]])}`,
      headers: { Authorization: `Bearer ${bearerToken}`, "x-csrf-token": token, Referer: `${baseUrl}/` },
    })
    // X renews the cookie now and then; the header has to follow it.
    csrfToken = /(?:^|[\s,;])ct0=([^;,\s]+)/.exec(response.headers["set-cookie"] ?? "")?.[1] ?? token
    return response
  }

  const token = csrfToken ?? await readCSRFToken()
  if (!token) throw new Error(loginMessage)
  let response = await send(token)
  if (response.status === 401 || response.status === 403) {
    // The token is an old one: X just sent the new one, or the user signed in again since.
    const renewed = csrfToken !== token ? csrfToken : await readCSRFToken()
    if (renewed && renewed !== token) response = await send(renewed)
  }
  if (response.status === 401 || response.status === 403) {
    csrfToken = undefined
    throw new Error(loginMessage)
  }
  if (response.status === 429) throw new Error("X is limiting this account's requests. Try again in 15 minutes.")

  let body: { data?: T | null; errors?: { message: string }[] } | undefined
  try { body = JSON.parse(response.body) } catch { /* reported below */ }
  if (body?.data) return body.data
  if (body?.errors?.length) throw new Error(body.errors.map((error) => error.message).join("\n"))
  // What guests get, with an empty body; also what's left once X retires an operation's ID.
  if (response.status === 404) {
    csrfToken = undefined
    throw new Error(`${loginMessage} If you're logged in, this source needs an update.`)
  }
  throw new Error(`HTTP ${response.status} for ${operation}`)
}

/** Counts a search against X's limit, refusing it once there have been too many. */
function countSearch(): void {
  const now = Date.now()
  const saved = Honya.prefs.get("recent_searches")
  const recent = (Array.isArray(saved) ? saved : []).filter((time) => now - Number(time) < searchPeriodMs)
  if (recent.length >= searchLimit) {
    const minutes = Math.ceil((Number(recent[0]) + searchPeriodMs - now) / 60_000)
    throw new Error(`Too many searches for X's limit. Try again in ${minutes} min.`)
  }
  Honya.prefs.set("recent_searches", [...recent, String(now)])
}

const timelineFlags = Object.fromEntries([
  "xclientsfeaturesappviewerisloggedin", "xclientsfeaturestweetcomponentssupplementaryframeenabled",
  "xclientsfeaturestranslationgroktranslatedpostenabled", "replydownvoteenabled",
  "xclientsfeaturestweetcomponentspostctapostctafetchenabled", "xclientsfeaturestweetcomponentsgrokanalyzepost",
  "xclientsfeaturestranslationnoteautotranslationenabled", "brandpartnerlabelenabled", "brandpartnerreviewenabled",
  "xclientsfeaturestweetcomponentsmediavideochaptersfetchenabled", "brandpartnertaggingenabled", "composerv2enabled",
  "xclientsfeaturestweetliveeventpostcontextliveeventpostcontextenabled",
  "xclientsfeaturestweetsportspostcontextenabled", "timelineuserbioautotranslation",
].map((name) => [`__relay_internal__pv__${name}relayprovider`, false]))

// MARK: Parsing

const entriesOf = (timeline: Timeline) =>
  timeline.instructions.flatMap((i) => [...(i.entries ?? []), ...(i.entry ? [i.entry] : [])]).map((entry) => entry.content)

function itemsOf(timeline: Timeline): Item[] {
  const entries = entriesOf(timeline)
  const modules = [...entries.flatMap((e) => e.items ?? []), ...timeline.instructions.flatMap((i) => i.moduleItems ?? [])]
  return [...entries.map((e) => e.itemContent), ...modules.map((m) => m.item.itemContent)].filter((item) => item != null)
}

const cursorOf = (timeline: Timeline) => entriesOf(timeline).find((e) => (e.cursorType ?? e.cursor_type) === "Bottom")?.value

const tweetOf = (results: TweetResults | undefined): Tweet | undefined => results?.result?.tweet ?? results?.result

const photosOf = (tweet: Tweet | undefined) => (tweet?.legacy?.extended_entities?.media ?? []).filter((media) => media.type === "photo")

/** "Tue Feb 20 14:35:54 +0000 2007", always UTC. */
function parseDate(text: string): number | undefined {
  const [, month, day, time, , year] = text.split(" ")
  const date = Date.parse(`${day} ${month} ${year} ${time} GMT`)
  return Number.isNaN(date) ? undefined : date
}

function toManga(user: User | undefined): Manga | undefined {
  if (!user?.core) return undefined // suspended or gone
  const { core, legacy } = user
  const bio = (legacy?.entities?.description?.urls ?? []).reduce((text, link) => text.replace(link.url, () => link.expanded_url ?? link.url), legacy?.description ?? "")
  const website = legacy?.entities?.url?.urls?.[0]?.expanded_url
  const joined = core.created_at?.split(" ")
  return {
    url: user.rest_id,
    title: core.name,
    author: `@${core.screen_name}`,
    thumbnailUrl: user.avatar?.image_url?.replace("_normal.", "."),
    description: [
      unescapeEntities(bio),
      website ? `**Website:** ${website}` : "",
      user.location?.location ? `**Location:** ${user.location.location}` : "",
      joined ? `**Joined:** ${joined[2]} ${joined[1]} ${joined[5]}` : "",
    ].filter(Boolean).join("\n\n") || undefined,
  }
}

function toChapter(tweet: Tweet): Chapter | undefined {
  if (!tweet.legacy || photosOf(tweet).length === 0) return undefined
  const text = unescapeEntities(tweet.legacy.full_text.replace(/https:\/\/t\.co\/\w+/g, "")).replace(/\s+/g, " ").trim()
  return { url: tweet.rest_id, name: text || `Post #${tweet.rest_id}`, dateUpload: parseDate(tweet.legacy.created_at) }
}

// MARK: Lists

/** Where a list the user is scrolling has got to: X gives cursors, not page numbers. */
interface Listing { key: string; cursor?: string; seen: Set<string> }
const listings: { home?: Listing; search?: Listing } = {}

async function nextPage(kind: "home" | "search", key: string, page: number, load: (cursor?: string) => Promise<Timeline>): Promise<{ list: MangasPage; items: number }> {
  let listing = listings[kind]
  if (page === 1 || listing?.key !== key) {
    if (page > 1) return { list: { mangas: [], hasNextPage: false }, items: 0 }
    listing = listings[kind] = { key, seen: new Set() }
  }
  const timeline = await load(listing.cursor)
  const items = itemsOf(timeline)
  const mangas = new Map<string, Manga>()
  for (const item of items) {
    const tweet = tweetOf(item.tweet_results)
    const user = item.user_results?.result ?? (tweet?.media_entities2?.some((media) => media.type === "photo") ? tweet.core?.user_results?.result : undefined)
    const manga = toManga(user)
    if (manga && !mangas.has(manga.url)) mangas.set(manga.url, manga)
  }
  // The same accounts come round again: stop once a page has no new ones.
  const known = listing.seen.size
  for (const url of mangas.keys()) listing.seen.add(url)
  listing.cursor = cursorOf(timeline)
  return { list: { mangas: [...mangas.values()], hasNextPage: listing.seen.size > known && listing.cursor !== undefined }, items: items.length }
}

/** Posts already read, so a refresh only asks for newer ones. */
// shortcut: kept in memory, so the first refresh after a launch reads an account's whole media tab; needs a host API that passes the stored chapters to do better.
const readChapters = new Map<string, Chapter[]>()

const newestFirst = (a: Chapter, b: Chapter) => b.url.length - a.url.length || (a.url < b.url ? 1 : a.url > b.url ? -1 : 0)

const source: Source = {
  info: {
    id: "9059534917929344604",
    name: "X/Twitter",
    lang: "all",
    version: "1.0.0",
    baseUrl,
    supportsLatest: false,
    nsfw: true,
    icon: "https://cdn.jsdelivr.net/gh/keiyoushi/extensions-source@main/src/all/twitter/res/mipmap-xhdpi/ic_launcher.png",
    rateLimits: [{ host: "api.x.com", permits: 2, periodMs: 1000 }],
  },

  /** The "For you" timeline, which repeats itself after a while. */
  async getPopularManga(page) {
    const { list } = await nextPage("home", "", page, async (cursor) =>
      (await query<{ home: { home_timeline_urt: Timeline } }>("u6gNT28_o4QnTUuNDtg0ow/HomeTimeline", { ...timelineFlags, count: 20, cursor })).home.home_timeline_urt)
    return list
  },

  async searchManga(page, text) {
    const rawQuery = text.trim()
    if (!rawQuery) return this.getPopularManga(page)
    const { list, items } = await nextPage("search", rawQuery, page, async (cursor) => {
      countSearch()
      const { search_by_raw_query: search } = await query<{ search_by_raw_query: { search_timeline: { timeline?: Timeline } } }>(
        "WZB0Wu6rk1me5i7dClnTDw/SearchByRawQuery",
        { ...timelineFlags, rawQuery, product: "People", count: 50, cursor, querySource: "typed_query", withMediaGridTweet: false },
      )
      if (!search.search_timeline.timeline) throw new Error("X refused the search. Try again later.")
      return search.search_timeline.timeline
    })
    return { ...list, hasNextPage: list.hasNextPage && items >= minSearchPage }
  },

  async getMangaDetails(manga) {
    const { user } = await query<{ user?: { result?: User } }>("8r5oa_2vD0WkhIAOkY4TTA/UserByRestId", { userId: manga.url })
    const details = toManga(user?.result)
    if (!details) throw new Error("This account doesn't exist or is suspended.")
    return details
  },

  async getChapterList(manga) {
    const known = readChapters.get(manga.url) ?? []
    const chapters = new Map(known.map((chapter) => [chapter.url, chapter]))
    let cursor: string | undefined
    for (;;) {
      const { user } = await query<{ user?: { result?: { timeline?: { timeline?: Timeline } } } }>(
        "jCRhbOzdgOHp6u9H4g2tEg/UserMedia",
        { userId: manga.url, count: 100, includePromotedContent: false, cursor },
      )
      const timeline = user?.result?.timeline?.timeline
      // Never a partial list: the app would drop the posts it's missing.
      if (!timeline) throw new Error("X didn't return this account's posts. It may be private, suspended or gone.")
      const tweets = itemsOf(timeline).map((item) => tweetOf(item.tweet_results)).filter((tweet) => tweet != null)
      const reachedKnown = tweets.some((tweet) => known.some((chapter) => chapter.url === tweet.rest_id))
      for (const tweet of tweets) {
        const chapter = toChapter(tweet)
        if (chapter) chapters.set(chapter.url, chapter)
      }
      const next = cursorOf(timeline)
      if (tweets.length === 0 || reachedKnown || !next || next === cursor) break
      cursor = next
    }
    const list = [...chapters.values()].sort(newestFirst)
    readChapters.set(manga.url, list)
    return list
  },

  async getPageList(chapter) {
    const { tweetResult } = await query<{ tweetResult?: TweetResults }>(
      "qxWQxcMLiTPcavz9Qy5hwQ/TweetResultByRestId",
      { tweetId: chapter.url, includePromotedContent: false, withCommunity: false, withVoice: false },
    )
    return photosOf(tweetOf(tweetResult)).map((photo) => ({ url: `${photo.media_url_https}?name=orig` }))
  },

  getMangaUrl(manga) {
    return `${baseUrl}/i/user/${manga.url}`
  },
}

export default source

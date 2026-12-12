// Ported from Keiyoushi's "kemono" multisrc theme (Apache License 2.0):
// https://github.com/keiyoushi/extensions-source/tree/main/lib-multisrc/kemono
// Not here: related creators, opening creators and posts by URL, loading only new posts on
// updates, images inside ZIP attachments, Fanbox fancards and the self-tuning rate limit. The
// Kotlin theme falls back to the thumbnail image by image; here one unreachable file server
// switches the session to thumbnails.

import { queryString, type Chapter, type Filter, type Manga, type MangasPage, type Source, type SourceInfo } from "../sdk"

interface CreatorDto { id: string; name: string; service: string; public_id?: string | null; indexed?: string | number; updated?: string | number; favorited?: number }
interface FavoriteDto { id: string; service: string; faved_seq: number }
interface FileDto { path?: string; server?: string | null; temp_url?: string | null }
interface PostDto {
  id: string
  service: string
  user: string
  title?: string | null
  content?: string | null
  substring?: string | null
  /** A JSON array from a single post, a Postgres array string ("{a,b}") in listings. */
  tags?: string[] | string | null
  added?: string | null
  published?: string | null
  edited?: string | null
  file?: FileDto | null
  attachments?: FileDto[]
  has_full?: boolean | null
  faved_seq?: number
}

const creatorsPerPage = 50
const postsPerPage = 50
const prompt = "You can change how many posts to load in the extension's settings."
// The API only answers requests that say they accept CSS.
const apiHeaders = { Accept: "text/css" }

const serviceName = (service: string) =>
  ({ fanbox: "Pixiv Fanbox", subscribestar: "SubscribeStar", dlsite: "DLsite", onlyfans: "OnlyFans" } as Record<string, string>)[service]
    ?? service.charAt(0).toUpperCase() + service.slice(1)

const escapeMarkdown = (text: string) => text.replace(/[\\*_[\]<`]/g, "\\$&")
const htmlText = (html: string) => Honya.parseHTML(`<body>${html}</body>`).text()

/** The API's dates have no zone: Japan time for Fanbox and Fantia, UTC otherwise. */
function parseKemonoDate(text: string | number | null | undefined, japan = false): number | undefined {
  if (typeof text === "number") return text * 1000
  if (!text) return undefined
  const date = Date.parse(/(?:Z|[+-]\d\d:?\d\d)$/.test(text) ? text : `${text}${japan ? "+09:00" : "Z"}`)
  return Number.isNaN(date) ? undefined : date
}

const postPath = (post: PostDto) => `/${post.service}/user/${post.user}/post/${post.id}`

/** A post's image files: its file and attachments, once each. */
function images(post: PostDto): FileDto[] {
  const seen = new Set<string>()
  return [post.file, ...(post.attachments ?? [])].filter((f): f is FileDto =>
    !!f?.path && /\.(png|jpe?g|gif|webp)$/i.test(f.path) && !seen.has(f.path) && !!seen.add(f.path))
}

/** Images in a post's text: site paths, which the main host redirects to its file server. */
function textImagePaths(post: PostDto): string[] {
  if (!post.content) return []
  return Honya.parseHTML(post.content).select("img[src^=/]").map((img) => img.attr("src"))
}

/** Listings carry only the first 50 characters of the text; Patreon wraps its images in data-image-container. */
function hasContent(post: PostDto): boolean {
  if (images(post).length) return true
  return post.content != null ? textImagePaths(post).length > 0 : /<img|data-image-container/.test(post.substring ?? "")
}

/** The date the "Preferred Post Date" setting picks: published by default. */
function postDate(post: PostDto): number | undefined {
  const pref = Honya.prefs.get("POST_DATE_PREF")
  const text = pref === "added" ? post.added ?? post.published ?? post.edited
    : pref === "edited" ? post.edited ?? post.published ?? post.added
      : post.published ?? post.added ?? post.edited
  return parseKemonoDate(text, post.service === "fanbox" || post.service === "fantia")
}

const pad = (n: number) => String(n).padStart(2, "0")
function displayTitle(post: PostDto, date: number | undefined): string {
  const title = post.title?.trim()
  if (title) return title
  if (date == null) return "Post from unknown date"
  const d = new Date(date)
  return `Post from ${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} at ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

function toChapter(post: PostDto): Chapter {
  const date = postDate(post)
  return { url: postPath(post), name: displayTitle(post, date), dateUpload: date }
}

/** Tags from either form `PostDto.tags` comes in. */
function parseTags(tags: PostDto["tags"]): string[] {
  if (Array.isArray(tags)) return tags.map((tag) => tag.trim()).filter(Boolean)
  const inner = typeof tags === "string" ? tags.trim().replace(/^\{|\}$/g, "") : ""
  if (!inner) return []
  return [...inner.matchAll(/(?:^|,)\s*(?:"((?:[^"\\]|\\.)*)"\s*|([^,]*))/g)]
    .map((m) => (m[1]?.replace(/\\(.)/g, "$1") ?? m[2] ?? "").trim()).filter(Boolean)
}

export function kemono(info: SourceInfo, types: string[]): Source {
  const baseUrl = info.baseUrl
  const api = `${baseUrl}/api/v1`
  const imgUrl = baseUrl.replace("//", "//img.")

  let fileServersUnreachable = false

  // The creator list is large; keep it half an hour, as the Kotlin theme's cache does.
  let creators: { list: CreatorDto[]; at: number } | undefined
  async function allCreators(): Promise<CreatorDto[]> {
    if (!creators || Date.now() - creators.at > 30 * 60_000) {
      const response = await getWithRetry(`${api}/creators`)
      creators = { list: (JSON.parse(response) as CreatorDto[]).filter((c) => c.service.toLowerCase() !== "discord"), at: Date.now() }
    }
    return creators.list
  }

  async function getWithRetry(url: string): Promise<string> {
    let status = 0
    for (let attempt = 0; attempt < 5; attempt++) {
      const response = await Honya.request({ url, headers: apiHeaders })
      if (response.status >= 200 && response.status < 300) return response.body
      status = response.status
      if (status === 429) await Honya.sleep(10_000)
    }
    throw new Error(`HTTP error ${status}`)
  }

  /** The answer, or undefined for an error status: a missing profile, or a list the site doesn't have. */
  async function optional<T>(path: string): Promise<T | undefined> {
    const response = await Honya.request({ url: `${api}${path}`, headers: apiHeaders })
    return response.status >= 200 && response.status < 300 ? JSON.parse(response.body) as T : undefined
  }

  async function favorites<T>(type: "artist" | "post"): Promise<T[]> {
    const response = await Honya.request({ url: `${api}/account/favorites?type=${type}`, headers: apiHeaders })
    if (response.status < 200 || response.status > 299) {
      throw new Error(`Failed to fetch favorites: ${response.status === 401 ? "You are not logged in (log in through the web view)" : `HTTP error ${response.status}`}`)
    }
    return JSON.parse(response.body) as T[]
  }

  // Kemono and Coomer wrap a post and list the file servers beside it.
  async function fetchPost(path: string): Promise<PostDto> {
    const answer = JSON.parse(await getWithRetry(`${api}${path}`)) as PostDto | { post: PostDto; previews?: FileDto[]; attachments?: FileDto[] }
    if (!("post" in answer)) return answer
    const servers = new Map([...(answer.previews ?? []), ...(answer.attachments ?? [])].flatMap((f): [string, string][] => f.path && f.server ? [[f.path, f.server]] : []))
    for (const file of [answer.post.file, ...(answer.post.attachments ?? [])]) if (file?.path && !file.server) file.server = servers.get(file.path)
    return answer.post
  }

  const toManga = (c: CreatorDto): Manga => ({
    url: `/${c.service}/user/${c.id}`, title: c.name, author: serviceName(c.service), thumbnailUrl: `${imgUrl}/icons/${c.service}/${c.id}`, description: prompt,
  })

  function postManga(post: PostDto, creator?: string): Manga {
    const first = images(post)[0]
    const content = post.content ?? post.substring
    return {
      url: postPath(post),
      title: displayTitle(post, postDate(post)),
      author: creator ?? serviceName(post.service),
      // shortcut: plain text where Kotlin keeps the post's formatting as Markdown; port toMarkdown if it matters.
      description: content ? htmlText(content) || undefined : undefined,
      genres: [...new Set(parseTags(post.tags))],
      thumbnailUrl: first ? `${imgUrl}/thumbnail/data${first.path}` : `${imgUrl}/icons/${post.service}/${post.user}`,
    }
  }

  async function search(page: number, title = "", filters: Filter[] = [], sortBy: [string, string] = ["", ""]): Promise<MangasPage> {
    let sort = sortBy
    let postsMode = false
    const included: string[] = []
    const excluded: string[] = []
    let favoritesOnly: boolean | undefined
    for (const filter of filters) {
      if (filter.type === "sort") sort = [filter.options[filter.selected ?? 0].value, filter.ascending ? "asc" : "desc"]
      if (filter.type === "select" && filter.id === "mode") postsMode = filter.options[filter.selected]?.value === "posts"
      if (filter.type === "tristates" && filter.id === "types") { included.push(...filter.included); excluded.push(...filter.excluded) }
      if (filter.type === "tristates" && filter.id === "favorites") favoritesOnly = filter.included.length ? true : filter.excluded.length ? false : undefined
    }
    const listedType = (service: string) => {
      const type = serviceName(service).toLowerCase()
      return (included.length === 0 || included.includes(type)) && !excluded.includes(type)
    }
    const query = title.trim()
    return postsMode ? searchPosts(page, query, listedType, favoritesOnly) : searchCreators(page, query, sort, listedType, favoritesOnly)
  }

  async function searchCreators(page: number, query: string, sort: [string, string], listedType: (service: string) => boolean, favoritesOnly: boolean | undefined): Promise<MangasPage> {
    const favorited = favoritesOnly == null ? [] : await favorites<FavoriteDto>("artist")
    const favedSeq = new Map(favorited.map((f) => [`${f.service}/${f.id}`, f.faved_seq]))
    const lower = query.toLowerCase()
    const matches = (await allCreators()).filter((c) => listedType(c.service)
      && (!query || c.name.toLowerCase().includes(lower) || c.public_id?.toLowerCase().includes(lower) || c.id === query)
      && (favoritesOnly == null || favedSeq.has(`${c.service}/${c.id}`) === favoritesOnly))

    const direction = sort[1] === "desc" ? -1 : 1
    const key: (c: CreatorDto) => number | string = (() => {
      switch (sort[0]) {
        case "pop": return (c: CreatorDto) => c.favorited ?? -1
        case "tit": return (c: CreatorDto) => c.name.toLowerCase()
        case "serv": return (c: CreatorDto) => c.service
        case "new": return (c: CreatorDto) => parseKemonoDate(c.indexed) ?? 0
        case "fav":
          if (favoritesOnly !== true) throw new Error("Please check the 'Favorites Only' filter")
          return (c: CreatorDto) => favedSeq.get(`${c.service}/${c.id}`) ?? 0
        default: return (c: CreatorDto) => parseKemonoDate(c.updated) ?? 0
      }
    })()
    const sorted = [...matches].sort((a, b) => { const x = key(a), y = key(b); return (x < y ? -1 : x > y ? 1 : 0) * direction })
    const from = (page - 1) * creatorsPerPage
    const to = Math.min(sorted.length, from + creatorsPerPage)
    return { mangas: sorted.slice(from, to).map(toManga), hasNextPage: to < sorted.length }
  }

  async function searchPosts(page: number, query: string, listedType: (service: string) => boolean, favoritesOnly: boolean | undefined): Promise<MangasPage> {
    const listed = (post: PostDto) => listedType(post.service) && hasContent(post)
    if (favoritesOnly === true) {
      const lower = query.toLowerCase()
      const matches = (await favorites<PostDto>("post"))
        .filter((p) => listed(p) && (!query || [p.title, p.content ?? p.substring].some((text) => text?.toLowerCase().includes(lower))))
        .sort((a, b) => (b.faved_seq ?? 0) - (a.faved_seq ?? 0))
      const from = (page - 1) * postsPerPage
      return { mangas: matches.slice(from, from + postsPerPage).map((p) => postManga(p)), hasNextPage: from + postsPerPage < matches.length }
    }
    const params: [string, string | number][] = [["o", (page - 1) * postsPerPage], ...(query ? [["q", query] as [string, string]] : [])]
    const [answer, favorited] = await Promise.all([
      getWithRetry(`${api}/posts?${queryString(params)}`),
      favoritesOnly === false ? favorites<PostDto>("post").then((list) => new Set(list.map(postPath))) : new Set<string>(),
    ])
    const parsed = JSON.parse(answer) as PostDto[] | { posts?: PostDto[] }
    const posts = Array.isArray(parsed) ? parsed : parsed.posts ?? []
    return { mangas: posts.filter((p) => listed(p) && !favorited.has(postPath(p))).map((p) => postManga(p)), hasNextPage: posts.length === postsPerPage }
  }

  return {
    info: { ...info, supportsLatest: true, rateLimits: info.rateLimits ?? [{ host: baseUrl.replace(/^https?:\/\//, ""), permits: 1, periodMs: 1000 }] },

    getPopularManga(page) {
      return search(page, "", [], ["pop", "desc"])
    },

    getLatestUpdates(page) {
      return search(page, "", [], ["lat", "desc"])
    },

    searchManga(page, query, filters) {
      return search(page, query, filters.length ? filters : this.getFilterList!())
    },

    async getMangaDetails(manga) {
      const [service, , user, , postId] = manga.url.split("/").filter(Boolean)
      const profile = `/${service}/user/${user}`
      if (postId) {
        const [post, creator] = await Promise.all([fetchPost(manga.url), optional<CreatorDto>(`${profile}/profile`)])
        return postManga(post, creator?.name ?? manga.author)
      }
      const [creator, tags, announcements, links] = await Promise.all([
        optional<CreatorDto>(`${profile}/profile`),
        optional<{ tag: string; post_count?: number }[]>(`${profile}/tags`),
        optional<{ content: string; added?: string }[]>(`${profile}/announcements`),
        optional<CreatorDto[]>(`${profile}/links`),
      ])
      // The avatar lives on the image server.
      const thumbnailUrl = `${imgUrl}/icons/${service}/${user}`
      if (!creator) return { thumbnailUrl }
      const handle = creator.public_id && creator.public_id.toLowerCase() !== creator.name.toLowerCase() ? creator.public_id : undefined
      const linked = (links ?? []).filter((l) => l.service !== "discord")
        .map((l) => `- [${escapeMarkdown(`${l.name} (${serviceName(l.service)})`)}](${baseUrl}/${l.service}/user/${encodeURIComponent(l.id)})`)
      const latest = (announcements ?? []).reduce<{ content: string; added?: string } | undefined>(
        (newest, a) => !newest || (parseKemonoDate(a.added) ?? 0) > (parseKemonoDate(newest.added) ?? 0) ? a : newest, undefined)
      // As Kotlin's MarkdownDescription lays it out.
      const description = [
        [`**Service:** ${serviceName(creator.service)}`, handle && `**Handle:** ${escapeMarkdown(handle)}`].filter(Boolean).join(" · "),
        linked.length ? `**Linked Accounts:**\n${linked.join("\n")}` : "",
        latest ? `---\n\n${htmlText(latest.content)}` : "",
        `---\n\n${prompt}`,
      ].filter(Boolean).join("\n\n")
      const genres = [...new Set([...(tags ?? [])].sort((a, b) => (b.post_count ?? 0) - (a.post_count ?? 0)).map((t) => t.tag.trim()).filter(Boolean))]
      return { title: creator.name, author: serviceName(creator.service), description, genres, thumbnailUrl }
    },

    async getChapterList(manga) {
      if (manga.url.includes("/post/")) {
        const post = await fetchPost(manga.url)
        return hasContent(post) ? [{ ...toChapter(post), name: "Post", chapterNumber: 1 }] : []
      }
      const maxPosts = Math.min(Number(Honya.prefs.get("POST_PAGES") ?? "1") || 1, 75) * postsPerPage
      const chapters: Chapter[] = []
      for (let offset = 0; offset < maxPosts; offset += postsPerPage) {
        const posts = JSON.parse(await getWithRetry(`${api}${manga.url}/posts?o=${offset}`)) as PostDto[]
        for (const post of posts) if (hasContent(post)) chapters.push(toChapter(post))
        if (posts.length !== postsPerPage) break
      }
      // Unique numbers, so posts aren't merged as duplicate chapters.
      return chapters.map((chapter, index) => ({ ...chapter, chapterNumber: chapters.length - index }))
    },

    async getPageList(chapter) {
      const post = await fetchPost(chapter.url)
      const lowRes = Honya.prefs.get("USE_LOW_RES_IMG") === true
      const fallback = Honya.prefs.get("FALLBACK_LOW_RES_IMG") !== false
      const thumbnail = (file: FileDto) => `${imgUrl}/thumbnail/data${file.path}`
      const full = (file: FileDto) => file.server && (post.has_full !== false || !fallback) ? `${file.server}/data${file.path}` : file.temp_url || undefined
      const files = images(post)
      // The file servers are often unreachable where the thumbnail server works. Try one; if it
      // can't be reached, use thumbnails for the rest of the session.
      const probeUrl = files.map(full).find(Boolean)
      if (!lowRes && fallback && !fileServersUnreachable && probeUrl) {
        const probe = await Honya.request({ url: probeUrl, method: "HEAD", timeoutMs: 8000 }).catch(() => undefined)
        if (!probe || probe.status >= 400) fileServersUnreachable = true
      }
      // Post text comes before files on the site; its images may have no thumbnail.
      return [
        ...textImagePaths(post).map((path) => ({ url: `${baseUrl}/data${path}` })),
        ...files.map((file) => ({ url: (!lowRes && !fileServersUnreachable && full(file)) || thumbnail(file) })),
      ]
    },

    getFilterList(): Filter[] {
      const sorts: [string, string][] = [["Popularity", "pop"], ["Date Indexed", "new"], ["Date Updated", "lat"], ["Alphabetical Order", "tit"], ["Service", "serv"], ["Date Favorited", "fav"]]
      return [
        { type: "select", id: "mode", name: "Search Mode", options: [{ label: "Creators", value: "creators" }, { label: "Posts", value: "posts" }], selected: 0 },
        { type: "sort", id: "sort", name: "Sort by", options: sorts.map(([label, value]) => ({ label, value })), selected: 0, ascending: false, listings: { popular: "pop", latest: "lat" } },
        { type: "tristates", id: "types", name: "Types", options: types.map((t) => ({ label: t, value: t.toLowerCase() })), included: [], excluded: [] },
        { type: "tristates", id: "favorites", name: "Favorites", options: [{ label: "Favorites Only", value: "fav" }], included: [], excluded: [] },
      ]
    },
  }
}

// Ported from the Keiyoushi "Boli Blog" extension (versionCode 0):
// https://github.com/keiyoushi/extensions-source/tree/de7742e161c23445efffa8891caeefe93f9a9784/src/pl/boliblog
// Licensed under the Apache License, Version 2.0.
// A webcomic blog: one manga, whose chapters are the posts with images. The posts come from
// WordPress's API, 100 at a time; upstream reads the blog's own pages, 10 at a time.

import { fetchHTML, parseDate, send, unescapeEntities, type HTMLNode, type Manga, type Source } from "../../../sdk"

const baseUrl = "https://boli-blog.pl"

interface PostDto { link: string; date_gmt: string; title: { rendered: string }; content: { rendered: string } }

const blog: Manga = {
  url: "",
  title: "Boli Blog - Blog o cycuszkach",
  thumbnailUrl: "https://2.bp.blogspot.com/-3CAtxKVS5SQ/U-luSVUbLkI/AAAAAAAAA0s/QQUn74smth0/s1600/apples.png",
  author: "AU",
  status: "ongoing",
  description: "Blog o cycuszkach",
}

function linkAround(node: HTMLNode): string | undefined {
  for (let parent = node.parent(); parent; parent = parent.parent()) if (parent.tagName === "a") return parent.absUrl("href")
  return undefined
}

const source: Source = {
  info: {
    id: "598707873076825459",
    name: "Boli Blog",
    lang: "pl",
    version: "1.0.0",
    baseUrl,
    supportsLatest: false,
    nsfw: true,
    icon: "https://cdn.jsdelivr.net/gh/keiyoushi/extensions-source@main/src/pl/boliblog/res/mipmap-xhdpi/ic_launcher.png",
  },

  async getPopularManga() {
    return { mangas: [blog], hasNextPage: false }
  },

  async searchManga(_page, query) {
    const found = blog.title.toLowerCase().includes(query.trim().toLowerCase())
    return { mangas: found ? [blog] : [], hasNextPage: false }
  },

  async getMangaDetails() {
    return blog
  },

  async getChapterList() {
    const posts: PostDto[] = []
    for (let page = 1, pages = 1; page <= pages; page++) {
      const response = await send(`${baseUrl}/wp-json/wp/v2/posts?per_page=100&page=${page}&_fields=link,date_gmt,title,content`)
      posts.push(...JSON.parse(response.body) as PostDto[])
      pages = Number(response.headers["x-wp-totalpages"])
      // Never a partial list: the app would drop the posts it's missing.
      if (!pages) throw new Error("The blog didn't say how many posts it has.")
    }
    const comics = posts.filter((post) => post.content.rendered.includes("<img"))
    return comics.map((post, index) => {
      const url = post.link.replace(/^https?:\/\/[^/]+/, "")
      return {
        url,
        // A few posts have no title: "/2009/03/02/post-30/" gives "post-30".
        name: unescapeEntities(post.title.rendered).trim() || url.split("/").filter(Boolean).pop()!,
        chapterNumber: comics.length - index,
        dateUpload: parseDate(`${post.date_gmt}Z`),
      }
    })
  },

  async getPageList(chapter) {
    const document = await fetchHTML(`${baseUrl}${chapter.url}`)
    return document.select("div.entry-content img").flatMap((img) => {
      // Some panels link to a hidden one.
      const link = linkAround(img)
      const urls = [img.absUrl("src"), link && /\.(?:jpe?g|png|gif|bmp|webp)/i.test(link) ? link : ""]
      // imageshack.us no longer has the images.
      return urls.filter((url) => url && !url.includes("imageshack.us")).map((url) => ({ url }))
    })
  },

  // `url` is empty, as upstream's is, and the app can't make an address of that.
  getMangaUrl() {
    return baseUrl
  },
}

export default source

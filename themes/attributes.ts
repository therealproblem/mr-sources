import type { HTMLNode } from "../sdk"

/** The first attribute on the element's tag whose name ends with `suffix` (HTMLNode can't list attributes). */
export function attributeEndingWith(element: HTMLNode, suffix: string): string | undefined {
  const tag = /^<[^>]*>/.exec(element.outerHtml())?.[0] ?? ""
  return [...tag.matchAll(/\s([^\s"'=<>\/]+)\s*=/g)].map((m) => m[1]).find((name) => name.toLowerCase().endsWith(suffix.toLowerCase()))
}

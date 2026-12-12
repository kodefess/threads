import { type NextRequest, NextResponse } from "next/server"

export type MediaItem = {
  type: "video" | "image"
  url: string
  thumbnail?: string
  width?: number
  height?: number
}

type Candidate = { url?: string; width?: number; height?: number }
type RawMedia = {
  code?: string
  media_type?: number
  video_versions?: Candidate[] | null
  image_versions2?: { candidates?: Candidate[] } | null
  carousel_media?: RawMedia[] | null
}

const THREADS_HOST = /^(www\.)?threads\.(net|com)$/i

const BROWSER_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
  "Accept-Language": "en-US,en;q=0.9",
  "Sec-Fetch-Dest": "document",
  "Sec-Fetch-Mode": "navigate",
  "Sec-Fetch-Site": "none",
  "Sec-Fetch-User": "?1",
  "Upgrade-Insecure-Requests": "1",
}

function toThreadsUrl(input: string): URL | null {
  let raw = input.trim()
  if (!/^https?:\/\//i.test(raw)) raw = `https://${raw}`
  try {
    const url = new URL(raw)
    return THREADS_HOST.test(url.hostname) ? url : null
  } catch {
    return null
  }
}

function postFromUrl(url: URL): { url: URL; code: string } | null {
  const match = url.pathname.match(/\/post\/([A-Za-z0-9_-]+)/)
  if (!match) return null
  const clean = new URL(url)
  clean.search = ""
  clean.hash = ""
  return { url: clean, code: match[1] }
}

/**
 * Share links (threads.com/share/XXXX) don't contain the post code. Threads answers
 * non-desktop user agents with a 302 to the canonical /@user/post/CODE URL, so follow that.
 */
async function resolvePost(input: string): Promise<{ url: URL; code: string } | null> {
  let url = toThreadsUrl(input)
  for (let hop = 0; url && hop < 3; hop++) {
    const post = postFromUrl(url)
    if (post) return post
    if (!/^\/(share|t)\//.test(url.pathname)) return null

    const res = await fetch(url, {
      redirect: "manual",
      headers: { "User-Agent": "facebookexternalhit/1.1" },
      cache: "no-store",
    })
    const location = res.headers.get("location")
    if (!location) return null
    const next = new URL(location, url)
    url = THREADS_HOST.test(next.hostname) ? next : null
  }
  return null
}

const decode = (s: string) =>
  s
    .replace(/\\u002F/gi, "/")
    .replace(/\\u0026/gi, "&")
    .replace(/\\\//g, "/")
    .replace(/&amp;/g, "&")

/** Pick the largest candidate (Threads usually lists the best one first, but don't rely on it). */
function best(candidates?: Candidate[] | null): Candidate | undefined {
  const valid = candidates?.filter((c) => c?.url)
  if (!valid?.length) return undefined
  return valid.reduce((a, b) => ((b.width ?? 0) * (b.height ?? 0) > (a.width ?? 0) * (a.height ?? 0) ? b : a))
}

function toItem(media: RawMedia): MediaItem | null {
  const image = best(media.image_versions2?.candidates)
  const video = media.video_versions?.find((v) => v?.url)
  if (video?.url) {
    return { type: "video", url: video.url, thumbnail: image?.url, width: image?.width, height: image?.height }
  }
  if (image?.url) {
    return { type: "image", url: image.url, width: image.width, height: image.height }
  }
  return null
}

function extractFromPost(post: RawMedia): MediaItem[] {
  if (post.carousel_media?.length) {
    return post.carousel_media.map(toItem).filter((m): m is MediaItem => m !== null)
  }
  const item = toItem(post)
  return item ? [item] : []
}

/** Walk parsed JSON looking for the post object whose `code` matches the URL. */
function findPost(obj: unknown, code: string, depth = 0): RawMedia | null {
  if (depth > 60 || !obj || typeof obj !== "object") return null
  if (Array.isArray(obj)) {
    for (const item of obj) {
      const found = findPost(item, code, depth + 1)
      if (found) return found
    }
    return null
  }
  const record = obj as Record<string, unknown>
  if (
    record.code === code &&
    ("image_versions2" in record || "video_versions" in record || "carousel_media" in record)
  ) {
    return record as RawMedia
  }
  for (const value of Object.values(record)) {
    const found = findPost(value, code, depth + 1)
    if (found) return found
  }
  return null
}

function extractMedia(html: string, code: string): MediaItem[] {
  const scriptRegex = /<script[^>]*type="application\/json"[^>]*>([\s\S]*?)<\/script>/gi
  for (const match of html.matchAll(scriptRegex)) {
    const content = match[1]
    if (!content.includes(code)) continue
    if (!content.includes("image_versions2") && !content.includes("video_versions")) continue
    try {
      const post = findPost(JSON.parse(content), code)
      if (post) {
        const items = extractFromPost(post)
        if (items.length) return items
      }
    } catch {
      // not valid JSON, keep looking
    }
  }

  // Fallback: raw video URL in the page
  const videoMatch = html.match(/"video_versions"\s*:\s*\[\s*\{[^}]*"url"\s*:\s*"([^"]+)"/i)
  if (videoMatch) return [{ type: "video", url: decode(videoMatch[1]) }]

  // Fallback: og:image for single-photo posts
  const og =
    html.match(/<meta[^>]*property="og:image"[^>]*content="([^"]+)"/i) ||
    html.match(/<meta[^>]*content="([^"]+)"[^>]*property="og:image"/i)
  if (og) return [{ type: "image", url: decode(og[1]) }]

  return []
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null)
    const input = body?.url

    if (!input || typeof input !== "string") {
      return NextResponse.json({ error: "Invalid URL provided" }, { status: 400 })
    }

    const parsed = await resolvePost(input)
    if (!parsed) {
      return NextResponse.json(
        { error: "Please provide a valid Threads post or share link" },
        { status: 400 },
      )
    }

    const response = await fetch(parsed.url, { headers: BROWSER_HEADERS, cache: "no-store" })
    if (!response.ok) {
      return NextResponse.json({ error: "Failed to fetch Threads post" }, { status: 502 })
    }

    const html = await response.text()
    const media = extractMedia(html, parsed.code)

    if (!media.length) {
      return NextResponse.json(
        { error: "No photo or video found in this post. It may be private, text-only, or removed." },
        { status: 404 },
      )
    }

    return NextResponse.json({ media })
  } catch (error) {
    console.error("[threads] download error:", error)
    return NextResponse.json({ error: "An error occurred while processing your request" }, { status: 500 })
  }
}

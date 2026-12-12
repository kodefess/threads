import { type NextRequest, NextResponse } from "next/server"

// Only proxy Meta CDN hosts — never arbitrary URLs.
const ALLOWED_HOST = /(^|\.)(cdninstagram\.com|fbcdn\.net)$/i

export async function GET(request: NextRequest) {
  const src = request.nextUrl.searchParams.get("url")
  const rawName = request.nextUrl.searchParams.get("name") ?? "threads-media"
  const name = rawName.replace(/[^A-Za-z0-9._-]/g, "_").slice(0, 100)

  let target: URL
  try {
    target = new URL(src ?? "")
  } catch {
    return NextResponse.json({ error: "Invalid media URL" }, { status: 400 })
  }

  if (target.protocol !== "https:" || !ALLOWED_HOST.test(target.hostname)) {
    return NextResponse.json({ error: "Media host not allowed" }, { status: 400 })
  }

  const upstream = await fetch(target, { cache: "no-store" })
  if (!upstream.ok || !upstream.body) {
    return NextResponse.json({ error: "Failed to fetch media" }, { status: 502 })
  }

  const contentType = upstream.headers.get("content-type") ?? "application/octet-stream"
  const headers = new Headers({
    "Content-Type": contentType,
    "Content-Disposition": `attachment; filename="${name}"`,
    "Cache-Control": "private, max-age=3600",
  })
  const length = upstream.headers.get("content-length")
  if (length) headers.set("Content-Length", length)

  return new Response(upstream.body, { headers })
}

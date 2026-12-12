"use client"

import type React from "react"

import { useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Download,
  LoaderCircle,
  LinkIcon,
  Play,
  CircleCheck,
  X,
  ClipboardPaste,
  ImageIcon,
  Video,
  Images,
  Pause,
  Volume2,
  VolumeX,
} from "lucide-react"
import { TextEffect } from "@/components/text-effect"
import { BorderTrail } from "@/components/border-trail"
import { InView } from "@/components/in-view"
import { ThreadsLogo } from "@/components/threads-logo"
import { motion, AnimatePresence, MotionConfig } from "motion/react"
import { cn } from "@/lib/utils"

type MediaItem = {
  type: "video" | "image"
  url: string
  thumbnail?: string
  width?: number
  height?: number
}

const THREADS_URL = /(^|\/\/|\.)threads\.(net|com)\/(.*\/post\/|share\/|t\/)[A-Za-z0-9_-]+/i

function fileName(item: MediaItem, index: number, total: number) {
  const ext = item.type === "video" ? "mp4" : "jpg"
  const suffix = total > 1 ? `-${index + 1}` : ""
  return `threads-${item.type}-${Date.now()}${suffix}.${ext}`
}

function proxyUrl(item: MediaItem, name: string) {
  return `/api/download/file?url=${encodeURIComponent(item.url)}&name=${encodeURIComponent(name)}`
}

function triggerDownload(href: string) {
  const a = document.createElement("a")
  a.href = href
  a.rel = "noopener"
  document.body.appendChild(a)
  a.click()
  a.remove()
}

export function VideoDownloader() {
  const [url, setUrl] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [media, setMedia] = useState<MediaItem[] | null>(null)
  const [downloaded, setDownloaded] = useState<Set<number>>(new Set())
  const [downloadingAll, setDownloadingAll] = useState(false)

  const isValidUrl = THREADS_URL.test(url.trim())

  const fetchMedia = async (target: string) => {
    setError("")
    setMedia(null)
    setDownloaded(new Set())

    if (!target.trim()) {
      setError("Please enter a Threads URL")
      return
    }
    if (!THREADS_URL.test(target.trim())) {
      setError("Please enter a valid Threads post URL")
      return
    }

    setLoading(true)
    try {
      const response = await fetch("/api/download", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: target }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || "Failed to fetch post")
      setMedia(data.media)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong")
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    fetchMedia(url)
  }

  const handlePaste = async () => {
    try {
      const text = (await navigator.clipboard.readText()).trim()
      if (!text) return
      setUrl(text)
      if (THREADS_URL.test(text)) fetchMedia(text)
    } catch {
      setError("Clipboard access was blocked — paste the link manually")
    }
  }

  const handleReset = () => {
    setUrl("")
    setMedia(null)
    setError("")
    setDownloaded(new Set())
  }

  const downloadOne = (index: number) => {
    if (!media) return
    const item = media[index]
    triggerDownload(proxyUrl(item, fileName(item, index, media.length)))
    setDownloaded((prev) => new Set(prev).add(index))
  }

  const downloadAll = async () => {
    if (!media) return
    setDownloadingAll(true)
    for (let i = 0; i < media.length; i++) {
      downloadOne(i)
      // small gap so browsers don't drop rapid consecutive downloads
      if (i < media.length - 1) await new Promise((r) => setTimeout(r, 600))
    }
    setDownloadingAll(false)
  }

  const steps = [
    "Open Threads and find the post",
    "Tap share and copy the link",
    "Paste the link above",
    "Download videos & photos",
  ]

  const counts = media
    ? {
        videos: media.filter((m) => m.type === "video").length,
        images: media.filter((m) => m.type === "image").length,
      }
    : null

  return (
    <MotionConfig reducedMotion="user">
    <div className="space-y-8">
      {/* Header */}
      <div className="text-center space-y-6">
        <div className="flex justify-center">
          <ThreadsLogo />
        </div>
        <div className="space-y-2">
          <TextEffect as="h1" per="char" preset="blur" className="text-4xl font-bold tracking-tight" speedReveal={1.5}>
            Threads Downloader
          </TextEffect>
          <TextEffect per="word" preset="fade" delay={0.3} className="text-muted-foreground text-sm">
            Save videos, photos and carousels from Threads
          </TextEffect>
        </div>
      </div>

      {/* Form */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4, duration: 0.5 }}
        className="relative rounded-2xl bg-card/80 backdrop-blur-sm border border-border p-5 shadow-sm"
      >
        {loading && (
          <BorderTrail
            className="bg-gradient-to-l from-foreground via-foreground/50 to-transparent"
            size={80}
            transition={{ duration: 3, ease: "linear", repeat: Number.POSITIVE_INFINITY }}
          />
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <LinkIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="url"
              inputMode="url"
              aria-label="Threads post URL"
              placeholder="Paste Threads URL here..."
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              disabled={loading}
              className="pl-10 pr-24 h-12 text-base bg-background/50 border-border rounded-xl"
            />
            {!url && (
              <button
                type="button"
                onClick={handlePaste}
                disabled={loading}
                className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
              >
                <ClipboardPaste className="h-3.5 w-3.5" />
                Paste
              </button>
            )}
          </div>

          <AnimatePresence>
            {error && (
              <motion.div
                role="alert"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="p-3 rounded-xl bg-destructive/10 text-destructive-foreground text-sm"
              >
                {error}
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex gap-2">
            <motion.div className="flex-1" whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }}>
              <Button type="submit" disabled={loading} className="w-full h-12 text-base font-medium rounded-xl">
                {loading ? (
                  <>
                    <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                    Fetching...
                  </>
                ) : (
                  <>
                    <Download className="mr-2 h-4 w-4" />
                    Get Media
                  </>
                )}
              </Button>
            </motion.div>

            <AnimatePresence>
              {(media || url.trim()) && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.15, ease: "easeOut" }}
                >
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleReset}
                    aria-label="Clear"
                    className="h-12 px-4 rounded-xl border-border bg-transparent"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </form>
      </motion.div>

      {/* Results */}
      <AnimatePresence>
        {media && counts && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
            className="relative rounded-2xl bg-card/80 backdrop-blur-sm border border-border overflow-hidden p-4 space-y-4 shadow-sm"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <CircleCheck className="h-4 w-4 shrink-0 text-green-500" />
                <span className="text-sm font-medium truncate">
                  {media.length > 1 ? `${media.length} items found` : "Media ready"}
                </span>
                <span className="text-xs text-muted-foreground hidden sm:inline">
                  {[
                    counts.videos && `${counts.videos} video${counts.videos > 1 ? "s" : ""}`,
                    counts.images && `${counts.images} photo${counts.images > 1 ? "s" : ""}`,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </div>
              {media.length > 1 && (
                <Button size="sm" onClick={downloadAll} disabled={downloadingAll} className="rounded-lg shrink-0">
                  {downloadingAll ? (
                    <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Images className="h-3.5 w-3.5" />
                  )}
                  Download all
                </Button>
              )}
            </div>

            <div className={cn("grid gap-3", media.length === 1 ? "grid-cols-1" : "grid-cols-2")}>
              {media.map((item, index) => (
                <MediaCard
                  key={item.url}
                  item={item}
                  single={media.length === 1}
                  done={downloaded.has(index)}
                  onDownload={() => downloadOne(index)}
                />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* How to use */}
      <InView
        variants={{
          hidden: { opacity: 0, y: 20 },
          visible: { opacity: 1, y: 0 },
        }}
        transition={{ duration: 0.5, delay: 0.2 }}
      >
        <ol className="grid grid-cols-2 gap-3">
          {steps.map((step, index) => (
            <motion.li
              key={step}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 + index * 0.1 }}
              className="flex items-center gap-2.5 p-3 rounded-xl bg-card/50 backdrop-blur-sm border border-border/50"
            >
              <span className="flex-shrink-0 w-5 h-5 rounded-full bg-foreground text-background text-xs font-medium flex items-center justify-center">
                {index + 1}
              </span>
              <span className="text-xs text-muted-foreground">{step}</span>
            </motion.li>
          ))}
        </ol>
      </InView>
    </div>
    </MotionConfig>
  )
}

function MediaCard({
  item,
  single,
  done,
  onDownload,
}: {
  item: MediaItem
  single: boolean
  done: boolean
  onDownload: () => void
}) {
  const ratio = item.width && item.height ? item.width / item.height : single ? 4 / 5 : 1

  return (
    <div className="group relative rounded-xl overflow-hidden bg-muted border border-border/50">
      <div className="relative w-full" style={{ aspectRatio: Math.min(Math.max(ratio, 0.6), 1.8) }}>
        {item.type === "video" ? (
          <VideoPreview src={item.url} poster={item.thumbnail} />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element -- remote CDN image with expiring signed URL
          <img
            src={item.url}
            alt="Threads post photo"
            referrerPolicy="no-referrer"
            loading="lazy"
            className="absolute inset-0 w-full h-full object-cover"
          />
        )}

        <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-md bg-black/60 px-1.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">
          {item.type === "video" ? <Video className="h-3 w-3" /> : <ImageIcon className="h-3 w-3" />}
          {item.type === "video" ? "Video" : "Photo"}
        </span>
      </div>

      <div className="p-2">
        <Button
          onClick={onDownload}
          size="sm"
          variant={done ? "secondary" : "default"}
          className="w-full rounded-lg"
        >
          {done ? <CircleCheck className="h-3.5 w-3.5" /> : <Download className="h-3.5 w-3.5" />}
          {done ? "Downloaded" : "Download"}
        </Button>
      </div>
    </div>
  )
}

function VideoPreview({ src, poster }: { src: string; poster?: string }) {
  const ref = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(true)
  const [failed, setFailed] = useState(false)

  const toggle = () => {
    const video = ref.current
    if (!video) return
    if (video.paused) video.play().catch(() => setFailed(true))
    else video.pause()
  }

  return (
    <>
      <video
        ref={ref}
        src={src}
        poster={poster}
        className="absolute inset-0 w-full h-full object-cover cursor-pointer"
        muted={muted}
        playsInline
        loop
        preload="metadata"
        onClick={toggle}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onError={() => setFailed(true)}
      />

      {!playing && (
        <button
          type="button"
          onClick={toggle}
          aria-label="Play preview"
          className="absolute inset-0 flex items-center justify-center bg-black/25 hover:bg-black/15 transition-colors"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-black/50 backdrop-blur-sm">
            <Play className="h-5 w-5 translate-x-px text-white fill-white" />
          </span>
          {failed && (
            <span className="absolute bottom-2 inset-x-2 text-center text-[10px] text-white/80">
              Preview unavailable — download still works
            </span>
          )}
        </button>
      )}

      {playing && (
        <div className="absolute bottom-2 right-2 flex gap-1.5">
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? "Unmute" : "Mute"}
            className="flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-sm"
          >
            {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={toggle}
            aria-label="Pause preview"
            className="flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-sm"
          >
            <Pause className="h-3.5 w-3.5 fill-white" />
          </button>
        </div>
      )}
    </>
  )
}

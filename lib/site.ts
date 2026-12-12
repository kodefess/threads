const vercelUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL;

export const SITE = {
  name: "Threads Downloader",
  description:
    "Download videos and photos from Threads — single posts and carousels — in full quality. Free, fast, no login.",
  url:
    process.env.NEXT_PUBLIC_SITE_URL ??
    (vercelUrl ? `https://${vercelUrl}` : "http://localhost:3000"),
};

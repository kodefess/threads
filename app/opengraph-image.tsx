import { ImageResponse } from "next/og";
import { SITE } from "@/lib/site";
import { THREADS_LOGO_PATH } from "@/lib/threads-logo-path";

export const alt = `${SITE.name} — Save Threads videos & photos`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#0a0a0a",
          backgroundImage:
            "linear-gradient(to right, #1f1f1f 1px, transparent 1px), linear-gradient(to bottom, #1f1f1f 1px, transparent 1px)",
          backgroundSize: "60px 60px",
          color: "#fafafa",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            backgroundImage: "radial-gradient(ellipse at center, transparent 30%, #0a0a0a 75%)",
          }}
        />
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: 160,
            height: 160,
            borderRadius: 40,
            background: "linear-gradient(180deg, #2a2a2a 0%, #050505 100%)",
            border: "2px solid rgba(255,255,255,0.1)",
            boxShadow: "0 0 80px rgba(255,255,255,0.12)",
          }}
        >
          <svg width="96" height="96" viewBox="0 0 24 25">
            <path d={THREADS_LOGO_PATH} fill="#fafafa" />
          </svg>
        </div>
        <div style={{ display: "flex", marginTop: 48, fontSize: 80, fontWeight: 700, letterSpacing: -3 }}>
          Threads Downloader
        </div>
        <div style={{ display: "flex", marginTop: 16, fontSize: 32, color: "#a1a1a1" }}>
          Save videos, photos &amp; carousels in full quality
        </div>
        <div style={{ display: "flex", gap: 16, marginTop: 40 }}>
          {["Videos", "Photos", "Carousels", "No login"].map((label) => (
            <div
              key={label}
              style={{
                display: "flex",
                padding: "10px 24px",
                borderRadius: 999,
                border: "1px solid #333",
                backgroundColor: "#141414",
                fontSize: 24,
                color: "#d4d4d4",
              }}
            >
              {label}
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}

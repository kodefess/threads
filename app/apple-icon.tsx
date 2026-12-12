import { ImageResponse } from "next/og";
import { THREADS_LOGO_PATH } from "@/lib/threads-logo-path";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(180deg, #2a2a2a 0%, #050505 100%)",
        }}
      >
        <svg width="112" height="112" viewBox="0 0 24 25">
          <path d={THREADS_LOGO_PATH} fill="#fafafa" />
        </svg>
      </div>
    ),
    size,
  );
}

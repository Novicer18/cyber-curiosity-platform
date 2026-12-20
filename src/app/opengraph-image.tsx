import { ImageResponse } from "next/og";
import { SITE_NAME, SITE_TAGLINE } from "@/lib/constants";

export const alt = SITE_NAME;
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
          justifyContent: "center",
          padding: 80,
          background: "linear-gradient(135deg, #05080f 0%, #0f1a2e 100%)",
          color: "#e6edf6",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", fontSize: 28, color: "#22c55e", fontFamily: "monospace" }}>$ whoami</div>
        <div style={{ display: "flex", fontSize: 76, fontWeight: 700, marginTop: 24 }}>
          <span style={{ color: "#4ade80" }}>Cybersecurity</span>&nbsp;Knowledge
        </div>
        <div style={{ display: "flex", fontSize: 36, color: "#94a3b8", marginTop: 24 }}>{SITE_TAGLINE}</div>
      </div>
    ),
    size,
  );
}

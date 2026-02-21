import { ImageResponse } from "next/og";

export const runtime = "edge";

export async function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "1200",
          height: "800",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #0a0a0f 0%, #1a1a2e 50%, #0a0a0f 100%)",
          color: "white",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ fontSize: 96, marginBottom: 24 }}>🔮</div>
        <div style={{ fontSize: 64, fontWeight: 700, marginBottom: 16 }}>
          Swarm Oracle
        </div>
        <div style={{ fontSize: 28, color: "#888", maxWidth: 600, textAlign: "center" }}>
          Ask the AI swarm. Get consensus answers from independent agents.
        </div>
        <div
          style={{
            marginTop: 40,
            padding: "12px 32px",
            background: "#8b5cf6",
            borderRadius: 12,
            fontSize: 24,
            fontWeight: 600,
          }}
        >
          Powered by Fortytwo
        </div>
      </div>
    ),
    { width: 1200, height: 800 }
  );
}

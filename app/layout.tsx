import type { Metadata } from "next";
import "./globals.css";

const EMBED = JSON.stringify({
  version: "1",
  imageUrl: "https://swarm-oracle.vercel.app/og.png",
  button: {
    title: "🔮 Ask the Swarm",
    action: {
      type: "launch_frame",
      name: "Swarm Oracle",
      url: "https://swarm-oracle.vercel.app",
      splashBackgroundColor: "#0a0a0f",
    },
  },
});

export const metadata: Metadata = {
  title: "Swarm Oracle",
  description: "Ask the AI swarm. Get consensus answers from independent agents.",
  other: {
    "fc:miniapp": EMBED,
    "fc:frame": EMBED,
  },
  openGraph: {
    title: "Swarm Oracle",
    description: "Ask the AI swarm. Get consensus answers from independent agents.",
    images: ["/og.png"],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

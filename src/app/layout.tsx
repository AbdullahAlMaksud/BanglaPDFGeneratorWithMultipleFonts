import type { Metadata, Viewport } from "next";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/lora";
import "./globals.css";

export const metadata: Metadata = {
  title: "Prishtha — Offline writing",
  description: "A quiet place to write in Markdown, plain text and rich text.",
  icons: { icon: "/logo.svg", apple: "/icon-192.png" },
  manifest: "/manifest.webmanifest",
};
export const viewport: Viewport = { themeColor: "#f9f9f4", interactiveWidget: "resizes-content" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Avoid a white flash while the offline library loads. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(JSON.parse(localStorage.getItem("prishtha:settings"))?.theme==="amoled-dark")document.documentElement.setAttribute("data-amoled","")}catch{}`,
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}

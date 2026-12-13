import { readFileSync, writeFileSync, readdirSync } from "node:fs";

const version = readFileSync(".next/BUILD_ID", "utf8").trim();
const assets = readdirSync(".next/static", { recursive: true })
  .filter((file) => /\.(js|css|woff2?)$/.test(file))
  .map((file) => "/_next/static/" + file.replaceAll("\\", "/"));
assets.push(
  "/",
  "/manifest.webmanifest",
  "/logo.svg",
  "/icon-192.png",
  "/icon-512.png",
  "/audio/keypress-sound.mp3",
  ...readdirSync("public/fonts")
    .filter((name) => name.endsWith(".ttf"))
    .map((name) => "/fonts/" + name)
);
const worker = readFileSync("scripts/worker.js", "utf8");
writeFileSync(
  "public/sw.js",
  "const VERSION=" + JSON.stringify(version) + ", SHELL=" + JSON.stringify(assets) + ";\n" + worker
);

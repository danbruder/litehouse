#!/usr/bin/env node
// Renders the admin UI's icons from src/ui/icons/*.svg with the Chromium that
// Playwright drives, then flattens them to opaque PNGs (iOS draws a black
// background behind transparent apple-touch-icon pixels).
//   node scripts/render-icons.js        (needs `playwright` and python3 + Pillow)
// The PNGs are committed; cargo embeds them with include_bytes!.
const { chromium } = require("playwright");
const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const dir = path.join(__dirname, "..", "src", "ui", "icons");
const jobs = [
  ["icon.svg", "apple-touch-icon.png", 180],
  ["icon.svg", "icon-192.png", 192],
  ["icon.svg", "icon-512.png", 512],
  ["favicon.svg", "favicon-32.png", 32],
];

(async () => {
  const browser = await chromium.launch();
  for (const [src, out, size] of jobs) {
    const svg = fs.readFileSync(path.join(dir, src), "utf8")
      .replace("<svg ", `<svg width="${size}" height="${size}" `);
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    await page.setContent(`<body style="margin:0">${svg}</body>`);
    await page.screenshot({ path: path.join(dir, out), omitBackground: true });
    await page.close();
  }
  await browser.close();
  // Opaque, optimized PNGs for the full-bleed icons; the favicon keeps its
  // rounded corners transparent.
  execFileSync("python3", ["-I", "-c", `
import sys
from PIL import Image
d = sys.argv[1]
for name in ["apple-touch-icon.png", "icon-192.png", "icon-512.png"]:
    Image.open(f"{d}/{name}").convert("RGB").save(f"{d}/{name}", optimize=True)
Image.open(f"{d}/favicon-32.png").save(f"{d}/favicon-32.png", optimize=True)
`, dir]);
})();

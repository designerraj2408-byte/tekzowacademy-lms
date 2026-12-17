// Generates PWA / home-screen icons from the placeholder "T" brand mark.
// Re-run after replacing the SVGs below with the official Tekzow Academy logo:
//   node scripts/generate-pwa-icons.mjs
import sharp from "sharp";
import { mkdirSync } from "node:fs";

const NAVY = "#111E46";
const CYAN = "#1AC7FB";
mkdirSync("public/icons", { recursive: true });

// "any" icon: cyan rounded tile on transparent background.
const any = (size) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">
  <rect x="4" y="4" width="92" height="92" rx="22" fill="${CYAN}"/>
  <text x="50" y="69" font-family="Arial, Helvetica, sans-serif" font-size="58" font-weight="700" fill="${NAVY}" text-anchor="middle">T</text>
</svg>`;
// "maskable" icon: full-bleed navy, mark inside the 80% safe zone.
const maskable = (size) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">
  <rect width="100" height="100" fill="${NAVY}"/>
  <rect x="25" y="25" width="50" height="50" rx="12" fill="${CYAN}"/>
  <text x="50" y="62" font-family="Arial, Helvetica, sans-serif" font-size="32" font-weight="700" fill="${NAVY}" text-anchor="middle">T</text>
</svg>`;
// Apple touch icon: iOS adds its own rounding and ignores transparency.
const apple = (size) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">
  <rect width="100" height="100" fill="${CYAN}"/>
  <text x="50" y="69" font-family="Arial, Helvetica, sans-serif" font-size="58" font-weight="700" fill="${NAVY}" text-anchor="middle">T</text>
</svg>`;

const jobs = [
  ["icon-192.png", any(192), 192],
  ["icon-512.png", any(512), 512],
  ["icon-maskable-512.png", maskable(512), 512],
  ["apple-touch-icon.png", apple(180), 180],
];
for (const [name, svg, size] of jobs) {
  await sharp(Buffer.from(svg)).resize(size, size).png().toFile(`public/icons/${name}`);
  console.log(`public/icons/${name}`);
}

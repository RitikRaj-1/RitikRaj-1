import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";
import puppeteer from "puppeteer-core";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PREVIEW = join(ROOT, "preview");
const OUT = join(ROOT, "assets", "readme");
const CHROME =
  process.env.CHROME_PATH ||
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";

const CARDS = [
  { file: "hero.html", out: "hero.png", width: 1200, height: 312 },
  { file: "about.html", out: "about.png", width: 1200, height: 196 },
  { file: "tech-stack.html", out: "tech-stack.png", width: 1200, height: 228 },
  { file: "projects-title.html", out: "projects-title.png", width: 1200, height: 52 },
  { file: "project-job-portal.html", out: "project-job-portal-card.png", width: 590, height: 292 },
  { file: "project-tweetsankat.html", out: "project-tweetsankat-card.png", width: 590, height: 292 },
  { file: "footer.html", out: "footer.png", width: 1200, height: 68 },
];

function buttonSvg({ label, fill, stroke, width }) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="42" viewBox="0 0 ${width} 42" role="img" aria-label="${label}">
  <rect x="0.5" y="0.5" width="${width - 1}" height="41" rx="10" fill="${fill}" stroke="${stroke}"/>
  <text x="${width / 2}" y="26" text-anchor="middle" fill="#ffffff" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="14" font-weight="650">${label}</text>
</svg>
`;
}

mkdirSync(OUT, { recursive: true });

writeFileSync(join(OUT, "btn-portfolio.svg"), buttonSvg({ label: "Portfolio  ↗", fill: "#1d6ef2", stroke: "#1d6ef2", width: 132 }));
writeFileSync(join(OUT, "btn-linkedin.svg"), buttonSvg({ label: "LinkedIn  ↗", fill: "#101826", stroke: "#31445f", width: 128 }));
writeFileSync(join(OUT, "btn-email.svg"), buttonSvg({ label: "Email  ↗", fill: "#101826", stroke: "#31445f", width: 112 }));

const activity = spawnSync(process.execPath, [join(ROOT, "scripts", "update-activity.mjs")], {
  cwd: ROOT,
  stdio: "inherit",
});
if (activity.status !== 0) {
  process.exit(activity.status ?? 1);
}

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ["--hide-scrollbars", "--disable-gpu"],
});

try {
  for (const card of CARDS) {
    const page = await browser.newPage();
    await page.setViewport({ width: card.width, height: card.height, deviceScaleFactor: 2 });
    await page.goto(pathToFileURL(join(PREVIEW, card.file)).href, { waitUntil: "networkidle0" });
    await page.screenshot({
      path: join(OUT, card.out),
      omitBackground: true,
      clip: { x: 0, y: 0, width: card.width, height: card.height },
    });
    await page.close();
    console.log(`Wrote ${card.out}`);
  }
} finally {
  await browser.close();
}

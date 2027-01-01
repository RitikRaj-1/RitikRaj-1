import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const USERNAME = process.env.GITHUB_USERNAME || "RitikRaj-1";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "assets", "readme", "activity.svg");

const LEVEL_COLORS = ["#132033", "#0e4429", "#006d32", "#26a641", "#39d353"];

function streaks(days) {
  let longest = 0;
  let run = 0;
  for (const day of days) {
    if (day.count > 0) {
      run += 1;
      longest = Math.max(longest, run);
    } else {
      run = 0;
    }
  }

  let current = 0;
  const lastIndex = days[days.length - 1]?.count > 0 ? days.length - 1 : days.length - 2;
  for (let i = lastIndex; i >= 0; i -= 1) {
    if (days[i].count > 0) current += 1;
    else break;
  }

  return { current, longest };
}

function monthLabels(days) {
  const labels = [];
  let lastMonth = "";
  days.forEach((day, index) => {
    const month = day.date.slice(0, 7);
    if (month !== lastMonth && day.date.slice(8) <= "07") {
      labels.push({
        index: Math.floor(index / 7),
        label: new Date(`${day.date}T00:00:00Z`).toLocaleString("en-US", {
          month: "short",
          timeZone: "UTC",
        }),
      });
      lastMonth = month;
    } else if (month !== lastMonth) {
      lastMonth = month;
    }
  });
  return labels;
}

function renderSvg({ days, total, current, longest }) {
  const cell = 9;
  const gap = 3;
  const step = cell + gap;
  const originX = 52;
  const originY = 78;
  const weeks = Math.ceil(days.length / 7);
  const firstWeekday = new Date(`${days[0].date}T00:00:00Z`).getUTCDay();

  const cells = days
    .map((day, index) => {
      const offset = index + firstWeekday;
      const week = Math.floor(offset / 7);
      const weekday = offset % 7;
      const x = originX + week * step;
      const y = originY + weekday * step;
      const fill = LEVEL_COLORS[day.level] || LEVEL_COLORS[0];
      return `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="2" fill="${fill}"><title>${day.date}: ${day.count}</title></rect>`;
    })
    .join("");

  const months = monthLabels(days)
    .map(({ index, label }) => {
      const x = originX + index * step;
      return `<text x="${x}" y="62" fill="#8ea0b8" font-size="12">${label}</text>`;
    })
    .join("");

  const weekdayLabels = [
    [1, "Mon"],
    [3, "Wed"],
    [5, "Fri"],
  ]
    .map(([weekday, label]) => {
      const y = originY + weekday * step + 9;
      return `<text x="28" y="${y}" fill="#8ea0b8" font-size="11">${label}</text>`;
    })
    .join("");

  const heatmapRight = originX + weeks * step;
  const statsLeft = heatmapRight + 24;
  const statsWidth = 1200 - statsLeft - 24;
  const col = [
    statsLeft + statsWidth * 0.18,
    statsLeft + statsWidth * 0.5,
    statsLeft + statsWidth * 0.82,
  ];

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="248" viewBox="0 0 1200 248" role="img" aria-labelledby="title desc">
  <title id="title">GitHub activity for ${USERNAME}</title>
  <desc id="desc">${total} contributions in the last year, current streak ${current}, longest streak ${longest}.</desc>
  <rect width="1200" height="248" rx="18" fill="#070d18" stroke="#1c2c46"/>
  <g fill="none" stroke="#7eb6ff" stroke-width="1.8" stroke-linecap="round">
    <path d="M28 28v12M34 24v16M40 30v10"/>
  </g>
  <text x="50" y="38" fill="#f4f7fb" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="22" font-weight="700">GitHub Activity</text>
  <g font-family="Segoe UI, Helvetica, Arial, sans-serif">
    ${months}
    ${weekdayLabels}
    ${cells}
    <line x1="${statsLeft}" y1="78" x2="${statsLeft}" y2="214" stroke="#1c2c46"/>
    <g text-anchor="middle">
      <text x="${col[0]}" y="128" fill="#f4f7fb" font-size="34" font-weight="700">${total}</text>
      <text x="${col[0]}" y="154" fill="#9aabc2" font-size="13">Total Contributions</text>
      <text x="${col[1]}" y="128" fill="#f4f7fb" font-size="34" font-weight="700">${current}</text>
      <text x="${col[1]}" y="154" fill="#9aabc2" font-size="13">Current Streak</text>
      <text x="${col[2]}" y="128" fill="#5eb1ff" font-size="34" font-weight="700">${longest}</text>
      <text x="${col[2]}" y="154" fill="#9aabc2" font-size="13">Longest Streak</text>
    </g>
  </g>
</svg>
`;
}

async function loadContributions() {
  const response = await fetch(`https://github-contributions-api.jogruber.de/v4/${USERNAME}?y=last`);
  if (!response.ok) {
    throw new Error(`Contribution API failed: ${response.status}`);
  }
  const data = await response.json();
  return {
    days: data.contributions,
    total: data.total.lastYear ?? data.contributions.reduce((sum, day) => sum + day.count, 0),
  };
}

const { days, total } = await loadContributions();
const { current, longest } = streaks(days);
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, renderSvg({ days, total, current, longest }));
console.log(`Wrote ${OUT} (${total} contributions, streak ${current}/${longest})`);

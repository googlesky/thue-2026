// Regenerates the brand images in public/: node scripts/generate-icons.mjs
// Needs the "Be Vietnam Pro" and "IBM Plex Mono" fonts installed. Update the year here and in src/lib/site.ts together.
import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright';

const out = (name) => new URL(`../public/${name}`, import.meta.url);

// Digits are strokes, not text, so the SVG looks the same without the fonts. Content stays inside the maskable safe zone.
const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="RADIUS" fill="#223349"/>
  <g fill="none" stroke="#FBFBF9" stroke-width="42" stroke-linecap="round" stroke-linejoin="round">
    <path d="M124 208a56 56 0 0 1 112 0c0 54-112 82-112 128h116"/>
    <path d="M284 152h108l-66 184"/>
  </g>
  <path d="M124 388h268" stroke="#D9483B" stroke-width="18" stroke-linecap="round"/>
</svg>
`;
const rounded = icon.replace('RADIUS', '96');
const square = icon.replace('RADIUS', '0'); // maskable and Apple icons are cropped by the system

// Only rules already enacted: the fuel environment tax still awaits a resolution, so it is not listed
const rows = [
  ['GTGT hàng thuộc diện giảm', '8%', '10%'],
  ['GTGT với xăng dầu', 'không thu', '10%'],
  ['Tiêu thụ đặc biệt bia', '65%', '70%'],
  ['Nước ngọt có đường', '0%', '8%'],
  ['Lương tối thiểu vùng I', '5,31tr', '5,7tr'],
];
const og = `<!doctype html><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;background:#FBFBF9;color:#182230;font-family:'Be Vietnam Pro';display:grid;grid-template-columns:540px 1fr;gap:48px;padding:56px 56px 52px 64px;align-items:stretch}
.left{display:flex;flex-direction:column}
.brand{display:flex;align-items:center;gap:14px;font-weight:800;font-size:28px}
.brand svg{width:52px;height:52px}
h1{font-size:76px;line-height:1.08;letter-spacing:-.03em;font-weight:800;margin-top:auto}
p{font-size:25px;line-height:1.45;color:#3A4C68;margin-top:24px}
.url{margin-top:auto;font:600 22px 'IBM Plex Mono';color:#5D7089}
.slip{background:#fff;border:2px solid #E7E5DE;border-top:10px solid #223349;border-radius:10px;padding:30px 34px 10px;display:flex;flex-direction:column}
.head{display:flex;justify-content:space-between;align-items:center;padding-bottom:20px;border-bottom:2px solid #E7E5DE}
.head b{font-size:22px}
.stamp{border:3px solid #B42318;color:#B42318;border-radius:6px;padding:5px 12px;font:600 18px 'IBM Plex Mono';letter-spacing:.06em;transform:rotate(-3deg)}
.row{flex:1;display:flex;align-items:center;justify-content:space-between;border-bottom:2px dotted #E7E5DE;font-size:21px;font-weight:500}
.row:last-child{border:0}
.row span:last-child{font-family:'IBM Plex Mono';white-space:nowrap}
s{color:#5D7089;text-decoration:line-through 2px #B4231880}
.row b{font-size:27px;font-weight:600;margin-left:12px}
</style><div class="left"><div class="brand">${rounded}Thuế 2027</div>
<h1>2027, ví bạn đổi bao nhiêu?</h1><p>Lương, xăng, đi chợ, bia, nước ngọt: tính ra tiền cho đúng mức của bạn.</p><div class="url">thue.1devops.io</div></div>
<div class="slip"><div class="head"><b>Trước và sau</b><span class="stamp">TỪ 01/01/2027</span></div>
${rows.map(([label, before, after]) => `<div class="row"><span>${label}</span><span><s>${before}</s><b>${after}</b></span></div>`).join('\n')}</div>`;

// CHROMIUM_PATH: use an existing Chromium when Playwright's own build is not installed
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
const page = await browser.newPage();
const shoot = async (html, width, height, name) => {
  await page.setViewportSize({ width, height });
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  writeFileSync(out(name), await page.screenshot({ omitBackground: true }));
};
const iconPage = (svg, size) => `<style>*{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`;

writeFileSync(out('icon.svg'), rounded);
await shoot(iconPage(rounded, 48), 48, 48, 'favicon.ico');
await shoot(iconPage(square, 180), 180, 180, 'apple-touch-icon.png');
await shoot(iconPage(square, 192), 192, 192, 'icon-192.png');
await shoot(iconPage(square, 512), 512, 512, 'icon-512.png');
await shoot(og, 1200, 630, 'og-2027.png');
await browser.close();

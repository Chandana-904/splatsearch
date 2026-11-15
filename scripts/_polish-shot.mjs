import { chromium } from "playwright";
import fs from "fs";

const exe = "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
const out = "/workspace/screenshots";
const browser = await chromium.launch({
  executablePath: exe,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});

async function shot(page, path) {
  await page.evaluate(() => {
    window.requestAnimationFrame = () => 0;
  });
  const client = await page.context().newCDPSession(page);
  const { data } = await client.send("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(path, Buffer.from(data, "base64"));
  await client.detach();
  console.log("wrote", path);
}

async function waitColor(page) {
  await page.waitForFunction(() => {
    const c = document.querySelector("canvas");
    if (!c || c.width < 10) return false;
    const tmp = document.createElement("canvas");
    tmp.width = 48;
    tmp.height = 32;
    const ctx = tmp.getContext("2d");
    ctx.drawImage(c, 0, 0, 48, 32);
    const data = ctx.getImageData(0, 0, 48, 32).data;
    let n = 0;
    for (let i = 0; i < data.length; i += 4) if (data[i] + data[i + 1] + data[i + 2] > 90) n++;
    return n > 30;
  }, { timeout: 50000 });
}

const desk = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const nav0 = Date.now();
await desk.goto("http://127.0.0.1:8080/app?example=table", { waitUntil: "domcontentloaded" });
await waitColor(desk);
console.log("first splat ms", Date.now() - nav0);
await desk.waitForTimeout(1500);
const found = await desk.evaluate(() => {
  const canvas = document.querySelector("canvas");
  const rect = canvas.getBoundingClientRect();
  const tmp = document.createElement("canvas");
  const w = 160;
  const h = 100;
  tmp.width = w;
  tmp.height = h;
  const ctx = tmp.getContext("2d");
  ctx.drawImage(canvas, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h).data;
  let sx = 0;
  let sy = 0;
  let n = 0;
  for (let y = 10; y < h - 10; y++) {
    for (let x = 40; x < w - 40; x++) {
      const i = (y * w + x) * 4;
      const lum = data[i] + data[i + 1] + data[i + 2];
      if (lum > 280 && data[i + 2] > data[i]) {
        sx += x;
        sy += y;
        n++;
      }
    }
  }
  return { x: rect.left + (sx / n / w) * rect.width, y: rect.top + (sy / n / h) * rect.height, n };
});
await desk.mouse.move(found.x, found.y);
await desk.waitForTimeout(500);
const center = await desk.evaluate(() => document.querySelector("[data-hover]")?.textContent || "");
console.log("center", center, found);
const samples = [];
for (const [dx, dy] of [[0, 0], [-30, 0], [0, -40], [20, 10], [-10, 20]]) {
  await desk.mouse.move(found.x + dx, found.y + dy);
  await desk.waitForTimeout(80);
  samples.push(await desk.evaluate(() => document.querySelector("[data-hover]")?.textContent || ""));
}
console.log("samples", samples.join(","));
await desk.mouse.move(found.x, found.y - 10);
await desk.waitForTimeout(200);
await shot(desk, `${out}/polish-bottle-hover.png`);
await desk.close();

const search = await browser.newPage({ viewport: { width: 1280, height: 800 } });
search.on("pageerror", (e) => console.log("pageerror", e.message));
await search.goto("http://127.0.0.1:8080/app?example=table&q=earphones", { waitUntil: "domcontentloaded" });
await waitColor(search);
await search.waitForFunction(() => {
  const input = document.querySelector('input[aria-label="Language query"]');
  return input && input.value.toLowerCase().includes("earphones");
}, { timeout: 25000 }).catch(async (err) => {
  console.log("search wait failed", search.url(), await search.evaluate(() => ({
    q: document.querySelector('input[aria-label="Language query"]')?.value,
    href: location.href,
  })));
  throw err;
});
await search.waitForTimeout(1200);
console.log("url", search.url());
await shot(search, `${out}/polish-earphones-link.png`);
await search.close();

const features = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const t0 = Date.now();
await features.goto("http://127.0.0.1:8080/", { waitUntil: "commit" });
const fp = await features.evaluate(() => {
  const paint = performance.getEntriesByType("paint").map((e) => [e.name, Math.round(e.startTime)]);
  return { paint, title: document.title };
});
console.log("landing", fp, "ms", Date.now() - t0);
await features.evaluate(() => {
  const scroller = document.querySelector("[data-scroller]");
  const el = document.querySelector("#features");
  scroller.scrollTop = el.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop - 72;
});
await features.waitForTimeout(250);
await shot(features, `${out}/polish-features-card.png`);
await features.close();

const phone = await browser.newPage({ viewport: { width: 390, height: 844 } });
await phone.goto("http://127.0.0.1:8080/", { waitUntil: "domcontentloaded" });
await phone.waitForTimeout(300);
console.log("overflow", await phone.evaluate(() => {
  const s = document.querySelector("[data-scroller]");
  return { sw: s.scrollWidth, cw: s.clientWidth };
}));
await shot(phone, `${out}/polish-mobile-hero.png`);
await phone.evaluate(() => {
  const scroller = document.querySelector("[data-scroller]");
  const el = document.querySelector("#results");
  scroller.scrollTop = el.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop - 8;
});
await phone.waitForTimeout(200);
await shot(phone, `${out}/polish-mobile-results.png`);
await phone.goto("http://127.0.0.1:8080/app?example=table", { waitUntil: "domcontentloaded" });
await phone.waitForTimeout(600);
await phone.getByRole("button", { name: "Menu" }).click();
await phone.getByRole("button", { name: "Copy link" }).waitFor();
await shot(phone, `${out}/polish-mobile-app.png`);
await browser.close();

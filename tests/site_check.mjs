// Browser checks without extra dependencies (Node 22+, Edge or Chrome).
// Run `npm run build && npm start -- -p 3100`, then `node tests/site_check.mjs [baseUrl]`.
// BROWSER=<path to chrome or msedge> overrides the default.
import { spawn } from "node:child_process";
import { mkdtempSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const BASE = (process.argv[2] || "http://127.0.0.1:3100").replace(/\/$/, "");
const EXE = process.env.BROWSER || [
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/usr/bin/google-chrome",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
].find(existsSync);
const PORT = 9400 + Math.floor(Math.random() * 500);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failures = 0;
const ok = (cond, msg) => { if (!cond) failures++; console.log(`${cond ? "PASS" : "FAIL"} ${msg}`); };

const browser = spawn(EXE, ["--headless=new", "--disable-gpu", `--remote-debugging-port=${PORT}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), "em-"))}`, "about:blank"]);
let target;
for (let i = 0; i < 40 && !target; i++) {
  await sleep(300);
  try { target = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find((t) => t.type === "page"); } catch {}
}
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const waiting = {};
const errors = [];
ws.onmessage = ({ data }) => {
  const m = JSON.parse(data);
  if (m.id) waiting[m.id]?.(m.result);
  else if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails.text);
  else if (m.method === "Log.entryAdded" && m.params.entry.level === "error") errors.push(`${m.params.entry.text} ${m.params.entry.url ?? ""}`);
};
const send = (method, params = {}) => new Promise((r) => { waiting[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
const run = async (expression) => (await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })).result?.value;
const open = async (path) => { errors.length = 0; await send("Page.navigate", { url: BASE + path }); await sleep(1600); };
const click = (label) => run(`(()=>{const b=[...document.querySelectorAll("button")].find(b=>b.getClientRects().length&&!b.disabled&&b.textContent.includes(${JSON.stringify(label)}));b?.click();return !!b})()`);
const bodyText = () => run("document.body.innerText");
await send("Runtime.enable"); await send("Log.enable"); await send("Page.enable");

const PAGES = ["/", "/delivery", "/faq", "/cart", "/contact", "/policies/shipping", "/policies/returns", "/policies/privacy", "/policies/terms", "/policies/cancellation"];
const links = new Set();
for (const width of [1440, 390]) {
  await send("Emulation.setDeviceMetricsOverride", { width, height: 900, deviceScaleFactor: 1, mobile: width < 768 });
  for (const path of PAGES) {
    await open(path);
    await run(`(async()=>{for(let y=0;y<document.body.scrollHeight;y+=500){scrollTo(0,y);await new Promise(r=>setTimeout(r,40))}await new Promise(r=>setTimeout(r,400));scrollTo(0,0)})()`);
    const r = JSON.parse(await run(`JSON.stringify({
      overflow: document.documentElement.scrollWidth > innerWidth,
      broken: [...document.images].filter(i => i.complete && !i.naturalWidth && i.getClientRects().length).length,
      links: [...document.querySelectorAll("a[href^='/']")].map(a => a.getAttribute("href").split("#")[0]).filter(Boolean),
      old: /unionville|139 main/i.test(document.body.innerText), // old address; Markham coverage and $12.00 Express are approved (Dec 14)
    })`));
    r.links.forEach((l) => links.add(l));
    ok(!r.overflow && !r.broken && !errors.length && !r.old, `${width}px ${path}: overflow=${r.overflow} brokenImages=${r.broken} oldContent=${r.old} errors=${errors.length ? errors.join(" | ") : 0}`);
  }
  await open("/");
  const hero = await run(`decodeURIComponent(document.querySelector(".hero-art img").currentSrc)`);
  ok(hero.includes(width < 768 ? "hero-mobile-v7" : "hero-desktop-v6"), `${width}px hero banner`);
}
for (const l of links) ok((await fetch(BASE + l)).status < 400, `link ${l}`);

await open("/");
await click("Reject");
ok((await bodyText()).includes("1010 Central Pkwy W"), "storage address shown on the homepage");
const price = () => run(`document.getElementById("offer-price")?.innerText`);
ok((await price())?.includes("43.90"), "6 ft price");
await run(`[...document.querySelectorAll("#offer label,#offer button,#offer [role=radio]")].find(e=>e.textContent.includes("Large 7 ft"))?.click()`);
await sleep(600);
ok((await price())?.includes("47.90"), "7 ft price");
const estimate = async (code) => {
  await run(`(()=>{const i=document.querySelector("#delivery-check-input");i.focus();i.select()})()`);
  await send("Input.insertText", { text: code });
  await click("Check Delivery");
  await sleep(800);
  return run(`document.getElementById("delivery-check").innerText`);
};
const toronto = await estimate("M5V 2T6");
ok(toronto.includes("1–3 business days") && !/order before .* today/i.test(toronto), "Toronto code: standard delivery, no unverified same-day claim");
ok((await estimate("L4K 1A1")).includes("EXPRESS LOCAL DELIVERY"), "GTA (Vaughan) code: Express offered");
ok((await estimate("K1A 0A9")).includes("can't confirm delivery"), "area outside coverage: no delivery promise");
ok(await click("Add to cart"), "add to cart");
await sleep(1200);
await open("/cart");
ok((await bodyText()).includes("47.90"), "cart keeps the 7 ft tree");

ws.close();
browser.kill();
console.log(`${failures} failures`);
process.exit(failures ? 1 : 0);

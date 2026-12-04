import { test, expect, type Page, type TestInfo } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

/**
 * One walk per page and per browser profile: load, pass the home preloader, scroll the page top
 * to bottom the way a visitor would, and on the way record
 *  - script errors,
 *  - content that never finished arriving (text or pictures left invisible in the viewport),
 *  - sideways overflow on phones,
 *  - frame times while scrolling (jank),
 * then save a picture of the top of the page for a visual pass.
 */

const PAGES = [
  "/",
  "/hizmetler",
  "/hizmetler/mobil-uygulama",
  "/projeler",
  "/projeler/diet-tracking-app",
  "/biz-kimiz",
  // the other languages are pages of their own, rendered on the server in that language
  "/en",
  "/de/projeler/aether-rush",
];

/** reports and pictures of every walk; kept outside test-results, which Playwright empties per run */
const QA_OUT = path.join(process.cwd(), "qa-output");
const slug = (url: string) => (url === "/" ? "_home" : url.replace(/\//g, "_"));

/** dev-only and third-party noise that says nothing about the site */
const IGNORE = [/Download the React DevTools/i, /\[HMR\]/, /\[Fast Refresh\]/, /favicon/i];

type Report = {
  page: string;
  project: string;
  errors: string[];
  hidden: string[];
  overflow: number;
  frames: { n: number; p50: number; p95: number; slow: number; longTasks: number };
};

async function passPreloader(page: Page) {
  // the home page opens with an engraving; on a first visit with sound it asks to enter
  if (!(await page.locator(".cine-pre").count())) return;
  await page.waitForFunction(
    () => {
      const pre = document.querySelector(".cine-pre");
      return !pre || pre.getAttribute("data-phase") === "gate";
    },
    null,
    { timeout: 45_000 },
  );
  const quiet = page.locator(".cine-pre__quiet");
  if (await quiet.isVisible().catch(() => false)) await quiet.click();
  await page.waitForFunction(() => !document.querySelector(".cine-pre"), null, { timeout: 20_000 });
  await page.waitForTimeout(1200);
}

/** frame times from rAF, and long tasks where the engine reports them */
async function startFrameProbe(page: Page) {
  await page.evaluate(() => {
    const w = window as unknown as { __qa: { frames: number[]; long: number; on: boolean } };
    w.__qa = { frames: [], long: 0, on: true };
    let last = performance.now();
    const tick = (now: number) => {
      if (!w.__qa.on) return;
      w.__qa.frames.push(now - last);
      last = now;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    try {
      new PerformanceObserver((l) => {
        w.__qa.long += l.getEntries().length;
      }).observe({ type: "longtask", buffered: false });
    } catch {
      /* WebKit has no long task timing */
    }
  });
}

async function stopFrameProbe(page: Page) {
  return page.evaluate(() => {
    const w = window as unknown as { __qa: { frames: number[]; long: number; on: boolean } };
    w.__qa.on = false;
    const f = w.__qa.frames.slice(2).sort((a, b) => a - b);
    const at = (q: number) => (f.length ? f[Math.min(f.length - 1, Math.floor(f.length * q))] : 0);
    return {
      n: f.length,
      p50: Math.round(at(0.5) * 10) / 10,
      p95: Math.round(at(0.95) * 10) / 10,
      slow: f.length ? Math.round((f.filter((x) => x > 50).length / f.length) * 1000) / 10 : 0,
      longTasks: w.__qa.long,
    };
  });
}

/**
 * Text and pictures fully inside the viewport, split into invisible and visible ones. Content
 * clipped away on purpose (a closed accordion: a zero-height box with overflow hidden) is left out.
 */
async function hiddenInView(page: Page) {
  return page.evaluate(() => {
    const out: string[] = [];
    const shown: string[] = [];
    const vh = window.innerHeight;
    const vw = window.innerWidth;
    const nodes = document.querySelectorAll<HTMLElement>("main h1, main h2, main h3, main p, main img, main .cine-btn");
    nodes.forEach((el) => {
      if (el.closest("[aria-hidden='true'], .cine-menu, .cine-curtain, [data-qa-skip]")) return;
      if (el.tagName !== "IMG" && !(el.textContent || "").trim()) return;
      const r = el.getBoundingClientRect();
      if (r.width < 8 || r.height < 8) return;
      if (r.top < 40 || r.bottom > vh - 40 || r.left < -2 || r.right > vw + 2) return;
      let op = 1;
      let clipped = false;
      for (let n: HTMLElement | null = el; n; n = n.parentElement) {
        const cs = getComputedStyle(n);
        if (cs.visibility === "hidden" || cs.display === "none") {
          op = 0;
          break;
        }
        if (n !== el && cs.overflow !== "visible" && n.getBoundingClientRect().height < 8) clipped = true;
        op *= Number(cs.opacity);
      }
      if (clipped) return;
      const id =
        el.tagName.toLowerCase() +
        (el.className && typeof el.className === "string" ? "." + el.className.trim().split(/\s+/).slice(0, 2).join(".") : "") +
        ` "${(el.textContent || (el as HTMLImageElement).alt || (el as HTMLImageElement).src || "").trim().slice(0, 40)}"`;
      (op < 0.08 ? out : shown).push(id);
    });
    return { hidden: out, shown };
  });
}

/**
 * Scroll to an absolute position. Desktop pages scroll through Lenis, which keeps its own target
 * and undoes a plain window.scrollTo: there, wheel by the difference instead.
 */
async function scrollToY(page: Page, info: TestInfo, y: number) {
  if (info.project.use.hasTouch) {
    await page.evaluate((to) => window.scrollTo(0, to), y);
    return;
  }
  // Lenis eases toward the wheel target and may cap one gesture: nudge until it arrives
  for (let i = 0; i < 12; i++) {
    const at = await page.evaluate(() => window.scrollY);
    if (Math.abs(y - at) < 4) return;
    await page.mouse.wheel(0, y - at);
    await page.waitForTimeout(500);
  }
}

async function walk(page: Page, info: TestInfo, url: string): Promise<Report> {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}${process.env.QA_STACK ? ` @ ${(e.stack || "").split("\n").slice(0, 4).join(" | ")}` : ""}`));
  page.on("console", (m) => {
    if (m.type() !== "error") return;
    const t = m.text();
    if (IGNORE.some((r) => r.test(t))) return;
    errors.push(`console: ${t.slice(0, 200)}`);
  });

  await page.goto(url, { waitUntil: "load" });
  if (url === "/") await passPreloader(page);
  await page.waitForTimeout(800);

  await startFrameProbe(page);
  const seen = new Map<string, number>();
  const everShown = new Set<string>();
  let overflow = 0;
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  const vh = await page.evaluate(() => window.innerHeight);
  const step = Math.round(vh * 0.6);
  for (let y = 0; y <= height; y += step) {
    // wheel on desktop (what Lenis listens to); a plain scroll on touch screens
    if (info.project.use.hasTouch) await page.evaluate((to) => window.scrollTo(0, to), y);
    else await page.mouse.wheel(0, step);
    await page.waitForTimeout(450);
    overflow = Math.max(
      overflow,
      await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
    );
    // remember what is invisible now; it only counts if it never shows during the walk (scroll
    // linked reveals and one-at-a-time steps show at another position) and is still invisible
    // when looked at again
    const now = await hiddenInView(page);
    for (const h of now.hidden) if (!seen.has(h)) seen.set(h, y);
    for (const v of now.shown) everShown.add(v);
  }
  const frames = await stopFrameProbe(page);

  // give every suspect a second look: scroll it into the middle and wait for its reveal
  const hidden: string[] = [];
  for (const [id, y] of seen) {
    if (everShown.has(id)) continue;
    await scrollToY(page, info, y);
    await page.waitForTimeout(1600);
    if ((await hiddenInView(page)).hidden.includes(id)) hidden.push(id);
  }

  await scrollToY(page, info, 0);
  await page.waitForTimeout(2200);
  const shots = path.join(QA_OUT, "shots");
  fs.mkdirSync(shots, { recursive: true });
  await page.screenshot({ path: path.join(shots, `${info.project.name}${slug(url)}.png`) });

  return { page: url, project: info.project.name, errors, hidden, overflow, frames };
}

for (const url of PAGES) {
  test(`walk ${url}`, async ({ page }, info) => {
    const r = await walk(page, info, url);
    info.annotations.push({ type: "frames", description: JSON.stringify(r.frames) });
    const dir = path.join(QA_OUT, "reports");
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, `${info.project.name}${slug(url)}.json`), JSON.stringify(r, null, 2));

    expect.soft(r.errors, "script errors").toEqual([]);
    expect.soft(r.hidden, "content left invisible").toEqual([]);
    if (info.project.use.isMobile) expect.soft(r.overflow, "sideways overflow (px)").toBeLessThanOrEqual(1);
  });
}

test("pictures cannot be saved with a right click", async ({ page }, info) => {
  test.skip(!!info.project.use.hasTouch, "no context menu on touch screens");
  await page.goto("/biz-kimiz", { waitUntil: "load" });
  await page.waitForTimeout(800);
  const blocked = await page.evaluate(() => {
    const fire = (el: Element | null) => {
      if (!el) return null;
      const ev = new MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: 2 });
      el.dispatchEvent(ev);
      return ev.defaultPrevented;
    };
    const p = document.querySelector("main p");
    return { img: fire(document.querySelector("main img")), text: fire(p) };
  });
  expect(blocked.img).toBe(true);
  expect(blocked.text).toBe(false);

  await page.goto("/", { waitUntil: "load" });
  await passPreloader(page);
  const hero = await page.evaluate(() => {
    const c = document.querySelector(".cine-hero canvas, .cine-hero img, .cine-hero");
    const ev = new MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: 2 });
    c?.dispatchEvent(ev);
    return ev.defaultPrevented;
  });
  expect(hero).toBe(true);
});

test("every language has its own address", async ({ page, request }) => {
  // the server renders the page in the URL's language, with hreflang links to the others
  const en = await (await request.get("/en/hizmetler/saas")).text();
  expect(en).toContain('<html lang="en"');
  expect(en).toContain('rel="canonical" href="https://gwolfinteractive.com/en/hizmetler/saas"');
  for (const [l, href] of [
    ["tr", "/hizmetler/saas"],
    ["de", "/de/hizmetler/saas"],
    ["es", "/es/hizmetler/saas"],
    ["x-default", "/hizmetler/saas"],
  ]) {
    expect(en).toContain(`hrefLang="${l}" href="https://gwolfinteractive.com${href}"`);
  }

  // a missing page answers 404 in every language
  for (const missing of ["/hizmetler/yok", "/en/nope", "/de/projeler/yok"]) {
    expect((await request.get(missing)).status(), missing).toBe(404);
  }

  // /tr is not an address of its own
  const tr = await request.get("/tr/projeler", { maxRedirects: 0 });
  expect(tr.status()).toBe(308);
  expect(tr.headers().location).toMatch(/\/projeler$/);

  // the switch takes the visitor to the same page in the other language, links follow
  await page.goto("/biz-kimiz", { waitUntil: "load" });
  await page.evaluate(() => localStorage.removeItem("gw-lang"));
  const top = page.locator(".cine-lang__btn", { hasText: /^DE$/ });
  if (await top.isVisible()) await top.click();
  else {
    // phones: the switch lives in the menu
    await page.locator(".cine-header [aria-expanded]").first().click();
    await page.locator(".cine-menu__lang", { hasText: /^DE$/ }).click();
  }
  await expect(page).toHaveURL(/\/de\/biz-kimiz$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "de");
  await expect(page.locator('.cine-header a[href="/de/hizmetler"]').first()).toBeAttached();
  await page.evaluate(() => localStorage.removeItem("gw-lang"));
});

test.describe("a German browser on a Turkish page", () => {
  test.use({ locale: "de-DE" });

  test("is offered the German page, never moved to it", async ({ page }) => {
    await page.goto("/hizmetler", { waitUntil: "load" });
    await page.evaluate(() => {
      localStorage.removeItem("gw-lang");
      localStorage.removeItem("gw-lang-hint");
    });
    await page.reload({ waitUntil: "load" });
    const hint = page.locator(".cine-langhint");
    await expect(hint).toContainText("auf Deutsch", { timeout: 20_000 });
    await expect(page).toHaveURL(/\/hizmetler$/);
    await hint.locator(".cine-langhint__go").click();
    await expect(page).toHaveURL(/\/de\/hizmetler$/);
    await expect(page.locator(".cine-langhint")).toHaveCount(0);
  });
});

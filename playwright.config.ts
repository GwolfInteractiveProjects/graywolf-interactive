import { defineConfig, devices } from "@playwright/test";

/**
 * Cross-engine checks for the cinematic site: Chromium and WebKit (Safari), desktop and phone,
 * plus the two system settings that change how the site renders: "animations off"
 * (prefers-reduced-motion, e.g. Windows > Accessibility > Animation effects) and the Windows
 * contrast themes (forced-colors).
 *
 * Runs against QA_URL (default: a production build on :3210, see `npm run qa`), or against a
 * dev server you already have running: QA_URL=http://localhost:3000 npx playwright test
 */
const baseURL = process.env.QA_URL || "http://localhost:3210";
const own = !process.env.QA_URL;
/** the installed Google Chrome stands in for Playwright's own Chromium (QA_CHROMIUM=1 to use the bundled one) */
const chromeChannel = process.env.QA_CHROMIUM ? {} : { channel: "chrome" as const };
/** Chromium tabs make no sound at all (WebKit takes no such flag; the sound setting below covers it) */
const chrome = { ...chromeChannel, launchOptions: { args: ["--mute-audio"] } };

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 240_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 2,
  retries: 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    // the site's sound starts switched off, as if the visitor had muted it: a test run stays silent;
    // the language offer starts dismissed so it never sits over a walk (its own test turns it on)
    storageState: {
      cookies: [],
      origins: [
        {
          origin: baseURL,
          localStorage: [
            { name: "gw-sound", value: "0" },
            { name: "gw-lang-hint", value: "1" },
          ],
        },
      ],
    },
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  webServer: own
    ? {
        command: "NEXT_DIST_DIR=.next-qa npx next start -p 3210",
        url: baseURL,
        reuseExistingServer: true,
        timeout: 120_000,
        env: { NEXT_DIST_DIR: ".next-qa" },
      }
    : undefined,
  projects: [
    { name: "desktop-chrome", use: { ...devices["Desktop Chrome"], ...chrome } },
    { name: "desktop-safari", use: { ...devices["Desktop Safari"] } },
    { name: "iphone-safari", use: { ...devices["iPhone 14"] } },
    { name: "android-chrome", use: { ...devices["Pixel 7"], ...chrome } },
    { name: "iphone-reduced-motion", use: { ...devices["iPhone 14"], reducedMotion: "reduce" } },
    { name: "desktop-reduced-motion", use: { ...devices["Desktop Chrome"], ...chrome, reducedMotion: "reduce" } },
    { name: "windows-contrast", use: { ...devices["Desktop Chrome"], ...chrome, forcedColors: "active" } },
  ],
});

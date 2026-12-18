// Dev-only axe-core accessibility run (NOT shipped). Serves the built site under its GitHub Pages path, runs
// axe (WCAG 2.0/2.1 A and AA, plus best practice) on every page at 1440 and 375, and fails on serious or critical
// violations. Automated checks are a proxy, not a WCAG audit.
import { chromium } from "playwright";
import { fileURLToPath } from "url";
import { dirname, resolve } from "path";
import { readFileSync } from "fs";
import { serve, PAGES } from "./site.mjs";
const __dirname = dirname(fileURLToPath(import.meta.url));
const axeSrc = readFileSync(resolve(__dirname, "node_modules/axe-core/axe.min.js"), "utf8");
const WIDTHS = [1440, 375];
// Known placeholder exceptions (Anna, 2026-12-17). The hero demo text and the home page card image labels are placeholder art
// that gets replaced by the real images. They are printed as KNOWN on every run and must be fixed before the site is announced.
const KNOWN = [{ id: "color-contrast", selectors: [".c-cs-demo__", ".c-card--band > .c-card__media"] }];
const { server, origin } = await serve();
const browser = await chromium.launch();
let blocking = 0;
for (const name of PAGES) {
  for (const w of WIDTHS) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(`${origin}/${name}.html`, { waitUntil: "networkidle" });
    await page.waitForTimeout(300);
    await page.evaluate(axeSrc);
    const { violations } = await page.evaluate(() =>
      window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"] } })
    );
    console.log(`\n=== ${name} @ ${w} ===`);
    if (!violations.length) console.log("  ✓ 0 violations");
    for (const v of violations) {
      const known = KNOWN.some((k) => k.id === v.id && v.nodes.every((n) => k.selectors.some((sel) => n.target.join(" ").includes(sel))));
      if (known) { console.log(`  KNOWN ${v.id}: ${v.nodes.length} node(s), placeholder art`); continue; }
      const bad = v.impact === "serious" || v.impact === "critical";
      if (bad) blocking++;
      console.log(`  ${bad ? "✗" : "•"} [${v.impact}] ${v.id}: ${v.help} (${v.nodes.length} node(s))`);
      v.nodes.slice(0, 2).forEach((n) => console.log(`      ${n.target.join(" ")}`));
    }
    await ctx.close();
  }
}
await browser.close();
server.close();
console.log(blocking ? `\nRESULT: FAIL (${blocking} serious or critical)` : "\nRESULT: PASS (no serious or critical violations)");
process.exit(blocking ? 1 : 0);

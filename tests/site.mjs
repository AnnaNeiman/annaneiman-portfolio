// Shared by the dev-only checks (NOT shipped). The built site links to /annaneiman-portfolio/..., so the
// checks serve the repo root under that prefix, the same way GitHub Pages does.
import { createServer } from "http";
import { readFileSync, existsSync, statSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, resolve, extname } from "path";
const __dirname = dirname(fileURLToPath(import.meta.url));
export const SITE = resolve(__dirname, "..");
export const PREFIX = "/annaneiman-portfolio";
export const PAGES = ["index", "marketplace", "covid-test-to-treat", "ai-process", "case-template"];
const TYPES = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".pdf": "application/pdf" };
export function serve() {
  const server = createServer((req, res) => {
    let p = decodeURIComponent(req.url.split("?")[0]);
    if (!p.startsWith(PREFIX + "/")) { res.writeHead(404); return res.end(); }
    p = p.slice(PREFIX.length);
    if (p.endsWith("/")) p += "index.html";
    const file = resolve(SITE, "." + p);
    if (!file.startsWith(SITE) || !existsSync(file) || !statSync(file).isFile()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream" });
    res.end(readFileSync(file));
  });
  return new Promise((ok) => server.listen(0, "127.0.0.1", () => ok({ server, origin: "http://127.0.0.1:" + server.address().port + PREFIX })));
}

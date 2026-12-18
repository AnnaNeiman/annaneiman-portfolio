# annaneiman.design

Personal portfolio and case-study site for **Anna Neiman**, Senior Product Designer
(product UI, component systems, and the accessible front-end that ships them).

**Live:** https://annaneiman.github.io/annaneiman-portfolio/ (custom domain `annaneiman.design` to follow)

## Stack
Plain HTML, CSS and a little vanilla JS, built to static HTML with Eleventy in the sidecar
workspace (`anna/portfolio/site`). This repo holds the **built output**, so Pages serves it as-is.
Links are built for the project URL (`BASE_PATH=/annaneiman-portfolio`). Build without it once the
custom domain points here.

```
.
├── index.html, marketplace.html, covid-test-to-treat.html, ai-process.html, case-template.html
├── assets/               # tokens.css, base.css, components.css, case.css, JS, fonts
├── nav-options/, snapshot-options/   # design option pages kept as reference URLs
├── resume.pdf            # placeholder
├── scripts/sync-portfolio.sh   # build in sidecar, copy here, check, commit, push
└── tests/                # dev-only checks (axe, links), run by CI. Not shipped
```

**Don't edit the HTML or CSS here.** Edit in sidecar and run `./scripts/sync-portfolio.sh`. It
overwrites everything outside `tests/`, `scripts/` and `.github/`.

## Design-system notes
- **Tokens are the single source of truth.** `assets/tokens.css` is generated from the Figma
  Breakpoint variables in sidecar. Don't edit it by hand.
- **Accessibility is built in.** Semantic landmarks, one `h1` per page, visible focus states,
  `prefers-reduced-motion` honored, AA contrast, and ARIA only where native semantics fall short.
## Local preview
The built links start with `/annaneiman-portfolio/`, so preview from sidecar instead:
`cd anna/portfolio/site && npm run serve`, then open http://localhost:8080/ (Eleventy picks the next free port if 8080 is busy).
## Checks
Dev-only checks under `tests/`, also run by CI on every push to `main`. They serve this folder
under `/annaneiman-portfolio/`, the way Pages does.
```bash
cd tests && npm install
node axe.mjs     # axe-core WCAG 2.1 A/AA + best practice; fails on serious or critical
node links.mjs   # in-page anchors, local files, unsafe _blank
```
Known placeholder exceptions are printed as KNOWN (hero demo text, home card image labels) and
`href="#"` placeholder links are reported. Fix both before the site is announced.
`run.mjs` and the other scripts in `tests/` were written for the old static site and aren't run.
## Publishing
```bash
./scripts/sync-portfolio.sh
```
Builds the Eleventy site in sidecar, copies the build here, runs the checks, shows the diff,
commits, and asks before pushing. One way only: sidecar to this repo.
## License

© Anna Neiman. All rights reserved.

"""Builds the final snapshot in the live case page, to match Figma (mobile 40:10523, 768 40:10285, 1024 40:10298, 1440 40:10311, 1920 40:10324).
- Layout N1: icon on the left, no numerals, no end line, kicker "60-second snapshot".
- Under 1024 (no side rail) it is a full-width band, like the rail strip. From 1024 it is a card in the content column.
- Headline type = h2 at every breakpoint. Detail 16/24, 17/26 from 768, 18/28 from 1440, capped at 62ch.
- Rows have a hairline on top; the last row has no bottom padding, so space above the kicker equals space below the last row.
- Section spacing on small screens follows the section-gap token (48 at mobile, 64 at 768), as in the Figma frames.
Copy is the final Figma copy. Without JavaScript every chapter stays open."""
import re, sys, os

site = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
html_p, css_p = [os.path.join(site, x) for x in ('marketplace.html', 'assets/case.css')]
html, css = open(html_p).read(), open(css_p).read()
if 'c-snap__n' not in html and 'N1 band' in css:
    sys.exit('already applied')

ROWS = [
    ('Customers had apps included in their plan and couldn’t find them',
     'There was no clear way to reach the apps in their plan. Subscriptions were spread across separate apps, with no single place to see or manage them. Spectrum needed a marketplace or a hub'),
    ('Ten weeks was the ask. I had two and a half',
     'The CEO’s shareholder update set the deadline for dev-ready designs. The sign-offs and partner assets alone needed ten weeks. In 14 working days I designed the system and wrote the specs developers built from. <span class="c-draft">[confirm: Anna, 14 working days, and what was tested]</span>'),
    ('Halfway through, the page needed to run without me',
     'The business decided to build a scalable CMS. We cut each card to art, a logo, a title, and a state word. <span class="c-draft">[confirm: Anna, fields shipped on the card]</span> I built the component system: 10+ states across desktop, tablet, and mobile. I also designed the gradient that keeps text readable over rotating imagery. My content designer set the language and the safe-zone rules that go with it.'),
    ('Every new provider fit the same cards',
     'Zero design interventions across 6+ new providers. Each one launched on the existing card components and image containers. Streaming-app activation was up <strong>10%</strong>, and a la carte purchases up <strong>37%</strong> (Q4 2025 review). <span class="c-draft">[confirm: baseline and window]</span>'),
]

sec = ('<section class="c-card c-cs-snap" aria-labelledby="snap-h">\n'
       '          <h2 class="c-kicker t-kicker" id="snap-h">60-second snapshot</h2>\n'
       '          <ol class="c-snap__list" data-snap>\n')
for i, (h, d) in enumerate(ROWS, 1):
    sec += ('            <li><h3 class="c-snap__h"><button type="button" class="c-snap__btn" id="snap-b%d" aria-expanded="true" aria-controls="snap-p%d">'
            '<span class="c-snap__ico" aria-hidden="true"></span><span class="c-snap__t">%s</span></button></h3>'
            '<div class="c-snap__panel" id="snap-p%d" role="region" aria-labelledby="snap-b%d"><p>%s</p></div></li>\n') % (i, i, h, i, i, d)
sec += '''          </ol>
          <script>
            /* Runs right after the list, before first paint: chapter 1 open, the rest closed, so nothing jumps when the page loads. Without JavaScript every chapter stays open. */
            (function () {
              var list = document.currentScript.previousElementSibling;
              Array.prototype.forEach.call(list.querySelectorAll('.c-snap__btn'), function (b, i) {
                var p = document.getElementById(b.getAttribute('aria-controls')), open = i === 0;
                b.setAttribute('aria-expanded', open); p.hidden = !open;
                b.addEventListener('click', function () { var o = b.getAttribute('aria-expanded') === 'true'; b.setAttribute('aria-expanded', !o); p.hidden = o; });
              });
            })();
          </script>
        </section>'''
html, n = re.subn(r'<section class="c-card c-cs-snap".*?</section>', lambda m: sec, html, count=1, flags=re.S)
assert n == 1, 'snapshot section not found'

NEW = """/* ---------- Snapshot: accordion (WAI-ARIA accordion pattern) ---------- N1 band
   Heading > button, region panels, rows toggle independently. Under 1024 there is no side rail, so it is a full-width band (like the rail strip).
   From 1024 it is a card in the content column. Headline = h2 at every breakpoint. Detail 16/24, 17/26 from 768, 18/28 from 1440.
   Matches Figma 40:10523 (mobile), 40:10285 (768), 40:10298 (1024), 40:10311 (1440), 40:10324 (1920). Without JavaScript every chapter stays open. */
.c-cs-snap { --card-gap: var(--space-4); --snap-ico: 20px; --snap-gap: var(--space-2); --snap-h: var(--type-h2-size); --snap-hl: var(--type-h2-line); --snap-b: 16px; --snap-bl: 24px; }
@media (min-width: 768px) { .c-cs-snap { --snap-b: 17px; --snap-bl: 26px; } }
@media (min-width: 1440px) { .c-cs-snap { --snap-b: 18px; --snap-bl: 28px; } }
@media (max-width: 1023.98px) { .c-cs-snap { margin-inline: calc(var(--layout-gutter) * -1); padding-inline: var(--layout-gutter); border-radius: 0; border-inline: 0; } }
.c-snap__list { list-style: none; margin: 0; padding: 0; }
.c-snap__list > li { border-top: var(--border-hairline) solid var(--color-rule-subtle); }
.c-snap__h { margin: 0; font: inherit; }
.c-snap__btn { all: unset; box-sizing: border-box; width: 100%; cursor: pointer; display: grid; grid-template-columns: var(--snap-ico) minmax(0, 1fr); column-gap: var(--snap-gap); align-items: start; padding: var(--space-4) 0; transition: background-color 160ms linear; }
.c-snap__btn:hover { background: rgb(30 74 55 / .05); }
.c-snap__btn:focus-visible { outline: 2px solid var(--color-focus); outline-offset: 2px; }
.c-snap__ico { grid-column: 1; grid-row: 1; position: relative; width: var(--snap-ico); height: var(--snap-hl); }
.c-snap__ico::before, .c-snap__ico::after { content: ""; position: absolute; left: 50%; top: 50%; background: var(--color-accent); transition: transform 160ms ease-out; }
.c-snap__ico::before { width: 14px; height: 2px; margin: -1px 0 0 -7px; }
.c-snap__ico::after { width: 2px; height: 14px; margin: -7px 0 0 -1px; }
.c-snap__btn[aria-expanded=true] .c-snap__ico::after { transform: scaleY(0); }
.c-snap__t { grid-column: 2; grid-row: 1; max-width: 21em; font: 800 var(--snap-h)/var(--snap-hl) var(--font-display); letter-spacing: -.025em; color: var(--color-text); text-wrap: balance; }
.c-snap__btn[aria-expanded=true] .c-snap__t, .c-snap__btn:hover .c-snap__t { color: var(--color-accent); }
.c-snap__panel { padding: var(--space-2) 0 var(--space-4) calc(var(--snap-ico) + var(--snap-gap)); }
.c-snap__panel[hidden] { display: none; }
.c-snap__panel p { font: 400 var(--snap-b)/var(--snap-bl) var(--font-text); color: var(--color-text-muted); margin: 0; max-width: 62ch; }
.c-snap__panel strong { color: var(--color-text); }
/* The last row has no bottom padding, so the space under it equals the space above the kicker */
.c-snap__list > li:last-child .c-snap__btn, .c-snap__list > li:last-child .c-snap__panel { padding-bottom: 0; }
@media (prefers-reduced-motion: reduce) { .c-snap__ico::before, .c-snap__ico::after, .c-snap__btn { transition: none; } }
"""
block = re.search(r'/\* -+ Snapshot: accordion.*?(?=/\* -+ Decisions -+ \*/)', css, re.S)
assert block, 'snapshot css block not found'
css = css.replace(block.group(0), NEW)

# Section spacing under 1024 follows the section-gap token (48 at mobile, 64 at 768), as in the Figma frames.
css, a = re.subn(r'  \.c-cs-snap \+ \* \{ margin-top: var\(--space-12\) !important; \}\n', '', css)
css, b = re.subn(r'  \.c-cs-content > \* \+ \* \{ margin-top: var\(--space-8\); \}\n(?=  \.c-cs-final__media)', '', css)
css, c = re.subn(r'@media \(min-width: 768px\) and \(max-width: 1023\.98px\) \{ \.c-cs-content > \* \+ \* \{ margin-top: var\(--space-8\); \} \}\n', '', css)
assert (a, b, c) == (1, 1, 1), (a, b, c)

open(html_p, 'w').write(html); open(css_p, 'w').write(css)
print('applied: marketplace.html, assets/case.css')

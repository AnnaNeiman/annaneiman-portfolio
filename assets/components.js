// Component behavior. No dependencies. Each component opts in with a data attribute.
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Nav: disclosure menu on small screens */
function initNav(nav) {
  const btn = nav.querySelector('[data-nav-toggle]');
  if (!btn) return;
  const close = () => { nav.removeAttribute('data-open'); btn.setAttribute('aria-expanded', 'false'); };
  btn.addEventListener('click', () => {
    const open = nav.hasAttribute('data-open');
    if (open) close(); else { nav.setAttribute('data-open', ''); btn.setAttribute('aria-expanded', 'true'); }
  });
  nav.addEventListener('keydown', (e) => { if (e.key === 'Escape') { close(); btn.focus(); } });
  document.addEventListener('click', (e) => { if (!nav.contains(e.target)) close(); });
}

/* Tabs: WAI-ARIA tabs with roving tabindex, arrows, Home and End.
   One indicator slides under the selected tab, and the bio cross-fades with a small rise.
   Shelf tabs (.c-shelf__row) keep their own lift and skip the indicator. */
function initTabs(root) {
  const tabs = [...root.querySelectorAll('[role=tab]')];
  const slides = !root.classList.contains('c-shelf__row');
  let bar;
  if (slides) {
    bar = document.createElement('span');
    bar.className = 'c-tabs__indicator';
    bar.setAttribute('aria-hidden', 'true');
    root.append(bar);
    root.classList.add('has-indicator');
  }
  const place = (tab, instant) => {
    if (!bar) return;
    if (instant) bar.style.transition = 'none';
    bar.style.setProperty('--x', `${tab.offsetLeft}px`);
    bar.style.setProperty('--y', `${tab.offsetTop + tab.offsetHeight}px`);
    bar.style.setProperty('--w', `${tab.offsetWidth}px`);
    if (instant) { void bar.offsetWidth; bar.style.transition = ''; }
  };
  let current = -1;
  const select = (i, focus, instant) => {
    tabs.forEach((t, j) => {
      const on = i === j;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      const panel = document.getElementById(t.getAttribute('aria-controls'));
      if (on) panel.removeAttribute('data-inactive'); else panel.setAttribute('data-inactive', '');
      panel.setAttribute('aria-hidden', String(!on));
    });
    place(tabs[i], instant);
    current = i;
    if (focus) tabs[i].focus();
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(i));
    t.addEventListener('keydown', (e) => {
      const n = tabs.length;
      const next = { ArrowRight: (i + 1) % n, ArrowLeft: (i + n - 1) % n, Home: 0, End: n - 1 }[e.key];
      if (next != null) { e.preventDefault(); select(next, true); }
    });
  });
  select(Math.max(0, tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true')), false, true);
  // Keep the indicator under its tab when the layout changes (fonts loading, resizing, wrapping).
  const replace = () => current >= 0 && place(tabs[current], true);
  document.fonts?.ready.then(replace);
  if ('ResizeObserver' in window) new ResizeObserver(replace).observe(root);
}

/* Tape measure: pulls out once when in view, reads inches on hover and touch */
const EIGHTHS = ['', '⅛', '¼', '⅜', '½', '⅝', '¾', '⅞'];
function initTape(tape) {
  const read = tape.querySelector('.c-tape__read');
  const show = (x) => {
    const r = tape.getBoundingClientRect();
    const px = Math.max(0, Math.min(x - r.left, r.width));
    const e = Math.round((px / 96) * 8), whole = Math.floor(e / 8), frac = EIGHTHS[e % 8];
    read.textContent = `${whole || !frac ? whole : ''}${whole && frac ? ' ' : ''}${frac} in`;
    tape.style.setProperty('--at', `${px}px`);
    tape.classList.add('is-reading');
  };
  tape.addEventListener('pointermove', (e) => show(e.clientX));
  tape.addEventListener('pointerdown', (e) => show(e.clientX));
  tape.addEventListener('pointerleave', () => tape.classList.remove('is-reading'));
  if (reduced) return;
  // Motion styles. data-tape-motion on the tape or on <body>: "pull" (long roll-out), "tug" (measure twice, ship once), "short" (last inch).
  // All three run on continuous curves (a sine for the tugs, a damped spring for every settle), so nothing starts or stops abruptly.
  const mode = () => tape.dataset.tapeMotion || document.body.dataset.tapeMotion || 'pull';
  const root = getComputedStyle(document.documentElement);
  const ms = (name, fallback) => parseFloat(root.getPropertyValue(name)) || fallback;
  const easeOut = (t) => 1 - (1 - t) ** 3;
  const set = (out, tug = 0) => { tape.style.setProperty('--out', `${out.toFixed(2)}%`); tape.style.setProperty('--tug', `${tug.toFixed(2)}px`); };
  // Damped spring toward a target. stiffness and damping tuned for a soft, fluid settle with one gentle overshoot.
  const spring = ({ from, to, velocity = 0, stiffness = 120, damping = 14, apply, done }) => {
    let x = from, v = velocity, last;
    const step = (ts) => {
      const dt = Math.min(((ts - (last ?? ts)) || 16) / 1000, 1 / 30); last = ts;
      v += (-stiffness * (x - to) - damping * v) * dt;
      x += v * dt;
      apply(x);
      if (Math.abs(x - to) > 0.01 || Math.abs(v) > 0.01) requestAnimationFrame(step); else { apply(to); done && done(); }
    };
    requestAnimationFrame(step);
  };
  // Run fn(t) for t from 0 to 1 over dur, then call next.
  const tween = (dur, fn, next) => {
    let start;
    const step = (ts) => { start ??= ts; const t = Math.min((ts - start) / dur, 1); fn(t); if (t < 1) requestAnimationFrame(step); else next && next(); };
    requestAnimationFrame(step);
  };
  // Short pull, built on the Web Animations API so it runs smoothly: the hook moves with transform
  // (no layout each frame), the ticks reveal with clip-path, both on one easing. It waits a beat after
  // coming into view, pulls the last 15% out, eases past the end by a hair and settles once.
  let shortAnims = null;
  const shortPull = () => {
    shortAnims?.forEach((a) => a.cancel());
    const ticks = tape.querySelector('.c-tape__ticks'), hook = tape.querySelector('.c-tape__hook');
    const width = tape.getBoundingClientRect().width, from = 0.85, gap = width * (1 - from);
    const timing = { duration: ms('--motion-duration-tape-pull', 2000), delay: 250, easing: root.getPropertyValue('--motion-easing-goo').trim() || 'ease-out', fill: 'both' };
    set(100, 0);
    shortAnims = [
      ticks.animate([{ clipPath: `inset(0 calc(${(1 - from) * 100}% + 2px) 0 0)` }, { clipPath: 'inset(0 2px 0 0)' }], timing),
      hook.animate([{ transform: `translateX(${-gap}px)` }, { transform: 'translateX(0)' }], timing),
    ];
    return shortAnims;
  };
  tape._reset = () => {
    const m = mode();
    if (m === 'short') { shortPull().forEach((a) => a.pause()); return; }
    shortAnims?.forEach((a) => a.cancel()); shortAnims = null;
    set(m === 'tug' ? 100 : 0, 0);
  };
  tape._play = () => {
    const m = mode();
    if (m === 'tug') {
      // Two smooth tugs on the hook (one sine wave, two bumps), then a soft spring snap into place.
      const tug = 4;
      tween(900, (t) => set(100, tug * Math.sin(Math.PI * 2 * t) ** 2),
        () => spring({ from: 0, to: 0, velocity: 90, stiffness: 180, damping: 16, apply: (x) => set(100, x) }));
    } else if (m === 'short') {
      shortPull();
    } else {
      // The long pull: slow roll toward the end, then the spring takes over for the settle.
      const pull = ms('--motion-duration-signature', 6000);
      tween(pull, (t) => set(97 * easeOut(t), 0), () => spring({ from: 97, to: 100, velocity: 12, stiffness: 120, damping: 12, apply: (x) => set(x, 0) }));
    }
  };
  tape._reset();
}

/* Reveal once in view: tapes, stat tapes, the pencil underline */
function initReveal() {
  const targets = document.querySelectorAll('[data-tape], [data-reveal]');
  const play = (el) => { if (el._play) el._play(); else el.classList.add('is-shown'); };
  if (reduced || !('IntersectionObserver' in window)) { targets.forEach((el) => (el._play ? null : el.classList.add('is-shown'))); return; }
  // Tapes start the moment any part is on screen, so the slow pull-out gets seen. Everything else waits until 60% is in view.
  const watch = (threshold) => new IntersectionObserver((entries, obs) => entries.forEach((e) => {
    if (e.isIntersecting) { play(e.target); obs.unobserve(e.target); }
  }), { threshold });
  const early = watch(0), late = watch(0.6);
  targets.forEach((el) => (el.matches("[data-tape]") ? early : late).observe(el));
}

/* Photo slots: use the file when it exists, keep the labeled placeholder when it doesn't */
function initPhotos() {
  document.querySelectorAll('[data-photo]').forEach((slot) => {
    const img = new Image();
    img.alt = slot.dataset.alt || '';
    img.onload = () => slot.replaceChildren(img);
    img.src = slot.dataset.photo;
  });
}

document.querySelectorAll('[data-nav]').forEach(initNav);
document.querySelectorAll('[data-tabs]').forEach(initTabs);
document.querySelectorAll('[data-tape]').forEach(initTape);
initReveal();
initPhotos();

/* Sticky header: mark it once the page has scrolled, so the hairline can show */
document.querySelectorAll('.c-header--sticky').forEach((h) => {
  const mark = () => h.toggleAttribute('data-stuck', window.scrollY > 0);
  mark();
  window.addEventListener('scroll', mark, { passive: true });
});


/* Rejected vs. shipped swimlane. Under 768 the two cards scroll sideways; this adds the position text, the Previous and Next
   buttons and the edge fade state. The row only becomes a focusable region while it actually scrolls. */
const SVG_NS = 'http://www.w3.org/2000/svg';
function chevron(d) { const s = document.createElementNS(SVG_NS, 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false'); const p = document.createElementNS(SVG_NS, 'path'); p.setAttribute('d', d); s.appendChild(p); return s; }
function initLane(track) {
  const cards = [...track.children].filter((el) => el.matches('.c-card'));
  if (cards.length < 2) return;
  const lane = document.createElement('div'); lane.className = 'c-cs-lane';
  const vp = document.createElement('div'); vp.className = 'c-cs-lane__vp';
  track.replaceWith(lane); lane.appendChild(vp); vp.appendChild(track);
  const names = cards.map((c) => (c.querySelector('figcaption b') || { textContent: '' }).textContent.replace(/\.$/, '').trim());
  const bar = document.createElement('div'); bar.className = 'c-cs-lane__bar'; bar.hidden = true;
  const label = document.createElement('p'); label.className = 'c-cs-lane__label t-caption'; label.setAttribute('aria-live', 'polite');
  const mk = (cls, text, d) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'c-cs-lane__btn'; b.setAttribute('aria-label', text); b.appendChild(chevron(d)); return b; };
  const prev = mk('prev', 'Previous, ' + names[0] + ' design', 'M14 6l-6 6 6 6');
  const next = mk('next', 'Next, ' + names[1] + ' design', 'M10 6l6 6-6 6');
  bar.append(label, prev, next); lane.appendChild(bar);
  let idx = 0;
  const scrolls = () => track.scrollWidth > track.clientWidth + 1;
  const update = () => {
    const on = scrolls(); bar.hidden = !on;
    if (on) { track.tabIndex = 0; track.setAttribute('role', 'region'); track.setAttribute('aria-label', names.join(' and ') + ' designs'); }
    else { track.removeAttribute('tabindex'); track.removeAttribute('role'); track.removeAttribute('aria-label'); vp.removeAttribute('data-edge'); return; }
    const max = track.scrollWidth - track.clientWidth, x = track.scrollLeft;
    vp.dataset.edge = x <= 1 ? 'start' : x >= max - 1 ? 'end' : 'mid';
    idx = x >= max - 1 ? cards.length - 1 : cards.reduce((b, c, i) => (Math.abs(c.offsetLeft - x) < Math.abs(cards[b].offsetLeft - x) ? i : b), 0);
    label.textContent = (idx + 1) + ' of ' + cards.length + ' \u00b7 ' + (idx === 0 ? 'Swipe or use arrows' : names[idx]);
    prev.setAttribute('aria-disabled', idx === 0); next.setAttribute('aria-disabled', idx === cards.length - 1);
  };
  const go = (i) => { const t = Math.max(0, Math.min(cards.length - 1, i)); track.scrollTo({ left: cards[t].offsetLeft - cards[0].offsetLeft, behavior: reduced ? 'auto' : 'smooth' }); };
  prev.addEventListener('click', () => { if (idx > 0) go(idx - 1); });
  next.addEventListener('click', () => { if (idx < cards.length - 1) go(idx + 1); });
  track.addEventListener('scroll', update, { passive: true });
  if ('ResizeObserver' in window) new ResizeObserver(update).observe(track); else window.addEventListener('resize', update);
  update();
}

/* Case study section bar and contents sheet (under 1024). Reads the rail links, tracks the current section, fills the
   progress line, and opens the native dialog. The rail stays the markup of record, and it shows when JS is off. */
function initCaseNav(bar) {
  const sheet = document.querySelector('[data-cs-sheet]'); const rail = document.querySelectorAll('#rail a');
  if (!sheet || !rail.length) return;
  const items = [...rail].map((a) => ({ id: a.getAttribute('href'), num: a.children[0].textContent, name: a.children[1].textContent, el: document.querySelector(a.getAttribute('href')) })).filter((i) => i.el);
  const btn = bar.querySelector('button'), list = sheet.querySelector('ol'), grid = document.querySelector('.c-cs'), fill = bar;
  items.forEach((it) => { const li = document.createElement('li'); li.innerHTML = '<a href="' + it.id + '"><span class="t-label">' + it.num + '</span><span class="t-body-sm">' + it.name + '</span><em class="t-caption"></em></a>'; list.appendChild(li); it.link = li.querySelector('a'); });
  grid.classList.add('c-cs--bar'); bar.hidden = false;
  let cur = -1;
  const sync = () => {
    const off = bar.offsetHeight + 24; let c = 0;
    items.forEach((it, i) => { if (it.el.getBoundingClientRect().top <= off) c = i; });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) c = items.length - 1;
    const start = grid.getBoundingClientRect().top + window.scrollY, span = grid.offsetHeight - window.innerHeight;
    bar.style.setProperty('--p', Math.max(0, Math.min(1, (window.scrollY - start + bar.offsetHeight) / Math.max(1, span))).toFixed(3));
    if (c === cur) return; cur = c; const it = items[c];
    bar.querySelector('[data-bar-n]').textContent = it.num; bar.querySelector('[data-bar-name]').textContent = it.name; bar.querySelector('[data-bar-pos]').textContent = (c + 1) + ' of ' + items.length;
    btn.setAttribute('aria-label', 'Contents. ' + it.name + ', ' + (c + 1) + ' of ' + items.length);
    items.forEach((x, i) => { if (i === c) x.link.setAttribute('aria-current', 'true'); else x.link.removeAttribute('aria-current'); x.link.querySelector('em').textContent = i === c ? 'Current' : ''; });
  };
  window.addEventListener('scroll', sync, { passive: true }); window.addEventListener('resize', sync); sync();
  btn.addEventListener('click', () => { sheet.showModal(); btn.setAttribute('aria-expanded', 'true'); });
  const shut = () => { sheet.close(); };
  sheet.addEventListener('close', () => btn.setAttribute('aria-expanded', 'false'));
  sheet.querySelector('.c-cs-sheet__x').addEventListener('click', shut);
  sheet.addEventListener('click', (e) => { if (e.target === sheet) shut(); });
  list.addEventListener('click', () => sheet.close());
}
document.querySelectorAll('[data-lane]').forEach(initLane);
document.querySelectorAll('[data-cs-bar]').forEach(initCaseNav);

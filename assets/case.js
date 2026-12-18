/* Case study page behavior. Progressive enhancement: the page reads and scrolls without this file.
   - Snapshot accordion: whole row toggles, aria-expanded / aria-controls.
   - Swimlane: Prev / Next buttons and the "1 of 2" position text. The track scrolls natively.
   - Section bar and contents sheet: shows the current section, jumps, moves focus to the heading.
   - Hero demo pause. Starts paused under prefers-reduced-motion. */
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  /* Snapshot accordion. Markup ships every row open (no-JS baseline). Rows whose button says aria-expanded="false" close here. */
  document.querySelectorAll('[data-acc]').forEach((list) => {
    list.querySelectorAll('.c-cs-acc__btn').forEach((b) => {
      const p = document.getElementById(b.getAttribute('aria-controls'));
      p.hidden = b.getAttribute('aria-expanded') !== 'true';
      b.disabled = false;
      b.addEventListener('click', () => {
        const open = b.getAttribute('aria-expanded') === 'true';
        b.setAttribute('aria-expanded', String(!open));
        p.hidden = open;
      });
    });
  });
  /* Swimlane */
  document.querySelectorAll('[data-cs-lane]').forEach((lane) => {
    const track = lane.querySelector('.c-cs-lane__track');
    const cards = [...track.querySelectorAll('li')];
    const pos = lane.querySelector('[data-lane-pos]');
    const prev = lane.querySelector('[data-lane-prev]');
    const next = lane.querySelector('[data-lane-next]');
    const hint = pos.textContent.trim();
    const hintTail = hint.includes('·') ? hint.split('·').slice(1).join('·').trim() : '';
    let idx = 0;
    const setDisabled = (btn, other, off) => {
      if (btn.disabled === off) return;
      const had = document.activeElement === btn;
      btn.disabled = off;
      /* preventScroll: focusing a button in a sticky bar otherwise scrolls the page to the bar's unstuck spot. */
      if (off && had) other.focus({ preventScroll: true });
    };
    const update = () => {
      const max = track.scrollWidth - track.clientWidth;
      const x = track.scrollLeft;
      const scrolls = max > 1;
      prev.hidden = next.hidden = !scrolls;
      if (scrolls) track.tabIndex = 0; else track.removeAttribute('tabindex');
      lane.dataset.edge = !scrolls || x >= max - 1 ? 'end' : 'mid';
      idx = x >= max - 1 ? cards.length - 1 : cards.reduce((b, c, i) => (Math.abs(c.offsetLeft - cards[0].offsetLeft - x) < Math.abs(cards[b].offsetLeft - cards[0].offsetLeft - x) ? i : b), 0);
      /* Cards not fully in view get data-peek. Clicking one brings it in (see the click handler below). */
      cards.forEach((c) => {
        const rel = c.offsetLeft - cards[0].offsetLeft - x;
        if (scrolls && (rel < -1 || rel + c.offsetWidth > track.clientWidth + 1)) c.dataset.peek = ''; else delete c.dataset.peek;
      });
      pos.textContent = `${idx + 1} of ${cards.length}${hintTail ? ' · ' + hintTail : ''}`;
      setDisabled(prev, next, idx === 0);
      setDisabled(next, prev, idx === cards.length - 1);
    };
    const go = (i) => {
      const t = Math.max(0, Math.min(cards.length - 1, i));
      track.scrollTo({ left: cards[t].offsetLeft - cards[0].offsetLeft, behavior: reduced.matches ? 'instant' : 'smooth' });
    };
    /* Mouse and touch shortcut: click a partly hidden card to bring it into view. Keyboard users have the arrow keys and the
       Previous and Next buttons. A text selection drag doesn't count as a click. */
    cards.forEach((c, i) => c.addEventListener('click', () => {
      if (!('peek' in c.dataset)) return;
      const sel = getSelection();
      if (sel && !sel.isCollapsed) return;
      go(i);
    }));
    prev.addEventListener('click', () => go(idx - 1));
    next.addEventListener('click', () => go(idx + 1));
    track.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(idx + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(idx - 1); }
    });
    track.addEventListener('scroll', update, { passive: true });
    if ('ResizeObserver' in window) new ResizeObserver(update).observe(track); else addEventListener('resize', update);
    update();
  });
  /* Jump links move focus to the target heading */
  const jump = (id) => {
    const sec = document.getElementById(id);
    if (!sec) return;
    sec.scrollIntoView({ behavior: reduced.matches ? 'auto' : 'smooth', block: 'start' });
    const h = sec.querySelector('h2');
    if (h) h.focus({ preventScroll: true });
    history.replaceState(null, '', '#' + id);
  };
  document.querySelectorAll('[data-jump]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); jump(a.getAttribute('href').slice(1)); }));

  /* Section bar and sheet */
  const bar = document.querySelector('[data-cs-bar]');
  const sheet = document.querySelector('[data-cs-sheet]');
  const secs = [...document.querySelectorAll('[data-cs-sec]')];
  if (bar && sheet && secs.length) {
    bar.hidden = false;
    const btn = bar.querySelector('button');
    const n = bar.querySelector('[data-bar-n]'), name = bar.querySelector('[data-bar-name]'), posEl = bar.querySelector('[data-bar-pos]');
    const fill = bar.querySelector('[data-bar-fill]');
    const links = [...sheet.querySelectorAll('a[data-sec]')];
    let cur = -1, target = null;
    const sync = () => {
      const line = bar.offsetHeight + 24;
      let c = 0;
      secs.forEach((s, i) => { if (s.getBoundingClientRect().top <= line) c = i; });
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) c = secs.length - 1;
      if (c === cur) return;
      cur = c;
      const s = secs[c];
      n.textContent = s.dataset.num; name.textContent = s.dataset.nav; posEl.textContent = `${c + 1} of ${secs.length}`;
      fill.parentElement.style.setProperty('--p', ((c + 1) / secs.length).toFixed(4));
      fill.style.setProperty('--p', ((c + 1) / secs.length).toFixed(4));
      btn.setAttribute('aria-label', `${s.dataset.num} ${s.dataset.nav}, ${c + 1} of ${secs.length}. Open contents`);
      links.forEach((a, i) => (i === c ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    };
    addEventListener('scroll', sync, { passive: true }); addEventListener('resize', sync); sync();
    btn.addEventListener('click', () => { sheet.showModal(); btn.setAttribute('aria-expanded', 'true'); sheet.querySelector('#cs-sheet-h').focus(); });
    sheet.addEventListener('close', () => { btn.setAttribute('aria-expanded', 'false'); if (target) { const t = target; target = null; setTimeout(() => jump(t), 0); } else btn.focus(); });
    sheet.querySelector('[data-sheet-close]').addEventListener('click', () => sheet.close());
    sheet.addEventListener('click', (e) => { if (e.target === sheet) sheet.close(); });
    links.forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); target = a.dataset.sec; sheet.close(); }));
  }

  /* Hero demo pause. The progress line runs only while playing. Starts paused under prefers-reduced-motion and follows changes. */
  document.querySelectorAll('[data-cs-demo]').forEach((demo) => {
    const b = demo.querySelector('[data-demo-pause]');
    const iconPause = b.querySelector('[data-icon-pause]'), iconPlay = b.querySelector('[data-icon-play]');
    const set = (paused) => {
      demo.toggleAttribute('data-paused', paused);
      b.setAttribute('aria-label', paused ? 'Play carousel' : 'Pause carousel');
      iconPause.toggleAttribute('hidden', paused); iconPlay.toggleAttribute('hidden', !paused);
    };
    b.hidden = false;
    set(reduced.matches);
    reduced.addEventListener('change', (e) => { if (e.matches) set(true); });
    b.addEventListener('click', () => set(!demo.hasAttribute('data-paused')));
    /* Clickable steps. Each progress line becomes a button that jumps to its step and pauses, so the step stays put
       (W3C carousel pattern: a reader's choice stops rotation). While playing, each line fills and hands off to the next,
       looping, and the Pause button stops it (WCAG 2.2.2). The step name is announced only while paused (aria-live off while rotating). */
    const names = (demo.dataset.steps || '').split('|').filter(Boolean);
    const prog = demo.querySelector('.c-cs-demo__prog'), lines = [...prog.querySelectorAll('i')];
    if (names.length !== lines.length) return;
    const stepBox = demo.querySelector('.c-cs-demo__step'), num = stepBox.querySelector('b'), label = stepBox.querySelector('span');
    const preview = demo.querySelector('.c-cs-demo__preview');
    prog.removeAttribute('aria-hidden'); prog.setAttribute('role', 'group'); prog.setAttribute('aria-label', 'Demo steps');
    const segs = lines.map((line, k) => {
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'c-cs-demo__seg';
      btn.setAttribute('aria-label', `Step ${k + 1} of ${lines.length}, ${names[k]}`);
      line.replaceWith(btn); btn.appendChild(line);
      return btn;
    });
    let cur = 0;
    const show = (k, picked) => {
      cur = k;
      lines.forEach((line, j) => {
        line.removeAttribute('data-on'); line.removeAttribute('data-picked'); line.toggleAttribute('data-done', j < k);
        segs[j].toggleAttribute('aria-current', j === k); if (j === k) segs[j].setAttribute('aria-current', 'step');
      });
      void lines[k].offsetWidth; /* restart the fill */
      lines[k].setAttribute('data-on', ''); lines[k].toggleAttribute('data-picked', !!picked);
      num.textContent = String(k + 1).padStart(2, '0'); label.textContent = names[k];
      preview.setAttribute('aria-label', preview.getAttribute('aria-label').replace(/step \d+: [^.]*\./, `step ${k + 1}: ${names[k]}.`));
    };
    const live = () => stepBox.setAttribute('aria-live', demo.hasAttribute('data-paused') ? 'polite' : 'off');
    new MutationObserver(() => { live(); if (!demo.hasAttribute('data-paused') && lines[cur].hasAttribute('data-picked')) show(cur); })
      .observe(demo, { attributes: true, attributeFilter: ['data-paused'] });
    live(); show(0);
    prog.addEventListener('animationend', (e) => { if (!demo.hasAttribute('data-paused') && e.target === lines[cur]) show((cur + 1) % lines.length); });
    segs.forEach((btn, k) => btn.addEventListener('click', () => { set(true); show(k, true); }));
  });
})();

// Pages arrive complete from the build; this adds sealing, filtering, the digest and the background.
(function () {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const all = (s) => document.querySelectorAll(s);

  /* ---------- filters: works by type, writing by topic (#research, #topic:Name) ---------- */
  function mark(chips, current) {
    chips.forEach((a) => {
      if (a === current) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  }

  function filter() {
    let wanted = '';
    try { wanted = decodeURIComponent(location.hash.slice(1)); } catch (e) { /* show everything */ }

    const filters = [...all('#filters a')];
    if (filters.length) {
      const chip = filters.find((a) => a.dataset.filter === wanted) || filters[0];
      mark(filters, chip);
      let shown = 0;
      all('.work').forEach((el) => {
        el.hidden = chip !== filters[0] && !el.dataset.types.split(' ').includes(chip.dataset.filter);
        if (!el.hidden) shown++;
      });
      $('#works-empty').hidden = shown > 0;
    }

    const topics = [...all('#topics a')];
    if (topics.length) {
      const topic = wanted.startsWith('topic:') ? wanted.slice(6) : '';
      const chip = topics.find((a) => a.dataset.topic === topic) || topics[0];
      mark(topics, chip);
      all('#post-list li[data-categories]').forEach((li) => {
        const name = chip.dataset.topic;
        li.hidden = !!name && !li.dataset.categories.split('|').some((c) => c === name || c.startsWith(`${name}/`));
      });
      $('#topic-note').textContent = chip.dataset.note || '';
      $('#topic-note').hidden = !chip.dataset.note;
    }

    // A filtered-out entry cannot be scrolled to; an entry link must always be visible.
    if (location.hash.startsWith('#work-')) document.getElementById(location.hash.slice(1))?.scrollIntoView();
    digest();
  }

  /* ---------- footer: real SHA-256 of the visible plaintext ---------- */
  // Reads the plaintext copy of sealed elements, so sealing does not change the digest.
  function plainText(node) {
    if (node.nodeType === 3) return node.data;
    if (node.nodeType !== 1 || node.hidden) return '';
    const copy = node.querySelector(':scope > .sr-only');
    if (copy) return copy.textContent;
    return [...node.childNodes].map(plainText).join('');
  }
  async function digest() {
    if (!window.crypto?.subtle) return;
    const text = plainText($('.view')).replace(/\s+/g, ' ').trim();
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    $('#digest').textContent = [...new Uint8Array(hash)].slice(0, 12).map((b) => b.toString(16).padStart(2, '0')).join('') + '…';
  }

  /* ---------- background: faint hex field lit by the cursor ---------- */
  function field() {
    const canvas = $('#field');
    const ctx = canvas.getContext('2d');
    const CELL = 26;
    let cells = [], w, h, mx = -999, my = -999, queued = false;
    function draw() {
      queued = false;
      ctx.clearRect(0, 0, w, h);
      for (const c of cells) {
        const near = Math.max(0, 1 - Math.hypot(c.x - mx, c.y - my) / 170);
        ctx.fillStyle = `rgba(179,166,132,${0.035 + near * 0.32})`;
        ctx.fillText(c.v, c.x, c.y);
      }
    }
    const redraw = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
    const hex = () => '0123456789ABCDEF'[Math.random() * 16 | 0];
    function resize() {
      const dpr = devicePixelRatio || 1;
      w = innerWidth; h = innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.font = '11px monospace';
      cells = [];
      for (let y = CELL; y < h + CELL; y += CELL)
        for (let x = 8; x < w; x += CELL) cells.push({ x, y, v: hex() });
      redraw();
    }
    addEventListener('resize', resize);
    addEventListener('pointermove', (e) => {
      mx = e.clientX; my = e.clientY;
      for (const c of cells) if (Math.hypot(c.x - mx, c.y - my) < 60 && Math.random() < 0.08) c.v = hex();
      redraw();
    }, { passive: true });
    resize();
  }

  /* ---------- wiring ---------- */
  // Seal leaf blocks of an article only, so sealed elements never nest. Code stays readable.
  all('.prose :is(h1, h2, h3, h4, h5, h6, p, li, th, td)').forEach((n) => {
    if (!n.querySelector('p, ul, ol, pre, table, blockquote, img, input') && n.textContent.trim()) n.setAttribute('data-seal', '');
  });

  const toggle = $('#toggle');
  function setSealed(on) {
    Seal.setSealed(on);
    toggle.textContent = on ? 'Decrypt' : 'Reseal';
    toggle.classList.toggle('is-sealed', on);
    toggle.title = on ? 'Restore all plaintext' : 'Scramble the text on this site; hover to decrypt';
    $('#seal-status').textContent = on ? 'Text sealed. Hover or focus to decrypt, or use the Decrypt button.' : 'All text restored.';
  }
  toggle.addEventListener('click', () => setSealed(!Seal.isSealed()));

  // Sealing follows you through links within the site; a reload or a new visit starts readable.
  addEventListener('click', (e) => {
    const link = e.target.closest?.('a[href]');
    if (!Seal.isSealed() || !link || link.target || link.origin !== location.origin || link.pathname === location.pathname) return;
    if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    try { sessionStorage.setItem('seal', '1'); } catch (err) { /* storage blocked */ }
  });

  $('#print')?.addEventListener('click', () => print());

  // Address is assembled here so simple scrapers do not pick it up from the HTML.
  const email = ['fmendoz7', 'asu.edu'].join('@');
  all('.email').forEach((n) => { n.textContent = email; });

  field();
  Seal.scan(document);
  try {
    if (sessionStorage.getItem('seal')) {
      sessionStorage.removeItem('seal');
      setSealed(true);
    }
  } catch (e) { /* storage blocked */ }
  addEventListener('hashchange', filter);
  filter();
})();

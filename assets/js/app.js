(function () {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const TABS = ['blog', 'research', 'projects', 'media', 'cv', 'about', 'links'];
  const TITLE = 'Francis Mendoza';
  const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- Markdown ---------- */
  const encodePath = (p) => p.split('/').map(encodeURIComponent).join('/');
  function renderMarkdown(source, slug) {
    const body = source.replace(/^\uFEFF/, '').replace(/\r/g, '').replace(/^---\n[\s\S]*?\n---\n/, '');
    const tpl = document.createElement('template');
    tpl.innerHTML = marked.parse(body, { gfm: true });
    const doc = tpl.content;
    // The page header already shows the title.
    const first = doc.firstElementChild;
    if (first?.tagName === 'H1') first.remove();
    // Relative paths are relative to the post's folder; links to other posts become routes.
    const relative = (u) => u && !/^([a-z][a-z0-9+.-]*:|\/|#)/i.test(u);
    const base = new URL(`blog/${encodePath(slug)}`, location.origin + location.pathname);
    const root = new URL('blog/', base.href.slice(0, base.href.lastIndexOf('/blog/') + 1)).href;
    doc.querySelectorAll('img[src]').forEach((n) => {
      const src = n.getAttribute('src');
      if (relative(src)) n.setAttribute('src', new URL(src, base).href);
    });
    doc.querySelectorAll('a[href]').forEach((n) => {
      const href = n.getAttribute('href');
      if (!relative(href)) return;
      const url = new URL(href, base).href;
      const post = url.startsWith(root) && url.slice(root.length).match(/^(.+)\.md$/i);
      n.setAttribute('href', post ? `#/blog/${encodeURIComponent(decodeURIComponent(post[1]))}` : url);
    });
    // Seal leaf blocks only, so sealed elements never nest. Code stays readable.
    doc.querySelectorAll('h1, h2, h3, h4, h5, h6, p, li, th, td').forEach((n) => {
      if (!n.querySelector('p, ul, ol, pre, table, blockquote, img, input') && n.textContent.trim()) n.setAttribute('data-seal', '');
    });
    const wrap = document.createElement('div');
    wrap.className = 'prose';
    wrap.append(doc);
    return wrap.outerHTML;
  }

  /* ---------- blog ---------- */
  let postsPromise;
  const loadPosts = () => postsPromise || (postsPromise = fetch('blog/index.json', { cache: 'no-cache' })
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then((list) => list.sort((a, b) => b.date.localeCompare(a.date)))
    .catch((e) => { postsPromise = null; throw e; }));

  let categoryPromise;
  const loadCategories = () => categoryPromise || (categoryPromise = fetch('blog/categories.json', { cache: 'no-cache' })
    .then((r) => (r.ok ? r.json() : []))
    .catch(() => []));

  // A topic includes its subtopics: "Cryptography" matches "Cryptography/PQC".
  const inTopic = (post, topic) => (post.categories || []).some((c) => c === topic || c.startsWith(`${topic}/`));

  let listedTopic;
  async function renderList(topic = '') {
    if (listedTopic === topic) return;
    const el = $('#post-list');
    try {
      const [posts, defined] = await Promise.all([loadPosts(), loadCategories()]);
      // Topics are whatever categories.json defines plus anything a post uses, with parents.
      const names = new Set(defined.map((c) => c.name));
      posts.flatMap((p) => p.categories || []).forEach((c) => {
        c.split('/').forEach((_, i, parts) => names.add(parts.slice(0, i + 1).join('/')));
      });
      const order = (n) => { const i = defined.findIndex((c) => c.name === n.split('/')[0]); return i < 0 ? defined.length : i; };
      const chip = (name, label, count) => `<a href="#/blog/${name ? `topic:${encodeURIComponent(name)}` : ''}"${name === topic ? ' aria-current="true"' : ''}>${escapeHtml(label)} <span>${count}</span></a>`;
      $('#topics').innerHTML = chip('', 'All', posts.length) + [...names]
        .sort((a, b) => order(a) - order(b) || a.localeCompare(b))
        .map((n) => chip(n, n.split('/').join(' / '), posts.filter((p) => inTopic(p, n)).length)).join('');
      const note = defined.find((c) => c.name === topic)?.description;
      $('#topic-note').textContent = note || '';
      $('#topic-note').hidden = !note;
      const shown = topic ? posts.filter((p) => inTopic(p, topic)) : posts;
      el.innerHTML = shown.map((p) => `
        <li><a href="#/blog/${encodeURIComponent(p.slug)}" data-group aria-label="${escapeHtml(p.title)}. ${escapeHtml(p.summary)}">
          <p class="meta"><span>${escapeHtml(p.date)}</span><span>${escapeHtml([...(p.categories || []), ...(p.tags || []).map((t) => `#${t}`)].join(' · '))}</span></p>
          <h3 data-seal>${escapeHtml(p.title)}</h3>
          <p data-seal>${escapeHtml(p.summary)}</p>
        </a></li>`).join('') || '<li class="muted">No dispatches filed here yet.</li>';
      listedTopic = topic;
      Seal.scan(el);
    } catch (e) {
      el.innerHTML = '<li class="muted">Could not load posts. If you opened this file directly, serve the folder instead: <code>python -m http.server</code></li>';
    }
  }

  let request = 0;
  async function renderPost(slug) {
    const el = $('#post');
    const mine = ++request;
    el.innerHTML = '<p class="muted">Decrypting…</p>';
    try {
      const post = (await loadPosts()).find((p) => p.slug === slug);
      if (!post) throw new Error('unknown post');
      const res = await fetch(`blog/${encodePath(slug)}.md`, { cache: 'no-cache' });
      if (!res.ok) throw new Error(res.status);
      const body = renderMarkdown(await res.text(), slug);
      if (mine !== request) return;
      el.innerHTML = `<a class="back" href="#/blog">← All dispatches</a>
        <p class="eyebrow">${escapeHtml([post.date, ...(post.categories || []), ...(post.tags || []).map((t) => `#${t}`)].join(' · '))}</p>
        <h1 data-seal>${escapeHtml(post.title)}</h1>
        ${body}`;
      document.title = `${post.title} · ${TITLE}`;
      Seal.scan(el);
      // The headline decrypts on arrival; the body decrypts as you hover over it.
      setTimeout(() => el.querySelector('h1')?.click(), 250);
    } catch (e) {
      if (mine !== request) return;
      el.innerHTML = '<a class="back" href="#/blog">← All dispatches</a><p>File not found.</p>';
    }
    digest();
  }

  /* ---------- routing ---------- */
  function route() {
    // Plain anchors such as the skip link are not routes.
    if (location.hash && !location.hash.startsWith('#/')) return;
    let [tab, slug] = location.hash.slice(2).split('/');
    if (!TABS.includes(tab)) tab = 'blog';
    request++;
    document.querySelectorAll('.view').forEach((v) => v.classList.toggle('active', v.dataset.view === tab));
    document.querySelectorAll('[data-tab]').forEach((a) => {
      if (a.dataset.tab === tab) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    document.title = tab === 'blog' ? `${TITLE} · Cryptographic Software Engineer`
      : `${{ research: 'Research', projects: 'Projects', media: 'Media', cv: 'CV', about: 'About Me', links: 'Links' }[tab]} · ${TITLE}`;
    const topic = slug?.startsWith('topic:') ? decodeURIComponent(slug.slice(6)) : '';
    const reading = tab === 'blog' && !!slug && !slug.startsWith('topic:');
    $('#blog-index').hidden = reading;
    $('#post').hidden = !reading;
    if (reading) renderPost(decodeURIComponent(slug));
    else if (tab === 'blog') renderList(topic).then(digest);
    scrollTo(0, 0);
    digest();
  }

  /* ---------- footer: real SHA-256 of the visible plaintext ---------- */
  async function digest() {
    if (!window.crypto?.subtle) return;
    const view = $('.view.active');
    const text = [...view.querySelectorAll('h1, h3, p, li')]
      .filter((n) => !n.closest('[hidden]'))
      .map((n) => (n.querySelector('.sr-only') || n).textContent).join('\n');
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
  const toggle = $('#toggle');
  const syncToggle = () => {
    toggle.textContent = Seal.isAllOpen() ? 'Reseal' : 'Decrypt all';
    toggle.setAttribute('aria-pressed', Seal.isAllOpen());
  };
  toggle.addEventListener('click', () => { Seal.setAll(!Seal.isAllOpen()); syncToggle(); });
  $('#print').addEventListener('click', () => print());
  $('.skip').addEventListener('click', (e) => { e.preventDefault(); $('#main').focus(); });

  // Address is assembled here so simple scrapers do not pick it up from the HTML.
  const email = ['fmendoz7', 'asu.edu'].join('@');
  document.querySelectorAll('.email').forEach((n) => {
    n.textContent = email;
    if (n.tagName === 'A') n.href = `mailto:${email}`;
  });
  $('#year').textContent = new Date().getFullYear();

  $('#link-list').innerHTML = (window.LINKS || []).map(({ label, url, note }) => {
    const inner = `<span class="name">${escapeHtml(label)}</span><span data-seal>${escapeHtml(note || '')}</span><span class="state">${url ? '↗' : 'pending'}</span>`;
    return url
      ? `<li><a class="card" data-group href="${escapeHtml(url)}" target="_blank" rel="noopener me">${inner}</a></li>`
      : `<li><div class="card empty" data-group tabindex="0">${inner}</div></li>`;
  }).join('');

  const external = (url) => `href="${escapeHtml(url)}" target="_blank" rel="noopener"`;
  $('#paper-list').innerHTML = (window.PAPERS || []).map((p) => `
    <li class="card" data-group tabindex="0">
      <p class="meta"><span>${escapeHtml(p.venue || '')}</span><span>${escapeHtml(p.year || '')}</span></p>
      <h3 data-seal>${escapeHtml(p.title)}</h3>
      ${p.authors ? `<p data-seal>${escapeHtml(p.authors)}</p>` : ''}
      ${p.note ? `<p class="tags">${escapeHtml(p.note)}</p>` : ''}
      ${(p.links || []).map((l) => `<a class="more" ${external(l.url)}>${escapeHtml(l.label)} ↗</a>`).join('')}
    </li>`).join('');
  const media = window.MEDIA || {};
  $('#video-list').innerHTML = (media.videos || []).map((v) => {
    const id = v.url.match(/(?:v=|youtu\.be\/)([\w-]{11})/)?.[1];
    return `<li><a class="card video" data-group ${external(v.url)} aria-label="${escapeHtml(v.title)}, video, ${escapeHtml(v.source)}">
      ${id ? `<img src="https://i.ytimg.com/vi/${id}/hqdefault.jpg" alt="" loading="lazy" width="480" height="360">` : ''}
      <p class="meta"><span>${escapeHtml(v.source)}</span><span>▶ Video</span></p>
      <h3 data-seal>${escapeHtml(v.title)}</h3></a></li>`;
  }).join('');
  $('#article-list').innerHTML = (media.articles || []).map((a) => `
    <li><a data-group ${external(a.url)} aria-label="${escapeHtml(a.title)}, ${escapeHtml(a.source)}">
      <p class="meta"><span>${escapeHtml(a.source)}</span><span>${escapeHtml(a.date || '')} ↗</span></p>
      <h3 data-seal>${escapeHtml(a.title)}</h3></a></li>`).join('');

  field();
  Seal.scan(document);
  syncToggle();
  addEventListener('hashchange', route);
  route();
})();

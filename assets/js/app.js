(function () {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const TABS = ['home', 'signals', 'works', 'writing', 'media', 'cv', 'about'];
  const TITLES = { signals: 'Signals', works: 'Works', writing: 'Writing', media: 'Media', cv: 'CV', about: 'About' };
  const TITLE = 'Francis Mendoza';
  const HOME_TITLE = `${TITLE} · Cryptographic Software Engineer`;
  const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const external = (url) => `href="${escapeHtml(url)}"${url.startsWith('mailto:') ? '' : ' target="_blank" rel="noopener"'}`;
  const evidence = (links) => (links || []).map((l) => `<a ${external(l.url)}>${escapeHtml(l.label)} ↗</a>`).join('');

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
    // Paths starting with assets/ are from the site root, so they work from any post folder.
    // Other relative paths are relative to the post's folder; links to other posts become routes.
    const relative = (u) => u && !/^([a-z][a-z0-9+.-]*:|\/|#)/i.test(u);
    const base = new URL(`blog/${encodePath(slug)}`, location.origin + location.pathname);
    const site = base.href.slice(0, base.href.lastIndexOf('/blog/') + 1);
    const root = new URL('blog/', site).href;
    const resolve = (u) => new URL(u, /^(\.\/)?assets\//.test(u) ? site : base).href;
    doc.querySelectorAll('img[src]').forEach((n) => {
      const src = n.getAttribute('src');
      if (relative(src)) n.setAttribute('src', resolve(src));
    });
    doc.querySelectorAll('a[href]').forEach((n) => {
      const href = n.getAttribute('href');
      if (!relative(href)) return;
      const url = resolve(href);
      const post = url.startsWith(root) && url.slice(root.length).match(/^(.+)\.md$/i);
      n.setAttribute('href', post ? `#/writing/${encodeURIComponent(decodeURIComponent(post[1]))}` : url);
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
      const chip = (name, label, count) => `<a href="#/writing/${name ? `topic:${encodeURIComponent(name)}` : ''}"${name === topic ? ' aria-current="true"' : ''}>${escapeHtml(label)} <span>${count}</span></a>`;
      $('#topics').innerHTML = chip('', 'All', posts.length) + [...names]
        .sort((a, b) => order(a) - order(b) || a.localeCompare(b))
        .filter((n) => posts.some((p) => inTopic(p, n)))
        .map((n) => chip(n, n.split('/').join(' / '), posts.filter((p) => inTopic(p, n)).length)).join('');
      const note = defined.find((c) => c.name === topic)?.description;
      $('#topic-note').textContent = note || '';
      $('#topic-note').hidden = !note;
      const shown = topic ? posts.filter((p) => inTopic(p, topic)) : posts;
      el.innerHTML = shown.map((p) => `
        <li><a href="#/writing/${encodeURIComponent(p.slug)}" data-group aria-label="${escapeHtml(p.title)}. ${escapeHtml(p.summary)}">
          <p class="meta"><span>${escapeHtml(p.date)}</span><span>${escapeHtml([...(p.categories || []), ...(p.tags || []).map((t) => `#${t}`)].join(' · '))}</span></p>
          <h3 data-seal>${escapeHtml(p.title)}</h3>
          <p data-seal>${escapeHtml(p.summary)}</p>
        </a></li>`).join('') || '<li class="muted">Nothing filed here yet.</li>';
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
      // With an author, the date moves from the line above the title into the byline below it.
      const labels = [post.author ? '' : post.date, ...(post.categories || []), ...(post.tags || []).map((t) => `#${t}`)].filter(Boolean);
      el.innerHTML = `<a class="back" href="#/writing">← All writing</a>
        ${labels.length ? `<p class="eyebrow">${escapeHtml(labels.join(' · '))}</p>` : ''}
        <h1 data-seal>${escapeHtml(post.title)}</h1>
        ${post.author ? `<p class="byline"><span data-seal>${escapeHtml(post.author)}</span> · <time datetime="${escapeHtml(post.date)}">${escapeHtml(post.date)}</time></p>` : ''}
        ${body}`;
      document.title = `${post.title} · ${TITLE}`;
      Seal.scan(el);
    } catch (e) {
      if (mine !== request) return;
      el.innerHTML = '<a class="back" href="#/writing">← All writing</a><p>File not found.</p>';
    }
    digest();
  }

  /* ---------- signals, works, home ---------- */
  const signals = [...(window.SIGNALS || [])].sort((a, b) =>
    String(b.date).localeCompare(String(a.date)) || (a.order ?? 0) - (b.order ?? 0));
  const works = [...(window.WORKS || [])].sort((a, b) => (b.year || 0) - (a.year || 0));
  const FILTERS = [['all', 'All'], ['research', 'Research'], ['engineering', 'Engineering'], ['open-source', 'Open Source'], ['ventures', 'Ventures']];
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const yearOf = (d) => String(d).slice(0, 4);
  const monthOf = (d) => MONTHS[Number(String(d).slice(5, 7)) - 1] || '';

  function signalHtml(s) {
    const meta = [monthOf(s.date), s.category, s.organization].filter(Boolean).join(' · ');
    const work = works.find((w) => w.id === s.work);
    const links = evidence(s.artifacts) + evidence(s.verification)
      + (work ? `<a href="#/works/${encodeURIComponent(work.id)}">Related work →</a>` : '');
    return `<li class="signal" id="signal-${escapeHtml(s.id)}" data-group>
      <p class="meta">${escapeHtml(meta)}</p>
      <h3><a class="permalink" href="#/signals/${encodeURIComponent(s.id)}" data-seal>${escapeHtml(s.title)}</a></h3>
      ${s.description ? `<p data-seal>${escapeHtml(s.description)}</p>` : ''}
      ${s.outcome ? `<p class="outcome" data-seal>${escapeHtml(s.outcome)}</p>` : ''}
      ${links ? `<p class="evidence">${links}</p>` : ''}
    </li>`;
  }

  function renderTimeline() {
    const years = [...new Set(signals.map((s) => yearOf(s.date)))];
    $('#timeline').innerHTML = years.map((y) => `
      <section class="year" aria-labelledby="y${y}">
        <h2 id="y${y}">${y}</h2>
        <ol>${signals.filter((s) => yearOf(s.date) === y).map(signalHtml).join('')}</ol>
      </section>`).join('');
  }

  function workHtml(w) {
    const where = [w.venue, w.organization].filter(Boolean).join(' · ') || (w.types || []).join(' · ');
    const detail = ['problem', 'contribution', 'approach', 'outcome'].filter((k) => w[k])
      .map((k) => `<dt>${k}</dt><dd data-seal>${escapeHtml(w[k])}</dd>`).join('');
    return `<article class="work" id="work-${escapeHtml(w.id)}" data-types="${escapeHtml((w.types || []).join(' '))}" data-group>
      <p class="meta"><span>${escapeHtml(where)}</span><span>${escapeHtml(w.period || w.year || '')}</span></p>
      <h3><a class="permalink" href="#/works/${encodeURIComponent(w.id)}" data-seal>${escapeHtml(w.title)}</a></h3>
      ${w.authors ? `<p class="authors" data-seal>${escapeHtml(w.authors)}</p>` : ''}
      ${w.summary ? `<p data-seal>${escapeHtml(w.summary)}</p>` : ''}
      ${detail ? `<dl class="facts">${detail}</dl>` : ''}
      ${w.note || w.stack?.length ? `<p class="tags">${escapeHtml([w.note, ...(w.stack || [])].filter(Boolean).join(' · '))}</p>` : ''}
      ${w.links?.length ? `<p class="evidence">${evidence(w.links)}</p>` : ''}
    </article>`;
  }

  function filterWorks(filter) {
    $('#filters').innerHTML = FILTERS.map(([id, label]) =>
      `<a href="#/works${id === 'all' ? '' : `/${id}`}"${id === filter ? ' aria-current="true"' : ''}>${label}</a>`).join('');
    let shown = 0;
    document.querySelectorAll('.work').forEach((el) => {
      el.hidden = filter !== 'all' && !el.dataset.types.split(' ').includes(filter);
      if (!el.hidden) shown++;
    });
    $('#works-empty').hidden = shown > 0;
  }

  const row = (when, href, title, sub) => `<li data-group><span class="when">${escapeHtml(when)}</span>
    <div><a href="${href}" data-seal>${escapeHtml(title)}</a>${sub ? `<p data-seal>${escapeHtml(sub)}</p>` : ''}</div></li>`;

  function renderHome() {
    $('#home-signals').innerHTML = signals.filter((s) => s.featured).slice(0, 5)
      .map((s) => row(yearOf(s.date), `#/signals/${encodeURIComponent(s.id)}`, s.title, s.organization)).join('');
    $('#home-works').innerHTML = works.filter((w) => w.featured)
      .map((w) => row(w.period || w.year || '', `#/works/${encodeURIComponent(w.id)}`, w.title, w.venue || w.organization)).join('');

    const media = window.MEDIA || {};
    const list = (items) => items.map(([label, href]) => `<a ${href.startsWith('#') ? `href="${href}"` : external(href)}>${escapeHtml(label)}</a>`).join(' · ');
    const groups = [
      ['Publications', works.filter((w) => w.venue).map((w) => [`${w.venue.match(/\(([^)]+)\)$/)?.[1] || w.venue} ${w.year}`, `#/works/${encodeURIComponent(w.id)}`])],
      ['Conference talks', signals.filter((s) => s.category === 'Public Speaking').map((s) => [s.organization || s.title, `#/signals/${encodeURIComponent(s.id)}`])],
      ['Media coverage', (media.articles || []).map((a) => [a.source, a.url])],
    ];
    $('#validation').innerHTML = groups.filter(([, items]) => items.length)
      .map(([term, items]) => `<dt>${term}</dt><dd>${list(items)}</dd>`).join('');

    // Posts tagged "meta" are about the site itself and stay off the homepage.
    loadPosts().then((posts) => {
      const recent = posts.filter((p) => !(p.tags || []).includes('meta')).slice(0, 3);
      $('#home-writing-block').hidden = !recent.length;
      $('#home-writing').innerHTML = recent.map((p) => row(p.date, `#/writing/${encodeURIComponent(p.slug)}`, p.title, p.summary)).join('');
      Seal.scan($('#home-writing'));
      digest();
    }).catch(() => {});
  }

  /* ---------- routing ---------- */
  // Addresses from the earlier site keep working.
  function modern(path) {
    const [head, ...rest] = path.split('/');
    if (head === 'blog') return ['writing', ...rest].join('/');
    if (head === 'research') return 'works/research';
    if (head === 'projects') return 'works';
    if (head === 'links') return 'about/contact';
    return path;
  }

  function show(target) {
    if (!target) return;
    target.classList.add('target');
    // Wait for layout (and web fonts) before scrolling.
    (document.fonts?.ready || Promise.resolve()).then(() => requestAnimationFrame(() => target.scrollIntoView({ block: 'start' })));
  }

  function route() {
    // Plain anchors such as the skip link are not routes.
    if (location.hash && !location.hash.startsWith('#/')) return;
    let path = location.hash.slice(2);
    if (path !== modern(path)) {
      path = modern(path);
      history.replaceState(null, '', `#/${path}`);
    }
    let [tab, slug = ''] = path.split('/');
    if (!TABS.includes(tab)) { tab = 'home'; slug = ''; }
    try { slug = decodeURIComponent(slug); } catch (e) { slug = ''; }
    request++;
    document.querySelectorAll('.view').forEach((v) => v.classList.toggle('active', v.dataset.view === tab));
    document.querySelectorAll('[data-tab]').forEach((a) => {
      if (a.dataset.tab === tab) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    document.querySelectorAll('.target').forEach((n) => n.classList.remove('target'));
    document.title = TITLES[tab] ? `${TITLES[tab]} · ${TITLE}` : HOME_TITLE;
    scrollTo(0, 0);

    const topic = slug.startsWith('topic:') ? slug.slice(6) : '';
    const reading = tab === 'writing' && !!slug && !topic;
    $('#blog-index').hidden = reading;
    $('#post').hidden = !reading;
    if (reading) renderPost(slug);
    else if (tab === 'writing') renderList(topic).then(digest);

    if (tab === 'works') {
      const isFilter = FILTERS.some(([id]) => id === slug);
      filterWorks(isFilter ? slug : 'all');
      const work = !isFilter && works.find((w) => w.id === slug);
      if (work) { document.title = `${work.title} · ${TITLE}`; show(document.getElementById(`work-${slug}`)); }
    }
    if (tab === 'signals') {
      const signal = signals.find((s) => s.id === slug);
      if (signal) { document.title = `${signal.title} · ${TITLE}`; show(document.getElementById(`signal-${slug}`)); }
    }
    if (tab === 'about' && slug === 'contact') show($('#contact'));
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
    const text = plainText($('.view.active')).replace(/\s+/g, ' ').trim();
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
  toggle.addEventListener('click', () => {
    Seal.setSealed(!Seal.isSealed());
    const on = Seal.isSealed();
    toggle.textContent = on ? 'Decrypt' : 'Reseal';
    toggle.classList.toggle('is-sealed', on);
    toggle.title = on ? 'Restore all plaintext' : 'Scramble the text on this site; hover to decrypt';
    $('#seal-status').textContent = on ? 'Text sealed. Hover or focus to decrypt, or use the Decrypt button.' : 'All text restored.';
  });
  $('#print').addEventListener('click', () => print());
  $('.skip').addEventListener('click', (e) => { e.preventDefault(); $('#main').focus(); });

  // Address is assembled here so simple scrapers do not pick it up from the HTML.
  const email = ['fmendoz7', 'asu.edu'].join('@');
  document.querySelectorAll('.email').forEach((n) => {
    n.textContent = email;
    if (n.tagName === 'A') n.href = `mailto:${email}`;
  });
  $('#year').textContent = new Date().getFullYear();

  const links = (window.LINKS || []).filter((l) => l.url);
  $('#link-list').innerHTML = links.map((l) =>
    `<li><a ${external(l.url)}>${escapeHtml(l.label)}</a><span>${escapeHtml(l.note || '')}</span></li>`).join('');
  document.querySelectorAll('[data-links]').forEach((el) => {
    el.innerHTML = links.map((l) => `<li><a ${external(l.url)}>${escapeHtml(l.label)}</a></li>`).join('');
  });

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

  renderTimeline();
  $('#work-list').innerHTML = works.map(workHtml).join('');
  renderHome();
  field();
  Seal.scan(document);
  addEventListener('hashchange', route);
  route();
})();

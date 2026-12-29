// Turns index.html (the shell and the hand-written sections), the data files in assets/js/
// and the posts into one static HTML page per canonical address, plus sitemap, RSS and robots.txt.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import vm from 'node:vm';

export const SITE = {
  url: 'https://officialfrancismendoza.github.io',
  author: 'Francis Mendoza',
  title: 'Francis Mendoza · Cryptographic Software Engineer',
  image: '/assets/images/portrait.jpg',
  feed: 'Francis Mendoza · Writing',
};

// Title and description of each section page. Articles take theirs from the post.
const SECTIONS = {
  home: ['/', '', 'Francis Mendoza, cryptographic software engineer: post-quantum cryptography, confidential computing and distributed systems security. Publications, engineering work, talks and writing.'],
  signals: ['/signals/', 'Signals', 'A chronological record of Francis Mendoza’s publications, talks, open-source contributions and externally verifiable milestones.'],
  works: ['/works/', 'Works', 'Research papers and engineering projects by Francis Mendoza: Bouncy Castle, Garrison, CONClave, Byzantine Swaps and Arbiter.'],
  writing: ['/writing/', 'Writing', 'Articles and notes by Francis Mendoza on cryptography, the systems underneath it, and life around the work.'],
  media: ['/media/', 'Media', 'Talks, videos and press coverage featuring Francis Mendoza.'],
  cv: ['/cv/', 'CV', 'Curriculum vitae of Francis Mendoza: work experience, research, education and technical skills.'],
  about: ['/about/', 'About', 'About Francis Mendoza, a cryptographic software engineer at Keyfactor, with contact details and professional profiles.'],
  privacy: ['/privacy/', 'Privacy', 'What this website measures, why, which outside services it uses, and how to turn analytics off.'],
};

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const encodePath = (p) => p.split('/').map(encodeURIComponent).join('/');
const postPath = (p) => `/writing/${encodePath(p.slug)}/`;
const abs = (path) => new URL(path, SITE.url).href;
// Email addresses are entity-encoded so the simplest scrapers miss them.
const href = (url) => (url.startsWith('mailto:')
  ? `href="${[...url].map((c) => `&#${c.codePointAt(0)};`).join('')}"`
  : `href="${esc(url)}"${/^[/#]/.test(url) ? '' : ' target="_blank" rel="noopener"'}`);
const evidence = (links, track = () => '') => (links || []).map((l) => `<a ${href(l.url)}${track(l)}>${esc(l.label)} ↗</a>`).join('');

/* ---------- analytics labels (read by assets/js/analytics.js, documented in docs/analytics.md) ---------- */
// IDs come from the data files or addresses, never from titles, so history survives a rename.
const tracked = (event, { id, title, category, type, label }) => Object.entries({
  event, 'content-id': id, 'content-title': title, 'content-category': category, 'link-type': type, 'link-label': label,
}).filter(([, v]) => v).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('');
const trackWork = (w, type, label) => tracked(w.venue ? 'research_publication_click' : 'project_click', { id: w.id, title: w.title, category: (w.types || [])[0], type, label });
const trackSignal = (s, type, label) => tracked('signal_click', { id: s.id, title: s.title, category: s.category, type, label });
const trackPost = (p) => tracked('navigation_click', { id: p.slug, title: p.title, category: p.categories[0], type: 'article' });
const host = (url) => new URL(url).hostname.replace(/^www\./, '');
const youtubeId = (url) => url.match(/(?:v=|youtu\.be\/)([\w-]{11})/)?.[1];
const mediaId = (m) => m.id || (youtubeId(m.url) ? `youtube-${youtubeId(m.url)}` : `${host(m.url)}${new URL(m.url).pathname.replace(/\/$/, '')}`);
const trackMedia = (event, m, category, type) => tracked(event, { id: mediaId(m), title: m.title, category, type, label: m.source });
const trackProfile = (l) => (l.url.startsWith('mailto:')
  ? tracked('contact_click', { id: 'email', type: 'email' })
  : tracked('social_profile_click', { id: host(l.url), title: l.label, type: 'profile' }));

/* ---------- section content ---------- */
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const FILTERS = [['all', 'All'], ['research', 'Research'], ['engineering', 'Engineering'], ['open-source', 'Open Source'], ['ventures', 'Ventures']];
const yearOf = (d) => String(d).slice(0, 4);
const signalPath = (s) => `/signals/#signal-${encodeURIComponent(s.id)}`;
const workPath = (w) => `/works/#work-${encodeURIComponent(w.id)}`;

function signalHtml(s, works) {
  const meta = [MONTHS[Number(String(s.date).slice(5, 7)) - 1], s.category, s.organization].filter(Boolean).join(' · ');
  const work = works.find((w) => w.id === s.work);
  const links = evidence(s.artifacts, (l) => trackSignal(s, 'artifact', l.label))
    + evidence(s.verification, (l) => tracked('official_evidence_click', { id: s.id, title: s.title, category: s.category, type: 'verification', label: l.label }))
    + (work ? `<a href="${workPath(work)}"${trackWork(work, 'internal')}>Related work →</a>` : '');
  return `<li class="signal" id="signal-${esc(s.id)}" data-group>
    <p class="meta">${esc(meta)}</p>
    <h3><a class="permalink" href="${signalPath(s)}"${trackSignal(s, 'internal')} data-seal>${esc(s.title)}</a></h3>
    ${s.description ? `<p data-seal>${esc(s.description)}</p>` : ''}
    ${s.outcome ? `<p class="outcome" data-seal>${esc(s.outcome)}</p>` : ''}
    ${links ? `<p class="evidence">${links}</p>` : ''}
  </li>`;
}

const timeline = (signals, works) => [...new Set(signals.map((s) => yearOf(s.date)))].map((y) => `
  <section class="year" aria-labelledby="y${y}">
    <h2 id="y${y}">${y}</h2>
    <ol>${signals.filter((s) => yearOf(s.date) === y).map((s) => signalHtml(s, works)).join('')}</ol>
  </section>`).join('');

function workHtml(w) {
  const where = [w.venue, w.organization].filter(Boolean).join(' · ') || (w.types || []).join(' · ');
  const detail = ['problem', 'contribution', 'approach', 'outcome'].filter((k) => w[k])
    .map((k) => `<dt>${k}</dt><dd data-seal>${esc(w[k])}</dd>`).join('');
  return `<article class="work" id="work-${esc(w.id)}" data-types="${esc((w.types || []).join(' '))}" data-group>
    <p class="meta"><span>${esc(where)}</span><span>${esc(w.period || w.year || '')}</span></p>
    <h3><a class="permalink" href="${workPath(w)}"${trackWork(w, 'internal')} data-seal>${esc(w.title)}</a></h3>
    ${w.authors ? `<p class="authors" data-seal>${esc(w.authors)}</p>` : ''}
    ${w.summary ? `<p data-seal>${esc(w.summary)}</p>` : ''}
    ${detail ? `<dl class="facts">${detail}</dl>` : ''}
    ${w.note || w.stack?.length ? `<p class="tags">${esc([w.note, ...(w.stack || [])].filter(Boolean).join(' · '))}</p>` : ''}
    ${w.links?.length ? `<p class="evidence">${evidence(w.links, (l) => trackWork(w, 'external', l.label))}</p>` : ''}
  </article>`;
}

const row = (when, to, title, sub, track) => `<li data-group><span class="when">${esc(when)}</span>
  <div><a href="${to}"${track} data-seal>${esc(title)}</a>${sub ? `<p data-seal>${esc(sub)}</p>` : ''}</div></li>`;

function validation(signals, works, media) {
  const list = (items) => items.map(([label, to, track]) => `<a ${href(to)}${track}>${esc(label)}</a>`).join(' · ');
  return [
    ['Publications', works.filter((w) => w.venue).map((w) => [`${w.venue.match(/\(([^)]+)\)$/)?.[1] || w.venue} ${w.year}`, workPath(w), trackWork(w, 'internal')])],
    ['Conference talks', signals.filter((s) => s.category === 'Public Speaking').map((s) => [s.organization || s.title, signalPath(s), trackSignal(s, 'internal')])],
    ['Media coverage', (media.articles || []).map((a) => [a.source, a.url, trackMedia('media_click', a, 'Press', 'article')])],
  ].filter(([, items]) => items.length).map(([term, items]) => `<dt>${term}</dt><dd>${list(items)}</dd>`).join('');
}

/* ---------- media ---------- */
// url is where the card leads. video (a separate demo) and thumbnail (a local picture) are optional.
function videoCard(root, v) {
  const id = youtubeId(v.video || v.url);
  if (v.thumbnail && !existsSync(join(root, v.thumbnail))) console.warn(`::warning file=assets/js/media.js::Missing image: ${v.thumbnail}`);
  const src = v.thumbnail ? `/${v.thumbnail.replace(/^\//, '')}` : id && `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
  const face = `${src ? `<img src="${esc(src)}" alt="" loading="lazy" width="480" height="360">` : ''}
    <p class="meta"><span>${esc(v.source)}</span><span>▶ Video</span></p>
    <h3 data-seal>${esc(v.title)}</h3>`;
  if (!v.video) return `<li><a class="card video" data-group ${href(v.url)}${trackMedia('media_click', v, 'Video', 'video')} aria-label="${esc(v.title)}, video, ${esc(v.source)}">${face}</a></li>`;
  // Two destinations: the links sit side by side, since links cannot be nested.
  return `<li><div class="card video" data-group>
    <a class="face" ${href(v.url)}${trackMedia('media_click', v, 'Video', 'project_entry')} aria-label="${esc(v.title)}, ${esc(v.source)}, official project entry">${face}</a>
    <p class="evidence">${evidence([{ label: 'Watch demo', url: v.video }], () => trackMedia('video_demo_click', v, 'Video', 'demo'))}${evidence([{ label: 'Official project entry', url: v.url }], () => trackMedia('official_evidence_click', v, 'Video', 'verification'))}</p>
  </div></li>`;
}

/* ---------- writing ---------- */
// A topic includes its subtopics: "Cryptography" matches "Cryptography/PQC".
const inTopic = (post, topic) => post.categories.some((c) => c === topic || c.startsWith(`${topic}/`));

function topicChips(posts, defined) {
  const names = new Set(defined.map((c) => c.name));
  posts.flatMap((p) => p.categories).forEach((c) => {
    c.split('/').forEach((_, i, parts) => names.add(parts.slice(0, i + 1).join('/')));
  });
  const order = (n) => { const i = defined.findIndex((c) => c.name === n.split('/')[0]); return i < 0 ? defined.length : i; };
  const chip = (name, label, count) => {
    const note = defined.find((c) => c.name === name)?.description;
    return `<a href="/writing/#${name ? `topic:${encodeURIComponent(name)}` : 'all'}" data-topic="${esc(name)}"${note ? ` data-note="${esc(note)}"` : ''}${name ? '' : ' aria-current="true"'}>${esc(label)} <span>${count}</span></a>`;
  };
  return chip('', 'All', posts.length) + [...names]
    .sort((a, b) => order(a) - order(b) || a.localeCompare(b))
    .filter((n) => posts.some((p) => inTopic(p, n)))
    .map((n) => chip(n, n.split('/').join(' / '), posts.filter((p) => inTopic(p, n)).length)).join('');
}

const postList = (posts) => posts.map((p) => `
  <li data-categories="${esc(p.categories.join('|'))}"><a href="${postPath(p)}"${trackPost(p)} data-group aria-label="${esc(p.title)}. ${esc(p.summary)}">
    <p class="meta"><span>${esc(p.date)}</span><span>${esc([...p.categories, ...p.tags.map((t) => `#${t}`)].join(' · '))}</span></p>
    <h3 data-seal>${esc(p.title)}</h3>
    <p data-seal>${esc(p.summary)}</p>
  </a></li>`).join('') || '<li class="muted">Nothing filed here yet.</li>';

/* ---------- articles ---------- */
function articleBody(marked, post) {
  let html = marked.parse(post.body, { gfm: true }).trim();
  // The page header already shows the title.
  if (html.startsWith('<h1')) html = html.replace(/^<h1[\s\S]*?<\/h1>\s*/, '');
  // Paths starting with assets/ are from the site root; other relative paths are from the post's folder.
  const resolve = (u) => {
    if (/^([a-z][a-z0-9+.-]*:|\/|#)/i.test(u)) return u;
    const base = /^(\.\/)?assets\//.test(u) ? `${SITE.url}/` : `${SITE.url}/blog/${encodePath(post.slug)}`;
    const url = new URL(u, base);
    const other = url.href.startsWith(`${SITE.url}/blog/`) && url.pathname.match(/^\/blog\/(.+)\.md$/i);
    return (other ? `/writing/${other[1]}/` : url.pathname + url.search) + url.hash;
  };
  return html.replace(/(<(?:img|a)\b[^>]*?\s(?:src|href)=")([^"]*)"/gi, (_, start, url) => `${start}${esc(resolve(url.replace(/&amp;/g, '&')))}"`);
}

// Social previews cannot use SVG, so take the first photograph in the post.
function socialImage(post, body) {
  const found = post.image
    ? `/${post.image.replace(/^\.?\//, '')}`
    : [...body.matchAll(/<img\b[^>]*?\ssrc="([^"]+)"/gi)].map((m) => m[1]).find((s) => /\.(jpe?g|png|webp|gif)$/i.test(s));
  return found || SITE.image;
}

function articleHtml(post, body) {
  const labels = [...post.categories, ...post.tags.map((t) => `#${t}`)];
  return `<article id="post">
    <a class="back" href="/writing/">← All writing</a>
    ${labels.length ? `<p class="eyebrow">${esc(labels.join(' · '))}</p>` : ''}
    <h1 data-seal>${esc(post.title)}</h1>
    <p class="byline"><span data-seal>${esc(post.author)}</span> · <time datetime="${esc(post.date)}">${esc(post.date)}</time></p>
    <div class="prose">${body}</div>
  </article>`;
}

/* ---------- head metadata ---------- */
function structuredData(page, links) {
  const person = {
    '@type': 'Person', '@id': `${SITE.url}/#person`, name: SITE.author, url: `${SITE.url}/`,
    image: abs(SITE.image), jobTitle: 'Cryptographic Software Engineer',
    worksFor: { '@type': 'Organization', name: 'Keyfactor' },
    alumniOf: { '@type': 'CollegeOrUniversity', name: 'Arizona State University' },
    sameAs: links.map((l) => l.url).filter((u) => u.startsWith('http')),
  };
  const website = {
    '@type': 'WebSite', '@id': `${SITE.url}/#website`, url: `${SITE.url}/`, name: SITE.author,
    inLanguage: 'en', publisher: { '@id': person['@id'] },
  };
  const graph = [person, website];
  if (page.crumbs) {
    graph.push({
      '@type': 'BreadcrumbList', '@id': `${abs(page.path)}#breadcrumb`,
      itemListElement: page.crumbs.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs(path) })),
    });
  }
  const p = page.post;
  if (p) {
    graph.push({
      '@type': 'BlogPosting', '@id': `${abs(page.path)}#article`, mainEntityOfPage: abs(page.path), url: abs(page.path),
      headline: p.title, description: page.description, datePublished: p.date, dateModified: p.updated,
      image: abs(page.image), inLanguage: 'en', isPartOf: { '@id': website['@id'] },
      author: p.author === SITE.author ? { '@id': person['@id'] } : { '@type': 'Person', name: p.author },
      publisher: { '@id': person['@id'] },
      ...(p.categories.length && { articleSection: p.categories }),
      ...(p.tags.length && { keywords: p.tags }),
    });
  }
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
}

function head(page, links) {
  const meta = (key, name, value) => `  <meta ${key}="${name}" content="${esc(value)}">`;
  const p = page.post;
  return [
    `  <title>${esc(page.title)}</title>`,
    meta('name', 'description', page.description),
    meta('name', 'author', p?.author || SITE.author),
    ...(page.path ? [
      `  <link rel="canonical" href="${esc(abs(page.path))}">`,
      meta('property', 'og:type', p ? 'article' : page.path === '/about/' ? 'profile' : 'website'),
      meta('property', 'og:site_name', SITE.author),
      meta('property', 'og:url', abs(page.path)),
      meta('property', 'og:title', p ? p.title : page.title),
      meta('property', 'og:description', page.description),
      meta('property', 'og:image', abs(page.image)),
      meta('name', 'twitter:card', page.image === SITE.image ? 'summary' : 'summary_large_image'),
      meta('name', 'twitter:title', p ? p.title : page.title),
      meta('name', 'twitter:description', page.description),
      meta('name', 'twitter:image', abs(page.image)),
      ...(p ? [
        meta('property', 'article:published_time', p.date),
        meta('property', 'article:modified_time', p.updated),
        meta('property', 'article:author', p.author),
        ...p.tags.map((t) => meta('property', 'article:tag', t)),
      ] : []),
      `  <script type="application/ld+json">${structuredData(page, links)}</script>`,
    ] : [meta('name', 'robots', 'noindex')]),
    `  <link rel="alternate" type="application/rss+xml" title="${esc(SITE.feed)}" href="/feed.xml">`,
  ].join('\n');
}

/* ---------- feed, sitemap ---------- */
const rfc822 = (d) => new Date(`${d}T00:00:00Z`).toUTCString();
const cdata = (s) => `<![CDATA[${s.replace(/]]>/g, ']]]]><![CDATA[>')}]]>`;

function feed(posts, bodies) {
  const items = posts.map((p) => `  <item>
    <title>${esc(p.title)}</title>
    <link>${esc(abs(postPath(p)))}</link>
    <guid isPermaLink="true">${esc(abs(postPath(p)))}</guid>
    <pubDate>${rfc822(p.date)}</pubDate>
    <dc:creator>${esc(p.author)}</dc:creator>
${[...p.categories, ...p.tags].map((c) => `    <category>${esc(c)}</category>`).join('\n')}
    <description>${esc(p.summary)}</description>
    <content:encoded>${cdata(bodies.get(p).replace(/(\s(?:src|href)=")\/(?!\/)/g, `$1${SITE.url}/`))}</content:encoded>
  </item>`);
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:dc="http://purl.org/dc/elements/1.1/">
<channel>
  <title>${esc(SITE.feed)}</title>
  <link>${SITE.url}/writing/</link>
  <atom:link href="${SITE.url}/feed.xml" rel="self" type="application/rss+xml"/>
  <description>${esc(SECTIONS.writing[2])}</description>
  <language>en</language>
${posts.length ? `  <lastBuildDate>${rfc822(posts.map((p) => p.updated).sort().pop())}</lastBuildDate>\n` : ''}${items.join('\n')}
</channel>
</rss>
`;
}

const sitemap = (pages) => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map((p) => `  <url><loc>${esc(abs(p.path))}</loc>${p.post ? `<lastmod>${esc(p.post.updated)}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`;

/* ---------- build ---------- */
// Public identifiers only. GA4_MEASUREMENT_ID in the environment overrides the file, for testing.
function readConfig(text) {
  const config = JSON.parse(text);
  const id = (process.env.GA4_MEASUREMENT_ID ?? config.ga4MeasurementId ?? '').trim();
  if (id && !/^G-[A-Z0-9]+$/.test(id)) throw new Error(`site.config.json: "${id}" is not a GA4 measurement ID (G-XXXXXXXXXX)`);
  return { ...config, id };
}

export function renderSite(root, posts) {
  const out = join(root, '_site');
  const read = (path) => readFileSync(join(root, path), 'utf8').replace(/\r/g, '');
  const write = (path, text) => {
    mkdirSync(dirname(join(out, path)), { recursive: true });
    writeFileSync(join(out, path), text);
  };

  const config = readConfig(read('site.config.json'));
  const data = { window: {} };
  ['links', 'signals', 'works', 'media'].forEach((n) => vm.runInNewContext(read(`assets/js/${n}.js`), data));
  const links = (data.window.LINKS || []).filter((l) => l.url);
  const signals = [...(data.window.SIGNALS || [])].sort((a, b) =>
    String(b.date).localeCompare(String(a.date)) || (a.order ?? 0) - (b.order ?? 0));
  const works = [...(data.window.WORKS || [])].sort((a, b) => (b.year || 0) - (a.year || 0));
  const media = data.window.MEDIA || {};
  const categories = JSON.parse(read('blog/categories.json'));
  const { marked } = createRequire(import.meta.url)(join(root, 'assets/js/vendor/marked.min.js'));

  // Start from an empty folder so deleted posts do not linger.
  rmSync(out, { recursive: true, force: true });
  const hidden = (path) => /(^|[\\/])(_[^\\/]*|readme\.md)$/i.test(path.slice(root.length));
  cpSync(join(root, 'assets'), join(out, 'assets'), { recursive: true });
  cpSync(join(root, 'blog'), join(out, 'blog'), { recursive: true, filter: (path) => !hidden(path) });
  if (existsSync(join(root, 'static'))) cpSync(join(root, 'static'), out, { recursive: true });
  write('blog/index.json', JSON.stringify(posts.map(({ body, updated, image, ...p }) => p), null, 2) + '\n');

  // index.html is the shell: everything around the <section class="view"> blocks.
  const shell = read('index.html');
  const views = Object.fromEntries([...shell.matchAll(/^ *<section class="view"[^>]*data-view="(\w+)"[\s\S]*?^ {4}<\/section>\n/gm)].map((m) => [m[1], m[0]]));
  const start = shell.indexOf('<main');
  const open = shell.slice(0, shell.indexOf('>', start) + 1);
  const close = shell.slice(shell.indexOf('</main>'));

  // Put generated content inside the empty element with this id.
  const fill = (html, id, content) => {
    const at = new RegExp(`(<(\\w+)[^>]*\\sid="${id}"[^>]*>)(</\\2>)`);
    if (!at.test(html)) throw new Error(`index.html: no empty element with id="${id}"`);
    return html.replace(at, (_, a, tag, b) => a + content + b);
  };

  const recent = posts.filter((p) => !p.tags.includes('meta')).slice(0, 3);
  const content = {
    home: () => {
      let html = fill(views.home, 'home-signals', signals.filter((s) => s.featured).slice(0, 5)
        .map((s) => row(yearOf(s.date), signalPath(s), s.title, s.organization, trackSignal(s, 'internal'))).join(''));
      html = fill(html, 'home-works', works.filter((w) => w.featured)
        .map((w) => row(w.period || w.year || '', workPath(w), w.title, w.venue || w.organization, trackWork(w, 'internal'))).join(''));
      html = fill(html, 'validation', validation(signals, works, media));
      html = fill(html, 'home-writing', recent.map((p) => row(p.date, postPath(p), p.title, p.summary, trackPost(p))).join(''));
      return recent.length ? html.replace('id="home-writing-block" hidden', 'id="home-writing-block"') : html;
    },
    signals: () => fill(views.signals, 'timeline', timeline(signals, works)),
    works: () => fill(fill(views.works, 'filters', FILTERS.map(([id, label]) =>
      `<a href="/works/#${id}" data-filter="${id}"${id === 'all' ? ' aria-current="true"' : ''}>${label}</a>`).join('')), 'work-list', works.map(workHtml).join('')),
    writing: () => fill(fill(views.writing, 'topics', topicChips(posts, categories)), 'post-list', postList(posts)),
    media: () => fill(fill(views.media, 'video-list', (media.videos || []).map((v) => videoCard(root, v)).join('')), 'article-list', (media.articles || []).map((a) => `
      <li><a data-group ${href(a.url)}${trackMedia('media_click', a, 'Press', 'article')} aria-label="${esc(a.title)}, ${esc(a.source)}">
        <p class="meta"><span>${esc(a.source)}</span><span>${esc(a.date || '')} ↗</span></p>
        <h3 data-seal>${esc(a.title)}</h3></a></li>`).join('')),
    cv: () => views.cv,
    privacy: () => fill(views.privacy, 'analytics-status', config.id
      ? 'Analytics is available on this site and is off until you accept it.'
      : 'Analytics is currently switched off for everyone: no analytics script is loaded.'),
    about: () => fill(views.about, 'link-list', links.map((l) =>
      `<li><a ${href(l.url)}${trackProfile(l)}>${esc(l.label)}</a><span>${esc(l.note || '')}</span></li>`).join('')),
  };

  // One script on every page, described by its data attributes. Without a measurement ID there is no script.
  const analytics = (page) => (config.id ? `<script defer src="/assets/js/analytics.js"${Object.entries({
    'measurement-id': config.id, host: new URL(SITE.url).hostname, path: page.path || '/404.html',
    title: page.post?.title || page.title, 'content-id': page.post?.slug || page.tab || 'not-found',
    'content-type': page.post ? 'article' : page.path ? 'section' : 'error', 'content-category': page.post?.categories[0] || '',
  }).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('')}></script>` : '');
  // Search engines look for these on the homepage.
  const verification = [['google-site-verification', config.googleSiteVerification], ['msvalidate.01', config.bingSiteVerification]]
    .filter(([, v]) => v).map(([k, v]) => `\n  <meta name="${k}" content="${esc(v)}">`).join('');

  const channels = links.map((l) => `<li><a ${href(l.url)}${trackProfile(l)}>${esc(l.label)}</a></li>`).join('');
  const render = (page, tab, view) => {
    let html = `${open}\n\n${view.replace('class="view"', 'class="view active"')}\n  ${close}`;
    html = html.replace(/<!-- head -->[\s\S]*?<!-- \/head -->/, () => head(page, links).trimStart() + (page.path === '/' ? verification : ''));
    html = html.replace('<!-- analytics -->', () => analytics(page));
    if (tab) html = html.replace(`data-tab="${tab}"`, `data-tab="${tab}" aria-current="page"`);
    html = html.replace(/(<ul class="channels" data-links>)(<\/ul>)/g, (_, a, b) => a + channels + b);
    return html.replace(/(<span id="year">)\d+/, `$1${new Date().getFullYear()}`);
  };

  const pages = Object.entries(SECTIONS).map(([tab, [path, name, description]]) => ({
    tab, path, description, image: SITE.image,
    title: name ? `${name} · ${SITE.author}` : SITE.title,
    crumbs: name ? [['Home', '/'], [name, path]] : null,
    view: content[tab](),
  }));
  const bodies = new Map();
  for (const post of posts) {
    const body = articleBody(marked, post);
    bodies.set(post, body);
    const path = postPath(post);
    pages.push({
      tab: 'writing', path, post, image: socialImage(post, body),
      title: `${post.title} · ${SITE.author}`,
      description: post.summary || `${post.title}, an article by ${post.author}.`,
      crumbs: [['Home', '/'], ['Writing', '/writing/'], [post.title, path]],
      view: views.writing.replace(/<div id="blog-index">[\s\S]*<\/div>\n/, () => `${articleHtml(post, body)}\n`),
    });
  }

  for (const page of pages) write(join(decodeURIComponent(page.path), 'index.html'), render(page, page.tab, page.view));
  write('404.html', render(
    { title: `File not found · ${SITE.author}`, description: 'This page does not exist.' }, '',
    `    <section class="view" data-view="missing">\n      <p class="eyebrow">File 404</p>\n      <h1 data-seal>File not found</h1>\n      <p><a href="/">Return to the homepage</a> or <a href="/writing/">browse the writing</a>.</p>\n    </section>\n`,
  ));
  write('sitemap.xml', sitemap(pages));
  write('feed.xml', feed(posts, bodies));
  write('robots.txt', read('scripts/robots.txt').replace('{site}', SITE.url));
  return pages.length;
}

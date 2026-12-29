// The whole build: indexes blog/ (including subfolders), then writes the static site to _site/.
// Runs on every deploy; run it locally to preview.
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderSite, SITE } from './render-site.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'blog');

const unquote = (s) => s.trim().replace(/^(["'])(.*)\1$/, '$2');
const plain = (s) => s
  .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
  .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
  .replace(/<[^>]+>/g, '')
  .replace(/[*_`~]/g, '')
  .replace(/\s+/g, ' ')
  .trim();

// Commit dates of a file, newest first. Empty for files that are not committed yet.
function gitDates(args, file) {
  try {
    const log = execFileSync('git', ['log', ...args, '--format=%as', '--', file], { cwd: root, encoding: 'utf8' });
    return log.trim().split('\n').filter(Boolean);
  } catch { return []; }
}

// Case-sensitive, like the Linux server: a Windows file check would not be.
function exists(path) {
  let at = root;
  return relative(root, path).split(sep).every((part) => {
    try {
      if (!readdirSync(at).includes(part)) return false;
    } catch { return false; }
    at = join(at, part);
    return true;
  });
}

// Same rules as render-site.mjs: assets/ and / are from the site root, the rest from the post's folder.
function checkImages(name, prose) {
  const text = prose.replace(/`[^`\n]*`/g, '');
  for (const [, angled, bare, html] of text.matchAll(/!\[[^\]]*\]\(\s*(?:<([^>]+)>|([^)\s]+))|<img\b[^>]*?\ssrc=["']([^"']+)["']/gi)) {
    const src = angled || bare || html;
    if (/^([a-z][a-z0-9+.-]*:|\/\/|#)/i.test(src)) continue;
    let path = src.split(/[?#]/)[0];
    try { path = decodeURIComponent(path); } catch { /* keep as written */ }
    const from = path.startsWith('/') || /^(\.\/)?assets\//.test(path) ? root : dirname(join(dir, name));
    if (!exists(join(from, path))) console.warn(`::warning file=blog/${name}::Missing image: ${src}`);
  }
}

function read(name) {
  const slug = name.replace(/\.md$/i, '');
  const folders = slug.split('/');
  const file = folders.pop();
  let text = readFileSync(join(dir, name), 'utf8').replace(/^\uFEFF/, '').replace(/\r/g, '');
  const meta = {};
  const front = text.match(/^---\n([\s\S]*?)\n---\n/);
  if (front) {
    for (const line of front[1].split('\n')) {
      const m = line.match(/^(\w+):\s*(.*)$/);
      if (m) meta[m[1].toLowerCase()] = unquote(m[2]);
    }
    text = text.slice(front[0].length);
  }
  const prose = text.replace(/^(```|~~~)[\s\S]*?^\1.*$/gm, '');
  checkImages(name, prose);
  const heading = prose.match(/^#\s+(.+)$/m);
  const paragraph = prose.split(/\n\s*\n/).map((b) => b.trim())
    .find((b) => b && !/^(#|>|[-*+] |\d+\. |\||!\[|<|---)/.test(b)) || '';
  const fromName = file.match(/^(\d{4}-\d{2}-\d{2})[-_ ]*(.*)$/);
  const nameTitle = (fromName ? fromName[2] : file).replace(/[-_]+/g, ' ').replace(/^./, (c) => c.toUpperCase());
  let summary = meta.summary || plain(paragraph);
  if (summary.length > 180) summary = summary.slice(0, 180).replace(/\s+\S*$/, '') + '…';
  const list = (s) => (s || '').replace(/^\[|\]$/g, '').split(',').map(unquote).filter(Boolean);
  // Front matter wins; otherwise the folder path is the topic.
  const named = list(meta.category || meta.categories);
  const path = join('blog', name);
  const date = meta.date || fromName?.[1] || gitDates(['--diff-filter=A', '--follow'], path).pop() || new Date().toISOString().slice(0, 10);
  const changed = meta.updated || gitDates(['-1'], path)[0] || date;
  return {
    slug,
    categories: named.length ? named : folders.length ? [folders.join('/')] : [],
    title: meta.title || (heading && plain(heading[1])) || nameTitle || file,
    author: meta.author || SITE.author,
    date,
    updated: changed > date ? changed : date,
    summary,
    tags: list(meta.tags),
    image: meta.image || '',
    body: text,
  };
}

const posts = readdirSync(dir, { recursive: true })
  .map((n) => n.replace(/\\/g, '/'))
  .filter((n) => /\.md$/i.test(n) && !n.split('/').some((part) => part.startsWith('_')) && !/(^|\/)readme\.md$/i.test(n))
  .map(read)
  .sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));

const pages = renderSite(root, posts);
console.log(`Indexed ${posts.length} post(s); wrote ${pages} page(s) to _site/.`);

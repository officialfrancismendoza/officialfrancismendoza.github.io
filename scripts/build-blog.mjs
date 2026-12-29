// Scans blog/ (including subfolders) and writes blog/index.json. Runs on every deploy; run it locally to preview.
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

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

function addedDate(file) {
  try {
    const log = execFileSync('git', ['log', '--diff-filter=A', '--follow', '--format=%as', '--', file], { cwd: root, encoding: 'utf8' });
    return log.trim().split('\n').pop();
  } catch { return ''; }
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

// Same rules as assets/js/app.js: assets/ and / are from the site root, the rest from the post's folder.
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
  return {
    slug,
    categories: named.length ? named : folders.length ? [folders.join('/')] : [],
    title: meta.title || (heading && plain(heading[1])) || nameTitle || file,
    author: meta.author || undefined,
    date: meta.date || fromName?.[1] || addedDate(join('blog', name)) || new Date().toISOString().slice(0, 10),
    summary,
    tags: list(meta.tags),
  };
}

const posts = readdirSync(dir, { recursive: true })
  .map((n) => n.replace(/\\/g, '/'))
  .filter((n) => /\.md$/i.test(n) && !n.split('/').some((part) => part.startsWith('_')) && !/(^|\/)readme\.md$/i.test(n))
  .map(read)
  .sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));

writeFileSync(join(dir, 'index.json'), JSON.stringify(posts, null, 2) + '\n');
console.log(`Indexed ${posts.length} post(s).`);

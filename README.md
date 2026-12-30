# officialfrancismendoza.github.io

Personal site and blog at <https://officialfrancismendoza.com>. Plain HTML, CSS and JavaScript.

## One-time setup

In the repository on GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**, and **Custom domain: `officialfrancismendoza.com`** with **Enforce HTTPS**. DNS is at Cloudflare. The build takes its canonical addresses from `SITE.url` in `scripts/render-site.mjs`; change both together.

## Publish an article (Writing)

Add a Markdown file to `blog/` and push (uploading through the GitHub website works too). That is all.

- File name: `2026-12-28-my-post.md`. The date prefix is optional; without it the date the file was added is used.
- Title: the first `# Heading`, else the file name.
- Summary: the first paragraph.
- Images: put diagrams in `assets/diagrams/` and pictures in `assets/images/`, then write `![Description](assets/diagrams/name.svg)`. A path starting with `assets/` works from any post folder; other relative paths are read from the post's own folder.
- Names must match exactly, including case and extension (`.jpg`, `.jpeg` and `.jfif` differ). The build warns about missing images.
- Drafts: files starting with `_` are not listed. They are left off the site, but anyone can read them in the public repository, so keep secrets out.

Optional front matter overrides the defaults:

    ---
    title: My post
    author: Your Name
    date: 2026-12-28
    summary: One sentence.
    tags: pqc, rust
    updated: 2027-01-05
    image: assets/images/social-card.jpg
    ---

## Topics

Give a post a topic in either way:

- Put the file in a folder: `blog/Reflections/my-post.md`. Nested folders make subtopics (`blog/Cryptography/PQC/`).
- Or add front matter: `category: Cryptography/PQC` (comma-separate for several). This overrides the folder.

New names appear automatically. `blog/categories.json` sets the order and descriptions.

## Add a signal

Add one object to `assets/js/signals.js`; the fields are documented at the top of the file.
The timeline, homepage (entries with `featured: true`, newest five) and deep link
`/signals/#signal-<id>` follow automatically. Only publish claims you can support.

## Add a work

Add one object to `assets/js/works.js`; missing fields are simply not shown.
Set `types` for the filters and `featured: true` for the homepage. A signal points to it with `work: '<id>'`.

## Links and media

Edit `assets/js/links.js` (homepage, About and footer) and `assets/js/media.js`. A video entry may also set `video` (a demo separate from its main `url`) and `thumbnail` (a local picture).

## How the site is built

`node scripts/build-blog.mjs` writes the whole site to `_site/`, which GitHub Actions deploys.
`index.html` is a template: it holds the header, footer and the hand-written sections (edit the CV and About there), but it is not a page on its own. The data files in `assets/js/` and the posts in `blog/` fill in the rest.

Preview locally:

    node scripts/build-blog.mjs
    python -m http.server 8000 -d _site

Each build also writes page titles, descriptions, canonical URLs, social-card and Schema.org metadata, `sitemap.xml`, `feed.xml` (RSS) and `robots.txt`. Crawler rules are in `scripts/robots.txt`; they express preferences and do not restrict access. Files in an optional `static/` folder are copied to the site root, for example a search-engine verification file.

## Analytics

GA4, configured in `site.config.json`, and only for visitors who accept. Setup, events, campaign links and reports: [docs/analytics.md](docs/analytics.md).

## Addresses

`/`, `/signals/`, `/works/`, `/writing/`, `/writing/<file-name>/`, `/media/`, `/cv/`, `/about/`, `/privacy/`.
Renaming or moving a post changes its address. Older `#/...` links, including `#/blog/...`, redirect to the new pages.

# officialfrancismendoza.github.io

Personal site and blog. Plain HTML, CSS and JavaScript.

## One-time setup

In the repository on GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

## Publish an article (Writing)

Add a Markdown file to `blog/` and push (uploading through the GitHub website works too). That is all.

- File name: `2026-12-28-my-post.md`. The date prefix is optional; without it the date the file was added is used.
- Title: the first `# Heading`, else the file name.
- Summary: the first paragraph.
- Images: put diagrams in `assets/diagrams/` and pictures in `assets/images/`, then write `![Description](assets/diagrams/name.svg)`. A path starting with `assets/` works from any post folder; other relative paths are read from the post's own folder.
- Names must match exactly, including case and extension (`.jpg`, `.jpeg` and `.jfif` differ). The build warns about missing images.
- Drafts: files starting with `_` are not listed. They are still publicly readable, so keep secrets out.

Optional front matter overrides the defaults:

    ---
    title: My post
    author: Your Name
    date: 2026-12-28
    summary: One sentence.
    tags: pqc, rust
    ---

## Topics

Give a post a topic in either way:

- Put the file in a folder: `blog/Reflections/my-post.md`. Nested folders make subtopics (`blog/Cryptography/PQC/`).
- Or add front matter: `category: Cryptography/PQC` (comma-separate for several). This overrides the folder.

New names appear automatically. `blog/categories.json` sets the order and descriptions.

## Add a signal

Add one object to `assets/js/signals.js`; the fields are documented at the top of the file.
The timeline, homepage (entries with `featured: true`, newest five) and deep link
`#/signals/<id>` follow automatically. Only publish claims you can support.

## Add a work

Add one object to `assets/js/works.js`; missing fields are simply not shown.
Set `types` for the filters and `featured: true` for the homepage. A signal points to it with `work: '<id>'`.

## Links and media

Edit `assets/js/links.js` (homepage, About and footer) and `assets/js/media.js`.

## Routes

`#/`, `#/signals`, `#/works`, `#/writing`, `#/media`, `#/cv`, `#/about`.
Older addresses still work: `#/blog…` to Writing, `#/research` and `#/projects` to Works,
`#/links` to the contact section of About. Posts still live in `blog/`.

## Preview locally

    node scripts/build-blog.mjs
    python -m http.server 8000

Then open http://localhost:8000.

## Sealed text

Pages load as plaintext. The Reseal button scrambles every element marked `data-seal`;
add `data-group` to a container to decrypt everything inside it at once. It is a visual
effect only; do not put anything secret in the page.

# officialfrancismendoza.github.io

Personal site and blog. Plain HTML, CSS and JavaScript.

## One-time setup

In the repository on GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

## Publish a post

Add a Markdown file to `blog/` and push (uploading through the GitHub website works too). That is all.

- File name: `2026-12-28-my-post.md`. The date prefix is optional; without it the date the file was added is used.
- Title: the first `# Heading`, else the file name.
- Summary: the first paragraph.
- Images: put them next to the post, for example `blog/images/diagram.png`, and write `![Diagram](images/diagram.png)`.
- Drafts: files starting with `_` are not listed. They are still publicly readable, so keep secrets out.

Optional front matter overrides the defaults:

    ---
    title: My post
    date: 2026-12-28
    summary: One sentence.
    tags: pqc, rust
    ---

## Topics

Give a post a topic in either way:

- Put the file in a folder: `blog/Reflections/my-post.md`. Nested folders make subtopics (`blog/Cryptography/PQC/`).
- Or add front matter: `category: Cryptography/PQC` (comma-separate for several). This overrides the folder.

New names appear automatically. `blog/categories.json` sets the order and descriptions.

## Links, research and media

Edit `assets/js/links.js`, `assets/js/research.js` and `assets/js/media.js`.

## Preview locally

    node scripts/build-blog.mjs
    python -m http.server 8000

Then open http://localhost:8000.

## Sealed text

Add `data-seal` to an element to scramble it until hovered. Add `data-group` to a card to open
everything inside it at once. It is a visual effect only; do not put anything secret in the page.

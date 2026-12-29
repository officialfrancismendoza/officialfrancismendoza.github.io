/* Sealed text: pages load as plaintext. When the visitor reseals, [data-seal] elements are
   scrambled and decrypt on hover, tap or focus.
   This is a visual effect, not encryption; the plaintext is in the page source. */
(function () {
  'use strict';
  const GLYPHS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789#@&';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const items = new WeakMap();
  const glyph = () => GLYPHS[Math.random() * GLYPHS.length | 0];
  // Only letters and digits change, so line wrapping is identical in a monospace face.
  const scramble = (s) => s.replace(/[A-Za-z0-9]/g, glyph);

  // Never persisted: every page load starts readable.
  let sealed = false;

  function prepare(el) {
    if (items.has(el)) return;
    // Screen readers get a plaintext copy while the text is sealed.
    const plain = document.createElement('span');
    plain.className = 'sr-only';
    plain.textContent = el.textContent;
    const root = document.createElement('span');
    root.append(...el.childNodes);
    el.append(root, plain);
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push({ node: walker.currentNode, text: walker.currentNode.data });
    const item = { nodes, root, plain, length: nodes.reduce((n, x) => n + x.text.length, 0), open: false, frame: 0 };
    items.set(el, item);
    ['pointerenter', 'click', 'focusin'].forEach((type) => el.addEventListener(type, () => open(el)));
  }

  function seal(el) {
    const item = items.get(el);
    cancelAnimationFrame(item.frame);
    item.open = false;
    item.nodes.forEach((x) => { x.node.data = scramble(x.text); });
    el.classList.add('sealed');
    item.root.setAttribute('aria-hidden', 'true');
    item.plain.hidden = false;
  }

  function reveal(el) {
    const item = items.get(el);
    cancelAnimationFrame(item.frame);
    item.open = true;
    item.nodes.forEach((x) => { x.node.data = x.text; });
    el.classList.remove('sealed');
    item.root.removeAttribute('aria-hidden');
    item.plain.hidden = true;
  }

  // Left-to-right sweep with a churning frontier.
  function open(el) {
    const item = items.get(el);
    if (!item || item.open) return;
    if (reduced) return reveal(el);
    item.open = true;
    el.classList.remove('sealed');
    const duration = Math.min(1100, 280 + item.length * 4);
    const start = performance.now();
    (function step(now) {
      const t = Math.max(0, (now - start) / duration);
      if (t >= 1) return reveal(el);
      let done = Math.floor(t * item.length);
      for (const x of item.nodes) {
        const n = Math.max(0, Math.min(done, x.text.length));
        x.node.data = x.text.slice(0, n) + scramble(x.text.slice(n));
        done -= x.text.length;
      }
      item.frame = requestAnimationFrame(step);
    })(start);
  }

  // Cards that are not links need to be focusable only while there is something to decrypt.
  function focusable(group) {
    if (group.matches('a[href]')) return;
    if (sealed) group.tabIndex = 0; else group.removeAttribute('tabindex');
  }

  function sealWithin(scope) {
    scope.querySelectorAll('[data-seal]').forEach((el) => { prepare(el); seal(el); });
  }

  function scan(scope) {
    if (sealed) sealWithin(scope);
    // Hovering or focusing a whole card opens everything inside it.
    scope.querySelectorAll('[data-group]').forEach((group) => {
      focusable(group);
      if (group.dataset.bound) return;
      group.dataset.bound = '1';
      const all = () => group.querySelectorAll('[data-seal]').forEach(open);
      group.addEventListener('pointerenter', all);
      group.addEventListener('focusin', all);
    });
  }

  function setSealed(value) {
    sealed = value;
    if (sealed) sealWithin(document);
    else document.querySelectorAll('[data-seal]').forEach((el) => { if (items.has(el)) reveal(el); });
    document.querySelectorAll('[data-group]').forEach(focusable);
  }

  // Print plaintext, then reseal whatever was sealed before.
  let printed = [];
  addEventListener('beforeprint', () => {
    printed = [...document.querySelectorAll('.sealed')];
    printed.forEach(reveal);
  });
  addEventListener('afterprint', () => { printed.forEach(seal); printed = []; });

  window.Seal = { scan, setSealed, isSealed: () => sealed };
})();

// The earlier site used addresses such as #/blog/<slug>. Send them to the page that replaced them.
(function () {
  'use strict';
  function target(hash) {
    const [head, ...rest] = hash.slice(2).split('/');
    let slug = rest.join('/');
    try { slug = decodeURIComponent(slug); } catch (e) { slug = ''; }
    const id = encodeURIComponent(slug);
    const path = slug.split('/').map(encodeURIComponent).join('/');
    switch (head) {
      case 'writing':
      case 'blog':
        if (!slug) return '/writing/';
        return slug.startsWith('topic:') ? `/writing/#topic:${encodeURIComponent(slug.slice(6))}` : `/writing/${path}/`;
      case 'signals': return slug ? `/signals/#signal-${id}` : '/signals/';
      case 'works':
        if (!slug) return '/works/';
        return ['all', 'research', 'engineering', 'open-source', 'ventures'].includes(slug) ? `/works/#${slug}` : `/works/#work-${id}`;
      case 'research': return '/works/#research';
      case 'projects': return '/works/';
      case 'links': return '/about/#contact';
      case 'about': return slug === 'contact' ? '/about/#contact' : '/about/';
      case 'media':
      case 'cv': return `/${head}/`;
      default: return '/';
    }
  }
  // Campaign parameters survive, whether written before the # or after it. Others are dropped.
  function campaign(late) {
    const kept = new URLSearchParams();
    [new URLSearchParams(location.search), new URLSearchParams(late)].forEach((given) => {
      ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'].forEach((k) => { if (given.get(k)) kept.set(k, given.get(k)); });
    });
    return kept.size ? `?${kept}` : '';
  }
  function follow() {
    if (!location.hash.startsWith('#/')) return;
    const [hash, late] = location.hash.split('?');
    const [path, anchor] = target(hash).split('#');
    const query = campaign(late);
    // Same page, other section: nothing reloads, so the referrer is not lost.
    const reloads = !anchor || path !== location.pathname || query !== location.search;
    try {
      if (reloads && document.referrer && new URL(document.referrer).origin !== location.origin) sessionStorage.setItem('referrer', new URL(document.referrer).origin);
    } catch (e) { /* storage blocked */ }
    location.replace(path + query + (anchor ? `#${anchor}` : ''));
  }
  // The redirect would otherwise look like the referrer. Handed over once, then deleted.
  try {
    if (!location.hash.startsWith('#/')) {
      window.landingReferrer = sessionStorage.getItem('referrer') || '';
      sessionStorage.removeItem('referrer');
    }
  } catch (e) { /* storage blocked */ }
  addEventListener('hashchange', follow);
  follow();
})();

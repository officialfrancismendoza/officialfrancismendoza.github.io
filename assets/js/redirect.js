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
  function follow() {
    if (location.hash.startsWith('#/')) location.replace(target(location.hash));
  }
  addEventListener('hashchange', follow);
  follow();
})();

/* Analytics: every measurement on this site goes through this file.
   The build adds it to each page only when site.config.json has a GA4 measurement ID.
   Nothing is sent, and no Google script is loaded, until the visitor accepts.
   Events and parameters are documented in docs/analytics.md. */
(function () {
  'use strict';
  const page = document.currentScript.dataset;
  // Production only: localhost, previews and copies of the site never report.
  if (location.hostname !== page.host) return;
  // An old #/ address is about to be replaced; the page it leads to counts the visit.
  if (location.hash.startsWith('#/')) return;

  const ID = page.measurementId;
  const KEY = 'analytics-choice';
  const MONTH = 30 * 864e5;
  const UTM = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'];
  const clip = (s, n = 100) => String(s || '').slice(0, n);
  // A browser-level opt-out (Global Privacy Control or Do Not Track) counts as a refusal.
  const signal = navigator.globalPrivacyControl === true || navigator.doNotTrack === '1';

  /* ---------- choice ---------- */
  let memory = '';
  function choice() {
    if (signal) return 'declined';
    let saved = memory;
    try { saved = localStorage.getItem(KEY) || memory; } catch (e) { /* storage blocked: ask on each page */ }
    const [value, when] = saved.split('|');
    // Ask again after a year.
    return Date.now() - Number(when) < 12 * MONTH ? value : '';
  }
  function choose(value) {
    memory = `${value}|${Date.now()}`;
    try { localStorage.setItem(KEY, memory); } catch (e) { /* kept for this page only */ }
    apply();
  }

  // ?ga_debug sends this tab's events to DebugView, and shows where the choice stands.
  const debugLink = new URLSearchParams(location.search).has('ga_debug');
  let debugging = debugLink;
  try {
    if (debugLink) sessionStorage.setItem('ga-debug', '1');
    else debugging = sessionStorage.getItem('ga-debug') === '1';
  } catch (e) { /* storage blocked: this page only */ }

  /* ---------- Google tag ---------- */
  const here = new URL(page.path, location.origin).href;
  // Canonical address plus campaign parameters. Anything else in the query is never reported.
  function landing() {
    const url = new URL(here);
    const given = new URLSearchParams(location.search);
    UTM.forEach((k) => {
      const v = given.get(k);
      if (v && !v.includes('@')) url.searchParams.set(k, clip(v));
    });
    return url.href;
  }
  // Where the visitor came from, without its query string.
  function referrer() {
    try {
      const url = new URL(window.landingReferrer || document.referrer);
      return clip(url.origin + url.pathname, 420);
    } catch (e) { return ''; }
  }
  const arrival = { page_location: landing(), page_referrer: referrer() };

  let configured = false;
  let active = false;
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }

  function start() {
    if (active) return;
    active = true;
    window[`ga-disable-${ID}`] = false;
    if (!configured) {
      configured = true;
      gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied' });
      gtag('consent', 'update', { analytics_storage: 'granted' });
      const settings = {
        ...arrival,
        page_title: clip(page.title, 300),
        send_page_view: false,
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
        cookie_expires: 13 * MONTH / 1000,
        cookie_flags: 'SameSite=Lax;Secure',
      };
      // Set before the tag starts. A Google tag with its own settings in Analytics otherwise
      // applies those first: it sends a second pageview with the full address and skips these.
      gtag('set', settings);
      gtag('js', new Date());
      gtag('config', ID, settings);
      const tag = document.createElement('script');
      tag.async = true;
      tag.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ID)}`;
      document.head.append(tag);
    } else {
      gtag('consent', 'update', { analytics_storage: 'granted' });
    }
    // Declining and accepting again on the same page is still one view.
    if (!viewed) view(arrival.page_location);
  }

  function stop() {
    active = false;
    clearInterval(timer);
    window[`ga-disable-${ID}`] = true;
    if (configured) gtag('consent', 'update', { analytics_storage: 'denied' });
    document.cookie.split('; ').map((c) => c.split('=')[0]).filter((n) => /^_ga(_|$)/.test(n)).forEach((n) => {
      ['', `; domain=${location.hostname}`, `; domain=.${location.hostname}`].forEach((d) => {
        document.cookie = `${n}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT${d}`;
      });
    });
  }

  function send(name, params) {
    if (!active) return;
    // Sent with each event: on the settings above, the tag drops it.
    const all = { source_page: page.path, ...(debugging && { debug_mode: true }), ...params };
    Object.keys(all).forEach((k) => {
      if (all[k] === undefined || all[k] === '') delete all[k];
      else if (typeof all[k] === 'string' && !/^page_/.test(k)) all[k] = clip(all[k]);
    });
    gtag('event', name, all);
  }

  /* ---------- pageviews and reading ---------- */
  const article = page.contentType === 'article' && document.querySelector('#post');
  const about = { content_id: page.contentId, content_title: page.title, content_category: page.contentCategory, content_type: page.contentType };
  const DEPTHS = [25, 50, 75, 90];
  const ENGAGED_SECONDS = 30;
  let depth = 0, seconds = 0, engaged = false, printed = false, viewed = false, timer = 0;

  function view(address) {
    depth = 0; seconds = 0; engaged = false; printed = false; viewed = true;
    send('page_view', { page_location: address, page_title: clip(page.title, 300), ...about });
    clearInterval(timer);
    if (!article) return;
    send('article_view', about);
    // Only time with the tab in view counts.
    timer = setInterval(() => {
      if (document.visibilityState === 'visible') { seconds++; engage(); }
    }, 1000);
  }

  function engage() {
    if (engaged || seconds < ENGAGED_SECONDS || depth < 50) return;
    engaged = true;
    clearInterval(timer);
    send('article_engaged', { ...about, engaged_seconds: seconds, percent_scrolled: depth });
  }

  let queued = false;
  function measure() {
    queued = false;
    if (!active) return;
    const box = article.getBoundingClientRect();
    const read = (innerHeight - box.top) / box.height * 100;
    DEPTHS.filter((d) => d > depth && read >= d).forEach((d) => {
      depth = d;
      send('article_scroll_depth', { ...about, percent_scrolled: d });
    });
    engage();
  }
  if (article) {
    addEventListener('scroll', () => {
      if (!queued) { queued = true; requestAnimationFrame(measure); }
    }, { passive: true });
  }

  // Going back can restore a page from memory without running it again: that is a new view.
  addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    const before = active;
    apply();
    if (before && active) view(here);
  });

  /* ---------- clicks: one event per click ---------- */
  function clicked(e) {
    if (!active || (e.type === 'auxclick' && e.button !== 1)) return;
    const el = e.target.closest?.('a[href], button');
    if (!el) return;
    if (el.id === 'toggle') {
      if (e.type === 'click') send('reseal_toggle', { seal_state: window.Seal?.isSealed() ? 'sealed' : 'restored' });
      return;
    }
    if (el.tagName !== 'A' || el.matches('.skip')) return;

    const d = el.dataset;
    const outside = el.origin !== location.origin;
    const params = {
      content_id: d.contentId,
      content_title: d.contentTitle,
      content_category: d.contentCategory,
      link_label: d.linkLabel,
      link_type: d.linkType || (outside ? 'external' : 'internal'),
      // Hostname only. For mail links there is none, and the address is never sent.
      destination_domain: outside ? el.hostname : undefined,
    };
    if (!d.event) {
      if (el.closest('nav')) params.link_type = d.tab ? 'primary_nav' : 'filter';
      // Links inside an article have no ID of their own, so they are reported against the article.
      params.content_id ||= outside ? page.contentId : clip(el.pathname + (params.link_type === 'filter' ? el.hash : ''));
    }
    send(d.event || 'navigation_click', params);
  }
  document.addEventListener('click', clicked);
  document.addEventListener('auxclick', clicked);

  // The CV is saved through the print dialog, from the button or the keyboard. Counted once per view.
  addEventListener('beforeprint', () => {
    if (page.contentId !== 'cv' || printed) return;
    printed = true;
    send('cv_print_requested', { ...about, link_type: 'print' });
  });

  /* ---------- consent panel ---------- */
  let panel;
  function ask() {
    if (panel) return;
    panel = document.createElement('div');
    panel.className = 'consent';
    panel.setAttribute('role', 'region');
    panel.setAttribute('aria-label', 'Analytics choice');
    const name = navigator.globalPrivacyControl === true ? 'Global Privacy Control' : 'Do Not Track';
    const now = choice();
    const status = now ? `<strong>Analytics is ${now === 'accepted' ? 'on' : 'off'} in this browser.</strong> ` : '';
    panel.innerHTML = signal
      ? `<p>Your browser sends a privacy signal (${name}), so analytics stays off here. <a href="/privacy/">Privacy</a></p><div><button type="button" data-choice="">Close</button></div>`
      : `<p>${status}May this site use Google Analytics to count visits and see what is read? No advertising. Everything works either way. <a href="/privacy/">Privacy</a></p><div><button type="button" data-choice="declined">Decline</button><button type="button" data-choice="accepted">Accept</button></div>`;
    panel.addEventListener('click', (e) => {
      const button = e.target.closest('button');
      if (!button) return;
      e.stopPropagation();
      close();
      if (button.dataset.choice) choose(button.dataset.choice);
    });
    document.querySelector('.skip').after(panel);
    // Room to scroll the footer clear of the panel.
    document.body.style.paddingBottom = `${panel.offsetHeight}px`;
  }
  function close() {
    panel?.remove();
    panel = undefined;
    document.body.style.paddingBottom = '';
  }

  function apply() {
    const now = choice();
    if (now === 'accepted') start(); else if (active || now === 'declined') stop();
    if (!now) return ask();
    close();
    // The campaign is recorded or refused by now; leave a clean address to copy and share.
    const url = new URL(location.href);
    const had = UTM.filter((k) => url.searchParams.has(k));
    if (had.length) {
      had.forEach((k) => url.searchParams.delete(k));
      history.replaceState(history.state, '', url);
    }
  }

  document.querySelectorAll('[data-analytics-settings]').forEach((b) => {
    b.hidden = false;
    b.addEventListener('click', () => { ask(); panel.querySelector('button').focus(); });
  });
  // A choice made in another tab applies here too.
  addEventListener('storage', (e) => { if (e.key === KEY || e.key === null) apply(); });
  apply();
  if (debugLink) ask();
})();

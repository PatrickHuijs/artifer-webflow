/*
 * INSIGHT POP-UP 1.4.0 (Artifer)
 * Video and article pop-ups for Insights, each on its own URL (/insights/[slug]).
 *
 * How it works
 * - The pop-up markup lives on the Insights Template page, bound to the CMS item ([data-insight-popup="component"]).
 *   A direct visit to /insights/[slug] renders the grid with that pop-up open.
 * - On any other page, a click on a card link ([data-insight-link], a native link to the item page) fetches the item
 *   page, takes its pop-up and shows it in place. The URL changes to the item URL (pushState); Back closes it.
 * - Prev / next walk the card links on the page in grid order (wraps around) and swap the URL in place.
 * - End panel: a page can hold a hidden [data-insight-end="source"] with a frame inside ([data-insight-anim="frame"]).
 *   It is shown as one more step after the last card (e.g. Home: 3 insights, then a link to all insights). It has no URL
 *   of its own: the address goes back to the page while it shows.
 * - Video items start playing when they open: from a card click, prev / next, Back / Forward and a direct visit.
 *   If the browser blocks sound without a click (direct visit, some Safari cases), the video starts muted instead;
 *   that automatic mute is not carried over as the visitor's mute choice.
 * - Close: close button, backdrop, Escape. Focus is trapped while open and returns to the card on close.
 * - Motion (GSAP, Site settings > Head): open = backdrop fades in, panel rises and fades in, buttons follow;
 *   close = the reverse; prev / next = the frame slides out in the click direction while the next item loads,
 *   then the new frame slides in. The neighbours of the open item are preloaded. Reduced motion: short fades only.
 *   Without GSAP the pop-up still works, without animation.
 *
 * Hooks
 *   [data-insight-link]                         card link to the item page
 *   [data-insight-popup="component"]            pop-up root (role dialog), gets data-insight-state="open|closed"
 *   [data-insight-popup="close|prev|next"]      buttons (backdrop also closes)
 *   [data-insight-popup="scroll"]               article scroll panel, gets data-insight-scroll="end" at the bottom
 *   [data-insight-type]                         CMS Type (Video / Article), read by the CSS
 *   [data-insight-video="component|video|toggle|mute|track|progress|time"]  video player, gets data-video-state
 *                                              and data-video-muted (mute choice is kept for the next video in this visit)
 *   [data-insight-anim="backdrop|wrap|frame|buttons"]  animated parts (frame = the part swapped on prev / next)
 * CSS (states only) lives in Global Custom Code > Custom (Insight pop-up). Respects prefers-reduced-motion.
 */
(function () {
  var SEL = '[data-insight-popup="component" i]';
  var cache = {};
  var host = null;       // pop-up element in the DOM
  var current = '';      // path of the open item
  var lastFocus = null;
  var baseTitle = document.title;
  var listPath = '';
  var pushed = false;    // the open state was pushed onto history by this script
  var tl = null;         // running open / close timeline
  var mutedPref = false; // mute choice, carried over to the next video
  var END = '#insight-end'; // step id of the end panel
  var pagePath = '';     // the page the pop-ups open on
  var reduceMq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

  function reduced() {
    return !!(reduceMq && reduceMq.matches);
  }
  function part(root, name) {
    return root ? root.querySelector('[data-insight-anim="' + name + '" i]') : null;
  }
  function killTl() {
    if (tl) tl.kill();
    tl = null;
  }

  function cleanPath(url) {
    try {
      return new URL(url, location.href).pathname.replace(/\/+$/, '') || '/';
    } catch (e) {
      return '';
    }
  }

  function isItemPath(p) {
    return !!p && !!listPath && p.indexOf(listPath + '/') === 0;
  }

  // Card links on the page, in DOM (grid) order, without duplicates and without links inside the pop-up
  function itemPaths() {
    var seen = {};
    var out = [];
    document.querySelectorAll('a[data-insight-link]').forEach(function (a) {
      if (a.closest(SEL)) return;
      var p = cleanPath(a.href);
      if (p && !seen[p]) {
        seen[p] = true;
        out.push(p);
      }
    });
    if (out.length && endFrame()) out.push(END);
    return out;
  }

  // End panel: the current pop-up with its frame swapped for the end frame from the page
  function endFrame() {
    return document.querySelector('[data-insight-end="source" i] [data-insight-anim="frame" i]');
  }
  function endData() {
    var src = endFrame();
    if (!host || !src) return Promise.reject(new Error('no end panel'));
    var el = host.cloneNode(true);
    var f = part(el, 'frame');
    if (f) f.replaceWith(src.cloneNode(true));
    el.setAttribute('data-insight-type', 'end');
    el.setAttribute('aria-label', 'All insights');
    return Promise.resolve({ html: el.outerHTML, title: baseTitle });
  }

  function load(path) {
    if (path === END) return endData();
    if (!cache[path]) {
      cache[path] = fetch(path, { credentials: 'same-origin' })
        .then(function (r) {
          if (!r.ok) throw new Error('status ' + r.status);
          return r.text();
        })
        .then(function (html) {
          var doc = new DOMParser().parseFromString(html, 'text/html');
          var el = doc.querySelector(SEL);
          if (!el) throw new Error('no pop-up');
          return { html: el.outerHTML, title: doc.title };
        });
      cache[path].catch(function () {
        delete cache[path];
      });
    }
    return cache[path];
  }

  /* ---------- Video player ---------- */
  function pad(n) {
    return (n < 10 ? '0' : '') + n;
  }
  function fmt(s) {
    s = Math.max(0, Math.floor(s || 0));
    return pad(Math.floor(s / 60)) + ':' + pad(s % 60);
  }

  function initVideo(root) {
    var box = root.querySelector('[data-insight-video="component" i]');
    if (!box || box.dataset.videoInit) return;
    box.dataset.videoInit = 'true';
    var v = box.querySelector('video');
    var toggle = box.querySelector('[data-insight-video="toggle" i]');
    var track = box.querySelector('[data-insight-video="track" i]');
    var bar = box.querySelector('[data-insight-video="progress" i]');
    var time = box.querySelector('[data-insight-video="time" i]');
    var mute = box.querySelector('[data-insight-video="mute" i]');
    if (!v) return;
    if (!(v.getAttribute('src') || '').trim()) {
      v.removeAttribute('src');
      box.setAttribute('data-video-state', 'empty');
    }

    function setState(s) {
      box.setAttribute('data-video-state', s);
      if (toggle) toggle.setAttribute('aria-label', s === 'playing' ? 'Pause video' : 'Play video');
    }
    // Progress bar fills with the played part; the time counts down what is left
    function tick() {
      var d = isFinite(v.duration) ? v.duration : 0;
      if (bar) bar.style.transform = 'scaleX(' + (d ? v.currentTime / d : 0) + ')';
      if (time) time.textContent = fmt(d ? d - v.currentTime : 0);
    }
    function play() {
      if (!v.getAttribute('src')) return;
      var p = v.play();
      if (p && p.catch) p.catch(function (err) {
        // Sound blocked without a user gesture: start muted (not saved as the visitor's mute choice)
        if (err && err.name === 'NotAllowedError' && !v.muted) {
          box._autoMute = true;
          v.muted = true;
          var q = v.play();
          if (q && q.catch) q.catch(function () {});
        }
      });
    }
    function flip() {
      if (v.paused || v.ended) play();
      else v.pause();
    }

    v.addEventListener('play', function () { setState('playing'); });
    v.addEventListener('pause', function () { if (!v.ended) setState('paused'); });
    v.addEventListener('ended', function () { setState('ended'); });
    // Mute: the button flips the sound; the choice carries over to the next video
    function syncMute() {
      box.setAttribute('data-video-muted', v.muted ? 'true' : 'false');
      if (mute) {
        mute.setAttribute('aria-label', v.muted ? 'Unmute video' : 'Mute video');
        mute.setAttribute('aria-pressed', v.muted ? 'true' : 'false');
      }
    }
    v.muted = mutedPref;
    v.addEventListener('volumechange', function () {
      if (!box._autoMute) mutedPref = v.muted;
      syncMute();
    });
    if (mute) mute.addEventListener('click', function () {
      box._autoMute = false;
      v.muted = !v.muted;
    });
    syncMute();
    v.addEventListener('timeupdate', tick);
    v.addEventListener('loadedmetadata', tick);
    v.addEventListener('click', flip);
    if (toggle) toggle.addEventListener('click', flip);
    if (track) {
      track.addEventListener('click', function (e) {
        if (!isFinite(v.duration)) return;
        var r = track.getBoundingClientRect();
        v.currentTime = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * v.duration;
        tick();
      });
    }
    box._play = play;
    box._stop = function () { v.pause(); };
    tick();
  }

  function stopVideo(root) {
    var box = root && root.querySelector('[data-insight-video="component" i]');
    if (box && box._stop) box._stop();
  }

  function isVideo(root) {
    return (root.getAttribute('data-insight-type') || '').trim().toLowerCase() === 'video';
  }

  /* ---------- Article scroll end ---------- */
  function initScroll(root) {
    var s = root.querySelector('[data-insight-popup="scroll" i]');
    if (!s || s.dataset.scrollInit) return;
    s.dataset.scrollInit = 'true';
    function check() {
      var end = s.scrollTop + s.clientHeight >= s.scrollHeight - 4;
      if (end) s.setAttribute('data-insight-scroll', 'end');
      else s.removeAttribute('data-insight-scroll');
    }
    s.addEventListener('scroll', check, { passive: true });
    check();
  }

  /* ---------- Motion ---------- */
  // Open: set the start values, switch the state to open, then animate in
  function animIn(root) {
    var g = window.gsap;
    killTl();
    if (!g) {
      root.offsetWidth;
      root.setAttribute('data-insight-state', 'open');
      return;
    }
    var r = reduced();
    var back = part(root, 'backdrop');
    var wrap = part(root, 'wrap');
    var btns = part(root, 'buttons');
    var all = [back, wrap, btns].filter(Boolean);
    g.killTweensOf(all);
    if (back) g.set(back, { opacity: 0 });
    if (wrap) g.set(wrap, { opacity: 0, y: r ? 0 : 48 });
    if (btns) g.set(btns, { opacity: 0, y: r ? 0 : 12 });
    root.setAttribute('data-insight-state', 'open');
    tl = g.timeline({
      onComplete: function () {
        g.set(all, { clearProps: 'opacity,transform' });
        tl = null;
      }
    });
    if (back) tl.to(back, { opacity: 1, duration: r ? 0.2 : 0.5, ease: 'power2.out' }, 0);
    if (wrap) tl.to(wrap, { opacity: 1, y: 0, duration: r ? 0.2 : 0.8, ease: 'expo.out' }, r ? 0 : 0.06);
    if (btns) tl.to(btns, { opacity: 1, y: 0, duration: r ? 0.2 : 0.6, ease: 'expo.out' }, r ? 0 : 0.28);
  }

  // Close: animate out, then switch the state to closed
  function animOut(root, done) {
    var g = window.gsap;
    killTl();
    if (!g) {
      root.setAttribute('data-insight-state', 'closed');
      done();
      return;
    }
    var r = reduced();
    var back = part(root, 'backdrop');
    var wrap = part(root, 'wrap');
    var btns = part(root, 'buttons');
    var all = [back, wrap, btns].filter(Boolean);
    g.killTweensOf(all);
    tl = g.timeline({
      onComplete: function () {
        root.setAttribute('data-insight-state', 'closed');
        g.set(all, { clearProps: 'opacity,transform' });
        tl = null;
        done();
      }
    });
    if (btns) tl.to(btns, { opacity: 0, duration: r ? 0.15 : 0.2, ease: 'power2.in' }, 0);
    if (wrap) tl.to(wrap, { opacity: 0, y: r ? 0 : 32, duration: r ? 0.15 : 0.4, ease: 'power3.in' }, 0);
    if (back) tl.to(back, { opacity: 0, duration: r ? 0.15 : 0.4, ease: 'power2.in' }, r ? 0 : 0.12);
  }

  // Prev / next: the frame slides out against the click direction (dir 1 = next, -1 = prev, 0 = fade only)
  function frameOut(dir) {
    var g = window.gsap;
    var f = part(host, 'frame');
    stopVideo(host);
    if (!g || !f) return Promise.resolve();
    var r = reduced();
    return new Promise(function (resolve) {
      g.to(f, {
        opacity: 0,
        x: r ? 0 : -dir * 64,
        duration: r ? 0.15 : 0.3,
        ease: 'power2.in',
        overwrite: true,
        onComplete: resolve
      });
    });
  }

  function frameIn(f, dir) {
    var g = window.gsap;
    if (!g || !f) return;
    var r = reduced();
    g.fromTo(
      f,
      { opacity: 0, x: r ? 0 : dir * 64 },
      { opacity: 1, x: 0, duration: r ? 0.2 : 0.7, ease: 'expo.out', overwrite: true, clearProps: 'opacity,transform' }
    );
  }

  // Swap only the frame (and the item attributes on the root), so the panel and buttons stay in place
  function swapFrame(html) {
    var tmp = document.createElement('div');
    tmp.innerHTML = html;
    var el = tmp.firstElementChild;
    var nf = part(el, 'frame');
    var of = part(host, 'frame');
    if (!nf || !of) {
      mount(html);
      return null;
    }
    ['data-insight-type', 'aria-label'].forEach(function (a) {
      var v = el.getAttribute(a);
      if (v === null) host.removeAttribute(a);
      else host.setAttribute(a, v);
    });
    if (window.gsap) window.gsap.set(nf, { opacity: 0 });
    of.replaceWith(nf);
    wire(host);
    return nf;
  }

  // Load the items before and after the open one, so prev / next don't wait
  function preloadAround() {
    var paths = itemPaths();
    var i = paths.indexOf(current);
    if (i < 0 || paths.length < 2) return;
    [paths[(i + 1) % paths.length], paths[(i - 1 + paths.length) % paths.length]].forEach(function (p) {
      load(p).catch(function () {});
    });
  }

  /* ---------- Open / close ---------- */
  function lock(on) {
    if (on) document.documentElement.setAttribute('data-insight-open', '');
    else document.documentElement.removeAttribute('data-insight-open');
    if (window.lenis) {
      if (on) window.lenis.stop();
      else window.lenis.start();
    }
  }

  function setNav(root) {
    var many = itemPaths().length > 1;
    root.querySelectorAll('[data-insight-popup="prev" i], [data-insight-popup="next" i]').forEach(function (b) {
      b.hidden = !many;
    });
  }

  function wire(root) {
    initVideo(root);
    initScroll(root);
    setNav(root);
    var s = root.querySelector('[data-insight-popup="scroll" i]');
    if (s) s.scrollTop = 0;
  }

  // Put a pop-up (fresh from a fetch) in place of the current one
  function mount(html) {
    var tmp = document.createElement('div');
    tmp.innerHTML = html;
    var el = tmp.firstElementChild;
    if (host) {
      stopVideo(host);
      el.setAttribute('data-insight-state', host.getAttribute('data-insight-state') || 'closed');
      host.replaceWith(el);
    } else {
      el.setAttribute('data-insight-state', 'closed');
      (document.querySelector('.page-wrapper') || document.body).appendChild(el);
    }
    host = el;
    wire(el);
    return el;
  }

  function show(autoplay) {
    if (!host) return;
    lock(true);
    animIn(host);
    var focusEl = host.querySelector('[data-insight-popup="close" i]:not([aria-hidden])') || host;
    if (focusEl === host) host.setAttribute('tabindex', '-1');
    // Focus a moment later, once the pop-up is visible
    setTimeout(function () {
      focusEl.focus({ preventScroll: true });
    }, 50);
    if (autoplay && isVideo(host)) {
      var box = host.querySelector('[data-insight-video="component" i]');
      if (box && box._play) box._play();
    }
    preloadAround();
  }

  function hide() {
    if (!host) return;
    stopVideo(host);
    current = '';
    document.title = baseTitle;
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
    var el = host;
    animOut(el, function () {
      // Unlock the page scroll only when the pop-up is gone (no scrollbar jump during the fade), unless it reopened
      if (!current) lock(false);
    });
  }

  // Open an item: from the cache / a fetch, or the pop-up already on the page (template page).
  // When a pop-up is already open, only its frame is swapped (dir: 1 next, -1 prev, 0 fade).
  function open(path, mode, autoplay, dir) {
    if (!path || path === current) return;
    if (path === END && !host) return;
    var url = path === END ? pagePath : path;
    var wasOpen = !!current && !!host;
    current = path;
    document.documentElement.setAttribute('data-insight-loading', '');
    var ready = wasOpen ? Promise.all([load(path), frameOut(dir || 0)]).then(function (res) { return res[0]; }) : load(path);
    return ready
      .then(function (data) {
        if (current !== path) return;
        var nf = null;
        if (wasOpen) nf = swapFrame(data.html);
        else mount(data.html);
        document.title = data.title;
        if (mode === 'push') {
          history.pushState({ insight: path }, '', url);
          pushed = true;
        } else if (mode === 'replace') {
          history.replaceState({ insight: path }, '', url);
        }
        if (!wasOpen) {
          show(autoplay);
          return;
        }
        if (nf) frameIn(nf, dir || 0);
        preloadAround();
        if (autoplay && isVideo(host)) {
          var box = host.querySelector('[data-insight-video="component" i]');
          if (box && box._play) box._play();
        }
      })
      .catch(function () {
        // Fetch failed: fall back to a normal page load
        if (path !== END) window.location.href = path;
        else current = '';
      })
      .then(function () {
        document.documentElement.removeAttribute('data-insight-loading');
      });
  }

  function close() {
    if (!current) return;
    if (pushed && history.state && history.state.insight) {
      history.back(); // popstate closes it
      return;
    }
    hide();
    history.replaceState({}, '', listPath);
  }

  function step(dir) {
    var paths = itemPaths();
    if (paths.length < 2) return;
    var i = paths.indexOf(current);
    var next = paths[(i + dir + paths.length) % paths.length];
    open(next, 'replace', true, dir);
  }

  /* ---------- Events ---------- */
  function onClick(e) {
    var a = e.target.closest && e.target.closest('a[data-insight-link]');
    if (a && !a.closest(SEL)) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var p = cleanPath(a.href);
      if (!isItemPath(p)) return;
      e.preventDefault();
      lastFocus = a;
      open(p, 'push', true);
      return;
    }
    if (!host || !host.contains(e.target)) return;
    var btn = e.target.closest('[data-insight-popup]');
    if (!btn) return;
    var role = (btn.getAttribute('data-insight-popup') || '').trim().toLowerCase();
    if (role === 'close') close();
    else if (role === 'prev') step(-1);
    else if (role === 'next') step(1);
  }

  function onKey(e) {
    if (!current || !host) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
      return;
    }
    if (e.key !== 'Tab') return;
    // Keep focus inside the pop-up
    var items = Array.prototype.filter.call(
      host.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"]), video[controls]'),
      function (el) {
        return !el.hidden && el.offsetParent !== null;
      }
    );
    if (!items.length) return;
    var first = items[0];
    var last = items[items.length - 1];
    if (e.shiftKey && (document.activeElement === first || !host.contains(document.activeElement))) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  function onPop() {
    var p = cleanPath(location.href);
    pushed = !!(history.state && history.state.insight);
    if (isItemPath(p)) open(p, 'none', true, 0);
    else if (current) hide();
  }

  function prefetch(e) {
    var a = e.target.closest && e.target.closest('a[data-insight-link]');
    if (!a || a.closest(SEL)) return;
    var p = cleanPath(a.href);
    if (isItemPath(p)) load(p).catch(function () {});
  }

  function init() {
    if (window.__insightPopupInit) return;
    var links = document.querySelectorAll('a[data-insight-link]');
    var onPage = document.querySelector(SEL);
    if (!links.length && !onPage) return;
    window.__insightPopupInit = true;

    pagePath = cleanPath(location.href);
    var first = links.length ? cleanPath(links[0].href) : cleanPath(location.href);
    listPath = first.replace(/\/[^/]+$/, '');

    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerover', prefetch, { passive: true });
    document.addEventListener('focusin', prefetch);
    window.addEventListener('popstate', onPop);

    // Template page: the pop-up for this item is already on the page and opens on load
    if (onPage) {
      host = onPage;
      current = cleanPath(location.href);
      cache[current] = Promise.resolve({ html: onPage.outerHTML, title: document.title });
      baseTitle = document.title;
      wire(onPage);
      history.replaceState({}, '', location.href);
      show(true);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

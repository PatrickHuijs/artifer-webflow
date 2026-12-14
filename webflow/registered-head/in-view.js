/* IN VIEW 3.0.0
   Registered site script "InView" (header). CSS (active states) lives in Global Custom Code > Custom.
   Middle of the screen (the mobile stand-in for hover): .step-card_component, .insight-card_component and .number-row_component
   get data-inview="true" while they cross the middle line of the viewport (a 2% band, so one card at a time) and "false" when they leave it,
   so their hover / open state plays in and out as you scroll. The CSS only uses this on mobile (max-width 767px).
   With reduced motion the cards still toggle (their transitions are off). Waits for prerendered pages to be shown.
   3.0.0: the Icon Tile corner close-in animation (once mode, html[data-inview-anim]) is removed. */
(function () {
  var MIDDLE = '.step-card_component, .insight-card_component, .number-row_component';

  function set(el, on) {
    el.style.setProperty('--inview-delay', '0s');
    el.setAttribute('data-inview', on ? 'true' : 'false');
  }

  function start() {
    if (!('IntersectionObserver' in window)) return;
    var band = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { set(e.target, e.isIntersecting); });
    }, { rootMargin: '-49% 0px -49% 0px' });
    document.querySelectorAll(MIDDLE).forEach(function (el) { band.observe(el); });
  }

  function go() {
    if (document.prerendering) document.addEventListener('prerenderingchange', start, { once: true });
    else start();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go);
  else go();
})();

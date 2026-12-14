/* FOOTER PARALLAX (Osmo Supply) + NAV HIDE. Hooks: [data-footer-parallax], [data-footer-parallax-inner], [data-footer-parallax-dark]; sets [data-nav-hidden] on [data-nav="component"] while the footer is in view (CSS: Global Custom Code > Nav). Parallax skipped with prefers-reduced-motion. Refreshes ScrollTrigger when the page height changes */
(function () {
  function init() {
    if (!window.gsap || !window.ScrollTrigger) return;
    gsap.registerPlugin(ScrollTrigger);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const nav = document.querySelector('[data-nav="component" i]');

    document.querySelectorAll('[data-footer-parallax]').forEach((el) => {
      if (el.dataset.footerParallaxInit) return;
      el.dataset.footerParallaxInit = 'true';

      if (nav) {
        ScrollTrigger.create({
          trigger: el,
          start: 'top bottom',
          end: 'bottom top',
          onToggle: (self) => nav.setAttribute('data-nav-hidden', self.isActive ? 'true' : 'false'),
        });
      }
      if (reduce) return;

      const tl = gsap.timeline({
        scrollTrigger: { trigger: el, start: 'clamp(top bottom)', end: 'clamp(top top)', scrub: true },
      });
      const inner = el.querySelector('[data-footer-parallax-inner]');
      const dark = el.querySelector('[data-footer-parallax-dark]');
      if (inner) tl.from(inner, { yPercent: -25, ease: 'linear' });
      if (dark) tl.from(dark, { opacity: 0.5, ease: 'linear' }, '<');
    });

    if (window.ResizeObserver && !window.__phStRefresh) {
      window.__phStRefresh = true;
      let timer;
      new ResizeObserver(() => {
        clearTimeout(timer);
        timer = setTimeout(() => ScrollTrigger.refresh(), 200);
      }).observe(document.body);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

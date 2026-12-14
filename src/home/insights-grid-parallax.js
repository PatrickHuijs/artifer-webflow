/*
  INSIGHTS GRID PARALLAX (Home). Home section script.
       Hooks: [data-insights="component|image"]. The image is 120% tall at top -10% (on .insights-grid_image) and drifts with the scroll.
       Needs GSAP + ScrollTrigger (Site settings > Head). Off with prefers-reduced-motion.
*/
(function () {
  function init() {
    var root = document.querySelector('[data-insights="component"]');
    if (!root || root.hasAttribute('data-insights-ready') || !window.gsap || !window.ScrollTrigger) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var img = root.querySelector('[data-insights="image"]');
    if (!img) return;
    root.setAttribute('data-insights-ready', '');
    gsap.registerPlugin(window.ScrollTrigger);
    gsap.fromTo(img, { yPercent: -8 }, {
      yPercent: 8,
      ease: 'none',
      scrollTrigger: { trigger: root, start: 'top bottom', end: 'bottom top', scrub: true }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

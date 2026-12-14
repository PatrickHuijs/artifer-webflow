/*
  SITE: Lenis smooth scroll synced with GSAP ScrollTrigger. Exposes window.lenis. Libraries load in Site settings > Head. Skipped with prefers-reduced-motion
*/
(function () {
  function init() {
    if (window.__phSiteInit) return;
    window.__phSiteInit = true;

    var hasGsap = typeof window.gsap !== 'undefined';
    var hasST = typeof window.ScrollTrigger !== 'undefined';
    if (hasGsap && hasST) gsap.registerPlugin(ScrollTrigger);

    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || typeof window.Lenis === 'undefined') return;

    // Without GSAP, Lenis runs its own requestAnimationFrame loop
    var lenis = new Lenis({
      lerp: 0.07,
      smoothWheel: true,
      syncTouch: false,
      autoRaf: !hasGsap
    });
    window.lenis = lenis;

    if (hasGsap) {
      if (hasST) lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(function (time) {
        lenis.raf(time * 1000);
      });
      gsap.ticker.lagSmoothing(0);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

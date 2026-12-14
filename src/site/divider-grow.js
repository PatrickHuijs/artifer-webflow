/*
  DIVIDER GROW REVEAL. Hooks: [data-scroll-divider] (legacy: .divider-horizontal)
*/
(function () {
  function init() {
    if (!window.gsap || !window.ScrollTrigger) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.registerPlugin(ScrollTrigger);

    gsap.utils.toArray('[data-scroll-divider], .divider-horizontal').forEach(function (divider) {
      gsap.fromTo(divider,
        { width: '0%' },
        {
          width: '100%',
          duration: 1.3,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: divider,
            start: 'top 90%',
            toggleActions: 'play none none reverse'
          }
        }
      );
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

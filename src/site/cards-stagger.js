/*
  CARDS STAGGER ON SCROLL. Hooks: [data-scroll-stagger="wrapper"], [data-scroll-stagger="item"]
*/
(function () {
  function init() {
    if (!window.gsap || !window.ScrollTrigger) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.registerPlugin(ScrollTrigger);

    gsap.utils.toArray('[data-scroll-stagger="wrapper" i]').forEach(function (wrapper) {
      var items = wrapper.querySelectorAll('[data-scroll-stagger="item" i]');
      if (!items.length) return;
      gsap.fromTo(items,
        { y: '15%', opacity: 0 },
        {
          y: '0%',
          opacity: 1,
          stagger: 0.1,
          scrollTrigger: {
            trigger: wrapper,
            start: 'top bottom',
            end: 'top center',
            scrub: false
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

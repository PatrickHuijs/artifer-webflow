/*
  PARALLAX IMAGES. Hooks: [data-img-parallax="trigger"] with [data-animation="true"], child [data-img-parallax="target"]; optional [data-parallax] strength in % (default 9), [data-direction="reverse"]
*/
(function () {
  function isOn(value) {
    return ['true', 'yes', '1'].indexOf((value || '').trim().toLowerCase()) !== -1;
  }

  function init() {
    if (!window.gsap || !window.ScrollTrigger) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.registerPlugin(ScrollTrigger);

    gsap.utils.toArray('[data-img-parallax="trigger" i]').forEach(function (trigger) {
      if (!isOn(trigger.getAttribute('data-animation'))) return;
      var target = trigger.querySelector('[data-img-parallax="target" i]');
      if (!target) return;

      var strength = parseFloat(trigger.getAttribute('data-parallax')) || 9;
      var direction = (trigger.getAttribute('data-direction') || '').trim().toLowerCase() === 'reverse' ? -1 : 1;

      gsap.fromTo(target,
        { y: (strength * direction) + '%' },
        {
          y: (-strength * direction) + '%',
          ease: 'none',
          scrollTrigger: {
            trigger: trigger,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
            invalidateOnRefresh: true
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

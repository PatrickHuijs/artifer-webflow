/*
  TEXT SPLIT: masked heading reveal. Hooks: [data-split="heading"], optional [data-split-reveal="lines|words|chars"] (default lines)
*/
(function () {
  var config = {
    lines: { duration: 0.8, stagger: 0.08 },
    words: { duration: 0.6, stagger: 0.06 },
    chars: { duration: 0.4, stagger: 0.01 }
  };

  function show(el) {
    el.style.visibility = 'visible';
    el.style.opacity = '1';
  }

  function init() {
    var headings = document.querySelectorAll('[data-split="heading" i]');
    if (!headings.length) return;

    var ready = window.gsap && window.ScrollTrigger && window.SplitText;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // No libraries or reduced motion: never leave headings hidden
    if (!ready || reduce) {
      headings.forEach(show);
      return;
    }

    gsap.registerPlugin(SplitText, ScrollTrigger);

    headings.forEach(function (heading) {
      if (heading.dataset.splitInit) return;
      heading.dataset.splitInit = 'true';

      gsap.set(heading, { autoAlpha: 1 });

      var type = (heading.getAttribute('data-split-reveal') || 'lines').trim().toLowerCase();
      if (!config[type]) type = 'lines';

      var types =
        type === 'lines' ? ['lines'] :
        type === 'words' ? ['lines', 'words'] :
        ['lines', 'words', 'chars'];

      SplitText.create(heading, {
        type: types.join(', '),
        mask: 'lines',
        autoSplit: true,
        linesClass: 'line',
        wordsClass: 'word',
        charsClass: 'letter',
        onSplit: function (instance) {
          var inView = heading.getBoundingClientRect().top < window.innerHeight * 0.8;
          return gsap.from(instance[type], {
            yPercent: 110,
            duration: config[type].duration,
            stagger: config[type].stagger,
            ease: 'expo.out',
            scrollTrigger: inView ? undefined : {
              trigger: heading,
              start: 'clamp(top 80%)',
              once: true
            },
            delay: inView ? 0.1 : 0
          });
        }
      });
    });
  }

  function start() {
    var fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    fonts.then(init);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();

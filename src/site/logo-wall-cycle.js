/*
  LOGO WALL CYCLE (Osmo Supply): Home hero and Contact logo rows. Hooks: [data-logo-wall-cycle-init] (optional [data-logo-wall-shuffle="false"]), [data-logo-wall-list], [data-logo-wall-item], [data-logo-wall-target-parent], [data-logo-wall-target]. Visible count CSS lives in Global Custom Code > Components. Reduced motion: first logos, no cycling
*/
(function () {
  function initLogoWallCycle() {
    if (!window.gsap) return;
    var hasST = typeof window.ScrollTrigger !== 'undefined';
    if (hasST) gsap.registerPlugin(ScrollTrigger);

    const loopDelay = 1.5;   // Loop Duration
    const duration  = 0.9;   // Animation Duration

    document.querySelectorAll('[data-logo-wall-cycle-init]').forEach(root => {
      if (root.dataset.logoWallInit) return;
      root.dataset.logoWallInit = 'true';

      const list   = root.querySelector('[data-logo-wall-list]');
      if (!list) return;
      const items  = Array.from(list.querySelectorAll('[data-logo-wall-item]'));

      const shuffleFront = root.getAttribute('data-logo-wall-shuffle') !== 'false';
      const originalTargets = items
        .map(item => item.querySelector('[data-logo-wall-target]'))
        .filter(Boolean);

      let visibleItems   = [];
      let visibleCount   = 0;
      let pool           = [];
      let pattern        = [];
      let patternIndex   = 0;
      let tl;

      function isVisible(el) {
        return window.getComputedStyle(el).display !== 'none';
      }

      function shuffleArray(arr) {
        const a = arr.slice();
        for (let i = a.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
      }

      function setup() {
        if (tl) {
          tl.kill();
        }
        visibleItems = items.filter(isVisible);
        visibleCount = visibleItems.length;

        pattern = shuffleArray(
          Array.from({ length: visibleCount }, (_, i) => i)
        );
        patternIndex = 0;

        // remove all injected targets
        items.forEach(item => {
          item.querySelectorAll('[data-logo-wall-target]').forEach(old => old.remove());
        });

        pool = originalTargets.map(n => n.cloneNode(true));

        let front, rest;
        if (shuffleFront) {
          const shuffledAll = shuffleArray(pool);
          front = shuffledAll.slice(0, visibleCount);
          rest  = shuffleArray(shuffledAll.slice(visibleCount));
        } else {
          front = pool.slice(0, visibleCount);
          rest  = shuffleArray(pool.slice(visibleCount));
        }
        pool = front.concat(rest);

        for (let i = 0; i < visibleCount; i++) {
          const parent =
            visibleItems[i].querySelector('[data-logo-wall-target-parent]') ||
            visibleItems[i];
          parent.appendChild(pool.shift());
        }

        tl = gsap.timeline({ repeat: -1, repeatDelay: loopDelay });
        tl.call(swapNext);
        tl.play();
      }

      function swapNext() {
        const nowCount = items.filter(isVisible).length;
        if (nowCount !== visibleCount) {
          setup();
          return;
        }
        if (!pool.length) return;

        const idx = pattern[patternIndex % visibleCount];
        patternIndex++;

        const container = visibleItems[idx];
        const parent =
          container.querySelector('[data-logo-wall-target-parent]') ||
          container.querySelector('*:has(> [data-logo-wall-target])') ||
          container;
        const existing = parent.querySelectorAll('[data-logo-wall-target]');
        if (existing.length > 1) return;

        const current  = parent.querySelector('[data-logo-wall-target]');
        const incoming = pool.shift();

        gsap.set(incoming, { yPercent: 50, autoAlpha: 0 });
        parent.appendChild(incoming);

        if (current) {
          gsap.to(current, {
            yPercent: -50,
            autoAlpha: 0,
            duration,
            ease: "expo.inOut",
            onComplete: () => {
              current.remove();
              pool.push(current);
            }
          });
        }

        gsap.to(incoming, {
          yPercent: 0,
          autoAlpha: 1,
          duration,
          delay: 0.1,
          ease: "expo.inOut"
        });
      }

      setup();

      // Reduced motion: show the first logos, no cycling
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        tl.pause();
        return;
      }

      if (hasST) {
        ScrollTrigger.create({
          trigger: root,
          start: 'top bottom',
          end: 'bottom top',
          onEnter:     () => tl.play(),
          onLeave:     () => tl.pause(),
          onEnterBack: () => tl.play(),
          onLeaveBack: () => tl.pause()
        });
      }

      document.addEventListener('visibilitychange', () =>
        document.hidden ? tl.pause() : tl.play()
      );
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initLogoWallCycle);
  } else {
    initLogoWallCycle();
  }
})();

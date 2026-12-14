/*
  LOADER (intro animation): lines draw and letters reveal, the lines move onto the hero frame lines, then the nav and hero elements stagger in. Hooks: [data-loader]. CSS lives in the loader embed; start states (lines scaled to 0, wordmark at opacity 0) are native on the classes so nothing flashes before GSAP loads. Starts on DOMContentLoaded because GSAP and Lenis load with defer.
*/
(function () {
  var loader = document.querySelector('[data-loader="component"]');
  if (!loader) return;

  var root = document.documentElement;
  var handedOver = false;

  function handOver() {
    if (handedOver) return;
    handedOver = true;
    try { sessionStorage.setItem('artifer-loader-seen', '1'); } catch (e) {}
    if (window.lenis && window.lenis.start) window.lenis.start();
    loader.remove();
  }

  if (root.classList.contains('is-loader-skip')) {
    handOver();
    return;
  }

  function visible(list) {
    return Array.prototype.filter.call(list, function (el) { return el.getClientRects().length > 0; });
  }

  // Eyebrows type themselves when they enter the view. A fresh copy makes the typing run again at the right moment.
  function retype(el) {
    if (!el || !el.parentNode) return;
    var fresh = el.cloneNode(true);
    fresh.removeAttribute('data-eyebrow-state');
    el.parentNode.replaceChild(fresh, el);
    gsap.set(fresh, { autoAlpha: 1 });
  }

  // Borders are painted on whole screen pixels: snap a position the same way
  function snap(value) {
    var dpr = window.devicePixelRatio || 1;
    return Math.round(value * dpr) / dpr;
  }

  function start() {
    if (typeof gsap === 'undefined') {
      handOver();
      return;
    }

    var hero = document.querySelector('.hero_component');
    var nav = document.querySelector('.nav_component');
    if (!hero || !nav) {
      handOver();
      return;
    }

    var rows = hero.querySelectorAll(':scope > .frame_row');
    var box = hero.querySelector('.frame_box');

    var top = loader.querySelector('[data-loader="line-top"]');
    var bottom = loader.querySelector('[data-loader="line-bottom"]');
    var left = loader.querySelector('[data-loader="line-left"]');
    var right = loader.querySelector('[data-loader="line-right"]');
    var logo = loader.querySelector('.loader_logo');
    var letters = loader.querySelectorAll('[data-loader="letter"]');

    // Hero elements that come in after the lines land
    var navItems = visible(nav.querySelectorAll('.navbar_logo, .navbar_link, .navbar_menu-button'));
    var corners = hero.querySelectorAll('.frame_corners');
    var eyebrows = hero.querySelectorAll('.eyebrow');
    var heading = hero.querySelector('.heading');
    var button = hero.querySelector('.hero_button');
    var canvas = hero.querySelector('.hero_visual-canvas');
    var logoBar = hero.querySelector('.hero_logos');
    var logos = visible(hero.querySelectorAll('.hero_logo'));
    var parts = [].concat(navItems, Array.prototype.slice.call(corners), Array.prototype.slice.call(eyebrows), [heading, button, canvas, logoBar], logos).filter(Boolean);

    // Start at the top of the page with scrolling locked
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);
    if (window.lenis && window.lenis.stop) {
      window.lenis.scrollTo(0, { immediate: true });
      window.lenis.stop();
    }

    // Where each hero line is painted (1px lines: top/left edge of the border)
    function navLine() { return snap(nav.getBoundingClientRect().bottom) - 1; }
    function logoBarLine() { return rows[1] ? snap(rows[1].getBoundingClientRect().bottom) - 1 : window.innerHeight; }
    function leftLine() { return box ? snap(box.getBoundingClientRect().left) : 0; }
    function rightLine() { return box ? snap(box.getBoundingClientRect().right) - 1 : window.innerWidth - 1; }

    // Distance from the loader line's exact current position to its hero line
    function moveY(line, target) { return function () { return target() - line.getBoundingClientRect().top; }; }
    function moveX(line, target) { return function () { return target() - line.getBoundingClientRect().left; }; }

    gsap.set(parts, { autoAlpha: 0 });
    gsap.set(navItems, { y: 12 });
    gsap.set([top, bottom], { scaleX: 0, transformOrigin: '50% 50%' });
    gsap.set([left, right], { scaleY: 0, transformOrigin: '50% 50%' });
    gsap.set(letters, { y: 34 });
    gsap.set(logo, { autoAlpha: 1 });

    // Hero reveal, one element after the other
    function reveal() {
      var rv = gsap.timeline();

      rv.to(navItems, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power3.out', stagger: 0.07 }, 0)
        .to(corners, { autoAlpha: 1, duration: 0.2, ease: 'none' }, 0.1)
        .call(function () { retype(eyebrows[0]); }, null, 0.2);

      if (heading) {
        if (window.SplitText) {
          var split = SplitText.create(heading, { type: 'lines', mask: 'lines', linesClass: 'line' });
          gsap.set(heading, { autoAlpha: 1 });
          rv.from(split.lines, { yPercent: 110, duration: 1, ease: 'expo.out', stagger: 0.08, onComplete: function () { split.revert(); } }, 0.3);
        } else {
          rv.fromTo(heading, { y: 16 }, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'expo.out' }, 0.3);
        }
      }

      rv.fromTo(button, { y: 12 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power3.out' }, 0.55)
        .fromTo(canvas, { autoAlpha: 0, clipPath: 'inset(100% 0% 0% 0%)' }, { autoAlpha: 1, clipPath: 'inset(0% 0% 0% 0%)', duration: 1.3, ease: 'expo.inOut', clearProps: 'clipPath' }, 0.6)
        .to(logoBar, { autoAlpha: 1, duration: 0.6, ease: 'power2.out' }, 0.75)
        // The logo bar titles (one per row) type in together
        .call(function () { Array.prototype.slice.call(eyebrows, 1).forEach(retype); }, null, 0.85)
        .fromTo(logos, { y: 12 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power3.out', stagger: 0.08 }, 0.9);
    }

    var tl = gsap.timeline({ delay: 0.15 });

    // 1. Lines draw in, letters reveal from below
    tl.to([top, bottom], { scaleX: 1, duration: 1.1, ease: 'power3.inOut', stagger: 0.08 }, 0)
      .to([left, right], { scaleY: 1, duration: 1.1, ease: 'power3.inOut', stagger: 0.08 }, 0.1)
      .to(letters, { y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.06 }, 0.45)

    // 2. Letters leave upwards
      .to(letters, { y: -34, duration: 0.55, ease: 'power3.in', stagger: 0.04 }, '+=0.45')

    // 3. Lines move onto the hero frame lines
      .addLabel('move', '-=0.1')
      .to(top, { y: moveY(top, navLine), duration: 1.1, ease: 'expo.inOut' }, 'move')
      .to(bottom, { y: moveY(bottom, logoBarLine), duration: 1.1, ease: 'expo.inOut' }, 'move')
      .to(left, { x: moveX(left, leftLine), duration: 1.1, ease: 'expo.inOut' }, 'move')
      .to(right, { x: moveX(right, rightLine), duration: 1.1, ease: 'expo.inOut' }, 'move')

    // 4. Lines have landed on the real ones: start the hero, then drop the overlay in the same frame as the lines
      .addLabel('land', 'move+=1.1')
      .call(reveal, null, 'land-=0.2')
      .call(handOver, null, 'land');

    // Safety net: never leave the page covered or the hero hidden
    setTimeout(function () {
      if (handedOver) return;
      gsap.set(parts, { autoAlpha: 1, y: 0 });
      handOver();
    }, 8000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();

/*
  TESTIMONIALS SLIDER (Home). The CSS for this section lives in the section's embed in Webflow.
       Hooks: [data-testimonials="component|track|item|prev|next|dots"]. The active item gets data-testimonial-state="open";
       the card's open/closed CSS lives in Global Custom Code > Components. Needs GSAP + ScrollTrigger (Site settings > Head).
*/
(function () {
  function init() {
    var root = document.querySelector('[data-testimonials="component"]');
    if (!root || root.hasAttribute('data-testimonials-ready') || !window.gsap) return;
    var track = root.querySelector('[data-testimonials="track"]');
    if (!track) return;
    var originals = Array.prototype.slice.call(track.querySelectorAll('[data-testimonials="item"]'));
    if (!originals.length) return;
    if (originals.length === 1) { originals[0].setAttribute('data-testimonial-state', 'open'); return; }
    root.setAttribute('data-testimonials-ready', '');

    var gsap = window.gsap;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var desktop = window.matchMedia('(min-width: 768px)');
    var DUR = reduce ? 0 : 0.8;
    var EASE = 'power3.inOut';
    var viewport = track.closest('.testimonials_slider') || track.parentElement;
    var prevBtn = root.querySelector('[data-testimonials="prev"]');
    var nextBtn = root.querySelector('[data-testimonials="next"]');
    var dotsWrap = root.querySelector('[data-testimonials="dots"]');
    var S = 0, SH = 0, W = 0, H = 0, G = 0;
    var tl = null, hovered = false, inView = false, dragging = false, started = false;

    originals.forEach(function (el, i) { el.setAttribute('data-testimonial-index', i); });

    function items() {
      return Array.prototype.slice.call(track.children).filter(function (el) {
        return el.matches('[data-testimonials="item"]');
      });
    }
    function activeIndex() {
      return parseInt(items()[1].getAttribute('data-testimonial-index'), 10);
    }

    // Clone whole sets so the loop always fills the row (peek + open card + closed cards + one spare)
    function ensureClones() {
      var needed = Math.max(4, 3 + Math.ceil(viewport.offsetWidth / Math.max(S + G, 1)));
      while (items().length < needed) {
        originals.forEach(function (el) {
          var c = el.cloneNode(true);
          c.setAttribute('aria-hidden', 'true');
          c.setAttribute('data-testimonial-clone', '');
          track.appendChild(c);
        });
      }
    }

    function measure() {
      var all = items();
      gsap.set(all, { clearProps: 'width,height' });
      S = all[0].offsetWidth;
      SH = all[0].offsetHeight;
      G = parseFloat(getComputedStyle(track).columnGap) || 0;
      var open = all[0].querySelector('.testimonial-card_open');
      W = desktop.matches && open ? open.offsetWidth : S;
      H = desktop.matches && open ? open.offsetHeight : SH;
    }

    function setActive(el) {
      items().forEach(function (it) { it.removeAttribute('data-testimonial-state'); });
      el.setAttribute('data-testimonial-state', 'open');
    }

    function layout() {
      if (tl) tl.progress(1);
      measure();
      ensureClones();
      if (!started) {
        // Start with the first testimonial (lowest Order) open; the last one peeks in on the left
        var list = items();
        track.insertBefore(list[list.length - 1], list[0]);
        started = true;
      }
      var all = items();
      setActive(all[1]);
      if (desktop.matches) gsap.set(all[1], { width: W, height: H });
      gsap.set(track, { x: -(S + G) });
      updateDots();
    }

    function finish() { if (tl) tl.progress(1); }

    function step(dir, dur, done) {
      finish();
      var all = items();
      var leaving, coming;
      if (dir > 0) {
        leaving = all[1];
        coming = all[2];
      } else {
        var offset = gsap.getProperty(track, 'x') + (S + G);
        track.insertBefore(all[all.length - 1], all[0]);
        gsap.set(track, { x: -2 * (S + G) + offset });
        leaving = all[1];
        coming = all[0];
      }
      setActive(coming);
      updateDots(coming);
      tl = gsap.timeline({
        defaults: { duration: dur, ease: EASE },
        onComplete: function () {
          if (dir > 0) {
            track.appendChild(items()[0]);
            gsap.set(track, { x: -(S + G) });
          }
          gsap.set(leaving, { clearProps: 'width,height' });
          tl = null;
          if (done) done();
        }
      });
      tl.to(track, { x: dir > 0 ? -2 * (S + G) : -(S + G) }, 0);
      if (desktop.matches) {
        tl.to(leaving, { width: S, height: SH }, 0);
        tl.to(coming, { width: W, height: H }, 0);
      }
    }

    // Arrows, drag and autoplay: one step each
    function go(dir) {
      step(dir, DUR);
    }

    // Dots: indicators only, one per original testimonial (shown on mobile via CSS, not clickable)
    var dots = [];
    if (dotsWrap) {
      dotsWrap.innerHTML = '';
      dotsWrap.setAttribute('aria-hidden', 'true');
      originals.forEach(function () {
        var d = document.createElement('div');
        d.className = 'slider_dot';
        dotsWrap.appendChild(d);
        dots.push(d);
      });
    }
    function updateDots(el) {
      var a = el ? parseInt(el.getAttribute('data-testimonial-index'), 10) : activeIndex();
      dots.forEach(function (d, i) { d.setAttribute('aria-current', i === a ? 'true' : 'false'); });
    }

    // Autoplay: every 5s on desktop, 4s on mobile; pauses on mouse hover, while dragging, off-screen and in a hidden tab
    function delay() { return desktop.matches ? 5 : 4; }
    var timer = gsap.delayedCall(delay(), function () { go(1); restart(); }).pause();
    function restart() {
      if (reduce || hovered || dragging || !inView || document.hidden) { timer.pause(); return; }
      timer.delay(delay());
      timer.restart(true);
    }

    if (nextBtn) nextBtn.addEventListener('click', function () { go(1); restart(); });
    if (prevBtn) prevBtn.addEventListener('click', function () { go(-1); restart(); });

    // Hover pause for a real mouse only (a tap on a phone fires mouseenter without a mouseleave)
    viewport.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { hovered = true; restart(); } });
    viewport.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { hovered = false; restart(); } });
    document.addEventListener('visibilitychange', restart);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        inView = entries[0].isIntersecting;
        restart();
      }, { threshold: 0.25 }).observe(root);
    } else {
      inView = true;
    }

    // Drag by hand (mouse and touch): the row follows the pointer; past 60px it moves on, else it snaps back
    var startX = 0, startY = 0, baseX = 0, dx = 0, pointerId = null, axis = null;
    viewport.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      finish();
      pointerId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      baseX = gsap.getProperty(track, 'x');
      dx = 0;
      axis = null;
    });
    viewport.addEventListener('pointermove', function (e) {
      if (e.pointerId !== pointerId) return;
      var mx = e.clientX - startX, my = e.clientY - startY;
      if (!axis) {
        if (Math.abs(mx) < 6 && Math.abs(my) < 6) return;
        axis = Math.abs(mx) > Math.abs(my) ? 'x' : 'y';
        if (axis === 'x') {
          dragging = true;
          track.setAttribute('data-testimonials-dragging', '');
          try { viewport.setPointerCapture(e.pointerId); } catch (err) {}
          restart();
        }
      }
      if (axis !== 'x') return;
      dx = Math.max(-(S + G), Math.min(S + G, mx));
      gsap.set(track, { x: baseX + dx });
    });
    function endDrag(e) {
      if (e.pointerId !== pointerId) return;
      pointerId = null;
      if (!dragging) return;
      dragging = false;
      track.removeAttribute('data-testimonials-dragging');
      if (Math.abs(dx) > 60) go(dx < 0 ? 1 : -1);
      else gsap.to(track, { x: baseX, duration: reduce ? 0 : 0.4, ease: 'power3.out' });
      restart();
    }
    viewport.addEventListener('pointerup', endDrag);
    viewport.addEventListener('pointercancel', endDrag);

    // Parallax on the background image (room for it: the image is 120% tall, top -10%)
    var bg = root.querySelector('.testimonials_bg-img');
    if (bg && !reduce && window.ScrollTrigger) {
      gsap.registerPlugin(window.ScrollTrigger);
      gsap.fromTo(bg, { yPercent: -8 }, {
        yPercent: 8,
        ease: 'none',
        scrollTrigger: { trigger: root, start: 'top bottom', end: 'bottom top', scrub: true }
      });
    }

    var resizeTimer, lastWidth = window.innerWidth;
    window.addEventListener('resize', function () {
      if (window.innerWidth === lastWidth) return;
      lastWidth = window.innerWidth;
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(layout, 150);
    });

    layout();
    restart();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

/*
  TEAM SLIDER (Home). The CSS for this section lives in the section's embed in Webflow.
       Hooks: [data-team="component|track|item|prev|next"]. Loops through the Team CMS items (Show on Home, sorted by Order).
       Desktop shows five slots: the hiring card plus four people. Only when there are more people than visible slots does the row loop
       (arrows and a click on the row step one portrait, left half back and right half on, drag by hand, autoplay every 3s, pauses on hover, while dragging, off-screen and in a hidden tab).
       With four people or fewer it stays static: no clones, no autoplay, no drag, arrows hidden ([data-team-static] on the section).
       Needs GSAP (Site settings > Head). Arrow hover and the hiring card button hover ([data-button-hover]) live in Global Custom Code > Components.
*/
(function () {
  function init() {
    var root = document.querySelector('[data-team="component"]');
    if (!root || root.hasAttribute('data-team-ready') || !window.gsap) return;
    var track = root.querySelector('[data-team="track"]');
    if (!track) return;
    var originals = Array.prototype.slice.call(track.querySelectorAll('[data-team="item"]'));
    if (originals.length < 1) return;
    root.setAttribute('data-team-ready', '');

    var gsap = window.gsap;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var DUR = reduce ? 0 : 0.8;
    var EASE = 'power3.inOut';
    var viewport = track.closest('.team_viewport') || track.parentElement;
    // The arrows sit in the section header, outside the slider
    var scope = root.closest('section') || document.body;
    var prevBtn = scope.querySelector('[data-team="prev"]');
    var nextBtn = scope.querySelector('[data-team="next"]');
    var S = 0, tl = null, hovered = false, inView = false, dragging = false, isStatic = false;

    function items() {
      return Array.prototype.slice.call(track.children).filter(function (el) {
        return el.matches('[data-team="item"]');
      });
    }

    // Clone whole sets so the row is always full while it moves (visible items + one spare on each side)
    function ensureClones() {
      var needed = Math.ceil(viewport.offsetWidth / Math.max(S, 1)) + 2;
      while (items().length < needed) {
        originals.forEach(function (el) {
          var c = el.cloneNode(true);
          c.setAttribute('aria-hidden', 'true');
          c.setAttribute('data-team-clone', '');
          track.appendChild(c);
        });
      }
    }

    function measure() {
      S = items()[0].getBoundingClientRect().width;
    }

    function layout() {
      finish();
      // Back to the CMS order without clones, then decide: loop only when more people than visible slots
      Array.prototype.slice.call(track.querySelectorAll('[data-team-clone]')).forEach(function (c) { c.remove(); });
      originals.forEach(function (el) { track.appendChild(el); });
      gsap.set(track, { x: 0 });
      measure();
      var visible = Math.max(1, Math.round(viewport.offsetWidth / Math.max(S, 1)));
      isStatic = originals.length <= visible;
      if (isStatic) scope.setAttribute('data-team-static', '');
      else scope.removeAttribute('data-team-static');
      if (!isStatic) ensureClones();
      restart();
    }

    function finish() { if (tl) tl.progress(1); }

    function step(dir) {
      if (isStatic) return;
      finish();
      var x = gsap.getProperty(track, 'x');
      if (dir < 0) {
        // Bring the last portrait to the front, then slide it in from the left
        var all = items();
        track.insertBefore(all[all.length - 1], all[0]);
        x -= S;
        gsap.set(track, { x: x });
      }
      tl = gsap.to(track, {
        x: dir > 0 ? x - S : x + S,
        duration: DUR,
        ease: EASE,
        onComplete: function () {
          if (dir > 0) {
            track.appendChild(items()[0]);
            gsap.set(track, { x: 0 });
          }
          tl = null;
        }
      });
    }

    function delay() { return 3; }
    var timer = gsap.delayedCall(delay(), function () { step(1); restart(); }).pause();
    function restart() {
      if (isStatic || reduce || hovered || dragging || !inView || document.hidden) { timer.pause(); return; }
      timer.delay(delay());
      timer.restart(true);
    }

    // The arrows are Webflow buttons (links): keep the page from jumping to the top
    if (nextBtn) nextBtn.addEventListener('click', function (e) { e.preventDefault(); step(1); restart(); });
    if (prevBtn) prevBtn.addEventListener('click', function (e) { e.preventDefault(); step(-1); restart(); });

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
    var startX = 0, startY = 0, baseX = 0, dx = 0, pointerId = null, axis = null, wasDragged = false;
    viewport.addEventListener('pointerdown', function (e) {
      wasDragged = false;
      if (isStatic || e.button !== 0) return;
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
          wasDragged = true;
          track.setAttribute('data-team-dragging', '');
          try { viewport.setPointerCapture(e.pointerId); } catch (err) {}
          restart();
        }
      }
      if (axis !== 'x') return;
      dx = Math.max(-S, Math.min(S, mx));
      gsap.set(track, { x: baseX + dx });
    });
    function endDrag(e) {
      if (e.pointerId !== pointerId) return;
      pointerId = null;
      if (!dragging) return;
      dragging = false;
      track.removeAttribute('data-team-dragging');
      if (Math.abs(dx) > 60) {
        // Continue from where the hand left the row
        if (dx < 0) {
          tl = gsap.to(track, {
            x: baseX - S, duration: reduce ? 0 : 0.5, ease: 'power3.out',
            onComplete: function () { track.appendChild(items()[0]); gsap.set(track, { x: 0 }); tl = null; }
          });
        } else {
          var all = items();
          track.insertBefore(all[all.length - 1], all[0]);
          gsap.set(track, { x: baseX + dx - S });
          tl = gsap.to(track, { x: 0, duration: reduce ? 0 : 0.5, ease: 'power3.out', onComplete: function () { tl = null; } });
        }
      } else {
        gsap.to(track, { x: baseX, duration: reduce ? 0 : 0.4, ease: 'power3.out' });
      }
      restart();
    }
    // A plain click on the row (not a drag, not on a link) moves it by one portrait, like the cursor promises: left half back, right half on
    viewport.addEventListener('click', function (e) {
      if (isStatic || wasDragged || e.button !== 0) return;
      if (e.target.closest && e.target.closest('a, button')) return;
      var r = viewport.getBoundingClientRect();
      step(e.clientX < r.left + r.width / 2 ? -1 : 1);
      restart();
    });
    viewport.addEventListener('pointerup', endDrag);
    viewport.addEventListener('pointercancel', endDrag);

    var resizeTimer, lastWidth = window.innerWidth;
    window.addEventListener('resize', function () {
      if (window.innerWidth === lastWidth) return;
      lastWidth = window.innerWidth;
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(layout, 150);
    });

    layout();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

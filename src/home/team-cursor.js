/*
  TEAM CURSOR (Home): a small yellow square with an arrow follows the mouse over the team slider and replaces the default cursor,
       so people know they can click (or drag) to move the row. Left half of the slider: arrow points left (click goes back); right half: arrow points right (click goes on).
       The script sets data-direction="left|right" on the cursor; the arrow is flipped in the section's embed CSS. Look, size and hidden state live on the class .team_cursor in Webflow;
       the viewport hides the default cursor (cursor: none on .team_viewport). This script only moves the element and sets data-state="visible".
       Hooks: [data-team="cursor"] (inside the slider component), [data-team="track"]. Mouse only (hover and fine pointer); not shown in the static state
       ([data-team-static] on the section, when every person fits in view). Needs GSAP (Site settings > Head). Click to advance lives in team-slider.js.
*/
(function () {
  function init() {
    var root = document.querySelector('[data-team="component"]');
    if (!root || root.hasAttribute('data-team-cursor-ready') || !window.gsap) return;
    var cursor = root.querySelector('[data-team="cursor"]');
    var track = root.querySelector('[data-team="track"]');
    if (!cursor || !track) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    root.setAttribute('data-team-cursor-ready', '');

    var gsap = window.gsap;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var viewport = track.closest('.team_viewport') || track.parentElement;
    var scope = root.closest('section') || document.body;

    // The element is fixed at the top left of the screen; the script moves it. Centered on the pointer
    gsap.set(cursor, { xPercent: -50, yPercent: -50 });
    var moveX = gsap.quickTo(cursor, 'x', { duration: reduce ? 0 : 0.25, ease: 'power3.out' });
    var moveY = gsap.quickTo(cursor, 'y', { duration: reduce ? 0 : 0.25, ease: 'power3.out' });

    function isStatic() { return scope.hasAttribute('data-team-static'); }
    function show() { cursor.setAttribute('data-state', 'visible'); }
    function aim(x) {
      var r = viewport.getBoundingClientRect();
      var dir = x < r.left + r.width / 2 ? 'left' : 'right';
      if (cursor.getAttribute('data-direction') !== dir) cursor.setAttribute('data-direction', dir);
    }
    function hide() { cursor.removeAttribute('data-state'); }

    viewport.addEventListener('pointerenter', function (e) {
      if (e.pointerType !== 'mouse' || isStatic()) return;
      // Start on the pointer, so it does not fly in from the corner
      gsap.set(cursor, { x: e.clientX, y: e.clientY });
      aim(e.clientX);
      show();
    });
    viewport.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      if (isStatic()) { hide(); return; }
      if (cursor.getAttribute('data-state') !== 'visible') {
        gsap.set(cursor, { x: e.clientX, y: e.clientY });
        show();
      }
      aim(e.clientX);
      moveX(e.clientX);
      moveY(e.clientY);
    });
    viewport.addEventListener('pointerleave', hide);
    // The page scrolls under a still mouse (Lenis): keep the square on the pointer's side of things, and hide it when the tab loses focus
    window.addEventListener('blur', hide);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

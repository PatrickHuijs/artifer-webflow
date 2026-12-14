/*
  HOW WE WORK STEPS (Home). The CSS for this section lives in the section's embed in Webflow.
       Hooks: [data-number-rows="list"] on the list, [data-number-row="item|line"] inside Card / Number Row.
       Tablet and up: the section fills the screen and pins while you scroll; the first row starts open, then the rows open one by one (paragraph reveals, yellow square scales up behind the number)
       and the line on the open row's left edge shows the scroll progress through that step. Clicking a row (or Enter/Space on its title)
       scrolls the page to the point where that step opens. Mobile, short screens (phone in landscape) and reduced motion: all rows stay open.
       The pin only runs when the layout fits the screen height: 768-991px wide (stacked) needs 820px height, 992px and up needs 560px.
       Needs GSAP + ScrollTrigger (Site settings > Head).
*/
(function () {
  function init() {
    var list = document.querySelector('[data-number-rows="list"]');
    if (!list || list.hasAttribute('data-number-rows-ready') || !window.gsap || !window.ScrollTrigger) return;
    var items = Array.prototype.slice.call(list.querySelectorAll('[data-number-row="item"]'));
    if (items.length < 2) return;
    list.setAttribute('data-number-rows-ready', '');
    var gsap = window.gsap;
    gsap.registerPlugin(window.ScrollTrigger);
    var section = list.closest('section') || list;

    var pinQuery = '(min-width: 992px) and (min-height: 560px) and (prefers-reduced-motion: no-preference), ' +
      '(min-width: 768px) and (min-height: 820px) and (prefers-reduced-motion: no-preference)';
    gsap.matchMedia().add(pinQuery, function () {
      var lines = items.map(function (it) { return it.querySelector('[data-number-row="line"]'); });
      var current = null;
      list.setAttribute('data-number-rows-mode', 'scroll');
      section.setAttribute('data-number-rows-section', '');

      function setActive(idx) {
        if (idx === current) return;
        current = idx;
        items.forEach(function (it, i) {
          if (i === idx) it.setAttribute('data-number-row-state', 'open');
          else it.removeAttribute('data-number-row-state');
        });
      }

      // Keep the list as tall as one open row + the closed rows, so the pinned section never changes height
      function reserve() {
        var keep = current;
        list.setAttribute('data-number-rows-measuring', '');
        list.style.minHeight = '';
        current = null;
        setActive(0);
        var openH = items[0].offsetHeight;
        var closedH = items[1].offsetHeight;
        list.style.minHeight = (openH + closedH * (items.length - 1)) + 'px';
        current = null;
        setActive(keep);
        list.offsetHeight;
        list.removeAttribute('data-number-rows-measuring');
      }

      function update(self) {
        var p = self.progress;
        if (p <= 0) {
          // Before the pin starts the first step is already open, with an empty line
          setActive(0);
          lines.forEach(function (l) { if (l) gsap.set(l, { scaleY: 0 }); });
          return;
        }
        var seg = Math.min(p * items.length, items.length - 0.0001);
        var idx = Math.floor(seg);
        setActive(idx);
        lines.forEach(function (l, i) { if (l) gsap.set(l, { scaleY: i === idx ? seg - idx : 0 }); });
      }

      reserve();
      setActive(0);
      var st = window.ScrollTrigger.create({
        trigger: section,
        start: 'top top',
        end: function () { return '+=' + Math.round(window.innerHeight * 0.6 * items.length); },
        pin: true,
        invalidateOnRefresh: true,
        onRefreshInit: reserve,
        onUpdate: update
      });

      // Click a row: scroll to the start of its step (Lenis when present, so the smooth scroll stays in sync)
      function goTo(i) {
        var y = i === 0 ? st.start : st.start + (st.end - st.start) * ((i + 0.02) / items.length);
        if (window.lenis && typeof window.lenis.scrollTo === 'function') window.lenis.scrollTo(y, { duration: 1.2 });
        else window.scrollTo({ top: y, behavior: 'smooth' });
      }
      var handlers = items.map(function (it, i) {
        var head = it.querySelector('.number-row_head') || it;
        var onClick = function () { if (i !== current) goTo(i); };
        var onKey = function (e) {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goTo(i); }
        };
        head.setAttribute('role', 'button');
        head.setAttribute('tabindex', '0');
        it.addEventListener('click', onClick);
        head.addEventListener('keydown', onKey);
        return { it: it, head: head, onClick: onClick, onKey: onKey };
      });

      return function () {
        handlers.forEach(function (h) {
          h.it.removeEventListener('click', h.onClick);
          h.head.removeEventListener('keydown', h.onKey);
          h.head.removeAttribute('role');
          h.head.removeAttribute('tabindex');
        });
        st.kill();
        list.removeAttribute('data-number-rows-mode');
        section.removeAttribute('data-number-rows-section');
        list.style.minHeight = '';
        items.forEach(function (it) { it.removeAttribute('data-number-row-state'); });
        lines.forEach(function (l) { if (l) gsap.set(l, { clearProps: 'transform' }); });
      };
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

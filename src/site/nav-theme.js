/* NAV THEME: (1) data-nav-top="true" on .nav_component while the page sits at the very top (Nav embed hides the nav's bottom line then, when the first section draws its own top line). (2) A nav instance with a variant (Dark on Home) drops that variant once the first section has scrolled out from under it, so it turns Light; scrolling back up brings Dark back. Colour transitions live on .nav_component. Needs GSAP + ScrollTrigger (Head) */
(function () {
  function init() {
    var n = document.querySelector('.nav_component'),
      h = document.querySelector('.main-wrapper > *');
    if (!n) return;
    function top() {
      var t = window.scrollY < 1 ? 'true' : 'false';
      if (n.getAttribute('data-nav-top') !== t) n.setAttribute('data-nav-top', t);
    }
    top();
    window.addEventListener('scroll', top, { passive: true });
    if (!h || !window.gsap || !window.ScrollTrigger) return;
    var v = [].filter.call(n.classList, function (c) {
      return c.indexOf('w-variant-') === 0;
    });
    if (!v.length) return;
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.create({
      trigger: h,
      start: function () {
        return 'bottom ' + n.offsetHeight;
      },
      end: 'max',
      onEnter: function () {
        v.forEach(function (c) {
          n.classList.remove(c);
        });
      },
      onLeaveBack: function () {
        v.forEach(function (c) {
          n.classList.add(c);
        });
      },
    });
  }
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', init) : init();
})();

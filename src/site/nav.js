/*
  NAV: mobile menu toggle. Hooks: [data-nav="component"] (gets [data-nav-state="open|closed"]), [data-nav="toggle"] (aria-controls = menu id). CSS lives in Global Custom Code > Nav
*/
(function () {
  function init() {
    var nav = document.querySelector('[data-nav="component" i]');
    if (!nav || nav.dataset.navInit) return;
    nav.dataset.navInit = 'true';

    var toggle = nav.querySelector('[data-nav="toggle" i]');
    if (!toggle) return;
    var menu = document.getElementById((toggle.getAttribute('aria-controls') || '').trim());
    var mq = window.matchMedia('(max-width: 767px)');

    function isOpen() {
      return (nav.getAttribute('data-nav-state') || '').toLowerCase() === 'open';
    }

    function setOpen(open) {
      nav.setAttribute('data-nav-state', open ? 'open' : 'closed');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      document.documentElement.style.overflow = open ? 'hidden' : '';
      if (window.lenis) {
        if (open) window.lenis.stop();
        else window.lenis.start();
      }
    }

    toggle.addEventListener('click', function () {
      setOpen(!isOpen());
    });

    // Close after choosing a link
    if (menu) {
      menu.querySelectorAll('a').forEach(function (link) {
        link.addEventListener('click', function () {
          if (isOpen()) setOpen(false);
        });
      });
    }

    // Escape closes and returns focus to the toggle
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && isOpen()) {
        setOpen(false);
        toggle.focus();
      }
    });

    // Leaving the mobile breakpoint closes the menu
    function onChange(e) {
      if (!e.matches && isOpen()) setOpen(false);
    }
    if (mq.addEventListener) mq.addEventListener('change', onChange);
    else if (mq.addListener) mq.addListener(onChange);

    setOpen(false);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

/* ACCORDION: open/close for Accordion components. Hooks: [data-accordion=item|toggle|content]. First item per list opens. CSS: Global Custom Code > Custom */
(function () {
  if (window.__phAccordion) return;
  window.__phAccordion = true;
  function set(item, open) {
    item.setAttribute('data-accordion-state', open ? 'open' : 'closed');
    var t = item.querySelector('[data-accordion="toggle" i]'),
      c = item.querySelector('[data-accordion="content" i]');
    if (t) t.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (c) {
      c.setAttribute('aria-hidden', open ? 'false' : 'true');
      if ('inert' in c) c.inert = !open;
    }
  }
  function init() {
    var items = [].slice.call(document.querySelectorAll('[data-accordion="item" i]'));
    var groups = new Map();
    items.forEach(function (item, i) {
      var t = item.querySelector('[data-accordion="toggle" i]'),
        c = item.querySelector('[data-accordion="content" i]');
      if (!t || !c) return;
      if (!c.id) c.id = 'accordion-content-' + (i + 1);
      t.setAttribute('aria-controls', c.id);
      var g = item.closest('.w-dyn-items') || item.parentElement;
      if (!groups.has(g)) groups.set(g, item);
      set(item, groups.get(g) === item);
      t.addEventListener('click', function () {
        var open = (item.getAttribute('data-accordion-state') || '').toLowerCase() === 'open';
        set(item, !open);
      });
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

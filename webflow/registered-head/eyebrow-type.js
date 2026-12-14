/* EYEBROW TYPE 1.0.0
   Every .eyebrow types itself in when it scrolls into view. A block cursor (text/primary) moves from left to right,
   and each letter appears once the cursor has passed over it. Plays once per eyebrow.
   Lives in Site settings > Custom code > Head, so eyebrows can be hidden before the first paint (html[data-eyebrow-type]).
   CSS (hidden state, cursor) lives in Global Custom Code > Custom.
   Hooks: class .eyebrow; [data-eyebrow-type="off"] on an eyebrow or a parent skips it.
   States set here: data-eyebrow-state="waiting|typing|done" on the eyebrow, data-eyebrow-char="hidden|cursor|shown" on each letter,
   data-eyebrow-text keeps the original text (restored when typing ends, so clones of the markup can be typed again).
   Eyebrows added later (pop-ups) are picked up by a MutationObserver. Waits for prerendered pages to be shown.
   Off with prefers-reduced-motion; a 4s safety reveal shows eyebrows if the script never starts. */
(function () {
  var root = document.documentElement;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  root.setAttribute('data-eyebrow-type', '');

  var SEL = '.eyebrow';
  var seen = new WeakSet();
  var started = false;
  var io;

  setTimeout(function () {
    if (!started && !document.prerendering) root.removeAttribute('data-eyebrow-type');
  }, 4000);

  function split(el) {
    if (seen.has(el)) return;
    seen.add(el);
    if (el.closest('[data-eyebrow-type="off" i]')) {
      el.setAttribute('data-eyebrow-state', 'done');
      return;
    }
    var text = el.getAttribute('data-eyebrow-text');
    if (text === null) {
      if (el.children.length) {
        el.setAttribute('data-eyebrow-state', 'done');
        return;
      }
      text = el.textContent;
      el.setAttribute('data-eyebrow-text', text);
    }
    el.textContent = '';
    var chars = [];
    Array.from(text).forEach(function (ch) {
      if (ch === '\n' || ch === '\r') {
        el.appendChild(document.createTextNode(ch));
        return;
      }
      var s = document.createElement('span');
      s.setAttribute('data-eyebrow-char', 'hidden');
      s.textContent = ch;
      el.appendChild(s);
      chars.push(s);
    });
    el._eyebrowChars = chars;
    el.setAttribute('data-eyebrow-state', 'waiting');
    io.observe(el);
  }

  function finish(el) {
    el.textContent = el.getAttribute('data-eyebrow-text');
    el.setAttribute('data-eyebrow-state', 'done');
  }

  function type(el, delay) {
    var c = el._eyebrowChars || [];
    var n = c.length;
    var step = Math.max(18, Math.min(45, 1100 / Math.max(n, 1)));
    var i = 0;
    setTimeout(function tick() {
      el.setAttribute('data-eyebrow-state', 'typing');
      if (i > 0) c[i - 1].setAttribute('data-eyebrow-char', 'shown');
      if (i < n) {
        c[i].setAttribute('data-eyebrow-char', 'cursor');
        i++;
        setTimeout(tick, step);
      } else {
        finish(el);
      }
    }, delay);
  }

  function scan(node) {
    if (node.nodeType !== 1) return;
    if (node.matches(SEL)) split(node);
    node.querySelectorAll(SEL).forEach(split);
  }

  function start() {
    started = true;
    io = new IntersectionObserver(function (entries) {
      var k = 0;
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        type(e.target, k++ * 120);
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    scan(document.body);
    new MutationObserver(function (list) {
      list.forEach(function (m) {
        m.addedNodes.forEach(scan);
      });
    }).observe(document.body, { childList: true, subtree: true });
  }

  function go() {
    if (document.prerendering) document.addEventListener('prerenderingchange', start, { once: true });
    else start();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go);
  else go();
})();

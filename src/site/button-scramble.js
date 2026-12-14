/*
  BUTTON SCRAMBLE: letter scramble on hover, delegated on the document so buttons added later (the insight pop-up clones its content) scramble too. Hooks: [data-scramble-hover=link] (Button Main root, all variants incl. Link) with [data-scramble-hover=target] (visible label), or [data-scramble-hover=self] (a link whose own text scrambles, e.g. nav links); optional [data-scramble-text] (custom hover text). Needs GSAP + ScrambleTextPlugin (Head). Skipped with prefers-reduced-motion. CSS (square, arrow) lives in Global Custom Code > Components
*/
(function () {
  var SEL = '[data-scramble-hover=link i], [data-scramble-hover=self i]';
  var state = new WeakMap();

  function get(root) {
    var s = state.get(root);
    if (s) return s;
    var isSelf = (root.getAttribute('data-scramble-hover') || '').trim().toLowerCase() === 'self';
    var textEl = isSelf ? root : root.querySelector('[data-scramble-hover=target i]');
    if (!textEl) return null;
    var original = textEl.textContent;
    var hoverText = textEl.getAttribute('data-scramble-text') || original;
    // Mono label: lock the width in ch so a custom hover text never resizes the button (not for self links)
    if (!isSelf) textEl.style.width = Math.max(original.length, hoverText.length) + 'ch';
    s = { textEl: textEl, original: original, hoverText: hoverText };
    state.set(root, s);
    return s;
  }

  function init() {
    if (!window.gsap || !window.ScrambleTextPlugin) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.registerPlugin(ScrambleTextPlugin);

    document.addEventListener('mouseover', function (e) {
      var root = e.target.closest && e.target.closest(SEL);
      if (!root || (e.relatedTarget && root.contains(e.relatedTarget))) return;
      var s = get(root);
      if (!s) return;
      gsap.killTweensOf(s.textEl);
      gsap.to(s.textEl, {
        duration: 0.4,
        scrambleText: {
          text: s.hoverText,
          chars: 'upperCase',
          revealDelay: 0.35,
          speed: 1
        }
      });
    });

    document.addEventListener('mouseout', function (e) {
      var root = e.target.closest && e.target.closest(SEL);
      if (!root || (e.relatedTarget && root.contains(e.relatedTarget))) return;
      var s = state.get(root);
      if (!s) return;
      gsap.killTweensOf(s.textEl);
      s.textEl.textContent = s.original;
    });
  }

  function ready() {
    var fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    fonts.then(init);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', ready);
  } else {
    ready();
  }
})();

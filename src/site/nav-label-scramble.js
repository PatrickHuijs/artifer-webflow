/* NAV LABEL SCRAMBLE 1.0.0
   Mobile menu button: when the menu opens, the label scrambles from "Menu" to "Close"; when it closes, back to "Menu".
   Same scramble as Button Main (GSAP ScrambleText, upper-case letters, 0.4s, all letters resolve together).
   Watches aria-expanded on [data-nav="toggle"] (set by the NAV script),
   labels [data-nav-label="open|close"] (the swap itself is CSS in Global Custom Code > Nav). Off with prefers-reduced-motion. */
(function () {
  function init() {
    var toggle = document.querySelector('[data-nav="toggle" i]');
    if (!toggle || !window.gsap || !window.ScrambleTextPlugin) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.registerPlugin(ScrambleTextPlugin);

    var openLabel = toggle.querySelector('[data-nav-label="open" i]');
    var closeLabel = toggle.querySelector('[data-nav-label="close" i]');
    if (!openLabel || !closeLabel) return;
    var openText = openLabel.textContent;
    var closeText = closeLabel.textContent;
    var last = toggle.getAttribute('aria-expanded');

    new MutationObserver(function () {
      var now = toggle.getAttribute('aria-expanded');
      if (now === last) return;
      last = now;
      var isOpen = now === 'true';
      var el = isOpen ? closeLabel : openLabel;
      gsap.killTweensOf([openLabel, closeLabel]);
      openLabel.textContent = openText;
      closeLabel.textContent = closeText;
      el.textContent = isOpen ? openText : closeText;
      gsap.to(el, {
        duration: 0.4,
        scrambleText: { text: isOpen ? closeText : openText, chars: 'upperCase', revealDelay: 0.35, speed: 1 }
      });
    }).observe(toggle, { attributes: true, attributeFilter: ['aria-expanded'] });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

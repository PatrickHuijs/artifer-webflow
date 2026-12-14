/*
  FOOTER: copy to clipboard. Hooks: [data-copy] (value = text to copy), sets [data-copy-state="copied"] for 2s. CSS lives in Global Custom Code > Footer
*/
(function () {
  function init() {
    document.querySelectorAll('[data-copy]').forEach(function (btn) {
      if (btn.dataset.copyInit) return;
      btn.dataset.copyInit = 'true';

      var label = btn.getAttribute('aria-label') || '';
      var timer;

      btn.addEventListener('click', function () {
        var text = (btn.getAttribute('data-copy') || '').trim();
        if (!text || !navigator.clipboard) return;
        navigator.clipboard.writeText(text).then(function () {
          btn.setAttribute('data-copy-state', 'copied');
          btn.setAttribute('aria-label', 'Copied');
          clearTimeout(timer);
          timer = setTimeout(function () {
            btn.removeAttribute('data-copy-state');
            btn.setAttribute('aria-label', label);
          }, 2000);
        }).catch(function () {});
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

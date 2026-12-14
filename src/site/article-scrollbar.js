/* ARTICLE SCROLLBAR 1.2.0
   Desktop article pop-up: the native scrollbar is hidden (CSS) and a thin
   reading-progress bar (.insight-article_thumb, created here inside .insight-popup_frame) runs along the bottom edge of the panel,
   on top of the content: a small square at the bottom left at the top of the article, growing to the full width at the end.
   1.1.0: horizontal along the bottom instead of vertical on the right. 1.2.0: progress bar (grows) instead of a moving thumb. CSS (look, desktop only, article type only) lives in
   Global Custom Code > Custom. Thumb follows scroll, resize and content swaps (pop-up prev/next); hidden when the text fits. */
(function () {
  var SEL = '.insight-article_component';
  var queued = false;

  function thumbFor(panel) {
    var frame = panel.parentElement;
    if (!frame) return null;
    var t = frame.querySelector(':scope > .insight-article_thumb');
    if (!t) {
      t = document.createElement('div');
      t.className = 'insight-article_thumb';
      t.setAttribute('aria-hidden', 'true');
      frame.appendChild(t);
    }
    return t;
  }

  function update(panel) {
    var t = thumbFor(panel);
    if (!t) return;
    var view = panel.clientHeight;
    var full = panel.scrollHeight;
    var track = panel.clientWidth;
    if (!view || full <= view + 1) {
      t.style.opacity = '0';
      return;
    }
    var square = t.offsetHeight || 6;
    var progress = Math.min(1, Math.max(0, panel.scrollTop / (full - view)));
    t.style.width = (square + (track - square) * progress) + 'px';
    t.style.transform = 'translateX(' + panel.offsetLeft + 'px)';
    t.style.opacity = '';
  }

  var ro = 'ResizeObserver' in window ? new ResizeObserver(function (entries) {
    entries.forEach(function (e) { update(e.target.closest(SEL) || e.target); });
  }) : null;

  function scan() {
    queued = false;
    document.querySelectorAll(SEL).forEach(function (panel) {
      if (ro) {
        ro.observe(panel);
        Array.prototype.forEach.call(panel.children, function (c) { ro.observe(c); });
      }
      update(panel);
    });
  }

  function queue() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(scan);
  }

  document.addEventListener('scroll', function (e) {
    var el = e.target;
    if (el && el.matches && el.matches(SEL)) update(el);
  }, true);
  window.addEventListener('resize', queue);
  new MutationObserver(queue).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-insight-state', 'data-insight-type'] });
  scan();
})();

/*
  LOGO SWEEP (Home hero logo bar): a 1px line sweeps left to right through the whole bar (title column and both logo rows). The moment the line reaches a logo, that logo swaps with one from the pool: the real logo turns into a pixelated halftone version of itself (Bayer 8x8 on small cells), that halftone morphs into the next logo's halftone, and the next logo resolves back to the real one. Top row first, bottom row 120ms later. Every column changes each sweep; with a pool smaller than the row, logos rotate along. The count under each title is the number of CMS logos in that category, and it appears the moment its title starts typing (not before). Hooks: [data-logo-sweep] on the wall, [data-logo-scan] on the line (inside the bar, the wall's parent), [data-logo-count="0|1"] on the counts (row order), [data-logo-wall-item] on the items. CSS: classes hero_logo-scan, hero_logo-pixels, hero_logos-count; visible counts live in the Hero logos embed. Waits for the intro to finish, pauses when the bar is out of view (observes the bar, not the wall, because the wall is display: contents on mobile portrait), skipped with reduced motion. The line crosses faster on mobile (SWEEP_MOBILE, up to 767px). On mobile portrait the line only shows on the two logo rows: its gradient stops are measured from the real rows (fitScan), so it always lines up with them.
*/
(function () {
  var wall = document.querySelector('[data-logo-sweep]');
  if (!wall) return;
  var host = wall.parentNode;

  // The count under each title: all logos in that category, shown or not
  (function () {
    var counts = host.querySelectorAll('[data-logo-count]');
    var lists = wall.querySelectorAll('.hero_logo-list');
    Array.prototype.forEach.call(counts, function (el) {
      var list = lists[parseInt(el.getAttribute('data-logo-count'), 10)];
      if (list) el.textContent = String(list.querySelectorAll('[data-logo-wall-item]').length);
    });
  })();

  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // The counts stay hidden until their title is visible and starts typing (the intro replaces the title with a fresh copy, so this follows whichever one is current)
  (function () {
    var counts = Array.prototype.slice.call(host.querySelectorAll('[data-logo-count]'));
    if (!counts.length) return;

    function titleOf(el) {
      var box = el.closest('.hero_logos-text') || el.parentNode;
      return box.querySelector('.eyebrow');
    }

    function reveal(el) {
      el._revealed = true;
      el.style.transition = 'opacity 0.25s ease';
      el.style.opacity = '1';
    }

    function check() {
      counts.forEach(function (el) {
        if (el._revealed) return;
        var title = titleOf(el);
        if (!title) return;
        var state = (title.getAttribute('data-eyebrow-state') || '').trim().toLowerCase();
        var cs = window.getComputedStyle(title);
        var seen = cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0.01;
        if ((state === 'typing' || state === 'done') && seen) reveal(el);
      });
    }

    counts.forEach(function (el) { el.style.opacity = '0'; });
    if ('MutationObserver' in window) {
      new MutationObserver(check).observe(host, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ['data-eyebrow-state', 'style', 'class']
      });
    }

    // If the title never gets its typing state (script missing), do not leave the count hidden
    setTimeout(function () {
      counts.forEach(function (el) {
        var title = titleOf(el);
        if (!el._revealed && (!title || !title.hasAttribute('data-eyebrow-state'))) reveal(el);
      });
    }, 3000);

    check();
  })();

  var SWEEP = 3.2;        // seconds for the line to cross the bar
  var SWEEP_MOBILE = 1.5; // same, up to 767px wide
  var REST = 2.4;        // seconds of rest between sweeps
  var ROW_OFFSET = 0.12; // bottom row swaps this much later than the top row
  var DISSOLVE = 0.5;    // seconds for one swap
  var PIXEL = 1.5;       // fine dither pixel in css px
  var TONE_BOOST = 1.7;  // thin strokes still read as solid blocks

  // Bayer 8x8 threshold matrix (same pattern as the hero dither)
  var BAYER = (function () {
    var m = [[0, 2], [3, 1]];
    var base = [[0, 2], [3, 1]];
    for (var s = 2; s < 8; s *= 2) {
      var n = [];
      for (var y = 0; y < s * 2; y++) {
        n[y] = [];
        for (var x = 0; x < s * 2; x++) {
          n[y][x] = m[y % s][x % s] * 4 + base[y >= s ? 1 : 0][x >= s ? 1 : 0];
        }
      }
      m = n;
    }
    return m;
  })();

  var scan, rows, tl = null, timer = null, resizeTimer = null;
  var inView = true, waiting = false, started = false;

  function shown(el) { return window.getComputedStyle(el).display !== 'none'; }

  // Mobile portrait: the line only runs over the two logo rows. Measure them so the line matches exactly.
  function fitScan() {
    if (!scan) return;
    if (!window.matchMedia('(max-width: 478px)').matches) {
      scan.style.backgroundImage = '';
      return;
    }
    var top = host.getBoundingClientRect().top;
    var stops = ['transparent 0px'];
    Array.prototype.forEach.call(wall.querySelectorAll('.hero_logo-collection'), function (c) {
      var r = c.getBoundingClientRect();
      var a = (r.top - top).toFixed(2) + 'px';
      var b = (r.bottom - top).toFixed(2) + 'px';
      stops.push('transparent ' + a, 'currentColor ' + a, 'currentColor ' + b, 'transparent ' + b);
    });
    scan.style.backgroundImage = 'linear-gradient(to bottom, ' + stops.join(', ') + ')';
  }

  function swapNodes(a, b) {
    var pa = a.parentNode;
    var pb = b.parentNode;
    var na = a.nextSibling === b ? a : a.nextSibling;
    pb.insertBefore(a, b);
    pa.insertBefore(b, na);
  }

  // A copy of the logo that the canvas is allowed to read pixels from
  function cleanCopy(img) {
    var c = new Image();
    c.crossOrigin = 'anonymous';
    c.src = img.currentSrc || img.src;
    return c;
  }

  function ready(img) { return img && img.complete && img.naturalWidth > 0; }

  // Draw a logo at the size and position it has inside the cell, onto a canvas of the cell's size
  function capture(clean, shownImg, cell, dpr, w, h) {
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    var r = shownImg.getBoundingClientRect();
    c.getContext('2d').drawImage(clean, (r.left - cell.left) * dpr, (r.top - cell.top) * dpr, r.width * dpr, r.height * dpr);
    return c;
  }

  // Average coverage per coarse cell, the logo's own colour, and the logo's pixels
  function analyse(frame, w, h, coarse) {
    var d = frame.getContext('2d').getImageData(0, 0, w, h).data;
    var cw = Math.ceil(w / coarse);
    var ch = Math.ceil(h / coarse);
    var sum = new Float32Array(cw * ch);
    var cnt = new Uint16Array(cw * ch);
    var r = 0, g = 0, b = 0, a = 0;
    for (var y = 0; y < h; y++) {
      var rowBase = Math.floor(y / coarse) * cw;
      for (var x = 0; x < w; x++) {
        var i = (y * w + x) * 4;
        var al = d[i + 3];
        var cell = rowBase + Math.floor(x / coarse);
        sum[cell] += al / 255;
        cnt[cell]++;
        r += d[i] * al; g += d[i + 1] * al; b += d[i + 2] * al; a += al;
      }
    }
    for (var j = 0; j < sum.length; j++) {
      sum[j] = cnt[j] ? Math.min(1, (sum[j] / cnt[j]) * TONE_BOOST) : 0;
    }
    return { tone: sum, cw: cw, data: d, color: a ? [r / a, g / a, b / a] : [138, 137, 132] };
  }

  // Swap two items (a is visible, b is in the pool)
  function swapWithPixels(a, b) {
    var ai = a.querySelector('img');
    var bi = b.querySelector('img');
    var ac = a._clean;
    var bc = b._clean;
    var ok = ai && bi && ready(ai) && ready(bi) && ready(ac) && ready(bc);
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var cell = a.getBoundingClientRect();
    var w = Math.round(cell.width * dpr);
    var h = Math.round(cell.height * dpr);
    var oldFrame = null;
    var oldA = null;
    if (ok) {
      try {
        oldFrame = capture(ac, ai, cell, dpr, w, h);
      } catch (e) { ok = false; }
    }

    swapNodes(a, b);
    if (!ok) return;

    var cell2 = b.getBoundingClientRect();
    var newFrame, newA;
    // Fine pixels are 1.5px; coarse blocks are 3 fine pixels, like the hero dither but chunkier
    var fs = Math.max(1, Math.round(PIXEL * dpr));
    var coarse = fs * 3;
    try {
      newFrame = capture(bc, bi, cell2, dpr, w, h);
      oldA = analyse(oldFrame, w, h, coarse);
      newA = analyse(newFrame, w, h, coarse);
    } catch (e) { return; }

    var cv = document.createElement('canvas');
    cv.className = 'hero_logo-pixels';
    cv.setAttribute('aria-hidden', 'true');
    cv.width = w;
    cv.height = h;
    var ctx = cv.getContext('2d');

    var placed = false;
    if (window.getComputedStyle(b).position === 'static') {
      b.style.position = 'relative';
      placed = true;
    }
    b.appendChild(cv);
    gsap.set(bi, { opacity: 0 });

    var fc = Math.ceil(w / fs);
    var fr = Math.ceil(h / fs);
    var cw = oldA.cw;

    // Each frame is composed in one pixel buffer and painted in a single call (thousands of small canvas calls per frame kept the main thread busy)
    var image = ctx.createImageData(w, h);
    var out = new Uint32Array(image.data.buffer);
    var oldPx = new Uint32Array(oldA.data.buffer);
    var newPx = new Uint32Array(newA.data.buffer);
    var swatch = new Uint8ClampedArray(4);
    var swatch32 = new Uint32Array(swatch.buffer);

    // The block colour for this moment of the swap, packed as one pixel
    function colour(k) {
      for (var n = 0; n < 3; n++) swatch[n] = Math.round(oldA.color[n] + (newA.color[n] - oldA.color[n]) * k);
      swatch[3] = 255;
      return swatch32[0];
    }

    // 0 to 0.3: real logo turns into its halftone, cell by cell in Bayer order
    // 0.3 to 0.7: the halftone morphs into the next logo's halftone
    // 0.7 to 1: the next halftone resolves into the real logo
    var state = { p: 0 };
    function draw() {
      var p = state.p;
      var phase = p < 0.3 ? 0 : p < 0.7 ? 1 : 2;
      var lvl = phase === 0 ? p / 0.3 : phase === 2 ? (p - 0.7) / 0.3 : 0;
      var k = phase === 1 ? (p - 0.3) / 0.4 : phase === 0 ? 0 : 1;
      var fill = colour(k);
      var src = phase === 0 ? oldPx : newPx;
      var srcTone = phase === 0 ? oldA.tone : newA.tone;
      out.fill(0);

      for (var fy = 0; fy < fr; fy++) {
        var ciRow = Math.floor(fy / 3) * cw;
        var y0 = fy * fs;
        var y1 = Math.min(y0 + fs, h);
        for (var fx = 0; fx < fc; fx++) {
          var ci = ciRow + Math.floor(fx / 3);
          var t = (BAYER[fy & 7][fx & 7] + 0.5) / 64;
          var mode = 0; // 0 = empty, 1 = colour block, 2 = the real logo's pixels
          if (phase === 1) {
            if (oldA.tone[ci] + (newA.tone[ci] - oldA.tone[ci]) * k > t) mode = 1;
          } else {
            var m = (BAYER[(fy + 3) & 7][(fx + 5) & 7] + 0.5) / 64;
            if (phase === 0 ? m >= lvl : m < lvl) mode = 2;
            else if (srcTone[ci] > t) mode = 1;
          }
          if (!mode) continue;
          var x0 = fx * fs;
          var x1 = Math.min(x0 + fs, w);
          for (var y = y0; y < y1; y++) {
            var i = y * w + x0;
            var end = y * w + x1;
            if (mode === 1) {
              for (; i < end; i++) out[i] = fill;
            } else {
              for (; i < end; i++) out[i] = src[i];
            }
          }
        }
      }
      ctx.putImageData(image, 0, 0);
    }
    draw();

    gsap.to(state, {
      p: 1,
      duration: DISSOLVE,
      ease: 'none',
      onUpdate: draw,
      onComplete: function () {
        gsap.set(bi, { clearProps: 'opacity' });
        if (cv.parentNode) cv.parentNode.removeChild(cv);
        if (placed) b.style.position = '';
      }
    });
  }

  // Keep the pool order: logos that were shown the longest ago come back first
  function refreshQueue(row) {
    var hidden = row.items.filter(function (el) { return !shown(el); });
    row.queue = row.queue.filter(function (el) { return hidden.indexOf(el) > -1; });
    hidden.forEach(function (el) { if (row.queue.indexOf(el) < 0) row.queue.push(el); });
  }

  // The line has reached this logo: swap it with the next one from the pool (no pool, no swap)
  function swapColumn(row, outgoing) {
    refreshQueue(row);
    var incoming = row.queue.shift();
    if (!incoming) return;
    row.queue.push(outgoing);
    swapWithPixels(outgoing, incoming);
  }

  function sweep() {
    if (!inView) { waiting = true; return; }

    // The line crosses the whole bar: title column first, then the logos
    var hostRect = host.getBoundingClientRect();
    var width = hostRect.width;
    if (!width) { timer = gsap.delayedCall(REST, sweep); return; }
    var cross = window.matchMedia('(max-width: 767px)').matches ? SWEEP_MOBILE : SWEEP;
    fitScan();

    tl = gsap.timeline({
      onComplete: function () { timer = gsap.delayedCall(REST, sweep); }
    });

    // The line stays fully visible until it has reached the right edge
    tl.set(scan, { x: 0 }, 0)
      .to(scan, { autoAlpha: 1, duration: 0.15, ease: 'none' }, 0)
      .to(scan, { x: width - 1, duration: cross, ease: 'none' }, 0)
      .to(scan, { autoAlpha: 0, duration: 0.2, ease: 'none' }, cross);

    rows.forEach(function (row, rowIndex) {
      row.items.filter(shown).forEach(function (outgoing) {
        // The line hits the logo itself, not the middle of its cell
        var img = outgoing.querySelector('img');
        var r = (img || outgoing).getBoundingClientRect();
        var at = ((r.left - hostRect.left) / width) * cross + rowIndex * ROW_OFFSET;
        tl.call(swapColumn, [row, outgoing], Math.max(0, at));
      });
    });
  }

  function restart(delay) {
    if (tl) tl.kill();
    if (timer) timer.kill();
    tl = null;
    timer = null;
    waiting = false;
    gsap.set(scan, { autoAlpha: 0 });
    fitScan();
    timer = gsap.delayedCall(delay, sweep);
  }

  function boot() {
    if (typeof gsap === 'undefined') return;
    scan = host.querySelector('[data-logo-scan]');
    var lists = wall.querySelectorAll('.hero_logo-list');
    if (!scan || !lists.length) return;

    rows = Array.prototype.map.call(lists, function (list) {
      var items = Array.prototype.slice.call(list.querySelectorAll('[data-logo-wall-item]'));
      items.forEach(function (item) {
        var img = item.querySelector('img');
        if (!img) return;
        // Logos in the pool are display none: load them up front so the swap has both images ready
        img.loading = 'eager';
        item._clean = cleanCopy(img);
      });
      return { list: list, items: items, queue: [] };
    });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        inView = entries[0].isIntersecting;
        if (inView && waiting && started) {
          waiting = false;
          sweep();
        }
      }).observe(host);
    }

    window.addEventListener('resize', function () {
      if (!started) return;
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () { restart(0.5); }, 250);
    });

    started = true;
    restart(0.2);
  }

  // Wait until the intro has handed over (the loader removes itself), then let the logos settle first
  function whenIntroDone() {
    var tries = 0;
    (function check() {
      if (!document.querySelector('[data-loader="component"]') || tries > 80) {
        setTimeout(boot, 1800);
      } else {
        tries++;
        setTimeout(check, 250);
      }
    })();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', whenIntroDone);
  } else {
    whenIntroDone();
  }
})();

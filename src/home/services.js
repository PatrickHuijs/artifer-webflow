/*
  SERVICES 1.3.0: sticky visual crossfade, active item and play-once Lottie animations. Active = last item whose top passed the viewport centre.
       Each pillar is a [data-services="media"] wrapper with a fallback image (.services_poster) and a Lottie box ([data-services="lottie"], .services_lottie)
       whose Lottie JSON URL (Webflow asset) sits in data-lottie-src. The active pillar's animation plays once from the start each time it becomes active
       while the visual is in view, then holds its last frame; no loop. lottie-web light (SVG) loads from jsDelivr when the section comes near.
       The image shows instead when the URL is empty, the file fails to load, or with reduced motion.
       A full-size background frame exported with the Lottie (bottom shape layer, one rectangle the size of the comp) is dropped so the dots show
       through; add data-lottie-background="keep" on the Lottie box to keep it. The box is sized on .services_lottie so the artwork matches the Figma illustration.
       Hooks: [data-services="component|item|visual|media|lottie"], data-lottie-src. State: data-lottie-state="none|loading|ready|failed" on the media.
       Base styles and transitions live on the native classes
*/
(function () {
  var LOTTIE_URL = 'https://cdn.jsdelivr.net/npm/lottie-web@5.13.0/build/player/lottie_light.min.js';
  var libLoad = null;
  var reduceMq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

  function reduced() {
    return !!(reduceMq && reduceMq.matches);
  }
  function slice(list) {
    return Array.prototype.slice.call(list);
  }
  function loadLib() {
    if (window.lottie && window.lottie.loadAnimation) return Promise.resolve(window.lottie);
    if (!libLoad) {
      libLoad = new Promise(function (resolve, reject) {
        var s = document.createElement('script');
        s.src = LOTTIE_URL;
        s.async = true;
        s.onload = function () { window.lottie ? resolve(window.lottie) : reject(new Error('lottie')); };
        s.onerror = function () { libLoad = null; reject(new Error('lottie')); };
        document.head.appendChild(s);
      });
    }
    return libLoad;
  }

  // Bottom layer that is only a rectangle filling the whole comp (an exported frame background): remove it
  function dropBackground(data) {
    var layers = data && data.layers;
    if (!layers || !layers.length) return;
    var last = layers[layers.length - 1];
    if (!last || last.ty !== 4 || !last.shapes) return;
    var shapes = [];
    (function walk(list) {
      list.forEach(function (sh) {
        if (sh.ty === 'gr' && sh.it) walk(sh.it);
        else if (sh.ty !== 'tr') shapes.push(sh);
      });
    })(last.shapes);
    var rects = shapes.filter(function (sh) { return sh.ty === 'rc'; });
    var others = shapes.filter(function (sh) { return sh.ty !== 'rc' && sh.ty !== 'fl'; });
    var size = rects.length === 1 && rects[0].s && rects[0].s.k;
    if (others.length || !size || Math.abs(size[0] - data.w) > 1 || Math.abs(size[1] - data.h) > 1) return;
    layers.pop();
  }

  function init() {
    document.querySelectorAll('[data-services="component" i]').forEach(function (root) {
      if (root.dataset.servicesReady) return;
      root.dataset.servicesReady = 'true';
      var visual = root.querySelector('[data-services="visual" i]');
      var items = slice(root.querySelectorAll('[data-services="item" i]'));
      var media = visual ? slice(visual.querySelectorAll('[data-services="media" i]')) : [];
      if (!items.length || !media.length) return;
      var count = Math.min(items.length, media.length);
      var current = -1;
      var ticking = false;
      var inView = !('IntersectionObserver' in window);
      var loaded = false;

      var clips = media.map(function (box) {
        var el = box.querySelector('[data-services="lottie" i]');
        var url = el ? (el.getAttribute('data-lottie-src') || '').trim() : '';
        var clip = { box: box, el: el, url: url, anim: null, ready: false };
        box.setAttribute('data-lottie-state', el && url && !reduced() ? 'loading' : 'none');
        return clip;
      });

      function state(c) {
        return (c.box.getAttribute('data-lottie-state') || '').toLowerCase();
      }

      // Load the library and all animations once the section comes near the viewport
      function load() {
        if (loaded) return;
        loaded = true;
        var todo = clips.filter(function (c) { return state(c) === 'loading'; });
        if (!todo.length) return;
        loadLib()
          .then(function (lottie) {
            todo.forEach(function (c) {
              fetch(c.url)
                .then(function (r) {
                  if (!r.ok) throw new Error('status ' + r.status);
                  return r.json();
                })
                .then(function (data) {
                  if ((c.el.getAttribute('data-lottie-background') || '').trim().toLowerCase() !== 'keep') dropBackground(data);
                  var anim = lottie.loadAnimation({
                    container: c.el,
                    renderer: 'svg',
                    loop: false,
                    autoplay: false,
                    animationData: data,
                    rendererSettings: { preserveAspectRatio: 'xMidYMid meet', progressiveLoad: true }
                  });
                  c.anim = anim;
                  function onReady() {
                    if (c.ready) return;
                    c.ready = true;
                    anim.goToAndStop(0, true);
                    c.box.setAttribute('data-lottie-state', 'ready');
                    if (clips[current] === c) play(current);
                  }
                  anim.addEventListener('DOMLoaded', onReady);
                  if (anim.isLoaded) onReady();
                })
                .catch(function () {
                  c.box.setAttribute('data-lottie-state', 'failed');
                });
            });
          })
          .catch(function () {
            todo.forEach(function (c) { c.box.setAttribute('data-lottie-state', 'failed'); });
          });
      }

      // Play the active animation from the start, once; pause the others
      function play(i) {
        if (!inView || reduced()) return;
        load();
        clips.forEach(function (o, j) {
          if (j !== i && o.ready && !o.anim.isPaused) o.anim.pause();
        });
        var c = clips[i];
        if (!c || !c.ready) return; // starts on DOMLoaded while it is still the active one
        c.anim.goToAndPlay(0, true);
      }

      function setActive(index) {
        if (index === current) return;
        current = index;
        media.forEach(function (m, i) {
          m.setAttribute('data-active', i === index ? 'true' : 'false');
        });
        items.forEach(function (item, i) {
          item.setAttribute('data-active', i === index ? 'true' : 'false');
        });
        play(index);
      }

      function update() {
        ticking = false;
        var line = window.innerHeight * 0.5;
        var index = 0;
        items.forEach(function (item, i) {
          if (item.getBoundingClientRect().top <= line) index = i;
        });
        setActive(Math.max(0, Math.min(index, count - 1)));
      }

      function request() {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(update);
        }
      }

      if ('IntersectionObserver' in window) {
        // Preload a screen ahead of the section
        var near = new IntersectionObserver(function (entries) {
          if (entries.some(function (e) { return e.isIntersecting; })) {
            load();
            near.disconnect();
          }
        }, { rootMargin: '100% 0px' });
        near.observe(root);
        // Play on enter: the active pillar plays when the visual comes into view (again)
        new IntersectionObserver(function (entries) {
          entries.forEach(function (e) {
            if (e.isIntersecting && !inView) {
              inView = true;
              play(current);
            } else if (!e.isIntersecting && inView) {
              inView = false;
              var c = clips[current];
              if (c && c.ready) c.anim.pause();
            }
          });
        }, { threshold: 0.35 }).observe(visual);
      } else {
        load();
      }

      window.addEventListener('scroll', request, { passive: true });
      window.addEventListener('resize', request);
      update();
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

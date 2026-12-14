// DITHER WAVE (site build): live dithered wave from the Artifer Dither Wave tool, without the panel and exporter.
// Hook: <canvas data-dither-wave> sized by CSS. Optional data-dither-cell = cell size in CSS px (default 3),
// data-dither-cell-mobile = cell size at 767px and below (defaults to data-dither-cell),
// data-dither-fg = dot colour (hex), data-dither-speed = speed multiplier (default 1), data-dither-pointer="off" = no mouse interaction,
// data-dither-play="hover" = still frame until the closest [data-dither-hover] (or the parent) is hovered; touch screens play while in view.
// Pauses off screen and in hidden tabs; prefers-reduced-motion renders one still frame. No WebGL 2: canvas stays empty.
import { DitherWaveRenderer } from './site-renderer.js';
import { Pointer } from './pointer.js';
import { DEFAULTS } from './site-config.js';

function mount(canvas) {
  if (canvas.dataset.ditherInit) return;
  canvas.dataset.ditherInit = 'true';

  let renderer;
  try {
    renderer = new DitherWaveRenderer(canvas);
  } catch (e) {
    canvas.setAttribute('data-dither-state', 'unsupported');
    return;
  }

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cfg = JSON.parse(JSON.stringify(DEFAULTS));
  cfg.color.transparent = true;
  const fg = canvas.getAttribute('data-dither-fg');
  if (fg) cfg.color.fg = fg;
  // Cell size in CSS px. data-dither-cell-mobile applies at 767px and below (defaults to data-dither-cell)
  const cellBase = parseFloat(canvas.getAttribute('data-dither-cell')) || 3;
  const cellMobile = parseFloat(canvas.getAttribute('data-dither-cell-mobile')) || cellBase;
  const mobileQuery = window.matchMedia('(max-width: 767px)');
  let cellCss = mobileQuery.matches ? cellMobile : cellBase;
  const speed = parseFloat(canvas.getAttribute('data-dither-speed'));
  if (speed > 0) cfg.motion.speed *= speed;
  renderer.applyConfig(cfg);
  const noPointer = canvas.getAttribute('data-dither-pointer') === 'off';
  const pointer = new Pointer(noPointer ? document.createElement('div') : canvas);
  if (noPointer) canvas.style.pointerEvents = 'none';
  const onHover = canvas.getAttribute('data-dither-play') === 'hover' && window.matchMedia('(hover: hover)').matches;
  let hovered = !onHover;
  renderer.phase = 2;

  function resize() {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.resize(r.width, r.height, dpr);
    cellCss = mobileQuery.matches ? cellMobile : cellBase;
    // Keep the dither cell a fixed size in CSS px, whatever the canvas height
    cfg.dither.cell = (cellCss * 1080) / r.height;
    renderer.applyConfig(cfg);
  }

  let visible = true;
  let running = false;
  let last = 0;

  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    renderer.update(dt, pointer);
    renderer.renderPreview();
    requestAnimationFrame(frame);
  }

  function start() {
    if (running || reduce || !visible || !hovered || document.hidden) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(frame);
  }
  function stop() {
    running = false;
  }

  new ResizeObserver(() => {
    resize();
    if (!running) renderer.renderPreview();
  }).observe(canvas);
  resize();

  if (reduce) {
    renderer.phase = 2;
    renderer.update(0, pointer);
    renderer.renderPreview();
    canvas.setAttribute('data-dither-state', 'still');
    return;
  }

  new IntersectionObserver((entries) => {
    visible = entries[0].isIntersecting;
    visible ? start() : stop();
  }).observe(canvas);
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));

  if (onHover) {
    const target = canvas.closest('[data-dither-hover]') || canvas.parentElement;
    target.addEventListener('pointerenter', () => { hovered = true; start(); });
    target.addEventListener('pointerleave', () => { hovered = false; stop(); });
    renderer.update(0, pointer);
    renderer.renderPreview();
  }

  canvas.setAttribute('data-dither-state', 'running');
  start();
}

// Lazy mount: a canvas gets its WebGL context and shaders only when it comes within 400px of the viewport,
// so canvases below the fold (footer, CTA card) cost nothing at page load (Lighthouse TBT, 14 Dec 2026).
function init() {
  const canvases = [].slice.call(document.querySelectorAll('canvas[data-dither-wave]'));
  if (!('IntersectionObserver' in window)) {
    canvases.forEach(mount);
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      io.unobserve(entry.target);
      mount(entry.target);
    });
  }, { rootMargin: '400px 0px' });
  canvases.forEach((canvas) => io.observe(canvas));
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

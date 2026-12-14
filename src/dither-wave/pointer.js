// Pointer interaction: raw input -> eased position, velocity, presence, press.
// Positions are in composition space (height-normalised, centred, y up).
export class Pointer {
  constructor(el) {
    this.el = el;
    this.raw = { x: 0, y: -0.2 };
    this.pos = { x: 0, y: -0.2 };
    this.prev = { x: 0, y: -0.2 };
    this.speed = 0;
    this.inside = false;
    this.presence = 0;
    this.down = false;
    this.press = 0;
    this.splash = 0;
    this.seen = false;

    el.addEventListener('pointermove', (e) => this._move(e));
    el.addEventListener('pointerdown', (e) => {
      this._move(e);
      this.down = true;
      this.splash = 1;
    });
    window.addEventListener('pointerup', () => { this.down = false; });
    el.addEventListener('pointerleave', () => { this.inside = false; this.down = false; });
  }

  _move(e) {
    const r = this.el.getBoundingClientRect();
    const x = (e.clientX - r.left - r.width / 2) / r.height;
    const y = (r.height / 2 - (e.clientY - r.top)) / r.height;
    this.raw.x = x;
    this.raw.y = y;
    this.inside = true;
    if (!this.seen) {
      this.pos.x = this.prev.x = x;
      this.pos.y = this.prev.y = y;
      this.seen = true;
    }
  }

  update(dt, inertia) {
    const k = 2 + (1 - inertia) * 38;
    const a = 1 - Math.exp(-k * dt);
    this.prev.x = this.pos.x;
    this.prev.y = this.pos.y;
    this.pos.x += (this.raw.x - this.pos.x) * a;
    this.pos.y += (this.raw.y - this.pos.y) * a;

    const inv = dt > 0 ? 1 / dt : 0;
    const v = Math.hypot(this.pos.x - this.prev.x, this.pos.y - this.prev.y) * inv;
    this.speed += (v - this.speed) * (1 - Math.exp(-12 * dt));
    this.presence += ((this.inside ? 1 : 0) - this.presence) * (1 - Math.exp(-4 * dt));
    this.press += ((this.down ? 1 : 0) - this.press) * (1 - Math.exp(-10 * dt));
  }

  takeSplash() {
    const s = this.splash;
    this.splash = 0;
    return s;
  }
}

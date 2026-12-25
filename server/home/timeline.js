const SPRING = "linear(0,.009,.035 2.1%,.141,.281 6.7%,.723 12.9%,.938 16.7%,1.017,1.077,1.121,1.149 24.3%,1.159,1.163,1.161,1.154 29.9%,1.129 32.8%,1.051 39.6%,1.017 43.1%,.991,.977 51%,.974 53.8%,.975 57.1%,.997 69.8%,1.003 76.9%,1.004 83.8%,1)";

export const EASE = { out: "cubic-bezier(.05,.7,.1,1)", move: "cubic-bezier(.3,0,.1,1)", in: "cubic-bezier(.3,0,.8,.15)", spring: SPRING };

const endOf = (animation) => animation.effect.getComputedTiming().endTime;

// One scene: animations on one clock, so it can pause, resume and jump to any moment.
export class Timeline {
  constructor() {
    // Older Safari does not know linear(), and animate() would throw.
    if (!CSS.supports("transition-timing-function", "linear(0,1)")) EASE.spring = EASE.out;
    this.items = [];
    this.steps = [];
    this.end = 0;
  }

  to(node, frames, start, duration, easing = EASE.out) {
    this.items.push({ node, frames, start, duration, easing });
    this.end = Math.max(this.end, start + duration);
  }

  // For text, which CSS cannot animate. The same share must always draw the same text.
  step(start, duration, draw) {
    this.steps.push({ start, duration, draw });
    this.end = Math.max(this.end, start + duration);
  }

  start(hold, onEnd) {
    this.total = this.end + hold;
    this.animations = this.items.map(({ node, frames, start, duration, easing }) => node.animate(frames, { delay: start, duration, easing, fill: "forwards" }));
    this.clock = new Animation(new KeyframeEffect(null, null, { duration: this.total, fill: "forwards" }), document.timeline);
    this.clock.onfinish = onEnd;
    this.all = [...this.animations, this.clock];
    this.seek(0);
  }

  get time() {
    return this.clock.currentTime ?? 0;
  }

  get isOver() {
    return this.time >= this.total - 1;
  }

  drawSteps() {
    for (const step of this.steps) {
      const share = Math.min(1, Math.max(0, (this.time - step.start) / step.duration));

      if (share !== step.drawn) step.draw(share);
      step.drawn = share;
    }
  }

  seek(time) {
    for (const animation of this.all) {
      animation.pause();
      animation.currentTime = Math.min(time, endOf(animation));
    }
    this.drawSteps();
  }

  play() {
    // Playing a finished animation would start it over.
    for (const animation of this.all) if (animation.playState === "paused" && animation.currentTime < endOf(animation)) animation.play();
    cancelAnimationFrame(this.frame);
    if (this.steps.length) this.drawWhilePlaying();
  }

  drawWhilePlaying() {
    this.drawSteps();
    if (this.clock.playState === "running") this.frame = requestAnimationFrame(() => this.drawWhilePlaying());
  }

  pause() {
    cancelAnimationFrame(this.frame);
    for (const animation of this.all) if (animation.playState === "running") animation.pause();
  }

  stop() {
    cancelAnimationFrame(this.frame);
    this.clock.onfinish = null;
    for (const animation of this.all) animation.cancel();
  }
}

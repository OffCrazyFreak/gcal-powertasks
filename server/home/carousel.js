import { EASE, Timeline } from "./timeline.js";

const HOLD = 1500;
const PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="5" y="4" width="5" height="16" rx="1.5"/><rect x="14" y="4" width="5" height="16" rx="1.5"/></svg>';
const PLAY = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.6v14.8a1 1 0 0 0 1.5.9l12-7.4a1 1 0 0 0 0-1.8l-12-7.4A1 1 0 0 0 7 4.6z"/></svg>';

export class Carousel {
  constructor(scenes, backdrop) {
    this.scenes = scenes;
    this.backdrop = backdrop;
    this.calm = window.matchMedia("(prefers-reduced-motion:reduce)");
    this.wantsMotion = !this.calm.matches;
    this.isSeen = true;
    for (const id of ["stage", "tabs", "play", "panel", "caption"]) this[id] = document.getElementById(id);
    this.tabs.innerHTML = scenes.map(({ name }, index) => `<button class="tab" type="button" role="tab" id="tab-${index}" aria-controls="panel"><span>${name}</span><i></i></button>`).join("");
    this.buttons = [...this.tabs.children];
    this.listen();
    this.show(0);
    // The caption has pushed the page to its final size by now.
    backdrop.resize();
  }

  get isPlaying() {
    return this.wantsMotion && this.isSeen && !document.hidden;
  }

  show(index, isNext = false) {
    const isFlowing = isNext && this.wantsMotion;
    const ghost = this.clearStage(isFlowing);

    this.index = index;
    this.isOver = this.isStill = false;
    this.stage.className = `stage scene-${index}`;
    if (ghost) this.stage.append(ghost);
    this.timeline = new Timeline();
    this.scenes[index].build(this.timeline, { width: this.stage.clientWidth, height: this.stage.clientHeight, isPhone: this.stage.clientWidth < 480 }, isFlowing);
    this.timeline.to(ghost ?? this.stage, [{ opacity: ghost ? 1 : 0 }, { opacity: ghost ? 0 : 1 }], 0, 260, "linear");
    this.timeline.start(HOLD, () => { this.isOver = true; this.next(); });
    this.describe(isFlowing);
    this.startProgress();

    if (!this.wantsMotion) this.freeze();
    this.sync();
  }

  // The last scene stays as it ended and fades under the new one, so nothing disappears in one frame.
  clearStage(isFlowing) {
    this.fading?.stop();
    this.fading = null;
    this.stage.querySelector(":scope>.ghost")?.remove();
    if (!isFlowing) {
      this.timeline?.stop();
      this.stage.replaceChildren();

      return null;
    }

    const ghost = document.createElement("div");

    this.fading = this.timeline;
    this.fading.pause();
    ghost.className = this.stage.className.replace("stage", "ghost");
    ghost.append(...this.stage.childNodes);

    return ghost;
  }

  describe(isFlowing) {
    const { title, text } = this.scenes[this.index];

    this.caption.innerHTML = `${title}<span>${text}</span>`;
    if (isFlowing) this.caption.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: 360, easing: EASE.out });
    this.panel.setAttribute("aria-labelledby", `tab-${this.index}`);
    this.buttons.forEach((button, place) => {
      button.setAttribute("aria-selected", place === this.index);
      button.tabIndex = place === this.index ? 0 : -1;
    });
  }

  startProgress() {
    this.progress?.cancel();
    this.progress = this.buttons[this.index].lastChild.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: this.timeline.total, fill: "forwards" });
    this.progress.pause();
  }

  // The scene as it ends, for people who asked for less motion.
  freeze() {
    this.isStill = true;
    this.timeline.seek(this.timeline.end);
    this.progress.currentTime = this.timeline.total;
  }

  next() {
    if (!this.isHeld) this.show((this.index + 1) % this.scenes.length, true);
  }

  sync() {
    const { isPlaying, wantsMotion } = this;

    if (isPlaying) {
      this.timeline.play();
      if (!this.isOver && this.progress.playState === "paused") this.progress.play();
    } else {
      this.timeline.pause();
      if (this.progress.playState === "running") this.progress.pause();
    }
    this.backdrop.run(isPlaying);
    this.play.innerHTML = wantsMotion ? PAUSE : PLAY;
    this.play.setAttribute("aria-label", wantsMotion ? "Pause animations" : "Play animations");
    this.panel.setAttribute("aria-live", wantsMotion ? "off" : "polite");
    if (isPlaying && this.isOver) this.next();
  }

  toggle() {
    this.wantsMotion = !this.wantsMotion;
    this.hasChosen = true;
    if (this.wantsMotion && (this.isStill || this.timeline.isOver)) this.show(this.index);
    else this.sync();
  }

  onKey(event) {
    const { length } = this.scenes;
    const target = { ArrowRight: this.index + 1, ArrowLeft: this.index - 1, Home: 0, End: length - 1 }[event.key];

    if (target === undefined || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    this.show((target + length) % length);
    this.buttons[this.index].focus();
  }

  hold(isHeld) {
    this.isHeld = isHeld;
    if (!isHeld && this.isOver && this.isPlaying) this.next();
  }

  listen() {
    const controls = this.play.parentElement;

    this.play.addEventListener("click", () => this.toggle());
    this.tabs.addEventListener("click", ({ target }) => { const button = target.closest(".tab"); if (button) this.show(this.buttons.indexOf(button)); });
    this.tabs.addEventListener("keydown", (event) => this.onKey(event));
    // Keyboard focus on the tabs stops the rotation until Play is pressed, as the ARIA carousel pattern asks.
    this.tabs.addEventListener("focusin", ({ target }) => {
      if (!this.wantsMotion || !target.matches(":focus-visible")) return;
      this.wantsMotion = false;
      this.freeze();
      this.sync();
    });
    // Only over the controls: a mouse resting on the scene must not end the loop.
    controls.addEventListener("pointerenter", ({ pointerType }) => this.hold(pointerType === "mouse"));
    controls.addEventListener("pointerleave", () => this.hold(false));
    document.addEventListener("visibilitychange", () => this.sync());
    this.calm.addEventListener("change", ({ matches }) => {
      this.wantsMotion = !matches && (this.wantsMotion || !this.hasChosen);
      this.show(this.index);
    });
    this.watchSize();
  }

  watchSize() {
    let timer;
    let size;
    const { stage } = this;

    new window.IntersectionObserver(([{ isIntersecting }]) => { this.isSeen = isIntersecting; this.sync(); }).observe(stage);
    new window.ResizeObserver(() => {
      const now = `${stage.clientWidth} ${stage.clientHeight}`;

      if (now === size) return;
      clearTimeout(timer);
      if (size) timer = setTimeout(() => this.show(this.index), 160);
      size = now;
    }).observe(stage);

    let settling;

    window.addEventListener("resize", () => { clearTimeout(settling); settling = setTimeout(() => this.backdrop.resize(), 150); });
  }
}

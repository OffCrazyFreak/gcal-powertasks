import { EASE, Timeline } from "./timeline.js";
import { watchStage } from "./watch-stage.js";

const HOLD = 1500;

export class Carousel {
  constructor(scenes, backdrop) {
    this.scenes = scenes;
    this.backdrop = backdrop;
    this.calm = window.matchMedia("(prefers-reduced-motion:reduce)");
    this.isSeen = true;
    this.holds = new Set();
    for (const id of ["stage", "tabs", "panel", "caption"]) this[id] = document.getElementById(id);
    this.tabs.innerHTML = scenes.map(({ name }, index) => `<button class="tab" type="button" role="tab" id="tab-${index}" aria-controls="panel"><span>${name}</span><i></i></button>`).join("");
    this.buttons = [...this.tabs.children];
    // All captions share one place, so the tabs never move under the pointer.
    this.caption.innerHTML = scenes.map(({ title, text }) => `<div><h2>${title}</h2><p>${text}</p></div>`).join("");
    this.listen();
    this.show(0);
    // The caption has pushed the page to its final size by now.
    backdrop.resize();
  }

  get wantsMotion() {
    return !this.calm.matches;
  }

  get isPlaying() {
    return this.wantsMotion && this.isSeen && !document.hidden;
  }

  show(index, isNext = false) {
    const isFlowing = isNext && this.wantsMotion;
    const ghost = this.clearStage(isFlowing);

    this.index = index;
    this.isOver = false;
    this.stage.className = `stage scene-${index}`;
    if (ghost) this.stage.append(ghost);
    this.timeline = new Timeline();
    this.scenes[index].build(this.timeline, { width: this.stage.clientWidth, height: this.stage.clientHeight, isPhone: this.stage.clientWidth < 480 }, isFlowing);
    this.timeline.to(ghost ?? this.stage, [{ opacity: ghost ? 1 : 0 }, { opacity: ghost ? 0 : 1 }], 0, ghost ? 160 : 260, "linear");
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
    [...this.caption.children].forEach((caption, place) => caption.classList.toggle("shown", place === this.index));
    if (isFlowing) this.caption.children[this.index].animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: 360, easing: EASE.out });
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
    this.timeline.seek(this.timeline.end);
    this.progress.currentTime = this.timeline.total;
  }

  next() {
    if (this.holds.size) this.backdrop.run(false);
    else this.show((this.index + 1) % this.scenes.length, true);
  }

  sync() {
    const { isPlaying } = this;

    if (isPlaying) {
      this.timeline.play();
      if (!this.isOver && this.progress.playState === "paused") this.progress.play();
    } else {
      this.timeline.pause();
      if (this.progress.playState === "running") this.progress.pause();
    }
    this.backdrop.run(isPlaying);
    // Read aloud only when the visitor changes the scene, not when the tour does.
    this.panel.setAttribute("aria-live", this.wantsMotion && !this.holds.size ? "off" : "polite");
    if (isPlaying && this.isOver) this.next();
  }

  onKey(event) {
    const { length } = this.scenes;
    const target = { ArrowRight: this.index + 1, ArrowLeft: this.index - 1, Home: 0, End: length - 1 }[event.key];

    if (target === undefined || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    this.show((target + length) % length);
    this.buttons[this.index].focus();
  }

  // While the pointer or the keyboard is on the tabs, the scene finishes and everything waits.
  hold(reason, isOn) {
    if (isOn) this.holds.add(reason);
    else this.holds.delete(reason);
    this.sync();
  }

  listen() {
    const { tabs } = this;

    tabs.addEventListener("click", ({ target }) => { const button = target.closest(".tab"); if (button) this.show(this.buttons.indexOf(button)); });
    tabs.addEventListener("keydown", (event) => this.onKey(event));
    tabs.addEventListener("focusin", ({ target }) => this.hold("keyboard", target.matches(":focus-visible")));
    // Asked a moment later: another window takes the focus too, but the tab here still has it on return.
    tabs.addEventListener("focusout", () => setTimeout(() => { if (!tabs.contains(document.activeElement)) this.hold("keyboard", false); }));
    // Only over the tabs: a mouse resting on the scene must not end the loop.
    tabs.addEventListener("pointerenter", ({ pointerType }) => this.hold("pointer", pointerType === "mouse"));
    tabs.addEventListener("pointerleave", () => this.hold("pointer", false));
    document.addEventListener("visibilitychange", () => this.sync());
    this.calm.addEventListener("change", () => this.show(this.index));
    watchStage(this.stage, {
      onSeen: (isSeen) => { this.isSeen = isSeen; this.sync(); },
      onResize: () => this.show(this.index),
    });

    let settling;

    window.addEventListener("resize", () => { clearTimeout(settling); settling = setTimeout(() => this.backdrop.resize(), 150); });
  }
}

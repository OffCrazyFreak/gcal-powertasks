// Tells when the stage scrolls in or out of view, and when it has settled at a new size.
export function watchStage(stage, { onSeen, onResize }) {
  let timer;
  let size;

  new window.IntersectionObserver((entries) => onSeen(entries.at(-1).isIntersecting)).observe(stage);
  new window.ResizeObserver(() => {
    const now = `${stage.clientWidth} ${stage.clientHeight}`;

    if (now === size) return;
    clearTimeout(timer);
    if (size) timer = setTimeout(onResize, 160);
    size = now;
  }).observe(stage);
}

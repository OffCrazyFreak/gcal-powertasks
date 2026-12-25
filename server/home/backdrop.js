const HUES = ["66,133,244", "52,168,83", "251,188,4", "234,67,53"];
const ROW = 26;
const SLANT = 0.16;
const FRAME = 31;

// Always the same for one cell, so a phone hiding its address bar does not shuffle the calendar.
function chance(column, row, salt) {
  const value = Math.sin(column * 127.1 + row * 311.7 + salt * 74.7) * 43758.5453;

  return value - Math.floor(value);
}

function scatter(columns, rows) {
  const cells = [];

  for (let column = -1; column <= columns; column += 1) {
    for (let row = -2; row < rows; row += 1) {
      if (chance(column, row, 0) < 0.3) cells.push({ column, row, hue: HUES[Math.floor(chance(column, row, 1) * 4)], lag: chance(column, row, 2) });
    }
  }

  return cells;
}

function roundRect(shape, ...box) {
  // Safari before 16 has no rounded ones.
  if (shape.roundRect) shape.roundRect(...box, 5);
  else shape.rect(...box);
}

// A calendar past every edge of the page, whose tasks light up in slow waves.
export class Backdrop {
  constructor(canvas) {
    this.canvas = canvas;
    this.context = canvas.getContext("2d");
    this.time = 0;
    this.detail = 1;
    this.isRunning = false;
    this.resize();
  }

  resize() {
    if (!this.context) return;

    const ratio = Math.min(window.devicePixelRatio || 1, 1.5) * (this.detail || 0.5);

    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.round(this.width * ratio);
    this.canvas.height = Math.round(this.height * ratio);
    this.context.setTransform(ratio, 0, 0, ratio, 0, 0);
    this.column = Math.max(84, this.width / 15);
    this.cells = scatter(this.width / this.column + 1, this.height / ROW + 1);
    this.empty = new window.Path2D();
    for (const { column, row } of this.cells) roundRect(this.empty, column * this.column + 5, row * ROW + 4, this.column - 10, ROW - 8);
    this.paint();
  }

  paint() {
    const { context, width, height, column, time } = this;
    const rise = width * SLANT;

    context.clearRect(0, 0, width, height);
    context.save();
    context.transform(1, -SLANT, 0, 1, Math.sin(time * 0.12) * 18, rise / 2);
    context.fillStyle = "rgba(150,180,255,.075)";
    for (let x = -column; x <= width + column; x += column) context.fillRect(x, -rise, 1, height + rise * 2);
    context.fillStyle = "rgba(127,160,225,.055)";
    context.fill(this.empty);

    for (const cell of this.cells) {
      const [x, y] = [cell.column * column, cell.row * ROW];
      const light = Math.max(0, Math.sin((x / width) * 3.2 + (y / height) * 1.6 - time * 0.42 + cell.lag * 1.5)) ** 3;

      if (light < 0.03) continue;
      context.fillStyle = `rgba(${cell.hue},${light * 0.42})`;
      context.beginPath();
      roundRect(context, x + 5, y + 4, (column - 10) * Math.min(1, light * 1.7), ROW - 8);
      context.fill();
    }
    context.restore();
  }

  run(isOn) {
    if (isOn === this.isRunning || !this.context) return;
    this.isRunning = isOn;
    cancelAnimationFrame(this.frame);
    if (isOn && this.detail) this.loop(performance.now());
  }

  loop(start) {
    // The first second and a half is the page loading, which says little about the computer.
    let [last, mark, count] = [start, start + 1500, 0];
    const next = (now) => {
      this.frame = requestAnimationFrame(next);
      if (now > mark) count += 1;
      if (now - mark > 2000) {
        this.easeOff(count, now - mark);
        [mark, count] = [now, 0];
      }
      if (now - last < FRAME) return;
      this.time += Math.min(now - last, 100) / 1000;
      last = now;
      if (this.detail) this.paint();
    };

    this.frame = requestAnimationFrame(next);
  }

  // Under 22 frames a second: half the detail, and if that is not enough, a still picture.
  easeOff(count, elapsed) {
    if (count >= 45 || elapsed > 3000) return;
    this.detail = this.detail === 1 ? 0.5 : 0;
    if (this.detail) this.resize();
    else cancelAnimationFrame(this.frame);
  }
}

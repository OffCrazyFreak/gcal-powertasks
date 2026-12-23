// Calendar's own event colours and a set of brighter ones, in rainbow order, with browns and greys last.
export const PALETTE = [
  ["Coral", "#f95d6a"], ["Tomato", "#d50000"], ["Flamingo", "#e67c73"], ["Tangerine", "#f4511e"], ["Vermilion", "#f54900"], ["Apricot", "#ff7c43"], ["Pumpkin", "#ef6c00"], ["Mango", "#f09300"],
  ["Amber", "#ffa600"], ["Banana", "#f6bf26"], ["Citron", "#e4c441"], ["Avocado", "#c0ca33"], ["Pistachio", "#7cb342"], ["Lime", "#2dce09"], ["Forest", "#1c7831"], ["Basil", "#0b8043"],
  ["Sage", "#33b679"], ["Mint", "#2dd4a7"], ["Eucalyptus", "#009688"], ["Peacock", "#039be5"], ["Sky", "#60a5fa"], ["Azure", "#3b82f6"], ["Cobalt", "#4285f4"], ["Lavender", "#7986cb"],
  ["Blueberry", "#3f51b5"], ["Violet", "#8b5cf6"], ["Plum", "#665191"], ["Wisteria", "#b39ddb"], ["Amethyst", "#9e69af"], ["Grape", "#8e24aa"], ["Magenta", "#e338cd"], ["Radicchio", "#ad1457"],
  ["Rose", "#d45087"], ["Cherry blossom", "#d81b60"], ["Cocoa", "#795548"], ["Birch", "#a79b8e"], ["Graphite", "#616161"],
].map(([name, colour]) => ({ name, colour }));

export const LIGHT_TEXT = "#ffffff";
export const DARK_TEXT = "#1f1f1f";

export function isColour(value) {
  return typeof value === "string" && /^#[0-9a-f]{6}$/.test(value);
}

function channels(hex) {
  return [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));
}

export function toHex(rgb) {
  return `#${rgb.map((value) => Math.round(value).toString(16).padStart(2, "0")).join("")}`;
}

export function luminance(hex) {
  const [red, green, blue] = channels(hex).map((value) => {
    const share = value / 255;

    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  });

  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

export function contrast(first, second) {
  const [dark, light] = [luminance(first), luminance(second)].sort((a, b) => a - b);

  return (light + 0.05) / (dark + 0.05);
}

export function mix(colour, base, share) {
  const under = channels(base);

  return toHex(channels(colour).map((value, index) => value * share + under[index] * (1 - share)));
}

// Calendar puts white text on its own strong colours, so dark text only takes over below 3:1.
export function textOn(background) {
  return contrast(background, LIGHT_TEXT) >= 3 ? LIGHT_TEXT : DARK_TEXT;
}

export function strongestTextOn(background) {
  return contrast(background, LIGHT_TEXT) >= contrast(background, DARK_TEXT) ? LIGHT_TEXT : DARK_TEXT;
}

export function dimTextOn(background) {
  const text = strongestTextOn(background);
  const shares = [0.65, 0.75, 0.85];
  const share = shares.find((candidate) => contrast(mix(text, background, candidate), background) >= 4.5);

  return share ? mix(text, background, share) : text;
}

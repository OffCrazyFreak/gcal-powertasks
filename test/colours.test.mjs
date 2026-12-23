import assert from "node:assert/strict";
import { test } from "node:test";

import { contrast, dimTextOn, mix, PALETTE, strongestTextOn, textOn } from "../extension/shared/colours.js";

test("contrast of black on white is 21", () => {
  assert.equal(Math.round(contrast("#000000", "#ffffff")), 21);
});

test("text on every solid palette colour reaches 3:1", () => {
  for (const { name, colour } of PALETTE) assert.ok(contrast(colour, textOn(colour)) >= 3, name);
});

test("text on faded and finished chips reaches 4.5:1 in light and dark", () => {
  for (const surface of ["#ffffff", "#131314"]) {
    for (const { name, colour } of PALETTE) {
      const faded = mix(colour, surface, 0.38);
      const finished = mix(colour, surface, 0.16);

      assert.ok(contrast(faded, strongestTextOn(faded)) >= 4.5, `${name} faded on ${surface}`);
      assert.ok(contrast(finished, dimTextOn(finished)) >= 4.5, `${name} finished on ${surface}`);
    }
  }
});

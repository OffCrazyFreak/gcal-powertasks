import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";

import { createUnknownChips } from "../extension/content/unknown-chips.js";

const chip = (key) => ({ key, kind: "task", element: { closest: () => null, getAttribute: () => null, textContent: key } });

const settle = () => new Promise((resolve) => { setImmediate(resolve); });

// A clock moved by hand: on the real one a busy computer could outrun the queue.
beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ["setTimeout"] });
});

async function pass(milliseconds) {
  for (let passed = 0; passed < milliseconds; passed += 1) {
    // Lets everything already due finish before time moves on.
    await settle();
    mock.timers.tick(1);
  }
  await settle();
}

function fakeBackground(answers) {
  const sent = [];

  globalThis.document = { documentElement: { lang: "en" } };
  globalThis.chrome = {
    runtime: {
      sendMessage: async (message) => {
        sent.push(message);
        await settle();

        return answers(message);
      },
    },
  };

  return sent;
}

const reads = (sent) => sent.filter(({ type }) => type === "refresh").length;

test("chips added during a read are handled one batch at a time", async () => {
  const sent = fakeBackground(({ type }) => ({ data: type === "refresh" ? 0 : {} }));
  const unknown = createUnknownChips({ onSettled() {} });

  unknown.add([chip("a")]);
  unknown.add([chip("b")]);
  unknown.add([chip("c")]);
  await pass(50);

  assert.equal(reads(sent), 2);
  assert.equal(unknown.lostAmong([chip("a"), chip("b"), chip("c")]).length, 3);
});

test("a wait leaves one timer, however many chips arrive", async () => {
  let waits = 1;
  const sent = fakeBackground(({ type }) => ({ data: type === "refresh" ? (waits-- > 0 ? 20 : 0) : {} }));
  const unknown = createUnknownChips({ onSettled() {} });

  unknown.add([chip("a")]);
  await pass(5);
  unknown.add([chip("b")]);
  await pass(5);
  assert.equal(reads(sent), 1);
  await pass(60);

  assert.equal(reads(sent), 2);
});

test("queued chips still run after a failed batch", async () => {
  let failures = 1;
  fakeBackground(({ type }) => (type === "refresh" && failures-- > 0 ? { error: "offline" } : { data: type === "refresh" ? 0 : {} }));
  const unknown = createUnknownChips({ onSettled() {} });

  unknown.add([chip("a")]);
  unknown.add([chip("b")]);
  await pass(50);

  assert.deepEqual(unknown.lostAmong([chip("a"), chip("b")]).map(({ key }) => key), ["b"]);
});

test("a title-only chip is matched again when tasks change", async () => {
  let found = {};
  fakeBackground(({ type }) => ({ data: type === "refresh" ? 0 : found }));
  const unknown = createUnknownChips({ onSettled() {} });

  unknown.add([chip("a")]);
  await pass(30);
  found = { a: "task1" };
  await unknown.rematch();

  assert.equal(unknown.byTitle.get("a"), "task1");
});

test("the fresh read removes a match the saved tasks got wrong", async () => {
  let matches = 0;
  fakeBackground(({ type }) => ({ data: type === "refresh" ? 0 : matches++ ? {} : { a: { id: "task1" } } }));
  const unknown = createUnknownChips({ onSettled() {} });

  unknown.add([chip("a")]);
  await pass(30);

  assert.equal(unknown.byTitle.has("a"), false);
});

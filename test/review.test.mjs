import assert from "node:assert/strict";
import { test } from "node:test";

import { reviewStore } from "../extension/pages/settings/review.js";
import { CHROME, EDGE } from "../server/home/stores.js";

test("the installed listing selects the review destination", () => {
  const chromeId = CHROME.split("/").at(-1);
  const edgeId = EDGE.split("/").at(-1);

  assert.equal(reviewStore(chromeId).href, `https://chromewebstore.google.com/detail/powertasks/${chromeId}/reviews`);
  assert.equal(reviewStore(edgeId).href, `https://microsoftedge.microsoft.com/addons/detail/powertasks/${edgeId}`);
  assert.equal(reviewStore("unpacked"), null);
  assert.equal(reviewStore(undefined), null);
});

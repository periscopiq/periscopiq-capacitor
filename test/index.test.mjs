import assert from "node:assert/strict";
import test from "node:test";
import { createCapacitorAnalytics } from "../dist/index.js";

function makeClient() {
  const calls = [];
  const client = { flush: async () => void calls.push("flush") };
  for (const m of ["view", "feature", "event", "value", "optOut", "optIn"]) {
    client[m] = (...args) => void calls.push([m, ...args]);
  }
  return { client, calls };
}

test("delegates to the web client", () => {
  const { client, calls } = makeClient();
  const a = createCapacitorAnalytics(client);
  a.view("home");
  a.value("size", 2, { unit: "kb" });
  assert.deepEqual(calls, [["view", "home"], ["value", "size", 2, { unit: "kb" }]]);
});

test("flushes only when the app goes inactive; disposer removes listener", async () => {
  const { client, calls } = makeClient();
  let listener;
  let removed = false;
  const app = {
    addListener: async (_name, l) => {
      listener = l;
      return { remove: async () => void (removed = true) };
    },
  };
  const dispose = await createCapacitorAnalytics(client).observeAppState(app);
  listener({ isActive: true });
  assert.deepEqual(calls, []);
  listener({ isActive: false });
  assert.deepEqual(calls, ["flush"]);
  await dispose();
  assert.equal(removed, true);
});

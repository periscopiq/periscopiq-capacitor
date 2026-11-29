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

test("reports background flush failures without an unhandled rejection", async () => {
  const { client } = makeClient();
  const failure = new Error("flush failed");
  client.flush = () => {
    throw failure;
  };
  const errors = [];
  let listener;
  const app = {
    addListener: async (_name, l) => {
      listener = l;
      return { remove: async () => {} };
    },
  };

  await createCapacitorAnalytics(client, {
    onBackgroundFlushError: (error) => errors.push(error),
  }).observeAppState(app);
  listener({ isActive: false });
  await new Promise((resolve) => setImmediate(resolve));

  assert.deepEqual(errors, [failure]);
});

test("contains errors thrown by the background flush error handler", async () => {
  const { client } = makeClient();
  client.flush = async () => {
    throw new Error("flush failed");
  };
  let listener;
  const app = {
    addListener: async (_name, l) => {
      listener = l;
      return { remove: async () => {} };
    },
  };
  const originalError = console.error;
  const logged = [];
  console.error = (...args) => logged.push(args);

  try {
    await createCapacitorAnalytics(client, {
      onBackgroundFlushError: () => {
        throw new Error("handler failed");
      },
    }).observeAppState(app);
    listener({ isActive: false });
    await new Promise((resolve) => setImmediate(resolve));
  } finally {
    console.error = originalError;
  }

  assert.equal(logged.length, 1);
  assert.equal(logged[0][0], "PeriscopIQ Capacitor: background flush error handler failed.");
});

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const UUID_V7 = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const getRandomValues = globalThis.crypto.getRandomValues.bind(globalThis.crypto);

/** The module holds the last time it used, so each test takes a fresh one. */
async function load() {
  vi.resetModules();
  return (await import("./new-id.ts")).newId;
}

/** The milliseconds an id was made at. */
const timeOf = (id: string) => Number.parseInt(id.replace("-", "").slice(0, 12), 16);

beforeEach(() => {
  vi.useFakeTimers({ now: Date.UTC(2026, 10, 30) });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("newId", () => {
  it("is a v7 UUID that starts with the time", async () => {
    const newId = await load();
    const id = newId();
    expect(id).toMatch(UUID_V7);
    expect(timeOf(id)).toBe(Date.UTC(2026, 10, 30));
  });

  it("works where crypto.randomUUID does not exist, as over plain HTTP", async () => {
    vi.stubGlobal("crypto", { getRandomValues });
    const newId = await load();
    expect(newId()).toMatch(UUID_V7);
  });

  it("sorts in the order made, within a millisecond and past a full counter", async () => {
    const newId = await load();
    const ids = Array.from({ length: 10_000 }, newId);
    expect(new Set(ids).size).toBe(ids.length);
    expect([...ids].sort()).toEqual(ids);
    expect(ids.every((id) => UUID_V7.test(id))).toBe(true);
  });

  it("sorts in the order made after the clock is set back", async () => {
    const newId = await load();
    const before = newId();
    vi.setSystemTime(Date.UTC(2026, 10, 29));
    expect(newId() > before).toBe(true);
  });

  it("says what is missing where there is no source of randomness", async () => {
    vi.stubGlobal("crypto", undefined);
    const newId = await load();
    expect(() => newId()).toThrow(/react-native-get-random-values/);
  });
});

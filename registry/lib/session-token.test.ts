import { afterEach, describe, expect, it, vi } from "vitest";
import { createSessionToken, endSession, type SessionTokenStorage } from "./session-token.ts";

const KEY = "app_token";

function memoryStorage(): SessionTokenStorage {
  const items = new Map<string, string>();
  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => {
      items.set(key, value);
    },
    removeItem: (key) => {
      items.delete(key);
    },
  };
}

/** A browser with site data blocked: every access throws. */
function blockedStorage(): SessionTokenStorage {
  const refuse = () => {
    throw new DOMException("blocked", "SecurityError");
  };
  return { getItem: refuse, setItem: refuse, removeItem: refuse };
}

/** A window that hears storage events, over a `localStorage` both "tabs" share. */
function stubBrowser(storage: SessionTokenStorage) {
  const events = new EventTarget();
  vi.stubGlobal("localStorage", storage);
  vi.stubGlobal("window", events);
  return (key: string | null) => events.dispatchEvent(Object.assign(new Event("storage"), { key }));
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("createSessionToken", () => {
  it("keeps a token under its key and forgets it", () => {
    const storage = memoryStorage();
    vi.stubGlobal("localStorage", storage);
    const token = createSessionToken(KEY);
    expect(token.get()).toBeNull();
    token.set("abc");
    expect(storage.getItem(KEY)).toBe("abc");
    expect(createSessionToken(KEY).get()).toBe("abc");
    token.clear();
    expect(storage.getItem(KEY)).toBeNull();
    expect(token.get()).toBeNull();
  });

  it("keeps a token for the page where storage is blocked", () => {
    const token = createSessionToken(KEY, { storage: blockedStorage() });
    expect(token.get()).toBeNull();
    token.set("abc");
    expect(token.get()).toBe("abc");
    token.clear();
    expect(token.get()).toBeNull();
  });

  it("keeps a token for the page where reading localStorage itself throws", () => {
    vi.stubGlobal("localStorage", undefined);
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      get: () => {
        throw new DOMException("blocked", "SecurityError");
      },
    });
    const token = createSessionToken(KEY);
    token.set("abc");
    expect(token.get()).toBe("abc");
  });

  it("holds a new token over an old one that storage was too full to replace", () => {
    const storage = memoryStorage();
    storage.setItem(KEY, "old");
    storage.setItem = () => {
      throw new DOMException("full", "QuotaExceededError");
    };
    const token = createSessionToken(KEY, { storage });
    token.set("new");
    expect(token.get()).toBe("new");
  });

  it("tells its listeners, until they leave", () => {
    const token = createSessionToken(KEY, { storage: memoryStorage() });
    const listener = vi.fn();
    const leave = token.subscribe(listener);
    token.set("abc");
    token.clear();
    expect(listener).toHaveBeenCalledTimes(2);
    leave();
    token.set("def");
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it("hears another tab sign out", () => {
    const storage = memoryStorage();
    const fire = stubBrowser(storage);
    const token = createSessionToken(KEY);
    token.set("abc");
    const listener = vi.fn();
    const leave = token.subscribe(listener);

    storage.removeItem(KEY);
    fire(KEY);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(token.get()).toBeNull();

    fire("another_key");
    expect(listener).toHaveBeenCalledTimes(1);
    fire(null);
    expect(listener).toHaveBeenCalledTimes(2);
    leave();
    fire(KEY);
    expect(listener).toHaveBeenCalledTimes(2);
  });
});

describe("endSession", () => {
  const steps = () => {
    const order: string[] = [];
    const step = (name: string) => () => {
      order.push(name);
    };
    return {
      order,
      options: {
        revoke: async () => step("revoke")(),
        token: { clear: step("token") },
        clearCache: step("cache"),
        goToLogin: step("login"),
      },
    };
  };
  const ALL = ["revoke", "token", "cache", "login"];

  it("ends the session, forgets the token, empties the cache, then goes to sign-in", async () => {
    const { order, options } = steps();
    await endSession(options);
    expect(order).toEqual(ALL);
  });

  it("signs out when the server refuses", async () => {
    const { order, options } = steps();
    await endSession({ ...options, revoke: () => Promise.reject(new Error("no server")) });
    expect(order).toEqual(ALL.slice(1));
  });

  it("signs out when the request throws before it is sent", async () => {
    const { order, options } = steps();
    await endSession({
      ...options,
      revoke: () => {
        throw new Error("no client");
      },
    });
    expect(order).toEqual(ALL.slice(1));
  });

  it("signs out when the server never answers", async () => {
    vi.useFakeTimers();
    const { order, options } = steps();
    const done = endSession({ ...options, revoke: () => new Promise(() => {}) });
    await vi.runAllTimersAsync();
    await done;
    expect(order).toEqual(ALL.slice(1));
  });

  it("reaches sign-in when the cache will not clear, and says so", async () => {
    const { order, options } = steps();
    const failure = new Error("cache");
    await expect(
      endSession({ ...options, clearCache: () => Promise.reject(failure) }),
    ).rejects.toBe(failure);
    expect(order).toEqual(["revoke", "token", "login"]);
  });
});

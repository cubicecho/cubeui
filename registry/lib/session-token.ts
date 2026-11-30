/**
 * The bearer token a signed-in browser holds, and signing out.
 *
 * Six apps keep one in `localStorage` under a key of their own, and each had part of it right: one
 * survived a browser that blocks storage, one told its components when the token changed, one
 * heard another tab sign out. This is all of it, with the app's key passed in.
 *
 * It imports no router, data library or auth library. `endSession` is handed what it calls.
 */
import { useSyncExternalStore } from "react";

/** Where a token is kept: what `localStorage` has, and a synchronous store of your own can. */
export type SessionTokenStorage = {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
};

export type SessionTokenOptions = {
  /**
   * Where the token is kept, in place of `localStorage`. An app on a device passes a synchronous
   * store; without one the token lasts until the app closes.
   */
  storage?: SessionTokenStorage | undefined;
};

/** A session's token: read it, keep it, forget it, hear it change. */
export type SessionToken = {
  /** The token, or `null` when there is none. The server may already have ended its session. */
  get: () => string | null;
  /** Keeps the token the server issued. Where storage is blocked it lasts for this page load. */
  set: (token: string) => void;
  /** Forgets the token in this browser. `endSession` ends it on the server too. */
  clear: () => void;
  /** Calls `listener` when the token changes, here or in another tab. Returns the unsubscribe. */
  subscribe: (listener: () => void) => () => void;
  /** The token, in a component that renders again when it changes. */
  useToken: () => string | null;
};

/** How long `endSession` waits for the server before it signs out here regardless. */
const REVOKE_TIMEOUT_MS = 5000;

function browserStorage(): SessionTokenStorage | undefined {
  try {
    // Reading the property throws in a browser with site data blocked, and it is undefined on device.
    return globalThis.localStorage ?? undefined;
  } catch {
    return undefined;
  }
}

/**
 * The app's session token, made once in a module of its own:
 *
 * ```ts
 * export const sessionToken = createSessionToken("engrafo_token");
 * ```
 *
 * @param key - The storage key. Keep the one the app already uses, or everyone is signed out.
 * @param options - Another place to keep it.
 */
export function createSessionToken(key: string, options: SessionTokenOptions = {}): SessionToken {
  const storage = () => options.storage ?? browserStorage();
  const listeners = new Set<() => void>();
  // Holds the token only while storage would not: a copy kept beside storage would outlive another
  // tab's sign-out.
  let held: string | null = null;

  const emit = () => {
    for (const listener of listeners) {
      listener();
    }
  };

  const get = () => {
    if (held !== null) {
      return held;
    }
    try {
      return storage()?.getItem(key) ?? null;
    } catch {
      return null;
    }
  };

  const set = (token: string) => {
    held = token;
    try {
      const store = storage();
      if (store) {
        store.setItem(key, token);
        held = null;
      }
    } catch {
      // Blocked or full: `held` is the session until the page goes.
    }
    emit();
  };

  const clear = () => {
    held = null;
    try {
      storage()?.removeItem(key);
    } catch {
      // Blocked: nothing was stored.
    }
    emit();
  };

  const onStorage = (event: StorageEvent) => {
    // A null key is `localStorage.clear()`.
    if (event.key === key || event.key === null) {
      emit();
    }
  };

  // Only a browser has the event. React Native has a `window` with no `addEventListener`.
  const hearsOtherTabs = () =>
    options.storage === undefined &&
    typeof window !== "undefined" &&
    typeof window.addEventListener === "function";

  const subscribe = (listener: () => void) => {
    if (listeners.size === 0 && hearsOtherTabs()) {
      window.addEventListener("storage", onStorage);
    }
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
      if (listeners.size === 0 && hearsOtherTabs()) {
        window.removeEventListener("storage", onStorage);
      }
    };
  };

  const useToken = () => useSyncExternalStore(subscribe, get, () => null);

  return { get, set, clear, subscribe, useToken };
}

export type EndSessionOptions = {
  /** Ends the session on the server: the app's sign-out request. A failure is ignored. */
  revoke: () => Promise<unknown>;
  /** The app's token. */
  token: Pick<SessionToken, "clear">;
  /** Empties what was fetched for this reader, such as Apollo's `client.clearStore`. */
  clearCache?: (() => unknown) | undefined;
  /** Goes to the sign-in page. Always called. */
  goToLogin: () => void;
};

function wait(ms: number) {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

/**
 * Signs out: ends the session on the server, forgets the token, empties the cache and goes to
 * sign-in, in that order. Dropping the token alone would leave a copy of it working until the
 * session expired.
 *
 * It always reaches sign-in. A server that cannot be reached, or is slow to answer, or has ended
 * the session already, does not keep anyone signed in here.
 *
 * @throws What `clearCache` threw, once the reader is at sign-in: what was fetched for them may
 * still be in memory.
 */
export async function endSession({ revoke, token, clearCache, goToLogin }: EndSessionOptions) {
  try {
    await Promise.race([revoke(), wait(REVOKE_TIMEOUT_MS)]);
  } catch {
    // Unreachable, or over already. Signing out here still has to work.
  }
  token.clear();
  try {
    await clearCache?.();
  } finally {
    goToLogin();
  }
}

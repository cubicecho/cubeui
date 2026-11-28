/**
 * What `today.tsx` (device) and `today.web.tsx` (web) share: one clock for the app, which every
 * `useToday` listens to. Its own module because Metro resolves `./today` to the web file on web.
 *
 * Polled rather than timed for midnight, because a timer set for midnight does not fire while a
 * laptop sleeps; each half adds the moment its platform says the app came back to the front.
 */

/** How often the day is read again: at most this late after midnight. */
const POLL_MS = 60_000;

/**
 * The `subscribe` that `useSyncExternalStore` takes, over one clock: started by the first caller,
 * stopped with the last, and told to check by a tick or by `listenForReturn`.
 *
 * @param listenForReturn - Calls `check` when the app comes back to the front, and returns what
 * stops it listening.
 */
export function todayClock(
  listenForReturn: (check: () => void) => () => void,
): (listener: () => void) => () => void {
  const listeners = new Set<() => void>();
  let stop: (() => void) | null = null;
  const check = () => {
    for (const listener of listeners) {
      listener();
    }
  };
  return (listener) => {
    listeners.add(listener);
    if (stop === null) {
      const timer = setInterval(check, POLL_MS);
      const stopListening = listenForReturn(check);
      stop = () => {
        clearInterval(timer);
        stopListening();
      };
    }
    return () => {
      listeners.delete(listener);
      if (listeners.size === 0) {
        stop?.();
        stop = null;
      }
    };
  };
}

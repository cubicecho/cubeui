/**
 * Compiled from `registry/ui/debounced-value.tsx` by `scripts/rn2web`.
 * Do not edit — edit the source and re-run `npm run compile`.
 *
 * The prose below is the source's own, carried across untouched, which is the property that makes
 * a compiled registry worth having: this is the same component, not a second one to keep in step
 * by hand. Where a comment names a React Native component it is describing the source; the
 * element map in `scripts/rn2web/tables.mjs` says what that became here.
 */

/**
 * `useDebouncedValue`: a value that follows another once it has stopped changing. What a filter
 * that asks a server reads, so the query runs once a word is typed rather than once a key.
 *
 * Five apps wrote this beside a search or a lookup, as a `useDebounced` hook of their own or a
 * `setTimeout` in an effect. A `SearchInput` already waits on its own (`onSettledText` and
 * `debounce`); this is for every other value that settles: a field in a form that is checked
 * against the server, a URL being typed, a slider's position.
 */
import { useEffect, useState } from "react";

/**
 * `value`, once it has held still for `delayMs`: each change restarts the wait, and the first
 * render has the value at once. A component that holds both reads `value` for what it draws and
 * this for what it asks a server.
 *
 * @param value - The value as it is now, such as the text in a field.
 * @param delayMs - How long the value has to hold still, in milliseconds. 250 waits out a word.
 */
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return settled;
}

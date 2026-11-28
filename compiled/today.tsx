/**
 * Copied from `registry/ui/today.web.tsx` by `scripts/rn2web`.
 * Do not edit — edit the source and re-run `npm run compile`.
 *
 * This is level 4 of the plan: the item has a hand-written web half, so nothing was generated. The
 * same passes still ran over it, and for a file already written against the DOM they find nothing
 * to do beyond pointing its sibling imports at the web tree. That is deliberate — running one
 * pipeline over the whole output tree is what guarantees a hand-written half and a compiled one
 * speak the same prop vocabulary, instead of the two drifting where nobody is looking.
 */

/**
 * `useToday`: the calendar day it is, kept current while the page stays open, on the web.
 * `today.tsx` is the device half, and its header has the reasoning.
 *
 * Read again every minute and the moment the page comes back: the window's `focus`, and
 * `visibilitychange` for a tab brought to the front. Nothing touches `window` at import.
 */
import { useSyncExternalStore } from "react";
import { todayClock } from "@/components/ui/today-base";
import { type Day, today } from "@/lib/day";

const subscribe = todayClock((check) => {
  window.addEventListener("focus", check);
  document.addEventListener("visibilitychange", check);
  return () => {
    window.removeEventListener("focus", check);
    document.removeEventListener("visibilitychange", check);
  };
});

/**
 * The day it is, `YYYY-MM-DD`, in the reader's zone or in `timeZone`, moving on at midnight and
 * when the page comes back to the front after the day has changed. A component re-renders only
 * when the day does.
 *
 * @param timeZone - An IANA zone, `Europe/Berlin`: a user's own zone kept on the server. Left out,
 * the reader's own.
 */
export function useToday(timeZone?: string): Day {
  const read = () => today(timeZone);
  return useSyncExternalStore(subscribe, read, read);
}

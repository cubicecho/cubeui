/**
 * What `kbd.tsx` (native) and `kbd.web.tsx` (web) share. Its own module because Metro resolves
 * `./kbd` to `kbd.web.tsx` on web.
 */

/**
 * A key cap: a quiet fill inside a quiet edge, as tall as a 12px line and its border, and never
 * narrower than it is tall so a lone `K` is a square and not a sliver.
 */
export const KBD_CLASS =
  "h-5 min-w-5 flex-row items-center justify-center gap-1 rounded-sm border border-foreground/10 bg-foreground/10 px-1";

/** The label on a cap, in the sans face: a browser draws `<kbd>` in monospace otherwise. */
export const KBD_TEXT_CLASS = "font-sans text-xs text-foreground";

/** The caps of one chord, side by side. */
export const KBD_GROUP_CLASS = "flex-row items-center gap-1";

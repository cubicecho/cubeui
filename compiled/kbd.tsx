/**
 * Copied from `registry/ui/kbd.web.tsx` by `scripts/rn2web`.
 * Do not edit — edit the source and re-run `npm run compile`.
 *
 * This is level 4 of the plan: the item has a hand-written web half, so nothing was generated. The
 * same passes still ran over it, and for a file already written against the DOM they find nothing
 * to do beyond pointing its sibling imports at the web tree. That is deliberate — running one
 * pipeline over the whole output tree is what guarantees a hand-written half and a compiled one
 * speak the same prop vocabulary, instead of the two drifting where nobody is looking.
 */

/**
 * The web key cap: shadcn's `Kbd` and `KbdGroup`, a `<kbd>` each, every `<kbd>` prop passed
 * through. `kbd.tsx` is the native counterpart and has the reasoning; `kbd-base.ts` holds the look
 * they share.
 *
 * Inside a tooltip, whose bubble is the foreground colour, the cap turns over with it: its edge and
 * fill are the page colour at the quiet steps and its label the page colour, as shadcn's does.
 */
import type * as React from "react";
import { KBD_CLASS, KBD_GROUP_CLASS, KBD_TEXT_CLASS } from "@/components/ui/kbd-base";
import { cn } from "@/lib/utils";

type KbdProps = React.ComponentProps<"kbd">;

/** One key, as its cap is labelled. */
function Kbd({ className, ...props }: KbdProps) {
  return (
    <kbd
      data-slot="kbd"
      className={cn(
        "pointer-events-none inline-flex w-fit select-none [&_svg:not([class*='size-'])]:size-3.5",
        KBD_CLASS,
        KBD_TEXT_CLASS,
        "[[data-slot=tooltip-content]_&]:border-background/40 [[data-slot=tooltip-content]_&]:bg-background/10 [[data-slot=tooltip-content]_&]:text-background",
        className,
      )}
      {...props}
    />
  );
}

type KbdGroupProps = React.ComponentProps<"kbd">;

/** The caps of one chord, side by side: `<Kbd>⌘</Kbd><Kbd>K</Kbd>`. */
function KbdGroup({ className, ...props }: KbdGroupProps) {
  return (
    <kbd
      data-slot="kbd-group"
      className={cn("inline-flex", KBD_GROUP_CLASS, className)}
      {...props}
    />
  );
}

export type { KbdGroupProps, KbdProps };
export { Kbd, KbdGroup };

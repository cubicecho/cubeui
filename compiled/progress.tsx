/**
 * Copied from `registry/ui/progress.web.tsx` by `scripts/rn2web`.
 * Do not edit — edit the source and re-run `npm run compile`.
 *
 * This is level 4 of the plan: the item has a hand-written web half, so nothing was generated. The
 * same passes still ran over it, and for a file already written against the DOM they find nothing
 * to do beyond pointing its sibling imports at the web tree. That is deliberate — running one
 * pipeline over the whole output tree is what guarantees a hand-written half and a compiled one
 * speak the same prop vocabulary, instead of the two drifting where nobody is looking.
 */

/**
 * The web progress bar: a `<div role="progressbar">` with every `<div>` prop passed through.
 * `progress.tsx` is the native counterpart and says why this half is hand-written;
 * `progress-base.ts` holds what they share.
 *
 * The indeterminate sweep is the Web Animations API rather than a keyframe class, because a
 * keyframe would have to live in an app's stylesheet and this item would not work without it. It
 * reads `useReducedMotion()`, as the native half does, and under reduced motion the segment holds
 * still in the middle third.
 */
import type * as React from "react";
import { useEffect, useRef } from "react";
import {
  DEFAULT_MAX,
  PROGRESS_TONES,
  type ProgressBaseProps,
  progressIndicatorClass,
  progressState,
  progressTone,
  progressTrackClass,
  SWEEP_DURATION_MS,
  SWEEP_FROM,
  SWEEP_REST,
  SWEEP_TO,
  SWEEP_WIDTH,
} from "@/components/ui/progress-base";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "./reduced-motion";

export type ProgressProps = Omit<React.ComponentPropsWithoutRef<"div">, "className" | "children"> &
  ProgressBaseProps;

const PERCENT = 100;

/** A translate of the segment by this many of its own widths. */
const shift = (widths: number) => `translateX(${widths * PERCENT}%)`;

/** A third of the track, sweeping from before its start to past its end. */
function Sweep({ className }: { className?: string | undefined }) {
  const reducedMotion = useReducedMotion();
  const segment = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = segment.current;
    // `animate` is missing from a test DOM without the Web Animations API; the segment rests.
    if (reducedMotion || !element || typeof element.animate !== "function") {
      return;
    }
    const sweep = element.animate(
      [{ transform: shift(SWEEP_FROM) }, { transform: shift(SWEEP_TO) }],
      {
        duration: SWEEP_DURATION_MS,
        easing: "ease-in-out",
        iterations: Number.POSITIVE_INFINITY,
      },
    );
    return () => sweep.cancel();
  }, [reducedMotion]);

  return (
    <div
      ref={segment}
      data-slot="progress-indicator"
      className={cn(progressIndicatorClass, className)}
      style={{ width: SWEEP_WIDTH, transform: shift(SWEEP_REST) }}
    />
  );
}

/** A horizontal bar showing how much of something is done. */
export function Progress({
  value,
  max = DEFAULT_MAX,
  label,
  valueLabel,
  className,
  indicatorClassName,
  warningAt,
  negativeAt,
  ...props
}: ProgressProps) {
  const { limit, now, percent } = progressState(value, max);
  const tone = progressTone(now, warningAt, negativeAt);
  const fill = cn(PROGRESS_TONES[tone], indicatorClassName);
  // Radix's three states, so a shadcn call site's `data-[state=complete]:` still matches.
  const state = now === undefined ? "indeterminate" : now === limit ? "complete" : "loading";

  return (
    <div
      data-slot="progress"
      data-state={state}
      data-tone={tone}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={limit}
      {...(now === undefined ? {} : { "aria-valuenow": now })}
      {...(valueLabel ? { "aria-valuetext": valueLabel } : {})}
      {...props}
      {...(label ? { "aria-label": label } : {})}
      className={cn(progressTrackClass, className)}
    >
      {now === undefined ? (
        <Sweep className={fill} />
      ) : (
        <div
          data-slot="progress-indicator"
          className={cn(
            progressIndicatorClass,
            "transition-[width] motion-reduce:transition-none",
            fill,
          )}
          style={{ width: `${percent}%` }}
        />
      )}
    </div>
  );
}

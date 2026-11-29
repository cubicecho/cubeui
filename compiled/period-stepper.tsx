/**
 * Compiled from `registry/ui/period-stepper.tsx` by `scripts/rn2web`.
 * Do not edit — edit the source and re-run `npm run compile`.
 *
 * The prose below is the source's own, carried across untouched, which is the property that makes
 * a compiled registry worth having: this is the same component, not a second one to keep in step
 * by hand. Where a comment names a React Native component it is describing the source; the
 * element map in `scripts/rn2web/tables.mjs` says what that became here.
 */

/**
 * The control over a day, week or month view: a ‹ and a › around the period shown, and a Today
 * button to jump back while the period is not the current one. Each step is a press or a router
 * link, and either can be refused — › once the next period would be in the future.
 *
 * It holds no dates and does no date maths. The caller works out the period, its label, the one
 * either side of it and whether it is the current one, and this draws the answer: three apps each
 * did that part differently, and all three drew this part the same way.
 */
import type { ReactElement } from "react";
import { cn, hasSlot, type SlotNode } from "@/lib/utils";
import { Button } from "./button";
import { ChevronLeft, ChevronRight } from "./icons";

type PeriodStepperProps = {
  /**
   * The period shown, in the reader's words: "Week of 23 Nov", "Thursday 26 November". Drawn
   * between the steps and announced politely as it changes, so a step is heard as well as seen.
   * Left out, ‹ and › sit one gap apart, with nothing between them.
   */
  label?: string | undefined;
  /**
   * A control in the label's place, for a period the reader can also pick: a date input or a
   * `DatePicker`. It names itself, so nothing is announced for it. Wins over `label`.
   */
  labelSlot?: SlotNode;
  /** The ‹ button's name, which is all an icon says: "Previous week". */
  previousLabel: string;
  /** The › button's name: "Next week". */
  nextLabel: string;
  /** Steps back a period. Or give `previousLinkSlot`. */
  onPrevious?: (() => void) | undefined;
  /** Steps back as a router link instead: an element with no children, `<Link to="/2026-11-25" />`. */
  previousLinkSlot?: ReactElement | undefined;
  /** Steps forward a period. Or give `nextLinkSlot`. */
  onNext?: (() => void) | undefined;
  /** Steps forward as a router link instead. Dropped while `canGoNext` is off, so it is no link. */
  nextLinkSlot?: ReactElement | undefined;
  /**
   * Whether there is a period before this one to step to. Off, ‹ is disabled.
   *
   * @defaultValue true
   */
  canGoPrevious?: boolean | undefined;
  /**
   * Whether there is a period after this one to step to: off once the next would be in the
   * future. Off, › is disabled.
   *
   * @defaultValue true
   */
  canGoNext?: boolean | undefined;
  /**
   * Why › is disabled, read and shown as its tooltip while `canGoNext` is off: "Tomorrow has not
   * happened yet". With it, the disabled button keeps its focus so it can be asked.
   */
  nextHint?: string | undefined;
  /** Whether the period shown is the current one: today, this week. On, Today is not drawn. */
  isCurrent?: boolean | undefined;
  /** Jumps back to the current period. With it, or `todayLinkSlot`, Today is drawn. */
  onToday?: (() => void) | undefined;
  /** Jumps back as a router link instead. */
  todayLinkSlot?: ReactElement | undefined;
  /**
   * The Today button's label: "This week", "Back to today".
   *
   * @defaultValue "Today"
   */
  todayLabel?: string | undefined;
  /** On the row. */
  className?: string | undefined;
};

/**
 * Previous, the period shown, next, and Today while it is not the current period.
 *
 * @param props - The period's label, the two steps, and the way back to today.
 * @returns The row.
 */
export function PeriodStepper({
  label,
  labelSlot,
  previousLabel,
  nextLabel,
  onPrevious,
  previousLinkSlot,
  onNext,
  nextLinkSlot,
  canGoPrevious = true,
  canGoNext = true,
  nextHint,
  isCurrent = false,
  onToday,
  todayLinkSlot,
  todayLabel = "Today",
  className,
}: PeriodStepperProps) {
  const hasToday = onToday !== undefined || todayLinkSlot !== undefined;
  const showsToday = hasToday && isCurrent === false;
  // A refused step is no link: a disabled anchor is still an anchor, with a route behind it.
  const previousLink = canGoPrevious ? previousLinkSlot : undefined;
  const nextLink = canGoNext ? nextLinkSlot : undefined;
  const hasLabel = hasSlot(label);

  return (
    <div
      data-slot="period-stepper"
      className={cn("cube-rn-view", "min-w-0 flex-row flex-wrap items-center gap-2", className)}
    >
      <Button
        variant="outline"
        size="icon"
        aria-label={previousLabel}
        disabled={canGoPrevious === false}
        onClick={onPrevious}
        linkSlot={previousLink}
        iconSlot={<ChevronLeft />}
      />
      {hasSlot(labelSlot) ? (
        labelSlot
      ) : (
        // A live region is read only once it is in the tree, so the label's box is drawn even
        // with no label, for one that arrives later; while it is empty it is taken out of the
        // row's flow, so it costs the row no gap between ‹ and ›.
        <span
          data-slot="period-stepper-label"
          aria-live="polite"
          className={cn(
            "cube-rn-text",
            hasLabel ? "px-1 font-semibold text-foreground text-sm tabular-nums" : "absolute",
          )}
        >
          {label}
        </span>
      )}
      <Button
        variant="outline"
        size="icon"
        aria-label={nextLabel}
        disabled={canGoNext === false}
        hint={canGoNext ? undefined : nextHint}
        onClick={onNext}
        linkSlot={nextLink}
        iconSlot={<ChevronRight />}
      />
      {showsToday ? (
        <Button variant="outline" onClick={onToday} linkSlot={todayLinkSlot} content={todayLabel} />
      ) : null}
    </div>
  );
}

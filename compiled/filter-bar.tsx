/**
 * Compiled from `registry/layout/filter-bar.tsx` by `scripts/rn2web`.
 * Do not edit — edit the source and re-run `npm run compile`.
 *
 * The prose below is the source's own, carried across untouched, which is the property that makes
 * a compiled registry worth having: this is the same component, not a second one to keep in step
 * by hand. Where a comment names a React Native component it is describing the source; the
 * element map in `scripts/rn2web/tables.mjs` says what that became here.
 */

import { actionGap, cn, hasSlot, type SlotNode } from "@/lib/utils";
import { Button } from "./button";

type FilterBarProps = {
  /**
   * The filter controls — a `SearchInput`, a `Combobox` or two, `ToggleChip`s — laid out in a row
   * that wraps onto a second line when the bar is too narrow for them. Give each control a width:
   * a search box and a select are full width by default, and in a row one would take the line.
   * The row lines its items up along their bottom edge, so a filter drawn with its label over
   * it keeps its control level with the bare ones and with Clear filters.
   */
  contentSlot: SlotNode;
  /**
   * One muted line on what the filters leave: "12 of 40 runs", "No todos match". Announced
   * politely as it changes, so a screen reader hears the count after each keystroke settles.
   * Drawn at the far end, before `actionSlot`.
   */
  status?: string | undefined;
  /**
   * Whether any filter is set, which is when the Clear filters button shows. The caller's to
   * say, never worked out here: an unfiltered bar has no button to press.
   */
  isFiltered?: boolean | undefined;
  /** Puts every filter back. With `isFiltered`, it is what the Clear filters button calls. */
  onClear?: (() => void) | undefined;
  /**
   * The clear button's label.
   *
   * @defaultValue "Clear filters"
   */
  clearLabel?: string | undefined;
  /** The far end: what acts on the list itself rather than filtering it — a view toggle, an Export. */
  actionSlot?: SlotNode;
  /** On the bar, the wrapping row. */
  className?: string | undefined;
};

/**
 * The row of filters over a list, with a count and a Clear filters button while one is set.
 *
 * @param props - The controls, what they leave, and how to clear them.
 * @returns The bar.
 */
export function FilterBar({
  contentSlot,
  status,
  isFiltered = false,
  onClear,
  clearLabel = "Clear filters",
  actionSlot,
  className,
}: FilterBarProps) {
  const hasStatus = hasSlot(status);
  const hasActions = hasSlot(actionSlot);
  const canClear = isFiltered && onClear !== undefined;

  // The row stands on its bottom edge, not its middle: a filter with its label over it is taller
  // than a bare one, and Clear filters centred on the pair sat level with neither (#571). Without
  // labels every control's bottom is its edge anyway, so nothing moves.
  return (
    <div
      data-slot="filter-bar"
      className={cn("cube-rn-view", "min-w-0 flex-row flex-wrap items-end gap-2", className)}
    >
      {contentSlot}
      {canClear ? <Button variant="outline" onClick={onClear} content={clearLabel} /> : null}
      {/* A live region is read only once it is in the tree, so the box is always drawn; while it
          is empty it is taken out of the row's flow, so it costs the row no gap. A control's
          height, its line in the middle, so the count is centred on the controls and not
          dropped to their bottom edge. */}
      <div
        data-slot="filter-bar-status"
        role="status"
        aria-live="polite"
        className={cn(
          "cube-rn-view",
          hasStatus ? "ms-auto min-h-10 min-w-0 justify-center" : "absolute",
        )}
      >
        {hasStatus ? (
          <span className="cube-rn-text text-foreground/60 text-sm">{status}</span>
        ) : null}
      </div>
      {hasActions ? (
        <div
          data-slot="filter-bar-actions"
          className={cn(
            "cube-rn-view",
            "flex-row flex-wrap items-center",
            actionGap(actionSlot),
            hasStatus === false && "ms-auto",
          )}
        >
          {actionSlot}
        </div>
      ) : null}
    </div>
  );
}

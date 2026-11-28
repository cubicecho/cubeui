/**
 * Compiled from `registry/ui/load-more-button.tsx` by `scripts/rn2web`.
 * Do not edit — edit the source and re-run `npm run compile`.
 *
 * The prose below is the source's own, carried across untouched, which is the property that makes
 * a compiled registry worth having: this is the same component, not a second one to keep in step
 * by hand. Where a comment names a React Native component it is describing the source; the
 * element map in `scripts/rn2web/tables.mjs` says what that became here.
 */

import { cn } from "@/lib/utils";
import { Button } from "./button";

type LoadMoreButtonProps = {
  /** Whether there is another page: `hasNextPage`. Off, nothing is drawn. */
  hasMore: boolean;
  /**
   * Asks for the next page: `fetchNextPage`, passed as it is. It is called with nothing, so a
   * function whose first parameter is options is not handed the press event as them.
   */
  onLoadMore: () => unknown;
  /** The next page is on its way: `isFetchingNextPage`. The button is disabled and spins. */
  loading?: boolean | undefined;
  /**
   * What the button says.
   *
   * @defaultValue "Load more"
   */
  label?: string | undefined;
  /**
   * What it says while `loading`.
   *
   * @defaultValue "Loading…"
   */
  loadingLabel?: string | undefined;
  /** On the row the button is centred in. */
  className?: string | undefined;
};

/**
 * Load more, under a paged list, while there is more.
 *
 * @param props - Whether there is more, how to ask for it, and whether it is on its way.
 * @returns The centred button, or nothing once every page is in.
 */
export function LoadMoreButton({
  hasMore,
  onLoadMore,
  loading = false,
  label = "Load more",
  loadingLabel = "Loading…",
  className,
}: LoadMoreButtonProps) {
  if (hasMore === false) {
    return null;
  }
  return (
    <div
      data-slot="load-more-button"
      className={cn("cube-rn-view", "flex-row justify-center", className)}
    >
      <Button
        variant="outline"
        loading={loading}
        loadingLabel={loadingLabel}
        onClick={() => {
          onLoadMore();
        }}
        content={label}
      />
    </div>
  );
}

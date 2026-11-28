import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { LoadMoreButton as Compiled } from "../compiled/load-more-button";
import { LoadMoreButton as Native } from "../registry/ui/load-more-button";
import { SideBySide } from "./side-by-side";

/**
 * Load more on both halves, under a list fed the way TanStack Query's infinite query feeds it: a
 * press asks for the next page, the button spins and refuses a second press while it loads, and
 * once the last page is in it is gone. The press handler is called with nothing, so
 * `fetchNextPage` is never handed the event as its options.
 */
const meta = { title: "RN Parity/LoadMoreButton" } satisfies Meta;
export default meta;
type Story = StoryObj;

const PAGE = 3;
const TOTAL = 7;

function Paged({ Button }: { Button: typeof Native }) {
  const [shown, setShown] = useState(PAGE);
  const [loading, setLoading] = useState(false);
  const [calls, setCalls] = useState<number[]>([]);
  return (
    <div className="flex flex-col gap-3">
      <ul className="text-foreground text-sm">
        {Array.from({ length: shown }, (_, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: the rows are numbered, and never move
          <li key={index}>Row {index + 1}</li>
        ))}
      </ul>
      <Button
        hasMore={shown < TOTAL}
        loading={loading}
        onLoadMore={(...args: unknown[]) => {
          setCalls([...calls, args.length]);
          setLoading(true);
          setTimeout(() => {
            setShown(Math.min(shown + PAGE, TOTAL));
            setLoading(false);
          }, 300);
        }}
      />
      <p className="text-foreground/60 text-xs">Arguments: {calls.join(", ") || "none yet"}</p>
    </div>
  );
}

export const Default: Story = {
  render: () => (
    <SideBySide native={<Paged Button={Native} />} compiled={<Paged Button={Compiled} />} />
  ),
  play: async ({ canvasElement }) => {
    for (const half of Array.from(canvasElement.querySelectorAll("section"))) {
      const scope = within(half as HTMLElement);
      const list = scope.getByRole("list").getBoundingClientRect();

      // Centred under the list.
      const button = scope.getByRole("button", { name: "Load more" });
      const box = button.getBoundingClientRect();
      const centre = box.left + box.width / 2;
      await expect(Math.abs(centre - (list.left + list.width / 2))).toBeLessThan(2);

      // A press loads: disabled, busy, and saying so.
      await userEvent.click(button);
      const busy = await scope.findByRole("button", { name: "Loading…" });
      await expect(busy).toBeDisabled();
      await expect(busy).toHaveAttribute("aria-busy", "true");
      await waitFor(() => expect(scope.getAllByRole("listitem")).toHaveLength(PAGE * 2));
      // Called with no arguments.
      await expect(scope.getByText("Arguments: 0")).toBeVisible();

      // The last page in, the button is gone.
      await userEvent.click(await scope.findByRole("button", { name: "Load more" }));
      await waitFor(() => expect(scope.getAllByRole("listitem")).toHaveLength(TOTAL));
      await waitFor(() => expect(scope.queryByRole("button")).toBeNull());
    }
  },
};

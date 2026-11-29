import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactElement, useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { Button as CompiledButton } from "../compiled/button";
import { FilterBar as Compiled } from "../compiled/filter-bar";
import { SearchInput as CompiledSearch } from "../compiled/search-input";
import { ToggleChip as CompiledChip } from "../compiled/toggle-chip";
import { FilterBar as Native } from "../registry/layout/filter-bar";
import { Button as NativeButton } from "../registry/ui/button";
import { SearchInput as NativeSearch } from "../registry/ui/search-input";
import { ToggleChip as NativeChip } from "../registry/ui/toggle-chip";
import { SideBySide } from "./side-by-side";

/**
 * The filter bar on both halves, over a list of runs the way task_server's and telos's are: a
 * search box and a chip in a row that wraps, Clear filters only while one is set, "N of M runs"
 * at the far end and announced, and an action after it. The play test holds what the
 * hand-written copies disagreed on — the button is there only while something is filtered, it
 * puts every filter back, and the count is in a live region from the start.
 */
const meta = { title: "RN Parity/FilterBar" } satisfies Meta;
export default meta;
type Story = StoryObj;

const RUNS = ["nightly build", "deploy docs", "nightly backup", "lint", "deploy site"];

type Parts = {
  Bar: typeof Native;
  search: (props: { label: string; value: string; set: (text: string) => void }) => ReactElement;
  chip: (props: { selected: boolean; toggle: () => void }) => ReactElement;
  action: ReactElement;
};

function Runs({ Bar, search, chip, action, half }: Parts & { half: string }) {
  const [query, setQuery] = useState("");
  const [failedOnly, setFailedOnly] = useState(false);
  const shown = RUNS.filter(
    (run) => run.includes(query) && (failedOnly === false || run !== "lint"),
  );
  const isFiltered = query !== "" || failedOnly;
  return (
    <div className="flex flex-col gap-3">
      <Bar
        contentSlot={
          <>
            {search({ label: `Search ${half} runs`, value: query, set: setQuery })}
            {chip({ selected: failedOnly, toggle: () => setFailedOnly(failedOnly === false) })}
          </>
        }
        status={isFiltered ? `${shown.length} of ${RUNS.length} runs` : undefined}
        isFiltered={isFiltered}
        onClear={() => {
          setQuery("");
          setFailedOnly(false);
        }}
        actionSlot={action}
      />
      <ul className="text-foreground text-sm">
        {shown.map((run) => (
          <li key={run}>{run}</li>
        ))}
      </ul>
    </div>
  );
}

const nativeParts: Parts = {
  Bar: Native,
  search: ({ label, value, set }) => (
    <NativeSearch label={label} value={value} onChangeText={set} wrapperClassName="w-48" />
  ),
  chip: ({ selected, toggle }) => (
    <NativeChip selected={selected} onPress={toggle}>
      Failed
    </NativeChip>
  ),
  action: <NativeButton variant="outline" content="Export" />,
};

const compiledParts: Parts = {
  Bar: Compiled,
  search: ({ label, value, set }) => (
    <CompiledSearch label={label} value={value} onChangeText={set} wrapperClassName="w-48" />
  ),
  chip: ({ selected, toggle }) => (
    <CompiledChip selected={selected} onClick={toggle}>
      Failed
    </CompiledChip>
  ),
  action: <CompiledButton variant="outline" content="Export" />,
};

export const Default: Story = {
  render: () => (
    <SideBySide
      native={<Runs {...nativeParts} half="native" />}
      compiled={<Runs {...compiledParts} half="compiled" />}
    />
  ),
  play: async ({ canvasElement }) => {
    const halves = Array.from(canvasElement.querySelectorAll("section"));
    await expect(halves).toHaveLength(2);
    const names = ["native", "compiled"];

    for (const [index, half] of halves.entries()) {
      const scope = within(half as HTMLElement);
      const name = names[index];

      // Nothing filtered: no Clear filters, and the live region is there, empty, before any count.
      await expect(scope.queryByRole("button", { name: "Clear filters" })).toBeNull();
      const status = scope.getByRole("status");
      await expect(status.textContent).toBe("");

      // A filter set: the button appears and the count is said in the region.
      await userEvent.type(
        scope.getByRole("searchbox", { name: `Search ${name} runs` }),
        "nightly",
      );
      await waitFor(() => expect(status.textContent).toBe("2 of 5 runs"));
      await expect(scope.getByRole("button", { name: "Clear filters" })).toBeVisible();
      // With no labels the controls are one height, so standing the row on its bottom edge still
      // centres the button and the count on the search box.
      const middle = centre(scope.getByRole("searchbox"));
      await expect(
        Math.abs(centre(scope.getByRole("button", { name: "Clear filters" })) - middle),
      ).toBeLessThanOrEqual(EDGE_SLACK);
      await expect(Math.abs(centre(status) - middle)).toBeLessThanOrEqual(EDGE_SLACK);

      // Clear puts every filter back, and takes itself and the count away.
      await userEvent.click(scope.getByRole("button", { name: "Failed" }));
      await waitFor(() => expect(status.textContent).toBe("2 of 5 runs"));
      await userEvent.click(scope.getByRole("button", { name: "Clear filters" }));
      await waitFor(() =>
        expect(scope.queryByRole("button", { name: "Clear filters" })).toBeNull(),
      );
      await expect(scope.getByRole("searchbox")).toHaveValue("");
      await expect(scope.getByRole("button", { name: "Failed" })).toHaveAttribute(
        "aria-pressed",
        "false",
      );
      await expect(status.textContent).toBe("");
      await expect(scope.getAllByRole("listitem")).toHaveLength(RUNS.length);
    }
  },
};

/** On a phone's width the row wraps rather than squeezing, and the count keeps the far end. */
export const Narrow: Story = {
  render: () => (
    <SideBySide
      native={
        <div className="w-72">
          <Native
            contentSlot={
              <>
                <NativeSearch label="Narrow native search" wrapperClassName="w-48" />
                <NativeChip selected onPress={() => undefined}>
                  Failed
                </NativeChip>
              </>
            }
            status="1 of 5 runs"
            isFiltered
            onClear={() => undefined}
          />
        </div>
      }
      compiled={
        <div className="w-72">
          <Compiled
            contentSlot={
              <>
                <CompiledSearch label="Narrow compiled search" wrapperClassName="w-48" />
                <CompiledChip selected onClick={() => undefined}>
                  Failed
                </CompiledChip>
              </>
            }
            status="1 of 5 runs"
            isFiltered
            onClear={() => undefined}
          />
        </div>
      }
    />
  ),
  play: async ({ canvasElement }) => {
    for (const half of Array.from(canvasElement.querySelectorAll("section"))) {
      const scope = within(half as HTMLElement);
      const bar = half.querySelector('[data-testid="filter-bar"], [data-slot="filter-bar"]');
      if (!bar) {
        throw new Error("the filter bar should be drawn");
      }
      const barBox = bar.getBoundingClientRect();
      // Nothing runs past the bar's edge: what does not fit goes to the next line.
      for (const child of Array.from(bar.children)) {
        await expect(child.getBoundingClientRect().right).toBeLessThanOrEqual(barBox.right + 1);
      }
      const searchBox = scope.getByRole("searchbox").getBoundingClientRect();
      const clear = scope.getByRole("button", { name: "Clear filters" }).getBoundingClientRect();
      await expect(clear.top).toBeGreaterThanOrEqual(searchBox.bottom - 1);
      // The count sits at the end of its line.
      const status = scope.getByRole("status").getBoundingClientRect();
      await expect(Math.abs(status.right - barBox.right)).toBeLessThan(1);
    }
  },
};

/** How far apart two edges measured on different elements may be: a search box's 1px border. */
const EDGE_SLACK = 1;

/** The vertical middle of an element's box. */
function centre(element: Element) {
  const box = element.getBoundingClientRect();
  return (box.top + box.bottom) / 2;
}

/** A filter drawn with its label over it, as s3-artifacts-mcp's are. */
function Labelled({ label, control }: { label: string; control: ReactElement }) {
  return (
    <div className="flex w-48 flex-col gap-1">
      <span className="text-foreground text-sm">{label}</span>
      {control}
    </div>
  );
}

/**
 * Filters with their labels over them (#571): the row stands on its bottom edge, so Clear filters
 * and the actions are level with the controls rather than with the middle of label and control,
 * and the count is centred on the controls. s3-artifacts-mcp passed `className="items-end"` for it.
 */
export const LabelledFilters: Story = {
  render: () => (
    <SideBySide
      native={
        <Native
          contentSlot={
            <Labelled
              label="Prefix"
              control={<NativeSearch label="Native prefix" wrapperClassName="w-48" />}
            />
          }
          status="3 of 12 objects"
          isFiltered
          onClear={() => undefined}
          actionSlot={<NativeButton variant="outline" content="Export" />}
        />
      }
      compiled={
        <Compiled
          contentSlot={
            <Labelled
              label="Prefix"
              control={<CompiledSearch label="Compiled prefix" wrapperClassName="w-48" />}
            />
          }
          status="3 of 12 objects"
          isFiltered
          onClear={() => undefined}
          actionSlot={<CompiledButton variant="outline" content="Export" />}
        />
      }
    />
  ),
  play: async ({ canvasElement }) => {
    for (const half of Array.from(canvasElement.querySelectorAll("section"))) {
      const scope = within(half as HTMLElement);
      const search = scope.getByRole("searchbox");
      const searchBox = search.getBoundingClientRect();
      const clear = scope.getByRole("button", { name: "Clear filters" }).getBoundingClientRect();
      const action = scope.getByRole("button", { name: "Export" }).getBoundingClientRect();
      await expect(scope.getByText("Prefix").getBoundingClientRect().bottom).toBeLessThanOrEqual(
        searchBox.top,
      );
      // Level with the control under the label, not with the middle of the pair.
      await expect(Math.abs(clear.bottom - searchBox.bottom)).toBeLessThanOrEqual(EDGE_SLACK);
      await expect(Math.abs(action.bottom - searchBox.bottom)).toBeLessThanOrEqual(EDGE_SLACK);
      await expect(
        Math.abs(centre(scope.getByRole("status")) - centre(search)),
      ).toBeLessThanOrEqual(EDGE_SLACK);
    }
  },
};

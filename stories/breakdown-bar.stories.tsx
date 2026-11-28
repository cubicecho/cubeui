import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { BreakdownBar as Compiled } from "../compiled/breakdown-bar";
import { BreakdownBar as Native } from "../registry/ui/breakdown-bar";
import { SideBySide } from "./side-by-side";

/**
 * A whole split into its parts, on both halves (#554): the bar drawn in each part's share, and the
 * legend naming each one with its amount and its share, which is what a screen reader is given.
 */
const meta = { title: "RN Parity/BreakdownBar" } satisfies Meta;
export default meta;
type Story = StoryObj;

/** What a request to a model was made of, as a chat app's token readout splits it. */
const PARTS = [
  { label: "System prompt", value: 3000, color: "#0284c7", valueLabel: "3.0k" },
  { label: "Conversation", value: 6000, color: "#d97706", valueLabel: "6.0k" },
  { label: "This turn", value: 1000, color: "#16a34a", valueLabel: "1.0k" },
  { label: "Cleared", value: 0, color: "#7c3aed" },
];

function Breakdowns({ Bar }: { Bar: typeof Native }) {
  return (
    <div className="flex w-72 flex-col gap-6">
      <Bar parts={PARTS} />
      <Bar parts={[{ label: "Nothing yet", value: 0, color: "#0284c7" }]} />
    </div>
  );
}

const slot = (inside: Element, name: string): HTMLElement[] =>
  Array.from(inside.querySelectorAll<HTMLElement>(`[data-slot=${name}], [data-testid=${name}]`));

export const Default: Story = {
  render: () => (
    <SideBySide
      native={<Breakdowns Bar={Native} />}
      compiled={<Breakdowns Bar={Compiled as typeof Native} />}
    />
  ),
  play: async ({ canvasElement }) => {
    const sections = Array.from(canvasElement.querySelectorAll("section"));
    await expect(sections).toHaveLength(2);
    for (const [index, half] of sections.entries()) {
      const [bar, empty] = slot(half, "breakdown-bar");
      if (!bar || !empty) {
        throw new Error("each half should draw two breakdowns");
      }
      // The legend is what is read: a row per part, a part of 0 included, with its share.
      const rows = within(bar)
        .getAllByRole("listitem")
        .map((row) => row.textContent);
      await expect({ index, rows }).toEqual({
        index,
        rows: ["System prompt3.0k30%", "Conversation6.0k60%", "This turn1.0k10%", "Cleared0%"],
      });

      // The bar is decoration beside the legend, and draws only the parts with a share, in it.
      const [track] = slot(bar, "breakdown-bar-track");
      await expect(track).toHaveAttribute("aria-hidden", "true");
      const parts = slot(bar, "breakdown-bar-part").map((p) => p.getBoundingClientRect().width);
      await expect(parts).toHaveLength(3);
      const [system = 0, conversation = 0, turn = 0] = parts;
      await expect(conversation / system).toBeCloseTo(2, 1);
      await expect(system / turn).toBeCloseTo(3, 1);

      // Nothing measured is the empty track, not a bar of nothing.
      await expect(slot(empty, "breakdown-bar-part")).toHaveLength(0);
      const [emptyTrack] = slot(empty, "breakdown-bar-track");
      await expect(emptyTrack?.getBoundingClientRect().height).toBe(8);
    }
  },
};

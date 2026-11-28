import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { CircleCheck as CompiledCheck, CircleAlert as CompiledCross } from "../compiled/icons";
import { StatusBadge as Compiled } from "../compiled/status-badge";
import { CircleCheck as NativeCheck, CircleAlert as NativeCross } from "../registry/ui/icons";
import { StatusBadge as Native, type StatusLook } from "../registry/ui/status-badge";
import { SideBySide } from "./side-by-side";

/**
 * The status badge on both halves, as glances-cubeui's host list and engrafo's documents draw
 * theirs: a status looked up in the app's map, worn as a label and a colour, with an icon where
 * the app gives one so the colour is not all that tells two statuses apart, and a status the map
 * does not know drawn as it came, outlined.
 */
const meta = { title: "RN Parity/StatusBadge" } satisfies Meta;
export default meta;
type Story = StoryObj;

type HostStatus = "ONLINE" | "UNREACHABLE" | "PENDING";

function hostStatuses(
  check: StatusLook["iconSlot"],
  cross: StatusLook["iconSlot"],
): Record<HostStatus, StatusLook> {
  return {
    ONLINE: { label: "Online", variant: "positive-soft", iconSlot: check },
    UNREACHABLE: { label: "Unreachable", variant: "destructive-soft", iconSlot: cross },
    PENDING: { label: "Waiting", variant: "secondary" },
  };
}

const NATIVE = hostStatuses(<NativeCheck />, <NativeCross />);
const COMPILED = hostStatuses(<CompiledCheck />, <CompiledCross />);

/** Where the words themselves start, past any icon drawn in the same element. */
function textLeft(element: Element): number {
  const words = Array.from(element.childNodes).find((node) => node.nodeType === Node.TEXT_NODE);
  if (!words) {
    return element.getBoundingClientRect().left;
  }
  const range = document.createRange();
  range.selectNodeContents(words);
  return range.getBoundingClientRect().left;
}

export const Default: Story = {
  render: () => (
    <SideBySide
      native={
        <div className="flex flex-wrap gap-2">
          <Native status="ONLINE" statuses={NATIVE} />
          <Native status="UNREACHABLE" statuses={NATIVE} />
          <Native status="PENDING" statuses={NATIVE} />
          <Native status="DRAINING" statuses={NATIVE} />
          <Native status="constructor" statuses={NATIVE} />
        </div>
      }
      compiled={
        <div className="flex flex-wrap gap-2">
          <Compiled status="ONLINE" statuses={COMPILED} />
          <Compiled status="UNREACHABLE" statuses={COMPILED} />
          <Compiled status="PENDING" statuses={COMPILED} />
          <Compiled status="DRAINING" statuses={COMPILED} />
          <Compiled status="constructor" statuses={COMPILED} />
        </div>
      }
    />
  ),
  play: async ({ canvasElement }) => {
    const fontSizes: string[] = [];
    for (const half of Array.from(canvasElement.querySelectorAll("section"))) {
      const scope = within(half as HTMLElement);

      // The map's words, not the server's.
      await expect(scope.getByText("Online")).toBeVisible();
      await expect(scope.getByText("Unreachable")).toBeVisible();
      await expect(scope.getByText("Waiting")).toBeVisible();
      await expect(scope.queryByText("ONLINE")).toBeNull();

      // A status the map does not know is its own text, and a word on the prototype is no entry.
      await expect(scope.getByText("DRAINING")).toBeVisible();
      await expect(scope.getByText("constructor")).toBeVisible();

      // The icon comes before the label, at the badge's 12px. The web badge holds its text
      // itself and the device's holds it in a `Text`, so the badge is whichever holds the icon.
      const online = scope.getByText("Online");
      const badge = online.querySelector("svg") ? online : online.parentElement;
      const icon = badge?.querySelector("svg");
      if (!icon) {
        throw new Error("the Online badge should draw its icon");
      }
      await expect(icon.getBoundingClientRect().right).toBeLessThanOrEqual(textLeft(online));
      await expect(icon.getBoundingClientRect().width).toBe(12);
      // Only the two looks with an icon draw one: Waiting and the unknown statuses draw none.
      await expect(half.querySelectorAll("svg")).toHaveLength(2);
      fontSizes.push(getComputedStyle(online).fontSize);
    }
    await expect(fontSizes[0]).toBe(fontSizes[1]);
  },
};

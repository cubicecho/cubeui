import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { chordKeys } from "../compiled/hotkey";
import { Kbd as CompiledKbd, KbdGroup as CompiledKbdGroup } from "../compiled/kbd";
import { Tooltip, TooltipContent, TooltipTrigger } from "../compiled/tooltip";
import { Kbd as NativeKbd, KbdGroup as NativeKbdGroup } from "../registry/ui/kbd.tsx";
import { SideBySide } from "./side-by-side";
import { tokenColor } from "./token-color";

/**
 * The key cap on both halves: one cap per key of a chord, side by side, each at least as wide as
 * it is tall. On the web it is a `<kbd>`, shadcn's, and inside a tooltip it turns over with the
 * bubble so it still reads.
 */
const meta = { title: "RN Parity/Kbd" } satisfies Meta;
export default meta;
type Story = StoryObj;

/** The keys under test, as a Linux browser labels them. */
const SEARCH_KEYS = chordKeys("mod+k", false);

export const Default: Story = {
  render: () => (
    <SideBySide
      native={
        <div data-testid="native" className="flex flex-col items-start gap-3">
          <NativeKbdGroup>
            {SEARCH_KEYS.map((key) => (
              <NativeKbd key={key}>{key}</NativeKbd>
            ))}
          </NativeKbdGroup>
          <NativeKbd>?</NativeKbd>
        </div>
      }
      compiled={
        <div data-testid="compiled" className="flex flex-col items-start gap-3">
          <CompiledKbdGroup>
            {SEARCH_KEYS.map((key) => (
              <CompiledKbd key={key}>{key}</CompiledKbd>
            ))}
          </CompiledKbdGroup>
          <CompiledKbd>?</CompiledKbd>
        </div>
      }
    />
  ),
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);

    await step("each half draws one cap per key, in the order they are pressed", async () => {
      for (const half of ["native", "compiled"]) {
        const root = canvas.getByTestId(half);
        await expect(root).toHaveTextContent("CtrlK?");
        const question = within(root).getByText("?");
        await expect(question).toBeVisible();
      }
    });

    await step("the web caps are <kbd>, a group of them inside one", async () => {
      const caps = canvas.getByTestId("compiled").querySelectorAll('kbd[data-slot="kbd"]');
      await expect(caps).toHaveLength(SEARCH_KEYS.length + 1);
      const group = canvas.getByTestId("compiled").querySelector('kbd[data-slot="kbd-group"]');
      await expect(group?.querySelectorAll("kbd")).toHaveLength(SEARCH_KEYS.length);
    });

    await step(
      "a cap is never narrower than it is tall, and both halves are one height",
      async () => {
        const capOf = (half: string, key: string) => {
          const cap = within(canvas.getByTestId(half)).getByText(key);
          // On device the words are a `Text` inside the cap's `View`.
          return half === "native" ? (cap.parentElement ?? cap) : cap;
        };
        for (const half of ["native", "compiled"]) {
          const box = capOf(half, "K").getBoundingClientRect();
          await expect(box.width).toBeGreaterThanOrEqual(box.height);
        }
        await expect(capOf("native", "K").getBoundingClientRect().height).toBe(
          capOf("compiled", "K").getBoundingClientRect().height,
        );
      },
    );
  },
};

/** Inside a tooltip's bubble, which is the foreground colour, the cap takes the page's ink. */
export const InATooltip: Story = {
  render: () => (
    <Tooltip open>
      <TooltipTrigger asChild>
        <button type="button">Search</button>
      </TooltipTrigger>
      <TooltipContent>
        <span>
          Search <CompiledKbd>{chordKeys("mod+k", false).join(" ")}</CompiledKbd>
        </span>
      </TooltipContent>
    </Tooltip>
  ),
  play: async () => {
    const cap = await within(document.body).findByText("Ctrl K");
    await expect(cap.closest('[data-slot="tooltip-content"]')).not.toBeNull();
    await expect(getComputedStyle(cap).color).toBe(tokenColor("background"));
    await expect(getComputedStyle(cap).backgroundColor).toBe(
      tokenColor("background", { opacity: 10 }),
    );
  },
};

import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import {
  ColorPicker as CompiledColorPicker,
  ColorSwatches as CompiledColorSwatches,
} from "../compiled/color-picker";
import {
  ColorPicker as NativeColorPicker,
  ColorSwatches as NativeColorSwatches,
} from "../registry/ui/color-picker";
import { SideBySide } from "./side-by-side";

/**
 * The swatch row's keyboard, on both halves (#472): one tab stop, as `RadioGroup` has, where every
 * swatch was a stop of its own and sixteen presses of Tab stood between a field's label and its hex
 * box. The arrows move and choose. It is the web's: a phone has no arrow keys, and a screen reader
 * there walks every swatch as before. Both halves here are the web: react-native-web on the left,
 * the compiled DOM on the right.
 */
const meta = { title: "RN Parity/ColorPicker" } satisfies Meta;
export default meta;
type Story = StoryObj;

const SWATCHES = ["#6366f1", "#ec4899", "#f59e0b", "#10b981"] as const;

function Harness({ half }: { half: "native" | "compiled" }) {
  const [value, setValue] = useState("");
  const Picker = half === "native" ? NativeColorPicker : CompiledColorPicker;
  return (
    <div data-testid={half} className="flex flex-col gap-2">
      <Picker
        aria-label={`${half} tag colour`}
        hexLabel={`${half} hex`}
        swatches={SWATCHES}
        value={value}
        onValueChange={setValue}
      />
      <output data-testid={`${half}-value`}>{value || "No colour"}</output>
    </div>
  );
}

export const OneTabStop: Story = {
  render: () => (
    <SideBySide native={<Harness half="native" />} compiled={<Harness half="compiled" />} />
  ),
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    for (const half of ["native", "compiled"] as const) {
      await step(half, async () => {
        const row = within(canvas.getByRole("radiogroup", { name: `${half} tag colour` }));
        const swatch = (color: string) => row.getByRole("radio", { name: color });
        const value = canvas.getByTestId(`${half}-value`);
        const hex = () => within(canvas.getByTestId(half)).getByRole("textbox");

        // No colour yet: the first swatch is the one stop.
        await waitFor(() => expect(swatch("#6366f1").tabIndex).toBe(0));
        for (const color of SWATCHES.slice(1)) {
          await expect(swatch(color).tabIndex).toBe(-1);
        }

        swatch("#6366f1").focus();
        await userEvent.keyboard("{ArrowRight}");
        await waitFor(() => expect(value).toHaveTextContent("#ec4899"));
        await expect(swatch("#ec4899")).toHaveFocus();
        await expect(swatch("#ec4899")).toHaveAttribute("aria-checked", "true");
        await expect(swatch("#ec4899").tabIndex).toBe(0);
        await expect(swatch("#6366f1").tabIndex).toBe(-1);

        // Round from the first to the last, and Home back to the first.
        await userEvent.keyboard("{ArrowLeft}{ArrowLeft}");
        await waitFor(() => expect(value).toHaveTextContent("#10b981"));
        await userEvent.keyboard("{Home}");
        await waitFor(() => expect(value).toHaveTextContent("#6366f1"));

        // Tab leaves the row for the hex box in one press.
        await userEvent.tab();
        await expect(hex()).toHaveFocus();

        // A colour typed in the swatch's own spelling makes that swatch the stop.
        await userEvent.clear(hex());
        await userEvent.type(hex(), "#F59E0B");
        await waitFor(() => expect(swatch("#f59e0b").tabIndex).toBe(0));
      });
    }
  },
};

/**
 * The chosen swatch's tick is `Checkbox`'s `Check` glyph in the swatch's readable ink, not a "✓"
 * character in the font (#485), and the hex box is named by `hexLabel` on both halves: it is the
 * box's `aria-label` now, where it was a hidden `<label>` the web alone drew.
 */
export const TheTickIsTheCheckIcon: Story = {
  render: () => (
    <SideBySide native={<Harness half="native" />} compiled={<Harness half="compiled" />} />
  ),
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    for (const half of ["native", "compiled"] as const) {
      await step(half, async () => {
        const row = within(canvas.getByRole("radiogroup", { name: `${half} tag colour` }));
        const swatch = row.getByRole("radio", { name: "#f59e0b" });
        await expect(swatch.querySelector("svg")).toBeNull();
        await userEvent.click(swatch);
        await waitFor(() => expect(swatch).toHaveAttribute("aria-checked", "true"));
        await expect(swatch.querySelector("svg")).not.toBeNull();
        await expect(swatch).not.toHaveTextContent("✓");
        await expect(
          within(canvas.getByTestId(half)).getByRole("textbox", { name: `${half} hex` }),
        ).toBeInTheDocument();
      });
    }
  },
};

function SwatchesHarness({ half, initial }: { half: "native" | "compiled"; initial: string }) {
  const [value, setValue] = useState(initial);
  const Swatches = half === "native" ? NativeColorSwatches : CompiledColorSwatches;
  return (
    <div data-testid={half} className="flex flex-col gap-2">
      <Swatches
        aria-label={`${half} category colour`}
        colors={SWATCHES}
        value={value}
        onValueChange={setValue}
      />
      <output data-testid={`${half}-value`}>{value || "No colour"}</output>
    </div>
  );
}

/**
 * `ColorSwatches` (#571): the swatch row with no hex field, for a colour that has to come from the
 * app's palette — eunomia's category colours, drawn from the chart palette. The row keeps the
 * picker's keyboard, and a colour set some other way is offered after the palette rather than
 * dropped, since there is no hex box left to show it.
 */
export const PaletteOnly: Story = {
  render: () => (
    <SideBySide
      native={<SwatchesHarness half="native" initial="#123456" />}
      compiled={<SwatchesHarness half="compiled" initial="#123456" />}
    />
  ),
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    for (const half of ["native", "compiled"] as const) {
      await step(half, async () => {
        const scope = within(canvas.getByTestId(half));
        const row = within(scope.getByRole("radiogroup", { name: `${half} category colour` }));
        const value = canvas.getByTestId(`${half}-value`);

        // No hex field: the row is the whole control.
        await expect(scope.queryByRole("textbox")).toBeNull();

        // The colour from elsewhere is offered after the palette, and is the one chosen.
        const radios = row.getAllByRole("radio");
        await expect(radios).toHaveLength(SWATCHES.length + 1);
        await expect(radios.at(-1)).toHaveAccessibleName("#123456");
        await expect(radios.at(-1)).toHaveAttribute("aria-checked", "true");
        await waitFor(() => expect(radios.at(-1)?.tabIndex).toBe(0));

        // Once a palette colour is chosen, the one from elsewhere is no longer offered: it was
        // there to show the value, and the value is on the palette now.
        await userEvent.click(row.getByRole("radio", { name: "#ec4899" }));
        await waitFor(() => expect(value).toHaveTextContent("#ec4899"));
        await expect(row.getAllByRole("radio")).toHaveLength(SWATCHES.length);

        // The keyboard is the picker's: one stop, arrows move and choose.
        row.getByRole("radio", { name: "#ec4899" }).focus();
        await userEvent.keyboard("{ArrowRight}");
        await waitFor(() => expect(value).toHaveTextContent("#f59e0b"));
        await expect(row.getByRole("radio", { name: "#f59e0b" })).toHaveFocus();
        await expect(row.getByRole("radio", { name: "#ec4899" }).tabIndex).toBe(-1);
      });
    }
  },
};

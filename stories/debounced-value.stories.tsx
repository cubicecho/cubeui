import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { useDebouncedValue as compiledUseDebouncedValue } from "../compiled/debounced-value";
import { useDebouncedValue as nativeUseDebouncedValue } from "../registry/ui/debounced-value.tsx";
import { SideBySide } from "./side-by-side";

/**
 * `useDebouncedValue` on both halves: the box draws every key, and the settled value follows only
 * once typing has paused, so a lookup behind it asks once per word.
 */
const meta = { title: "RN Parity/useDebouncedValue" } satisfies Meta;
export default meta;
type Story = StoryObj;

/** Longer than a test's keystrokes are apart, so a word typed in one go is one wait. */
const SETTLE_MS = 150;

function Harness({
  half,
  useDebouncedValue,
}: {
  half: string;
  useDebouncedValue: typeof compiledUseDebouncedValue;
}) {
  const [text, setText] = useState("");
  const settled = useDebouncedValue(text, SETTLE_MS);
  return (
    <div className="flex flex-col gap-2 text-sm">
      <input
        aria-label={`${half} lookup`}
        className="border border-foreground/50"
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <output aria-label={`${half} settled`}>{settled}</output>
    </div>
  );
}

export const Default: Story = {
  render: () => (
    <SideBySide
      native={<Harness half="Native" useDebouncedValue={nativeUseDebouncedValue} />}
      compiled={<Harness half="Compiled" useDebouncedValue={compiledUseDebouncedValue} />}
    />
  ),
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    for (const half of ["Native", "Compiled"]) {
      await step(`${half}: the value follows once typing pauses`, async () => {
        const box = canvas.getByRole("textbox", { name: `${half} lookup` });
        const settled = canvas.getByRole("status", { name: `${half} settled` });
        await userEvent.type(box, "plan");
        await expect(box).toHaveValue("plan");
        await expect(settled).toHaveTextContent("");
        await waitFor(() => expect(settled).toHaveTextContent("plan"));

        await userEvent.type(box, "s");
        await expect(settled).toHaveTextContent(/^plan$/);
        await waitFor(() => expect(settled).toHaveTextContent("plans"));
      });
    }
  },
};

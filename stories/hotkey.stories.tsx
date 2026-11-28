import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { chordLabel, useHotkey as compiledUseHotkey } from "../compiled/hotkey";
import { useHotkey as nativeUseHotkey } from "../registry/ui/hotkey.tsx";

/**
 * `useHotkey` on both halves, one story each: the device source, which listens because Storybook
 * is a browser as an Expo web build is, and the compiled one. One at a time, because a press the
 * first half takes (`preventDefault`) is one the second rightly leaves alone. A chord fires on the page, not in a field unless it
 * says so, and not inside an open dialog unless it says so; `mod` is either ⌘ or Ctrl on the page and
 * the platform's in a field; a key held down fires once.
 */
const meta = { title: "RN Parity/useHotkey" } satisfies Meta;
export default meta;
type Story = StoryObj;

/** A count of each shortcut, a field to type in, a checkbox, and a dialog to press keys inside. */
function Harness({ half, useHotkey }: { half: string; useHotkey: typeof compiledUseHotkey }) {
  const [opened, setOpened] = useState(0);
  const [saved, setSaved] = useState(0);
  const [helped, setHelped] = useState(0);
  const [escaped, setEscaped] = useState(0);
  useHotkey("mod+k", () => setOpened((count) => count + 1));
  useHotkey("mod+s", () => setSaved((count) => count + 1), { whileTyping: true });
  useHotkey("?", () => setHelped((count) => count + 1));
  useHotkey("Escape", () => setEscaped((count) => count + 1), {
    whileTyping: true,
    whileInDialog: true,
  });
  return (
    <div className="flex flex-col gap-2 text-sm">
      <p>{`${half} opened ${opened}, saved ${saved}, help ${helped}, escaped ${escaped}`}</p>
      <input aria-label={`${half} note`} className="border border-foreground/50" />
      <label className="flex items-center gap-2">
        <input type="checkbox" aria-label={`${half} done`} /> Done
      </label>
      <div role="dialog" aria-label={`${half} dialog`}>
        <button type="button">{half} inside</button>
      </div>
    </div>
  );
}

/** Takes focus off whatever has it, so the next key press lands on the page. */
function blur() {
  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur();
  }
}

/** What both halves are held to, the same keys pressed at the same harness. */
function playFor(half: string): NonNullable<Story["play"]> {
  return async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    // Chromium on Linux and on a Mac both run these; `mod` is whichever this browser's is.
    const mod = chordLabel("mod+k").startsWith("⌘") ? "Meta" : "Control";
    const otherMod = mod === "Meta" ? "Control" : "Meta";
    const expectCounts = async (opened: number, saved: number, help: number, escaped = 0) => {
      await expect(
        canvas.getByText(
          `${half} opened ${opened}, saved ${saved}, help ${help}, escaped ${escaped}`,
        ),
      ).toBeVisible();
    };

    await step("a chord pressed on the page fires", async () => {
      blur();
      await userEvent.keyboard(`{${mod}>}k{/${mod}}`);
      await expectCounts(1, 0, 0);
      await userEvent.keyboard("?");
      await expectCounts(1, 0, 1);
    });

    await step("the modifiers must match: k alone is not mod+k", async () => {
      await userEvent.keyboard("k");
      await userEvent.keyboard(`{${mod}>}{Shift>}k{/Shift}{/${mod}}`);
      await expectCounts(1, 0, 1);
    });

    await step("a key typed into a field is a character, unless the chord says so", async () => {
      const note = canvas.getByRole("textbox", { name: `${half} note` });
      await userEvent.click(note);
      await userEvent.keyboard("?");
      await expect(note).toHaveValue("?");
      await userEvent.keyboard(`{${mod}>}k{/${mod}}`);
      await expectCounts(1, 0, 1);
      await userEvent.keyboard(`{${mod}>}s{/${mod}}`);
      await expectCounts(1, 1, 1);
    });

    await step("in a field mod is the platform's key alone", async () => {
      await userEvent.keyboard(`{${otherMod}>}s{/${otherMod}}`);
      await expectCounts(1, 1, 1);
    });

    await step("a focused checkbox is not typing", async () => {
      await userEvent.click(canvas.getByRole("checkbox", { name: `${half} done` }));
      await userEvent.keyboard(`{${mod}>}k{/${mod}}`);
      await expectCounts(2, 1, 1);
    });

    await step("inside an open dialog the keys are the dialog's", async () => {
      canvas.getByRole("button", { name: `${half} inside` }).focus();
      await userEvent.keyboard(`{${mod}>}k{/${mod}}`);
      await expectCounts(2, 1, 1);
    });

    await step("a chord that says so fires inside the dialog too", async () => {
      await userEvent.keyboard("{Escape}");
      await expectCounts(2, 1, 1, 1);
    });

    await step("on the page mod is ⌘ or Ctrl, whichever is pressed", async () => {
      blur();
      await userEvent.keyboard(`{${otherMod}>}k{/${otherMod}}`);
      await expectCounts(3, 1, 1, 1);
    });

    await step("a key held down fires once", async () => {
      blur();
      const press = (repeat: boolean) =>
        document.body.dispatchEvent(
          new KeyboardEvent("keydown", { key: "?", shiftKey: true, repeat, bubbles: true }),
        );
      press(false);
      press(true);
      press(true);
      // Dispatched by hand, outside user-event, so the render lands after this line.
      await waitFor(() => expectCounts(3, 1, 2, 1));
    });
  };
}

export const Native: Story = {
  render: () => <Harness half="Native" useHotkey={nativeUseHotkey} />,
  play: playFor("Native"),
};

export const Compiled: Story = {
  render: () => <Harness half="Compiled" useHotkey={compiledUseHotkey} />,
  play: playFor("Compiled"),
};

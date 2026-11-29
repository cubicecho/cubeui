import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, spyOn, userEvent, waitFor, within } from "storybook/test";
import { CopyButton as Compiled } from "../compiled/copy-button";
import { CopyButton as Native } from "../registry/ui/copy-button";
import { COPIED_MS } from "../registry/ui/copy-button-base";
import { SideBySide } from "./side-by-side";

/**
 * The copy button on both web halves: react-native-web on the left, which is an Expo web build
 * (Storybook resolves `copy-button.web.tsx` the way Metro does), and the compiled DOM on the right.
 * Both write through `navigator.clipboard`, which the play test replaces with a spy — a headless
 * browser grants no clipboard permission, and a test should not write to the real one anyway.
 *
 * The device half — `expo-clipboard`'s `setStringAsync` — has no browser to run in, and is
 * typechecked, not played.
 */
const meta = { title: "RN Parity/CopyButton" } satisfies Meta;
export default meta;
type Story = StoryObj;

const URL = "https://router.local/mcp/notes";
const onCopied = fn();
const onError = fn();
const onSubmit = fn((event: { preventDefault: () => void }) => event.preventDefault());

export const Default: Story = {
  render: () => (
    <SideBySide
      native={
        <div className="flex flex-row items-center gap-2">
          <code className="text-sm">{URL}</code>
          <Native value={URL} label="Copy endpoint URL" onCopied={onCopied} onError={onError} />
        </div>
      }
      compiled={
        <form className="flex flex-row items-center gap-2" onSubmit={onSubmit}>
          <code className="text-sm">{URL}</code>
          <Compiled value={URL} label="Copy endpoint URL" onCopied={onCopied} onError={onError} />
        </form>
      }
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    onCopied.mockClear();
    onError.mockClear();
    onSubmit.mockClear();
    const writeText = spyOn(navigator.clipboard, "writeText").mockResolvedValue(undefined);

    try {
      const [native, compiled] = canvas.getAllByRole("button", { name: "Copy endpoint URL" });
      if (!native || !compiled) {
        throw new Error("both halves should render the button");
      }

      // A press writes the value, says so, and turns the name to `Copied` — on both halves.
      for (const button of [native, compiled]) {
        await userEvent.click(button);
        await expect(writeText).toHaveBeenLastCalledWith(URL);
        await waitFor(() => expect(button).toHaveAccessibleName("Copied"));
      }
      await expect(onCopied).toHaveBeenCalledTimes(2);
      await expect(onError).not.toHaveBeenCalled();
      // Inside a form, and it did not submit it.
      await expect(onSubmit).not.toHaveBeenCalled();

      // And back to offering once the moment is over.
      await waitFor(
        () => expect(canvas.getAllByRole("button", { name: "Copy endpoint URL" })).toHaveLength(2),
        { timeout: COPIED_MS * 2 },
      );

      // A refused write never shows the tick; the caller hears it through `onError`.
      writeText.mockRejectedValue(new DOMException("Denied", "NotAllowedError"));
      for (const button of [native, compiled]) {
        await userEvent.click(button);
        await waitFor(() => expect(onError).toHaveBeenCalled());
        await expect(button).toHaveAccessibleName("Copy endpoint URL");
        onError.mockClear();
      }
      await expect(onCopied).toHaveBeenCalledTimes(2);
    } finally {
      writeText.mockRestore();
    }
  },
};

/**
 * Off with a reason (#352): `disabled` with a `hint` keeps the button reachable (`aria-disabled`),
 * says why, and a press writes nothing and calls neither callback.
 */
export const DisabledWithHint: Story = {
  render: () => (
    <SideBySide
      native={
        <Native
          value=""
          label="Copy the URL"
          disabled
          hint="Give the webhook an id first"
          onCopied={onCopied}
          onError={onError}
        />
      }
      compiled={
        <Compiled
          value=""
          label="Copy the URL"
          disabled
          hint="Give the webhook an id first"
          onCopied={onCopied}
          onError={onError}
        />
      }
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    onCopied.mockClear();
    onError.mockClear();
    const writeText = spyOn(navigator.clipboard, "writeText").mockResolvedValue(undefined);
    try {
      const buttons = canvas.getAllByRole("button", { name: "Copy the URL" });
      await expect(buttons).toHaveLength(2);
      for (const button of buttons) {
        await expect(button).toHaveAttribute("aria-disabled", "true");
        await expect(button).toHaveAccessibleDescription("Give the webhook an id first");
        await userEvent.click(button);
      }
      await expect(writeText).not.toHaveBeenCalled();
      await expect(onCopied).not.toHaveBeenCalled();
      await expect(onError).not.toHaveBeenCalled();
    } finally {
      writeText.mockRestore();
    }
  },
};

/** How long a hover is given to open a tooltip that should not open. */
const NO_TOOLTIP_MS = 200;

/**
 * `tooltip={false}` turns the name tooltip off (#424), as on `Button`. Without it an app had no
 * way to, since every icon `Button` shows its name on hover (#419).
 */
export const TheNameTooltipCanBeTurnedOff: Story = {
  render: () => (
    <SideBySide
      native={
        <div className="flex flex-row gap-2">
          <Native value={URL} label="Native with a tooltip" />
          <Native value={URL} label="Native without" tooltip={false} />
        </div>
      }
      compiled={
        <div className="flex flex-row gap-2">
          <Compiled value={URL} label="Compiled with a tooltip" />
          <Compiled value={URL} label="Compiled without" tooltip={false} />
        </div>
      }
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    for (const half of ["Native", "Compiled"] as const) {
      const shown = canvas.getByRole("button", { name: `${half} with a tooltip` });
      await userEvent.hover(shown);
      await expect(await screen.findByRole("tooltip")).toHaveTextContent(`${half} with a tooltip`);
      await userEvent.unhover(shown);
      await waitFor(() => expect(screen.queryByRole("tooltip")).toBeNull());

      await userEvent.hover(canvas.getByRole("button", { name: `${half} without` }));
      await new Promise((resolve) => setTimeout(resolve, NO_TOOLTIP_MS));
      await expect({ half, tooltip: screen.queryByRole("tooltip") }).toEqual({
        half,
        tooltip: null,
      });
    }
  },
};

/**
 * At a text size the button draws its name beside the glyph (#488), as `DownloadButton` does: a
 * toolbar's "Copy link". At an `icon*` size the name is the accessible name alone.
 */
export const AtATextSize: Story = {
  render: () => (
    <SideBySide
      native={<Native value={URL} label="Copy link" size="sm" />}
      compiled={<Compiled value={URL} label="Copy link" size="sm" />}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const buttons = canvas.getAllByRole("button", { name: "Copy link" });
    await expect(buttons).toHaveLength(2);
    for (const button of buttons) {
      await expect(button).toHaveTextContent("Copy link");
    }
  },
};

const SPEC = "# Spec\n\nFetched on the press.";

/** A promise and the two functions that settle it, so a play test decides when a fetch lands. */
function deferred<T>() {
  let resolve: (value: T) => void = () => undefined;
  let reject: (error: unknown) => void = () => undefined;
  const promise = new Promise<T>((settle, fail) => {
    resolve = settle;
    reject = fail;
  });
  return { promise, resolve, reject };
}

let nextFetch = deferred<string>();
const fetchSpec = fn(() => nextFetch.promise);

/**
 * A `value` fetched on the press (#569): min-agent's copy-spec button. The button is busy while the
 * fetch runs, and the clipboard write starts inside the press — a `ClipboardItem` holding the
 * promise — because Safari refuses a write that starts after an `await`. A fetch that fails calls
 * `onError` with its own error and copies nothing; a browser that refuses the item gets the text
 * through `writeText` once it has arrived.
 */
export const AFetchedValue: Story = {
  render: () => (
    <SideBySide
      native={<Native value={fetchSpec} label="Copy spec" onCopied={onCopied} onError={onError} />}
      compiled={
        <Compiled value={fetchSpec} label="Copy spec" onCopied={onCopied} onError={onError} />
      }
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    onCopied.mockClear();
    onError.mockClear();
    fetchSpec.mockClear();
    const written: string[] = [];
    const write = spyOn(navigator.clipboard, "write").mockImplementation(async (items) => {
      const blob = await items[0]?.getType("text/plain");
      written.push((await blob?.text()) ?? "");
    });
    const writeText = spyOn(navigator.clipboard, "writeText").mockResolvedValue(undefined);

    try {
      const [native, compiled] = canvas.getAllByRole("button", { name: "Copy spec" });
      if (!native || !compiled) {
        throw new Error("both halves should render the button");
      }
      await expect(fetchSpec).not.toHaveBeenCalled();

      for (const button of [native, compiled]) {
        // Pressed: the fetch starts, the write starts with it, and the button is busy.
        nextFetch = deferred<string>();
        written.length = 0;
        write.mockClear();
        fetchSpec.mockClear();
        const copies = onCopied.mock.calls.length;
        await userEvent.click(button);
        await expect(fetchSpec).toHaveBeenCalledTimes(1);
        await expect(write).toHaveBeenCalledTimes(1);
        await waitFor(() => expect(button).toHaveAttribute("aria-busy", "true"));
        await expect(onCopied).toHaveBeenCalledTimes(copies);

        // Landed: the fetched text is what went on the clipboard, and the button ticks.
        nextFetch.resolve(SPEC);
        await waitFor(() => expect(button).toHaveAccessibleName("Copied"));
        await expect(button).not.toHaveAttribute("aria-busy");
        await expect(written).toEqual([SPEC]);
      }
      await expect(onCopied).toHaveBeenCalledTimes(2);
      await expect(onError).not.toHaveBeenCalled();
      await expect(writeText).not.toHaveBeenCalled();
      await waitFor(
        () => expect(canvas.getAllByRole("button", { name: "Copy spec" })).toHaveLength(2),
        { timeout: COPIED_MS * 2 },
      );

      // A fetch that fails is reported with its own error, and nothing is copied.
      const failure = new Error("The spec could not be fetched");
      for (const button of [native, compiled]) {
        nextFetch = deferred<string>();
        await userEvent.click(button);
        nextFetch.reject(failure);
        await waitFor(() => expect(onError).toHaveBeenCalledWith(failure));
        await waitFor(() => expect(button).not.toHaveAttribute("aria-busy"));
        await expect(button).toHaveAccessibleName("Copy spec");
        onError.mockClear();
      }
      await expect(onCopied).toHaveBeenCalledTimes(2);
      await expect(writeText).not.toHaveBeenCalled();

      // A browser that refuses the item still gets the text, the plain way, once it has arrived.
      write.mockRejectedValue(new TypeError("ClipboardItem takes no promise here"));
      for (const button of [native, compiled]) {
        nextFetch = deferred<string>();
        writeText.mockClear();
        await userEvent.click(button);
        nextFetch.resolve(SPEC);
        await waitFor(() => expect(button).toHaveAccessibleName("Copied"));
        await expect(writeText).toHaveBeenCalledWith(SPEC);
      }
      await expect(onError).not.toHaveBeenCalled();
      await expect(onCopied).toHaveBeenCalledTimes(4);
    } finally {
      write.mockRestore();
      writeText.mockRestore();
    }
  },
};

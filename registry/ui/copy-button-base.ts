/**
 * The contract `copy-button.tsx` (native) and `copy-button.web.tsx` (web) both
 * implement, and the one piece of behaviour they share: the "Copied" moment.
 * Its own module because Metro resolves `./copy-button` to `copy-button.web.tsx`
 * on web.
 *
 * The halves differ only in how the text reaches the clipboard — `expo-clipboard`
 * on device, `navigator.clipboard` in the browser — so each hands `useCopy` its
 * own writer and the timing lives here, once.
 *
 * A `value` that is a function is called here, synchronously in the press, and
 * the writer is handed its promise rather than the text it resolves to. That is
 * for the browser: a clipboard write that starts after an `await` has lost the
 * press's user activation, and Safari refuses it. Handing the writer the promise
 * lets the web half start the write inside the press and fill it in later.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import type { ButtonProps } from "@/components/ui/button";

/**
 * Puts the text on the clipboard, and rejects when the platform refuses it — or, handed a promise,
 * when the promise rejects, with the promise's own error.
 */
export type CopyWriter = (text: string | Promise<string>) => Promise<void>;

export type CopyButtonProps = {
  /**
   * The text that goes on the clipboard, or a function that fetches it — a spec, a signed link, a
   * token minted on demand. A function is called on the press and not before, the button shows its
   * spinner (`aria-busy`) while it resolves, and one that rejects calls `onError` and copies
   * nothing.
   */
  value: string | (() => Promise<string>);
  /**
   * The accessible name before the press: say what is copied when the screen has more than one
   * thing that could be — "Copy endpoint URL". The default is `Copy`. For the moment after a
   * press the name is `Copied`, whatever this says. Inside a `CodeBlock` with a `title`, the
   * default is "Copy {title}". At a text size it is also drawn beside the icon.
   */
  label?: string | undefined;
  /** The button's variant. The default is `outline`. */
  variant?: ButtonProps["variant"] | undefined;
  /**
   * The button's size. The default is `icon-sm`, which sits flush in a row of small text; a text
   * size draws `label` beside the icon.
   */
  size?: ButtonProps["size"] | undefined;
  /** Called once the text is on the clipboard — a toast, an analytics event. */
  onCopied?: (() => void) | undefined;
  /**
   * Called when the clipboard refused the text — an insecure origin, a denied permission. The
   * button does not turn into a tick, so it never claims a copy that did not happen; this is where
   * the caller says so, since a shell holds no toasts.
   */
  onError?: ((error: unknown) => void) | undefined;
  /**
   * Off: a press copies nothing and calls neither `onCopied` nor `onError`. Say why with `hint`,
   * as on `Button` — "Give the webhook an id first".
   */
  disabled?: boolean | undefined;
  /**
   * The button's tooltip, as on `Button`. With `disabled` it keeps the button focusable and
   * hoverable (`aria-disabled`), so the reason it is off can still be read.
   */
  hint?: ButtonProps["hint"] | undefined;
  /**
   * Whether the tooltip is drawn: the `hint`, or with none at an `icon*` size the name, `label`
   * and then `Copied`. Off, a `hint` is still the button's description. Turn it off where the
   * icon already explains itself.
   *
   * @defaultValue true
   */
  tooltip?: ButtonProps["tooltip"] | undefined;
  /**
   * The button's class, for its place in a row: `ml-auto`, `self-end`. Beside a block of text it
   * goes in the block's `actionSlot` — `CodeBlock`, `CardLayout`, `Section`, `PropertyRow`,
   * `ListItem` — not in an `absolute` corner over the block, where it covers the text.
   */
  className?: string | undefined;
};

/** How long the tick stays before the button offers to copy again, in ms. */
export const COPIED_MS = 1500;

/**
 * Writes `value` with `write` and holds `copied` for {@link COPIED_MS}, and `pending` while a
 * `value` that is a function resolves.
 *
 * The timer is cleared on unmount, and a second press restarts it rather than
 * stacking a second one — the two things the hand-written copies of this got
 * wrong, since each wrote `setTimeout(() => setCopied(false), 1500)` and nothing
 * else. A press while a write is still in flight does nothing, so a slow fetch is
 * not started twice.
 */
export function useCopy(
  write: CopyWriter,
  { value, onCopied, onError }: Pick<CopyButtonProps, "value" | "onCopied" | "onError">,
) {
  const [copied, setCopied] = useState(false);
  const [pending, setPending] = useState(false);
  const busy = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      clearTimeout(timer.current);
    };
  }, []);

  const copy = useCallback(async () => {
    if (busy.current) {
      return;
    }
    let text: string | Promise<string>;
    try {
      // Called here, before any `await`, so the writer still holds the press (see the header).
      // `Promise.resolve` because a caller's function can return a bare string after all.
      text = typeof value === "function" ? Promise.resolve(value()) : value;
    } catch (error) {
      onError?.(error);
      return;
    }
    const fetching = typeof text !== "string";
    busy.current = true;
    if (fetching) {
      setPending(true);
    }
    try {
      await write(text);
    } catch (error) {
      onError?.(error);
      return;
    } finally {
      busy.current = false;
      if (fetching && mounted.current) {
        setPending(false);
      }
    }
    onCopied?.();
    // The write is async, so the button can be gone by the time it lands, and a timer started
    // then would outlive the cleanup above.
    if (mounted.current === false) {
      return;
    }
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), COPIED_MS);
  }, [write, value, onCopied, onError]);

  return { copied, pending, copy };
}

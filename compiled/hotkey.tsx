/**
 * Compiled from `registry/ui/hotkey.tsx` by `scripts/rn2web`.
 * Do not edit — edit the source and re-run `npm run compile`.
 *
 * The prose below is the source's own, carried across untouched, which is the property that makes
 * a compiled registry worth having: this is the same component, not a second one to keep in step
 * by hand. Where a comment names a React Native component it is describing the source; the
 * element map in `scripts/rn2web/tables.mjs` says what that became here.
 */

/**
 * `useHotkey`: run a handler when a chord is pressed anywhere on the page, and not while someone
 * is typing. `hotkey-base.ts` holds the chord matching, the typing check and the labels, and this
 * file re-exports them so one import has the lot.
 *
 * Four apps wrote this listener by hand, and a fifth redid Ctrl/⌘+K with a listener of its own
 * beside the shared one. The rules they converged on are the ones kept here: a key typed into a
 * field is a character, a key pressed inside an open dialog or menu belongs to it, a key held down
 * fires once, and a key something else already handled is left alone. Two of the apps then wanted a
 * shortcut that reaches into a dialog anyway — Escape that works everywhere, and the chord that
 * opened a launcher closing it again — which is `whileInDialog`.
 *
 * It listens on `document`, in the bubbling phase, not on `window`: a test dispatches its key
 * press at an element in the page or at `document`, and a press a nearer handler stopped
 * (`stopPropagation`) or took (`preventDefault`) never reaches it.
 *
 * **On a device it does nothing.** React Native has no app-wide key events, with or without a
 * hardware keyboard, so a shortcut there is never the only way to an action: put the action on a
 * button too, which is the rule on the web as well. An Expo web build runs this file in a browser,
 * where it listens as the web half does.
 */
import { useEffect, useRef } from "react";
import {
  type Chord,
  chordKeys,
  chordLabel,
  isAppleKeyboard,
  isTyping,
  type KeyPress,
  matchesChord,
} from "@/components/ui/hotkey-base";

export type { Chord, KeyPress };
export { chordKeys, chordLabel, isAppleKeyboard, isTyping, matchesChord };

/** Layers that own the keyboard while focus is in them. A tooltip is not one: it opens on hover. */
const LAYER_SELECTOR = '[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"]';

/** When `useHotkey` listens. */
export type HotkeyOptions = {
  /** Off, the shortcut is not listened for: a screen where its action is not available. */
  enabled?: boolean | undefined;
  /**
   * On, the shortcut fires while focus is in a field as well: a save key in an editor, or Escape,
   * whose whole job is to leave one. Off, the default, a key typed into a field is a character.
   */
  whileTyping?: boolean | undefined;
  /**
   * On, the shortcut fires while focus is inside an open dialog, alert dialog, menu or listbox as
   * well: Escape that works everywhere, or the chord that opened a launcher closing it. Off, the
   * default, a key pressed inside one is its own. A launcher's search box is a field too, so the
   * closing chord wants `whileTyping` as well. A key the dialog itself handled — its own Escape —
   * still does not reach the shortcut.
   */
  whileInDialog?: boolean | undefined;
};

/**
 * Runs `handler` when `chord` is pressed, and takes the key press from the browser: `mod+s` saves
 * rather than opening the browser's own dialog. It does not fire while focus is in a field (unless
 * `whileTyping`), or inside an open dialog or menu (unless `whileInDialog`), for a key held down,
 * mid-composition, or for a press something nearer the target already handled. It listens on
 * `document`.
 *
 * The handler is read as of the last render, so it need not be memoized.
 *
 * @param chord - The shortcut: `mod+k`, `mod+shift+e`, `?`, `Escape`. `mod` is ⌘ or Ctrl, either
 *   one, except in a field, where it is the platform's alone (see `matchesChord`).
 * @param handler - What the shortcut does. It is handed the key press.
 */
export function useHotkey(
  chord: Chord,
  handler: (event: KeyboardEvent) => void,
  { enabled = true, whileTyping = false, whileInDialog = false }: HotkeyOptions = {},
): void {
  const latest = useRef(handler);
  useEffect(() => {
    latest.current = handler;
  });

  useEffect(() => {
    if (enabled === false) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      const isTaken = event.defaultPrevented || event.isComposing || event.repeat;
      if (isTaken) {
        return;
      }
      const target = event.target instanceof Element ? event.target : null;
      const typing = isTyping(target);
      // In a field `mod` is the platform's key alone, so Ctrl K on a Mac still deletes a line.
      if (matchesChord(event, chord, isAppleKeyboard(), typing) === false) {
        return;
      }
      const isInLayer = target !== null && target.closest(LAYER_SELECTOR) !== null;
      const isSwallowed =
        (whileInDialog === false && isInLayer) || (whileTyping === false && typing);
      if (isSwallowed) {
        return;
      }
      event.preventDefault();
      latest.current(event);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [chord, enabled, whileTyping, whileInDialog]);
}

/**
 * The parts of a keyboard shortcut that are plain functions: which key press a chord is, whether a
 * press was typed into a field, and how a chord is written for a reader. `hotkey.tsx` listens with
 * them and re-exports them; they are their own module so they test without a page.
 *
 * Four apps carried these by hand — a `matchesChord`, an `isTyping`, a `chordLabel` — and each
 * drew the line round "typing" somewhere else: one forgot `contenteditable`, another took a
 * focused checkbox for a text box and swallowed the shortcut.
 */

/**
 * A shortcut, written as the keys are named on it: modifiers then the key, joined by `+`, as
 * `mod+k`, `mod+shift+e`, `?`, `Escape`. `mod` is the command key: it is labelled ⌘ on an Apple
 * keyboard and Ctrl elsewhere, and it is pressed as either — see `matchesChord`. `ctrl`, `alt` and
 * `shift` are those keys on every keyboard. The key is `KeyboardEvent.key`, in any case: `k`, `/`,
 * `Enter`, `ArrowUp`.
 */
export type Chord = string;

/** The parts of a key press a chord is matched against. */
export type KeyPress = Pick<
  KeyboardEvent,
  "key" | "code" | "ctrlKey" | "metaKey" | "altKey" | "shiftKey"
>;

/** A chord taken apart. */
type ParsedChord = {
  key: string;
  mod: boolean;
  ctrl: boolean;
  alt: boolean;
  shift: boolean;
};

/** User agents and platforms of Apple keyboards, whose command key is ⌘. */
const APPLE = /Mac|iPhone|iPad|iPod/;
/** A key that is one Latin letter, which a layout or Alt can turn into another character. */
const LETTER = /^[a-z]$/i;
/** A key that is one digit. */
const DIGIT = /^[0-9]$/;
/** A key press that typed one printable ASCII character, which a chord of its own may name. */
const ASCII_CHARACTER = /^[\x20-\x7e]$/;

/**
 * Where each unshifted punctuation key sits, as `KeyboardEvent.code` names it: its place on a US
 * keyboard, whatever the layout prints on it.
 */
const PUNCTUATION_CODES: Record<string, string> = {
  "`": "Backquote",
  "-": "Minus",
  "=": "Equal",
  "[": "BracketLeft",
  "]": "BracketRight",
  "\\": "Backslash",
  ";": "Semicolon",
  "'": "Quote",
  ",": "Comma",
  ".": "Period",
  "/": "Slash",
};

/**
 * Text a key press types into: a field, a text area, a select, editable content, and the roles of
 * a widget that is a field without being one. An `<input>` that holds no text is not one: a
 * focused checkbox or button should not swallow a shortcut.
 */
const TYPING_SELECTOR = [
  'input:not([type="checkbox"], [type="radio"], [type="button"], [type="submit"], [type="reset"], [type="range"], [type="color"], [type="file"], [type="image"])',
  "textarea",
  "select",
  '[contenteditable]:not([contenteditable="false"])',
  '[role="textbox"]',
  '[role="combobox"]',
  '[role="searchbox"]',
].join(", ");

/** What a key is written as on its cap, where that is not the key's own name. */
const KEY_NAMES: Record<string, string> = {
  escape: "Esc",
  " ": "Space",
  arrowup: "↑",
  arrowdown: "↓",
  arrowleft: "←",
  arrowright: "→",
};

/** Takes a chord apart. `mod++` is the `+` key with ⌘ or Ctrl. */
function parseChord(chord: Chord): ParsedChord {
  const parts = chord.split("+");
  const isPlusKey = parts.at(-1) === "" && parts.length > 1;
  const key = isPlusKey ? "+" : (parts.at(-1) ?? "");
  const modifiers = new Set(parts.slice(0, isPlusKey ? -2 : -1).map((part) => part.toLowerCase()));
  return {
    key,
    mod: modifiers.has("mod"),
    ctrl: modifiers.has("ctrl"),
    alt: modifiers.has("alt"),
    shift: modifiers.has("shift"),
  };
}

/**
 * Whether this keyboard is an Apple one, so `mod` is ⌘. Read from the browser; a device and a
 * server render have no browser to ask, and are taken as not Apple.
 */
export function isAppleKeyboard(): boolean {
  if (typeof navigator === "undefined") {
    return false;
  }
  return APPLE.test(`${navigator.platform ?? ""} ${navigator.userAgent ?? ""}`);
}

/**
 * Whether the command and control keys held are the ones the chord asks for. `mod` is ⌘ or Ctrl,
 * exactly one of them, on any keyboard: someone on Linux with a Mac habit presses ⌘K, and someone
 * on a Mac at a PC keyboard presses Ctrl K. With `strict`, `mod` is only this keyboard's own key.
 * A chord that names `ctrl` as well has Ctrl taken, so its `mod` is the platform's alone, as it
 * was always written: ⌘ and Ctrl on a Mac, Ctrl elsewhere.
 */
function isCommandHeld(press: KeyPress, wanted: ParsedChord, apple: boolean, strict: boolean) {
  if (wanted.mod === false) {
    return press.metaKey === false && press.ctrlKey === wanted.ctrl;
  }
  if (wanted.ctrl) {
    return press.ctrlKey && press.metaKey === apple;
  }
  if (strict) {
    return press.metaKey === apple && press.ctrlKey !== apple;
  }
  return press.metaKey !== press.ctrlKey;
}

/** Where a chord's key sits, as `KeyboardEvent.code` names it on a US keyboard, if it has one. */
function codeOf(key: string): string | undefined {
  if (LETTER.test(key)) {
    return `Key${key.toUpperCase()}`;
  }
  if (DIGIT.test(key)) {
    return `Digit${key}`;
  }
  return PUNCTUATION_CODES[key];
}

/**
 * Whether the key pressed is the chord's key: by the character it typed, in either case, and by
 * where it sits on a US keyboard only when that character cannot be the chord's.
 *
 * A letter or a punctuation key matches by position only when it typed something no chord is
 * written as — a letter of another alphabet, an accent, a dead key, or what Option makes of it on a
 * Mac — so `mod+k` fires on a Russian keyboard's К and Option-K is `alt+k`. A key that typed another
 * ASCII character is that character: on AZERTY the key where a US Q sits types `a`, and is
 * `mod+a`, not `mod+q`; on Dvorak the key that types `k` is `mod+k`, wherever it is. A German
 * keyboard's `-`, which sits where a US `/` does, stays `-`.
 *
 * A digit is the exception: a key on the digit row is its digit whenever it typed something other
 * than a digit. AZERTY types `&é"'(` there and its digits under Shift, Shift types `!@#` on a US
 * keyboard, and `mod+1` is still the first key of the row — as a browser's own Ctrl 1 to Ctrl 9
 * for tabs is. A key that typed a digit is only that digit, so a layout that puts its digits in
 * another order is matched by what it types.
 */
function isKeyPressed(press: KeyPress, key: string): boolean {
  if (press.key.toLowerCase() === key.toLowerCase()) {
    return true;
  }
  const code = codeOf(key);
  if (code === undefined || press.code !== code) {
    return false;
  }
  if (DIGIT.test(key)) {
    return DIGIT.test(press.key) === false;
  }
  return ASCII_CHARACTER.test(press.key) === false;
}

/**
 * Whether a key press is the chord: its modifiers exactly, and its key. Shift is held to the
 * chord for a letter or a named key, so `mod+shift+e` and `mod+e` are two shortcuts, and not for a
 * character Shift is how you type, such as `?`.
 *
 * `mod` takes ⌘ or Ctrl, one of them, on every keyboard; it is the label (`chordKeys`) that is
 * the platform's. So a page that binds `ctrl+k` beside `mod+k` hears both on Ctrl K: give them
 * different keys. `strict` holds `mod` to the platform's key alone, which `useHotkey` asks for while
 * focus is in a field: Ctrl in a Mac text field is a line-editing key (Ctrl K deletes to the end
 * of the line).
 *
 * A letter or a punctuation key matches by its character, and by where it sits on a US keyboard
 * only when the layout typed a character no chord is written as; a digit-row key is its digit
 * unless it typed another digit — see `isKeyPressed`.
 *
 * @param apple - Whether `mod` is labelled ⌘, and is ⌘ under `strict`. The browser's keyboard
 *   when left out.
 * @param strict - Whether `mod` is only the platform's key: ⌘ on an Apple keyboard, Ctrl
 *   elsewhere. Off by default.
 */
export function matchesChord(
  press: KeyPress,
  chord: Chord,
  apple: boolean = isAppleKeyboard(),
  strict = false,
): boolean {
  const wanted = parseChord(chord);
  const isShiftTyped = wanted.key.length === 1 && LETTER.test(wanted.key) === false;
  const isModifierWrong =
    isCommandHeld(press, wanted, apple, strict) === false ||
    press.altKey !== wanted.alt ||
    (isShiftTyped === false && press.shiftKey !== wanted.shift);
  if (isModifierWrong) {
    return false;
  }
  return isKeyPressed(press, wanted.key);
}

/**
 * Whether a key press is someone typing: its target is a text field, a text area, a select or
 * editable content, where the key means a character and not a shortcut. A checkbox or a button is
 * not typing.
 *
 * @param target - The key press's `target`.
 */
export function isTyping(target: EventTarget | null): boolean {
  const isElement = typeof Element !== "undefined" && target instanceof Element;
  return isElement && target.closest(TYPING_SELECTOR) !== null;
}

/**
 * The keys of a chord as their caps are labelled, in the order they are pressed: `["⌘", "K"]` on
 * a Mac, `["Ctrl", "Shift", "E"]` elsewhere. One `Kbd` each.
 *
 * @param apple - Whether `mod` is ⌘. The browser's keyboard when left out.
 */
export function chordKeys(chord: Chord, apple: boolean = isAppleKeyboard()): string[] {
  const { key, mod, ctrl, alt, shift } = parseChord(chord);
  // In the order each platform writes them: ⌃⌥⇧⌘ on a Mac, Ctrl Alt Shift elsewhere.
  const modifiers = apple
    ? [ctrl && "⌃", alt && "⌥", shift && "⇧", mod && "⌘"]
    : [(ctrl || mod) && "Ctrl", alt && "Alt", shift && "Shift"];
  const keys = modifiers.filter((label): label is string => typeof label === "string");
  const named = KEY_NAMES[key.toLowerCase()];
  keys.push(named ?? (key.length === 1 ? key.toUpperCase() : key));
  return keys;
}

/**
 * A chord as one short label, for a tooltip, a menu row or a button's hint: `⌘K` on a Mac, as its
 * menus write it, and `Ctrl K` elsewhere.
 *
 * @param apple - Whether `mod` is ⌘. The browser's keyboard when left out.
 */
export function chordLabel(chord: Chord, apple: boolean = isAppleKeyboard()): string {
  return chordKeys(chord, apple).join(apple ? "" : " ");
}

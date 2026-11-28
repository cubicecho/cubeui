import { describe, expect, it } from "vitest";
import { chordKeys, chordLabel, matchesChord } from "./hotkey-base";

/** A key press with nothing held, and the parts a case changes. */
const press = (key: string, held: Partial<KeyboardEvent> = {}) => ({
  key,
  code: "",
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  shiftKey: false,
  ...held,
});

describe("matchesChord", () => {
  it("takes mod as ⌘ or Ctrl, one of them, on any keyboard", () => {
    for (const apple of [true, false]) {
      expect(matchesChord(press("k", { metaKey: true }), "mod+k", apple)).toBe(true);
      expect(matchesChord(press("k", { ctrlKey: true }), "mod+k", apple)).toBe(true);
      const both = press("k", { metaKey: true, ctrlKey: true });
      expect(matchesChord(both, "mod+k", apple)).toBe(false);
    }
  });

  it("holds mod to the platform's key when strict", () => {
    expect(matchesChord(press("k", { metaKey: true }), "mod+k", true, true)).toBe(true);
    expect(matchesChord(press("k", { ctrlKey: true }), "mod+k", true, true)).toBe(false);
    expect(matchesChord(press("k", { ctrlKey: true }), "mod+k", false, true)).toBe(true);
    expect(matchesChord(press("k", { metaKey: true }), "mod+k", false, true)).toBe(false);
  });

  it("keeps ctrl to Ctrl, and reads mod beside it as the platform's", () => {
    expect(matchesChord(press("k", { ctrlKey: true }), "ctrl+k", true)).toBe(true);
    expect(matchesChord(press("k", { metaKey: true }), "ctrl+k", true)).toBe(false);
    expect(matchesChord(press("k", { metaKey: true, ctrlKey: true }), "mod+ctrl+k", true)).toBe(
      true,
    );
    expect(matchesChord(press("k", { ctrlKey: true }), "mod+ctrl+k", false)).toBe(true);
    expect(matchesChord(press("k", { ctrlKey: true }), "mod+ctrl+k", true)).toBe(false);
  });

  it("wants the modifiers exactly", () => {
    expect(matchesChord(press("k"), "mod+k", false)).toBe(false);
    expect(matchesChord(press("k", { ctrlKey: true, altKey: true }), "mod+k", false)).toBe(false);
    expect(matchesChord(press("n"), "n", false)).toBe(true);
    expect(matchesChord(press("n", { ctrlKey: true }), "n", false)).toBe(false);
  });

  it("holds Shift to the chord for a letter, so mod+e and mod+shift+e are two", () => {
    const shifted = press("E", { ctrlKey: true, shiftKey: true });
    expect(matchesChord(shifted, "mod+shift+e", false)).toBe(true);
    expect(matchesChord(shifted, "mod+e", false)).toBe(false);
    expect(matchesChord(press("e", { ctrlKey: true }), "mod+shift+e", false)).toBe(false);
  });

  it("lets Shift through for a character it is how you type", () => {
    expect(matchesChord(press("?", { shiftKey: true }), "?", false)).toBe(true);
    expect(matchesChord(press("/"), "mod+/", false)).toBe(false);
    expect(matchesChord(press("/", { ctrlKey: true }), "mod+/", false)).toBe(true);
  });

  it("matches a letter or a digit by where it sits when the layout types another", () => {
    // Option-K on a Mac types ˚, and a Cyrillic layout's K types л.
    expect(matchesChord(press("˚", { altKey: true, code: "KeyK" }), "alt+k", true)).toBe(true);
    expect(matchesChord(press("л", { ctrlKey: true, code: "KeyK" }), "mod+k", false)).toBe(true);
    expect(matchesChord(press("&", { ctrlKey: true, code: "Digit1" }), "mod+1", false)).toBe(true);
    expect(matchesChord(press("j", { ctrlKey: true, code: "KeyJ" }), "mod+k", false)).toBe(false);
  });

  it("matches punctuation by position when the layout types a character no chord is", () => {
    // Russian types б where a US comma sits, Spanish º where a backquote does; a dead key is Dead.
    expect(matchesChord(press("б", { ctrlKey: true, code: "Comma" }), "mod+,", false)).toBe(true);
    expect(matchesChord(press("º", { ctrlKey: true, code: "Backquote" }), "mod+`", false)).toBe(
      true,
    );
    expect(
      matchesChord(press("Dead", { ctrlKey: true, code: "BracketLeft" }), "mod+[", false),
    ).toBe(true);
    expect(matchesChord(press("ж", { ctrlKey: true, code: "Semicolon" }), "mod+/", false)).toBe(
      false,
    );
  });

  it("leaves a punctuation key that types another chord's character to that chord", () => {
    // A German keyboard's - sits where a US / does: Ctrl - is zoom out, not mod+/.
    const minus = press("-", { ctrlKey: true, code: "Slash" });
    expect(matchesChord(minus, "mod+/", false)).toBe(false);
    expect(matchesChord(minus, "mod+-", false)).toBe(true);
    // And its / is Shift 7, matched by the character.
    const slash = press("/", { ctrlKey: true, shiftKey: true, code: "Digit7" });
    expect(matchesChord(slash, "mod+/", false)).toBe(true);
  });

  it("reads named keys in any case, and the + key", () => {
    expect(matchesChord(press("Escape"), "Escape", false)).toBe(true);
    expect(matchesChord(press("Escape"), "escape", false)).toBe(true);
    expect(matchesChord(press("Enter", { metaKey: true }), "mod+Enter", true)).toBe(true);
    expect(matchesChord(press("+", { ctrlKey: true, shiftKey: true }), "mod++", false)).toBe(true);
  });
});

describe("chordKeys", () => {
  it("labels each key as its cap is, in the order the platform writes them", () => {
    expect(chordKeys("mod+k", true)).toEqual(["⌘", "K"]);
    expect(chordKeys("mod+k", false)).toEqual(["Ctrl", "K"]);
    expect(chordKeys("mod+shift+e", true)).toEqual(["⇧", "⌘", "E"]);
    expect(chordKeys("mod+shift+e", false)).toEqual(["Ctrl", "Shift", "E"]);
    expect(chordKeys("ctrl+alt+p", true)).toEqual(["⌃", "⌥", "P"]);
    expect(chordKeys("ctrl+alt+p", false)).toEqual(["Ctrl", "Alt", "P"]);
  });

  it("names the keys whose name is not their cap", () => {
    expect(chordKeys("Escape", false)).toEqual(["Esc"]);
    expect(chordKeys("mod+ArrowUp", true)).toEqual(["⌘", "↑"]);
    expect(chordKeys("mod+Enter", false)).toEqual(["Ctrl", "Enter"]);
    expect(chordKeys("?", false)).toEqual(["?"]);
    expect(chordKeys("mod++", false)).toEqual(["Ctrl", "+"]);
  });
});

describe("chordLabel", () => {
  it("is ⌘K on a Mac and Ctrl K elsewhere", () => {
    expect(chordLabel("mod+k", true)).toBe("⌘K");
    expect(chordLabel("mod+k", false)).toBe("Ctrl K");
    expect(chordLabel("mod+shift+e", true)).toBe("⇧⌘E");
    expect(chordLabel("mod+shift+e", false)).toBe("Ctrl Shift E");
  });
});

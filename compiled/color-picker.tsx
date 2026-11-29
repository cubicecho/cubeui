/**
 * Compiled from `registry/ui/color-picker.tsx` by `scripts/rn2web`.
 * Do not edit — edit the source and re-run `npm run compile`.
 *
 * The prose below is the source's own, carried across untouched, which is the property that makes
 * a compiled registry worth having: this is the same component, not a second one to keep in step
 * by hand. Where a comment names a React Native component it is describing the source; the
 * element map in `scripts/rn2web/tables.mjs` says what that became here.
 */

/**
 * Swatches plus a hex field, replacing `<input type="color">` — or, as `ColorSwatches`, the
 * swatches alone, for a colour that has to come from the palette.
 *
 * The DOM colour input has no native counterpart — react-native-web renders it
 * as a plain text box and a `TextInput` cannot open a picker — so an app with
 * both targets ends up with two different colour controls. This is the one that
 * works on both: the swatch row is what a native sheet would offer anyway, and
 * the hex field is still the way to enter a colour that is not on the list.
 *
 * ```tsx
 * <ColorPicker value={color} onValueChange={setColor} swatches={ACTIVITY_COLORS} clearable />
 * ```
 */
import type * as React from "react";
import { useId, useState } from "react";
import { readableTextColor } from "@/lib/readable-text-color";
import {
  type RovingKeyEvent,
  type RovingSet,
  useRovingFocus,
  useRovingItem,
} from "@/lib/roving-focus";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { Check } from "./icons";
import { Input } from "./input";

/**
 * A palette wide enough to look chosen from rather than settled for.
 *
 * These are Tailwind's 500s. They are only a default: an app whose colours mean
 * something — a calendar's activity types, a tag taxonomy — passes its own list,
 * and that is the common case.
 */
export const COLOR_SWATCHES = [
  "#ef4444",
  "#f97316",
  "#f59e0b",
  "#eab308",
  "#84cc16",
  "#22c55e",
  "#10b981",
  "#14b8a6",
  "#06b6d4",
  "#0ea5e9",
  "#3b82f6",
  "#6366f1",
  "#8b5cf6",
  "#a855f7",
  "#d946ef",
  "#ec4899",
] as const;

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

/**
 * A typed colour with its `#` put back, and nothing else changed.
 *
 * People paste `2563eb` out of a design tool and type `#2563EB` from memory, and both are
 * the colour they meant. Case is left alone on purpose: the value goes to a database, and a
 * picker that silently rewrites `#2563EB` to `#2563eb` shows up as a dirty form and an
 * audit-log entry for an edit nobody made.
 */
export function normalizeHex(value: string): string {
  const trimmed = value.trim();
  if (trimmed === "") {
    return "";
  }
  return trimmed.startsWith("#") ? trimmed : `#${trimmed}`;
}

/**
 * Whether a string is a `#rgb` or `#rrggbb` colour.
 *
 * No `#rgba`/`#rrggbbaa`: a swatch is opaque, and an alpha channel nothing here can show is a
 * colour the picker would accept and then draw wrong.
 */
export function isHexColor(value: string): boolean {
  return HEX.test(value);
}

const SHORTHAND_DIGITS = 3;

/** `#f80` and `#FF8800` are one colour. Shorthand doubles each digit; it does not pad. */
function expand(value: string): string {
  const digits = value.replace("#", "").toLowerCase();
  return digits.length === SHORTHAND_DIGITS
    ? digits
        .split("")
        .map((digit) => digit + digit)
        .join("")
    : digits;
}

/** Whether two strings are the same colour, however each was spelled. */
function sameColor(a: string, b: string): boolean {
  return isHexColor(a) && isHexColor(b) && expand(a) === expand(b);
}

type SwatchProps = {
  color: string;
  selected: boolean;
  disabled: boolean;
  /** The row's roving tab stop: which swatch Tab lands on, and where an arrow key goes. */
  roving: RovingSet & {
    tabStop: string | undefined;
    move: (from: string, event: RovingKeyEvent) => void;
  };
  onClick: () => void;
};

/** One colour in the row: a radio, named by its hex. */
function Swatch({ color, selected, disabled, roving, onClick: onPress }: SwatchProps) {
  const ref = useRovingItem<HTMLButtonElement>(roving, color, disabled);
  return (
    <button
      type="button"
      ref={ref as React.Ref<HTMLButtonElement>}
      onClick={onPress}
      disabled={disabled}
      // A swatch row is a radio group: one of the set is current, and
      // the label is the colour itself, which nothing else conveys.
      role="radio"
      // The same fact in the spelling the web understands — react-native-web forwards an
      // allowlist of `aria-*` props and ignores `accessibilityState` entirely. A radio
      // says its state with `aria-checked`, not `aria-selected`. One tab stop for the row, with
      // the arrows between swatches, as `RadioGroup` has: sixteen stops was sixteen presses of
      // Tab to get past the row to the hex field.
      aria-checked={selected}
      tabIndex={roving.tabStop === color ? 0 : -1}
      onKeyDown={(event: RovingKeyEvent) => roving.move(color, event)}
      aria-label={color}
      // The chosen ring is `active`, as anything chosen is, and drawn outside the swatch with
      // a gap (`p-0.5`) so it does not sit on the colour. A border, not `ring-offset`,
      // which NativeWind has no counterpart for. `gap-1` on the row keeps its width.
      //
      // Under the pointer, pressed and focused, another swatch is ringed in the `/60` grey a border
      // under the pointer takes, and the chosen one fills its gap with the `/60` step of the tint,
      // so its ring thickens. A fill alone would be hidden behind the colour. No browser ring.
      className={cn(
        "cube-rn-view cube-rn-pressable",
        "h-11 w-11 items-center justify-center rounded-full border-2 p-0.5 focus-visible:outline-none",
        selected ? "border-active" : "border-transparent",
        disabled === false &&
          (selected
            ? "hover:bg-active/60 focus-visible:bg-active/60 active:bg-active/60"
            : "hover:border-foreground/60 focus-visible:border-foreground/60 active:border-foreground/60"),
      )}
    >
      <div
        className="cube-rn-view h-full w-full items-center justify-center rounded-full"
        style={{ backgroundColor: color }}
      >
        {selected ? (
          // `Checkbox`'s tick, in an ink legible on whatever the caller passed: a caller's palette
          // is not known here, and a hardcoded white one disappears on `#eab308`.
          <Check className="h-4 w-4" color={readableTextColor(color) ?? "#ffffff"} aria-hidden />
        ) : null}
      </div>
    </button>
  );
}

/**
 * The props, in this registry's vocabulary and in the one cubeui's popover picker shipped with
 * on `main`, so a call site written against either compiles. The aliases are exactly that —
 * `onValueChange` is `onChange`, `swatches` is `colors` — and the popover-only labels
 * (`popoverLabel`, `customLabel`) are accepted and ignored, because this control has no popover
 * to name and no OS colour well to label.
 */
type ColorPickerProps = {
  /**
   * The colour, as `#rgb`/`#rrggbb`. `null` and `""` are both "no colour".
   *
   * The hex box only ever hands back one of those, or `""`: what is typed there is a draft until it
   * is a whole colour, gets its `#` put back if it was typed without one, and keeps its case.
   */
  value?: string | null | undefined;
  /** Called with the colour picked or typed; `""` when cleared. */
  onChange?: ((color: string) => void) | undefined;
  /** `onChange`, under the name shadcn and `main`'s picker use. Both are called when both are given. */
  onValueChange?: ((color: string) => void) | undefined;
  onBlur?: (() => void) | undefined;
  /** Swatches to offer. Defaults to `COLOR_SWATCHES`. */
  colors?: readonly string[] | undefined;
  /** `colors`, under `main`'s name. `colors` wins when both are given. */
  swatches?: readonly string[] | undefined;
  /** The hex field's placeholder. A format hint by default, for the reason given at the field. */
  placeholder?: string | undefined;
  /**
   * The hex field's accessible name, for a screen reader. It replaces the name a field's label
   * gives the hex box, so leave it off inside a `FormField` or a bound `ColorField`.
   */
  hexLabel?: string | undefined;
  /** The swatch row's accessible name, when `aria-label` does not already give one. */
  swatchesLabel?: string | undefined;
  /** Draws a Clear button, which sets the value to `""`, while there is a value. */
  clearable?: boolean | undefined;
  /** The Clear button's text. */
  clearLabel?: string | undefined;
  /** Blocks the swatches, the hex field and Clear. */
  disabled?: boolean | undefined;
  className?: string | undefined;
  /** The swatch row's class — the nearest thing here to `main`'s popover content. */
  contentClassName?: string | undefined;
  /** Accepted for `main`'s API and ignored: there is no popover to name. */
  popoverLabel?: string | undefined;
  /** Accepted for `main`'s API and ignored: there is no OS colour well to label. */
  customLabel?: string | undefined;
  /** The hex field's id — what a field's `<Label htmlFor>` points at. */
  id?: string | undefined;
  /** The swatch row's name. */
  "aria-label"?: string | undefined;
  /** The swatch row's name, by reference. */
  "aria-labelledby"?: string | undefined;
  /** Web only, on the swatch row: native has no description relation. */
  "aria-describedby"?: string | undefined;
  /** Web only, on the swatch row. */
  "aria-invalid"?: boolean | "true" | "false" | undefined;
  /** Web only, on the swatch row. */
  "aria-required"?: boolean | "true" | "false" | undefined;
};

/** The swatch row's own props: what `ColorPicker` and `ColorSwatches` both hand it. */
type SwatchRowProps = {
  palette: readonly string[];
  current: string;
  emit: (color: string) => void;
  disabled: boolean;
  id?: string | undefined;
  "aria-label"?: string | undefined;
  "aria-labelledby"?: string | undefined;
  "aria-describedby"?: string | undefined;
  "aria-invalid"?: boolean | "true" | "false" | undefined;
  "aria-required"?: boolean | "true" | "false" | undefined;
  className?: string | undefined;
};

/**
 * The swatches as one radio group, with one tab stop and the arrows between them. The one drawing
 * of the row: `ColorPicker` puts a hex field under it, and `ColorSwatches` is it alone.
 */
function SwatchRow({
  palette,
  current,
  emit,
  disabled,
  id,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
  "aria-required": ariaRequired,
  className,
}: SwatchRowProps) {
  // The swatch the value is, in the palette's own spelling: `#F80` picks the `#ff8800` swatch.
  const chosenSwatch = palette.find((color) => sameColor(current, color));
  const roving = useRovingFocus({ current: chosenSwatch, onMove: emit, disabled });
  // The group the swatches are radios *of*. A `radio` with no `radiogroup` around it is an
  // incomplete control to an assistive technology and an axe violation on web, and the role is
  // the same word on both platforms.
  return (
    <div
      role="radiogroup"
      id={id}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      // What react-native has no prop for, in the spelling the web reads.
      {...{
        ...(ariaDescribedBy === undefined ? {} : { "aria-describedby": ariaDescribedBy }),
        ...(ariaInvalid === undefined ? {} : { "aria-invalid": ariaInvalid }),
        ...(ariaRequired === undefined ? {} : { "aria-required": ariaRequired }),
        ...(disabled ? { "aria-disabled": true } : {}),
      }}
      className={cn(
        "cube-rn-view",
        "flex-row flex-wrap gap-1",
        disabled && "opacity-50",
        className,
      )}
    >
      {palette.map((color) => (
        <Swatch
          key={color}
          color={color}
          selected={sameColor(current, color)}
          disabled={disabled}
          roving={roving}
          onClick={() => emit(color)}
        />
      ))}
    </div>
  );
}

/** A row of swatches and a hex field for choosing a colour. */
export function ColorPicker({
  value,
  onChange,
  onValueChange,
  onBlur,
  colors,
  swatches,
  placeholder = "#rrggbb",
  hexLabel,
  swatchesLabel,
  clearable = false,
  clearLabel = "Clear",
  disabled = false,
  className,
  contentClassName,
  id,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
  "aria-required": ariaRequired,
}: ColorPickerProps) {
  const fallbackId = useId();
  const inputId = id ?? fallbackId;
  const current = value ?? "";
  const palette = colors ?? swatches ?? COLOR_SWATCHES;
  const emit = (color: string) => {
    onChange?.(color);
    onValueChange?.(color);
  };

  // The hex box's own text. It is not `value`: `#fffaa` is on its way to a colour, not one, and a
  // box bound straight to `value` either hands that to the caller — a form saves it, a swatch
  // background draws nothing — or snaps back on every keystroke that is not yet a colour.
  const [draft, setDraft] = useState(current);
  // Adopt a value that arrives from outside — a swatch, Clear, a form reset — unless it is the
  // colour already typed, in whatever spelling it was typed.
  const [seen, setSeen] = useState(current);
  if (seen !== current) {
    setSeen(current);
    const typed = normalizeHex(draft);
    if (typed !== current && sameColor(typed, current) === false) {
      setDraft(current);
    }
  }

  const onChangeText = (text: string) => {
    setDraft(text);
    const typed = normalizeHex(text);
    // Emptying the box is an answer — the same "no colour" Clear gives — and a whole colour is
    // one. Everything between is a draft, and stays in the box.
    if ((typed === "" || isHexColor(typed)) && typed !== current) {
      emit(typed);
    }
  };

  return (
    <div className={cn("cube-rn-view", "gap-3", className)}>
      <SwatchRow
        palette={palette}
        current={current}
        emit={emit}
        disabled={disabled}
        aria-label={ariaLabel ?? swatchesLabel}
        aria-labelledby={ariaLabelledBy}
        aria-describedby={ariaDescribedBy}
        aria-invalid={ariaInvalid}
        aria-required={ariaRequired}
        className={contentClassName}
      />
      <div className="cube-rn-view flex-row items-center gap-2">
        <Input
          id={inputId}
          aria-label={hexLabel}
          // A format hint rather than a colour by default: the field's job is the colour that
          // is *not* in the row above, so showing one of them would mislead.
          placeholder={placeholder}
          value={draft}
          onChangeText={onChangeText}
          onBlur={() => {
            // A draft left unfinished is not the value, so the box stops claiming it is; a colour
            // typed without its `#` gets it back, so the box reads as what was saved.
            setDraft(current);
            onBlur?.();
          }}
          // Room for a pasted `#rrggbb` with the spaces a design tool copies around it, which
          // `normalizeHex` trims.
          maxLength={9}
          disabled={disabled}
          className="flex-1 font-mono"
        />
        {clearable && current ? (
          <Button
            variant="outline"
            size="sm"
            disabled={disabled}
            onClick={() => emit("")}
            content={clearLabel}
          />
        ) : null}
      </div>
    </div>
  );
}

type ColorSwatchesProps = {
  /** The colour, as `#rgb`/`#rrggbb`. `null` and `""` are both "no colour": no swatch is chosen. */
  value?: string | null | undefined;
  /** Called with the swatch pressed, or the one an arrow key moved to. */
  onValueChange?: ((color: string) => void) | undefined;
  /**
   * The colours to offer. Defaults to `COLOR_SWATCHES`. A `value` that is a colour but is not one
   * of them is offered after them, so a colour set some other way still shows as chosen.
   */
  colors?: readonly string[] | undefined;
  /** `colors`, under `ColorPicker`'s other name for it. `colors` wins when both are given. */
  swatches?: readonly string[] | undefined;
  /** Blocks every swatch. */
  disabled?: boolean | undefined;
  /** On the row of swatches, which is the whole control. */
  className?: string | undefined;
  /** The row's id, for a field that points at the control by id. */
  id?: string | undefined;
  /** The row's name. */
  "aria-label"?: string | undefined;
  /** The row's name, by reference: a field's title under `asGroup`. */
  "aria-labelledby"?: string | undefined;
  /** Web only: native has no description relation. */
  "aria-describedby"?: string | undefined;
  /** Web only. */
  "aria-invalid"?: boolean | "true" | "false" | undefined;
  /** Web only. */
  "aria-required"?: boolean | "true" | "false" | undefined;
};

/**
 * The swatch row alone: a colour chosen from a fixed palette, with no hex field under it.
 *
 * For a colour that has to be one of the app's own — the chart palette a category is drawn in —
 * where a typed hex is a colour the charts cannot tell from their neighbours. It is not
 * `ColorPicker` with the field turned off: without the field there is no box for a `<label>` to
 * name, so the row is the whole control and a field names it as a group (`asGroup`).
 *
 * ```tsx
 * <ColorSwatches value={color} onValueChange={setColor} colors={CHART_COLORS} aria-label="Colour" />
 * ```
 */
export function ColorSwatches({
  value,
  onValueChange,
  colors,
  swatches,
  disabled = false,
  className,
  ...aria
}: ColorSwatchesProps) {
  const current = value ?? "";
  const listed = colors ?? swatches ?? COLOR_SWATCHES;
  // A value set elsewhere — an import, an API that takes any string — is offered beside the
  // palette rather than dropped: with no hex field to show it, it would be invisible, and the
  // first swatch pressed would recolour the thing without anyone seeing what it was.
  const offPalette =
    isHexColor(current) && listed.some((color) => sameColor(current, color)) === false;
  const palette = offPalette ? [...listed, current] : listed;
  return (
    <SwatchRow
      {...aria}
      palette={palette}
      current={current}
      emit={(color) => onValueChange?.(color)}
      disabled={disabled}
      className={className}
    />
  );
}

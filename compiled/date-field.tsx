/**
 * Copied from `registry/web/date-field.tsx` by `scripts/rn2web`.
 * Do not edit — edit the source and re-run `npm run compile`.
 *
 * This is level 4 of the plan: the item has a hand-written web half, so nothing was generated. The
 * same passes still ran over it, and for a file already written against the DOM they find nothing
 * to do beyond pointing its sibling imports at the web tree. That is deliberate — running one
 * pipeline over the whole output tree is what guarantees a hand-written half and a compiled one
 * speak the same prop vocabulary, instead of the two drifting where nobody is looking.
 */

import type { ComponentProps } from "react";
import { type Day, dayOf, dayToDate, parseDay } from "@/lib/day";
import {
  bindToForm,
  type FieldProps,
  splitProps,
  useFieldContext,
  useFieldError,
} from "./app-form";
import {
  combineDateAndTime,
  DatePicker,
  type DateRange,
  DateRangePicker,
  setTime,
} from "./date-picker";
import { FormField } from "./form-field";

type WiredAway =
  | "id"
  | "value"
  | "onValueChange"
  | "aria-describedby"
  | "aria-invalid"
  | "aria-required";

type DateFieldProps = FieldProps & Omit<ComponentProps<typeof DatePicker>, WiredAway>;

/**
 * The trigger's name by reference: the group's under `asGroup`, the caller's, or else the field's
 * own label.
 *
 * The `<label htmlFor>` alone names the trigger "Due" and drops the date, because a label
 * replaces a button's contents as its name. A reference to the label is one the trigger follows
 * with its own date text, so it is "Due September 15th, 2026" (#571). The label still points at
 * the trigger, so pressing it opens the calendar as it did.
 */
function labelledBy(
  wired: { "aria-labelledby": string | undefined },
  control: { "aria-labelledby"?: string | undefined },
  labelId: string | undefined,
) {
  return wired["aria-labelledby"] ?? control["aria-labelledby"] ?? labelId;
}

function BoundDateField(props: DateFieldProps) {
  const [fieldProps, control] = splitProps(props);
  const field = useFieldContext<Date | null>();
  const error = useFieldError();

  return (
    <FormField
      {...fieldProps}
      error={error}
      controlSlot={(wired, { labelId }) => (
        <DatePicker
          {...control}
          {...wired}
          aria-labelledby={labelledBy(wired, control, labelId)}
          value={field.state.value ?? null}
          onValueChange={(next) => {
            field.handleChange(next);
            field.handleBlur();
          }}
        />
      )}
    />
  );
}

/** `DatePicker`'s props but the time: a day has none. */
type DayFieldProps = FieldProps & Omit<ComponentProps<typeof DatePicker>, WiredAway | "showTime">;

function BoundDayField(props: DayFieldProps) {
  const [fieldProps, control] = splitProps(props);
  const field = useFieldContext<Day | null>();
  const error = useFieldError();
  // Anything that is not a day on the calendar — `""` from a fresh form, a stale `2026-02-31` —
  // is drawn as no day rather than thrown at `dayToDate`.
  const day = parseDay(field.state.value);

  return (
    <FormField
      {...fieldProps}
      error={error}
      controlSlot={(wired, { labelId }) => (
        <DatePicker
          {...control}
          {...wired}
          aria-labelledby={labelledBy(wired, control, labelId)}
          value={day === undefined ? null : dayToDate(day)}
          onValueChange={(next) => {
            // The calendar hands back the picked day's local midnight, so the local day is the one
            // the reader pressed.
            field.handleChange(next === null ? null : (dayOf(next) ?? null));
            field.handleBlur();
          }}
        />
      )}
    />
  );
}

type DateRangeFieldProps = FieldProps & Omit<ComponentProps<typeof DateRangePicker>, WiredAway>;

function BoundDateRangeField(props: DateRangeFieldProps) {
  const [fieldProps, control] = splitProps(props);
  const field = useFieldContext<DateRange | null>();
  const error = useFieldError();

  return (
    <FormField
      {...fieldProps}
      error={error}
      controlSlot={(wired, { labelId }) => (
        <DateRangePicker
          {...control}
          {...wired}
          aria-labelledby={labelledBy(wired, control, labelId)}
          value={field.state.value ?? null}
          onValueChange={(next) => {
            field.handleChange(next);
            field.handleBlur();
          }}
        />
      )}
    />
  );
}

/**
 * A date, as one line, over a field that holds a `Date`.
 *
 * ```tsx
 * <DateField form={form} name="dueAt" label="Due" showTime />
 * ```
 *
 * `showTime` is the whole of the difference between this and a `DateTimeField`, which is why
 * there is no `DateTimeField`.
 */
export const DateField = bindToForm<DateFieldProps, Date>(BoundDateField, "DateField");

/**
 * A day, as one line, over a field that holds a `YYYY-MM-DD` string (`Day | null`).
 *
 * ```tsx
 * <DayField form={form} name="dueOn" label="Due" />
 * ```
 *
 * The same `DatePicker` as {@link DateField}, over a different value: a day with no time and no
 * zone, as `@/lib/day` holds one and as an API sends one. Its own field rather than a prop on
 * `DateField` for the reason `DateRangeField` is: the value is another type, so `name` is checked
 * against a string field here and a `Date` field there, and a form stops converting both ways
 * between the two. It reads a field's value with `parseDay` and writes the day picked, or `null`
 * on Clear; a day the field cannot be without takes `clearable={false}`.
 */
export const DayField = bindToForm<DayFieldProps, Day>(BoundDayField, "DayField");

/**
 * A start and an end, as one line, over a field that holds a `DateRange`.
 *
 * The narrowing is the point of the split: `<DateField name="window">` over a range field, or
 * `<DateRangeField name="dueAt">` over a `Date`, are both type errors rather than a control that
 * writes the wrong shape into the store and a submit that fails at the API.
 */
export const DateRangeField = bindToForm<DateRangeFieldProps, DateRange>(
  BoundDateRangeField,
  "DateRangeField",
);

export type { DateRange, Day };
// Local bindings rather than `export … from`: the shadcn CLI rewrites import declarations on
// install and leaves re-export declarations alone, so the `from` form would ship a path into
// `control/` that does not exist in a consumer's tree. See AGENTS.md.
export { combineDateAndTime, DatePicker, DateRangePicker, setTime };

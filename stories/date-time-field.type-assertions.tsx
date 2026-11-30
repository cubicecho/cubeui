/**
 * The half of `DateTimeField` and `DayField` a rendered story cannot check: bound with
 * `bindToForm`, each one's `name` is checked against the type it writes, so a `DayField` over a
 * `Date`, or a `DateTimeField` over a `YYYY-MM-DD` string, is a build error.
 *
 * This file is never rendered. It is a test that runs under `tsc --noEmit`, and every
 * `@ts-expect-error` in it fails the build if the error it expects stops happening.
 */

import type { Day } from "../registry/lib/day";
import {
  DateTimeField,
  type DateTimeFieldProps,
  DayField,
  type DayFieldProps,
} from "../registry/ui/date-time-field";
import { bindToForm, useAppForm } from "../registry/ui/form";

const DueAtField = bindToForm<DateTimeFieldProps, Date>(DateTimeField, "DueAtField");
const DueOnField = bindToForm<DayFieldProps, Day>(DayField, "DueOnField");

export function DateTimeFieldTypeAssertions() {
  const form = useAppForm({
    defaultValues: { dueAt: null as Date | null, dueOn: null as Day | null, count: 0 },
    onSubmit: ({ value }) => console.log(value),
  });

  return (
    <>
      <DueAtField form={form} name="dueAt" label="Due" mode="date" clearable />
      <DueOnField form={form} name="dueOn" label="Due" clearable placeholder="No due date" />

      {/* @ts-expect-error a day field holds a string, not a `Date` */}
      <DueOnField form={form} name="dueAt" label="Due" />
      {/* @ts-expect-error a date field holds a `Date`, not a day string */}
      <DueAtField form={form} name="dueOn" label="Due" />
      {/* @ts-expect-error nor a number */}
      <DueOnField form={form} name="count" label="Count" />
      {/* @ts-expect-error a day is always `mode="date"` */}
      <DueOnField form={form} name="dueOn" label="Due" mode="datetime" />
    </>
  );
}

/**
 * The half of the date fields a rendered story cannot check: each one's `name` is checked
 * against the type its picker writes, so a `DayField` over a `Date`, or a `DateField` over a
 * `YYYY-MM-DD` string, is a build error rather than a form that converts between the two.
 *
 * This file is never rendered. It is a test that runs under `tsc --noEmit`, and every
 * `@ts-expect-error` in it fails the build if the error it expects stops happening.
 */

import { useAppForm } from "@/components/app-form";
import {
  DateField,
  type DateRange,
  DateRangeField,
  type Day,
  DayField,
} from "@/components/date-field";

export function DateFieldTypeAssertions() {
  const form = useAppForm({
    defaultValues: {
      dueAt: null as Date | null,
      dueOn: "" as Day,
      startsOn: null as Day | null,
      window: null as DateRange | null,
      count: 0,
    },
    onSubmit: ({ value }) => console.log(value),
  });

  return (
    <>
      <DateField form={form} name="dueAt" label="Due" showTime />
      <DayField form={form} name="dueOn" label="Due" clearable={false} />
      <DayField form={form} name="startsOn" label="Starts" format="PP" />
      <DateRangeField form={form} name="window" label="Window" />

      {/* @ts-expect-error a day field holds a string, not a `Date` */}
      <DayField form={form} name="dueAt" label="Due" />
      {/* @ts-expect-error a date field holds a `Date`, not a day string */}
      <DateField form={form} name="dueOn" label="Due" />
      {/* @ts-expect-error nor a number */}
      <DayField form={form} name="count" label="Count" />
      {/* @ts-expect-error a day has no time */}
      <DayField form={form} name="dueOn" label="Due" showTime />
    </>
  );
}

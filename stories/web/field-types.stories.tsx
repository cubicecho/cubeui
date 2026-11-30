import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import {
  ComboboxField,
  InputField,
  NumberField,
  SelectField,
  useAppForm,
} from "@/components/app-form";
import { DateField, DateRangeField, type Day, DayField } from "@/components/date-field";
import type { DateRange } from "@/components/date-picker";
import { Button } from "@/components/ui/button";

const LISTS = [
  { value: "inbox", label: "Inbox" },
  { value: "work", label: "Work" },
];

const TAGS = [
  { value: "urgent", label: "Urgent", color: "#dc2626" },
  { value: "later", label: "Later" },
  { value: "review", label: "Review" },
];

type Values = {
  title: string;
  minutes: number | null;
  list: string;
  tags: string[];
  dueAt: Date | null;
  window: DateRange | null;
};

/**
 * The six field types every one of these apps has, each as one line, each over a field whose
 * type the compiler checked.
 */
function TaskForm({
  loading = false,
  onSubmit,
}: {
  loading?: boolean;
  onSubmit?: (value: Values) => void;
}) {
  const form = useAppForm({
    defaultValues: {
      title: "",
      minutes: 25,
      list: "",
      tags: [],
      dueAt: null,
      window: null,
    } as Values,
    onSubmit: ({ value }) => onSubmit?.(value),
  });

  return (
    <form
      className="grid w-[520px] gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        form.handleSubmit();
      }}
    >
      <InputField form={form} name="title" label="Title" required loading={loading} />
      <NumberField
        form={form}
        name="minutes"
        label="Minutes"
        loading={loading}
        min={0}
        step={5}
        description="How long you expect it to take."
        validators={{
          // `value` is `number | null` here, not `string` — the narrowing is the point.
          onChange: ({ value }) =>
            value != null && value > 480 ? "That is a whole day" : undefined,
        }}
      />
      <SelectField form={form} name="list" label="List" options={LISTS} loading={loading} />
      <ComboboxField
        multiple
        form={form}
        name="tags"
        label="Tags"
        options={TAGS}
        loading={loading}
      />
      <DateField form={form} name="dueAt" label="Due" showTime loading={loading} />
      <DateRangeField form={form} name="window" label="Window" loading={loading} />

      <form.AppForm>
        <form.SubmitButton />
      </form.AppForm>
      <Button type="button" variant="outline" content="Cancel" />
    </form>
  );
}

const meta = {
  title: "Forms/FieldTypes",
  component: TaskForm,
  parameters: { layout: "centered" },
} satisfies Meta<typeof TaskForm>;

export default meta;
type Story = StoryObj<typeof meta>;

function CountForm() {
  const form = useAppForm({
    defaultValues: { count: null as number | null },
    onSubmit: () => {},
  });
  return (
    <div className="grid w-[320px] gap-4">
      <NumberField form={form} name="count" label="Count" integer />
      <form.Subscribe selector={(state) => state.values.count}>
        {(count) => <output aria-label="Stored">{String(count)}</output>}
      </form.Subscribe>
    </div>
  );
}

/** `integer` (#333): the digits keypad, a step of 1, and a fraction stores `null`. */
export const WholeNumbers: Story = {
  args: {},
  render: () => <CountForm />,
  play: async ({ canvas }) => {
    const count = canvas.getByLabelText("Count");
    await expect(count).toHaveAttribute("inputmode", "numeric");
    await expect(count).toHaveAttribute("step", "1");
    await userEvent.type(count, "7");
    await expect(canvas.getByLabelText("Stored")).toHaveTextContent("7");
    await userEvent.clear(count);
    await userEvent.type(count, "2.5");
    await expect(canvas.getByLabelText("Stored")).toHaveTextContent("null");
  },
};

/** The form as it opens: each field shows its default value. */
export const Default: Story = {
  args: {},
  play: async ({ canvas }) => {
    expect(canvas.getByLabelText(/^Title/)).toHaveValue("");
    expect(canvas.getByLabelText(/^Minutes/)).toHaveDisplayValue("25");
    expect(canvas.getByRole("button", { name: "Save" })).toBeVisible();
  },
};

/**
 * The reason each of these goes through `FormField` rather than being drawn at the call site:
 * every one of them is a control its label actually points at. The three date pickers and the
 * hand-rolled combobox this replaces all render a `<Label>` with no `htmlFor`, so all four are
 * unlabelled controls sitting next to some text.
 */
export const EveryFieldIsLabelled: Story = {
  args: {},
  play: async ({ canvas }) => {
    for (const name of ["Title", "Minutes", "List", "Tags", "Due", "Window"]) {
      expect(canvas.getByLabelText(new RegExp(`^${name}`))).toBeVisible();
    }
  },
};

/** And the popover controls are named through the same wiring the inputs use. */
export const ThePopoverFieldsAreRealControls: Story = {
  args: {},
  play: async ({ canvas }) => {
    expect(canvas.getByLabelText(/^Tags/)).toHaveAttribute("data-slot", "combobox-trigger");
    expect(canvas.getByLabelText(/^Due/)).toHaveAttribute("data-slot", "date-picker-trigger");
    expect(canvas.getByLabelText(/^Window/)).toHaveAttribute("data-slot", "date-picker-trigger");
  },
};

/**
 * The bug under the fingers. Coercing on every keystroke and rendering the number back makes a
 * decimal point unreachable: the store rounds `1.` to `1`, React re-renders `"1"`, and `4.05`
 * cannot be typed at all.
 */
export const ADecimalCanBeTyped: Story = {
  args: {},
  play: async ({ canvas }) => {
    const minutes = canvas.getByLabelText(/^Minutes/);
    await userEvent.clear(minutes);
    await userEvent.type(minutes, "4.05");
    expect(minutes).toHaveValue(4.05);
  },
};

/** Empty is nothing, not zero — otherwise a cleared box passes a "must be set" validator. */
export const ClearingANumberIsNotZero: Story = {
  args: { onSubmit: () => {} },
  play: async ({ canvas }) => {
    const minutes = canvas.getByLabelText(/^Minutes/);
    await userEvent.clear(minutes);
    expect(minutes).toHaveValue(null);
  },
};

/** Choosing a tag writes into the array behind the field, and the trigger shows what is in it. */
export const ChoosingATagFillsTheField: Story = {
  args: {},
  play: async ({ canvas }) => {
    const tags = canvas.getByLabelText(/^Tags/);

    await userEvent.click(tags);
    await userEvent.click(await screen.findByRole("option", { name: /Urgent/ }));
    await userEvent.click(screen.getByRole("option", { name: /Review/ }));
    await userEvent.keyboard("{Escape}");

    await waitFor(() => {
      expect(within(tags).getByText("Urgent")).toBeVisible();
    });
    expect(within(tags).getByText("Review")).toBeVisible();
  },
};

/**
 * One flag, six fields, including the three that are popovers — the hand-written forms kept a
 * second skeleton copy of the layout, and it drifted from the real one every time.
 */
export const Loading: Story = {
  args: { loading: true },
  play: async ({ canvasElement }) => {
    expect(canvasElement.querySelectorAll("[data-slot=form-field-skeleton]")).toHaveLength(6);
    expect(canvasElement.textContent).toContain("Window");
  },
};

function RequiredDateForm() {
  const form = useAppForm({
    defaultValues: { dueAt: null as Date | null, window: null as DateRange | null },
    onSubmit: () => {},
  });
  return (
    <div className="grid w-[320px] gap-4">
      <DateField form={form} name="dueAt" label="Due" required description="The day it is owed." />
      <DateRangeField form={form} name="window" label="Window" required />
    </div>
  );
}

/**
 * `required` on a picker: a `<button>` may not carry `aria-required` (axe's `aria-allowed-attr`),
 * so the trigger is described as required instead, beside the field's own description.
 */
export const RequiredDate: Story = {
  args: {},
  render: () => <RequiredDateForm />,
  play: async ({ canvas }) => {
    const due = canvas.getByRole("button", { name: /Due/ });
    await expect(due).not.toHaveAttribute("aria-required");
    await expect(due).toHaveAccessibleDescription("The day it is owed. Required");
    const window = canvas.getByRole("button", { name: /Window/ });
    await expect(window).not.toHaveAttribute("aria-required");
    await expect(window).toHaveAccessibleDescription("Required");
  },
};

function DayForm() {
  const form = useAppForm({
    defaultValues: {
      dueAt: new Date(2026, 8, 3, 14, 30) as Date | null,
      dueOn: "2026-09-03" as Day | null,
    },
    onSubmit: () => {},
  });
  return (
    <div className="grid w-[320px] gap-4">
      <DateField form={form} name="dueAt" label="Due at" />
      <DayField form={form} name="dueOn" label="Due on" />
      <form.Subscribe selector={(state) => state.values.dueOn}>
        {(dueOn) => <output aria-label="Stored day">{String(dueOn)}</output>}
      </form.Subscribe>
    </div>
  );
}

/**
 * The trigger is named by the label **and** the date (#571): a screen reader hears "Due on
 * September 3rd, 2026", where the `<label htmlFor>` alone made it "Due on" and dropped the date.
 */
export const ADateFieldIsNamedByItsDate: Story = {
  args: {},
  render: () => <DayForm />,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Due at September 3rd, 2026" })).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Due on September 3rd, 2026" })).toBeVisible();
    // The label still points at the trigger.
    await expect(canvas.getByLabelText(/^Due on/)).toHaveAttribute(
      "data-slot",
      "date-picker-trigger",
    );
  },
};

/**
 * `DayField` holds a `YYYY-MM-DD` string: it reads one, writes the day picked as one, and writes
 * `null` on Clear — no conversion at the call site.
 */
export const ADayFieldHoldsADayString: Story = {
  args: {},
  render: () => <DayForm />,
  play: async ({ canvas }) => {
    const stored = () => canvas.getByLabelText("Stored day");
    const trigger = () => canvas.getByRole("button", { name: /^Due on/ });
    await expect(trigger()).toHaveTextContent("September 3rd, 2026");

    await userEvent.click(trigger());
    await userEvent.click(within(await screen.findByRole("dialog")).getByText("15"));
    await waitFor(() => expect(stored()).toHaveTextContent("2026-09-15"));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await expect(trigger()).toHaveAccessibleName("Due on September 15th, 2026");

    await userEvent.click(trigger());
    await userEvent.click(
      within(await screen.findByRole("dialog")).getByRole("button", { name: /Clear/ }),
    );
    await waitFor(() => expect(stored()).toHaveTextContent("null"));
    await expect(trigger()).toHaveAccessibleName("Due on Pick a date");
  },
};

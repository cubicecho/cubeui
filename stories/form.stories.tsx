import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ComponentProps, useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { ColorField as CompiledColorField } from "../compiled/color-picker-field";
import { ComboboxField as CompiledComboboxField } from "../compiled/combobox-field";
import {
  DateTimeField as CompiledDateTimeField,
  DayField as CompiledDayField,
} from "../compiled/date-time-field";
import {
  FieldRow as CompiledFieldRow,
  Form as CompiledForm,
  createAppForm as compiledCreateAppForm,
} from "../compiled/form";
import { SegmentedField as CompiledSegmentedField } from "../compiled/segmented-field";
import { ColorField as NativeColorField } from "../registry/ui/color-picker-field";
import { ComboboxField as NativeComboboxField } from "../registry/ui/combobox-field";
import {
  DateTimeField as NativeDateTimeField,
  DayField as NativeDayField,
} from "../registry/ui/date-time-field";
import {
  FieldRow as NativeFieldRow,
  Form as NativeForm,
  type SubmitButton as NativeSubmitButton,
  createAppForm as nativeCreateAppForm,
} from "../registry/ui/form";
import { SegmentedField as NativeSegmentedField } from "../registry/ui/segmented-field";
import { SELECT_SEPARATOR_CLASS } from "../registry/ui/select-base";
import { SideBySide } from "./side-by-side";
import { tokenColor } from "./token-color";

/**
 * The native form hook — issue #115. `useAppForm` with every bound field on `field.*`, the heavy
 * two added by `createAppForm`, on both halves: react-native-web on the left, the compiled DOM on
 * the right. What is asserted is what a screen reader hears — the date in the trigger's name, a
 * name on the swatch row — and that `SubmitButton`'s `disabled` only ever tightens the guard.
 */
const meta = { title: "RN Parity/Form" } satisfies Meta;
export default meta;
type Story = StoryObj;

const SWATCHES = ["#ef4444", "#22c55e", "#3b82f6"];

const native = nativeCreateAppForm({
  DateTimeField: NativeDateTimeField,
  DayField: NativeDayField,
  ColorField: NativeColorField,
  ComboboxField: NativeComboboxField,
  SegmentedField: NativeSegmentedField,
});
const compiled = compiledCreateAppForm({
  DateTimeField: CompiledDateTimeField,
  DayField: CompiledDayField,
  ColorField: CompiledColorField,
  ComboboxField: CompiledComboboxField,
  SegmentedField: CompiledSegmentedField,
});

type Kit = { useAppForm: typeof native.useAppForm; Form: typeof NativeForm };

function TodoForm({
  kit,
  blocked,
  requireChanges,
}: {
  kit: Kit;
  blocked?: boolean | undefined;
  requireChanges?: boolean | undefined;
}) {
  const { useAppForm, Form } = kit;
  const form = useAppForm({
    defaultValues: {
      title: "",
      done: false,
      notify: true,
      due: new Date(2026, 8, 15) as Date | null,
      color: "#3b82f6",
    },
    onSubmit: () => {},
  });
  return (
    <form.AppForm>
      <Form className="flex flex-col gap-4">
        <form.AppField
          name="title"
          validators={{ onChange: ({ value }) => (value.trim() ? undefined : "Title is required") }}
        >
          {(field) => (
            <field.InputField label="Title" description="What needs to be done." required />
          )}
        </form.AppField>
        <form.AppField name="done">{(field) => <field.CheckboxField label="Done" />}</form.AppField>
        <form.AppField name="notify">
          {(field) => <field.SwitchField label="Notify" description="A reminder on the day." />}
        </form.AppField>
        <form.AppField name="due">
          {(field) => <field.DateTimeField label="Due" mode="date" clearable />}
        </form.AppField>
        <form.AppField name="color">
          {(field) => <field.ColorField label="Colour" swatches={SWATCHES} />}
        </form.AppField>
        <form.SubmitButton createLabel="Save" disabled={blocked} requireChanges={requireChanges} />
      </Form>
    </form.AppForm>
  );
}

const NATIVE: Kit = { useAppForm: native.useAppForm, Form: NativeForm };

// The compiled module is the same source through the compiler; its refs are DOM elements.
const COMPILED = { useAppForm: compiled.useAppForm, Form: CompiledForm } as unknown as Kit;

function halves(canvasElement: HTMLElement) {
  const sections = Array.from(canvasElement.querySelectorAll("section"));
  if (sections.length !== 2) {
    throw new Error("both halves should render");
  }
  return sections.map((section) => within(section));
}

/** Every field on `field.*`, each named by its label without the caller naming the control. */
export const Fields: Story = {
  render: () => (
    <SideBySide native={<TodoForm kit={NATIVE} />} compiled={<TodoForm kit={COMPILED} />} />
  ),
  play: async ({ canvasElement }) => {
    for (const half of halves(canvasElement)) {
      // The hint line and `required` reach a text field too (#238).
      const title = half.getByRole("textbox", { name: "Title" });
      await expect(title).toHaveAccessibleDescription("What needs to be done.");
      await expect(title).toHaveAttribute("aria-required", "true");
      await expect(half.getByRole("checkbox", { name: "Done" })).toBeInTheDocument();
      await expect(half.getByRole("switch", { name: "Notify" })).toBeInTheDocument();
      // `asGroup`: the label and then the date, not the label alone.
      await expect(
        half.getByRole("button", { name: "Due September 15th, 2026" }),
      ).toBeInTheDocument();
      // The swatch row is a radiogroup, which a `<label>` cannot name; the label's id does.
      await expect(half.getByRole("radiogroup", { name: "Colour" })).toBeInTheDocument();
      await expect(half.getByRole("button", { name: "Save" })).toBeEnabled();
    }
  },
};

function DayForm({ kit }: { kit: Kit }) {
  const { useAppForm, Form } = kit;
  const form = useAppForm({
    defaultValues: { dueOn: "2026-09-03" as string | null },
    onSubmit: () => {},
  });
  return (
    <form.AppForm>
      <Form className="flex flex-col gap-4">
        <form.AppField name="dueOn">
          {(field) => <field.DayField label="Due on" clearable placeholder="No due date" />}
        </form.AppField>
        <form.Subscribe selector={(state) => state.values.dueOn}>
          {(dueOn) => <output aria-label="Stored day">{String(dueOn)}</output>}
        </form.Subscribe>
      </Form>
    </form.AppForm>
  );
}

/**
 * `DayField` holds a `YYYY-MM-DD` string (#571): it reads one, writes the day picked as one and
 * `null` on Clear, so a form keeps the day an API sends and converts nothing.
 */
export const ADayFieldHoldsADayString: Story = {
  render: () => (
    <SideBySide native={<DayForm kit={NATIVE} />} compiled={<DayForm kit={COMPILED} />} />
  ),
  play: async ({ canvasElement }) => {
    const body = within(document.body);
    for (const half of halves(canvasElement)) {
      const stored = () => half.getByRole("status", { name: "Stored day" });
      const trigger = () => half.getByRole("button", { name: /^Due on/ });
      await expect(trigger()).toHaveAccessibleName("Due on September 3rd, 2026");

      await userEvent.click(trigger());
      await userEvent.click(
        within(await body.findByRole("dialog", { name: "No due date" })).getByText("15"),
      );
      await waitFor(() => expect(stored()).toHaveTextContent("2026-09-15"));
      await waitFor(() => expect(body.queryByRole("dialog")).toBeNull());
      await expect(trigger()).toHaveAccessibleName("Due on September 15th, 2026");

      await userEvent.click(trigger());
      await userEvent.click(
        within(await body.findByRole("dialog")).getByRole("button", { name: /Clear/ }),
      );
      await waitFor(() => expect(stored()).toHaveTextContent("null"));
      await waitFor(() => expect(body.queryByRole("dialog")).toBeNull());
      await expect(trigger()).toHaveAccessibleName("Due on No due date");
    }
  },
};

/** Silent until a submit, then an alert, `aria-invalid`, and a Save that cannot be pressed again. */
export const Errors: Story = {
  render: () => (
    <SideBySide native={<TodoForm kit={NATIVE} />} compiled={<TodoForm kit={COMPILED} />} />
  ),
  play: async ({ canvasElement }) => {
    for (const half of halves(canvasElement)) {
      const title = half.getByRole("textbox", { name: "Title" });
      await expect(half.queryByRole("alert")).toBeNull();

      await userEvent.click(half.getByRole("button", { name: "Save" }));
      await waitFor(() => expect(half.getByRole("alert")).toHaveTextContent("Title is required"));
      await expect(title).toHaveAttribute("aria-invalid", "true");
      await expect(half.getByRole("button", { name: "Save" })).toBeDisabled();
      // Two lines of the field's text, 4px apart as in the heading rhythm, where they were the 8px
      // the control keeps from them (#485).
      const description = half.getByText("What needs to be done.").getBoundingClientRect();
      const alert = half.getByRole("alert").getBoundingClientRect();
      await expect(alert.top - description.bottom).toBeCloseTo(4, 0);

      await userEvent.type(title, "Buy milk");
      await waitFor(() => expect(half.queryByRole("alert")).toBeNull());
      await expect(half.getByRole("button", { name: "Save" })).toBeEnabled();
    }
  },
};

/** A reason the store cannot know disables a valid form. */
export const DisabledFromOutside: Story = {
  render: () => (
    <SideBySide
      native={<TodoForm kit={NATIVE} blocked />}
      compiled={<TodoForm kit={COMPILED} blocked />}
    />
  ),
  play: async ({ canvasElement }) => {
    for (const half of halves(canvasElement)) {
      await expect(half.getByRole("button", { name: "Save" })).toBeDisabled();
    }
  },
};

/** `disabled={false}` is OR-ed, not an override: an invalid form stays disabled. */
export const DisabledFalseCannotEnable: Story = {
  render: () => (
    <SideBySide
      native={<TodoForm kit={NATIVE} blocked={false} />}
      compiled={<TodoForm kit={COMPILED} blocked={false} />}
    />
  ),
  play: async ({ canvasElement }) => {
    for (const half of halves(canvasElement)) {
      await userEvent.click(half.getByRole("button", { name: "Save" }));
      await waitFor(() => expect(half.getByRole("alert")).toBeInTheDocument());
      await expect(half.getByRole("button", { name: "Save" })).toBeDisabled();
    }
  },
};

function LockedForm({ kit }: { kit: Kit }) {
  const { useAppForm, Form } = kit;
  const form = useAppForm({
    defaultValues: { title: "Buy milk", done: false, notify: true, due: null as Date | null },
    onSubmit: () => {},
  });
  return (
    <form.AppForm>
      <Form className="flex flex-col gap-4">
        <form.AppField name="title">
          {(field) => <field.InputField label="Title" description="Set by the board." disabled />}
        </form.AppField>
        <form.AppField name="done">
          {(field) => (
            <field.CheckboxField label="Done" description="Closed tasks only." disabled />
          )}
        </form.AppField>
        <form.AppField name="notify">
          {(field) => <field.SwitchField label="Notify" description="Ask an admin." disabled />}
        </form.AppField>
        <form.AppField name="due">
          {(field) => (
            <field.DateTimeField label="Due" description="Fixed." mode="date" clearable disabled />
          )}
        </form.AppField>
      </Form>
    </form.AppForm>
  );
}

/**
 * A disabled field fades as one (#466): `disabled` on a bound field reaches the control and fades
 * the label and the description with it, on both halves. The label used to stay at full ink over
 * a faded control, and `DateTimeField` had no `disabled` to pass.
 */
export const DisabledFieldsFadeAsOne: Story = {
  render: () => (
    <SideBySide native={<LockedForm kit={NATIVE} />} compiled={<LockedForm kit={COMPILED} />} />
  ),
  play: async ({ canvasElement }) => {
    const opacity = (el: Element) => getComputedStyle(el).opacity;
    for (const half of halves(canvasElement)) {
      for (const words of ["Title", "Done", "Notify", "Due"]) {
        await expect(opacity(half.getByText(words))).toBe("0.5");
      }
      for (const words of ["Set by the board.", "Closed tasks only.", "Ask an admin.", "Fixed."]) {
        await expect(opacity(half.getByText(words))).toBe("0.5");
      }
      await expect(half.getByRole("textbox", { name: "Title" })).toBeDisabled();
      await expect(half.getByRole("checkbox", { name: "Done" })).toBeDisabled();
      await expect(half.getByRole("switch", { name: "Notify" })).toBeDisabled();
      await expect(half.getByRole("button", { name: /^Due/ })).toBeDisabled();
    }
  },
};

/**
 * `requireChanges` (#328): Save waits for a change, and a change undone puts it back — the store's
 * `isDefaultValue`, which `isDirty` is not.
 */
export const RequireChanges: Story = {
  render: () => (
    <SideBySide
      native={<TodoForm kit={NATIVE} requireChanges />}
      compiled={<TodoForm kit={COMPILED} requireChanges />}
    />
  ),
  play: async ({ canvasElement }) => {
    for (const half of halves(canvasElement)) {
      const save = half.getByRole("button", { name: "Save" });
      const done = half.getByRole("checkbox", { name: "Done" });
      await expect(save).toBeDisabled();

      await userEvent.click(done);
      await waitFor(() => expect(save).toBeEnabled());

      await userEvent.click(done);
      await waitFor(() => expect(save).toBeDisabled());
    }
  },
};

function OneSubmit({
  kit,
  pending = false,
  ...submit
}: { kit: Kit; pending?: boolean } & ComponentProps<typeof NativeSubmitButton>) {
  const form = kit.useAppForm({
    defaultValues: { title: "Buy milk", done: false, notify: true, due: null, color: "" },
    // A submit that never settles holds the button mid-flight for as long as the story looks.
    onSubmit: () => (pending ? new Promise<void>(() => {}) : undefined),
  });
  return (
    <form.AppForm>
      <form.SubmitButton {...submit} />
    </form.AppForm>
  );
}

function Submits({ kit }: { kit: Kit }) {
  return (
    <div className="flex flex-row flex-wrap gap-2">
      <OneSubmit kit={kit} />
      <OneSubmit kit={kit} isEdit={false} />
      <OneSubmit kit={kit} isEdit />
      <OneSubmit kit={kit} pending isEdit={false} createLabel="Add task" loadingLabel="Adding…" />
      <OneSubmit kit={kit} pending createLabel="Rename" savingLabel="Renaming…" />
    </div>
  );
}

/**
 * One `SubmitButton` API on both halves (#478): `createLabel` and `editLabel` chosen by `isEdit`,
 * `loadingLabel` while it runs, and `positive` either way, where a create form's was `info`. Left
 * without `isEdit` it says "Save", true of a create form and an edit form alike; it said "Create".
 * `savingLabel` still works, for one release.
 */
export const CreateAndEditLabels: Story = {
  render: () => (
    <SideBySide native={<Submits kit={NATIVE} />} compiled={<Submits kit={COMPILED} />} />
  ),
  play: async ({ canvasElement }) => {
    const sections = Array.from(canvasElement.querySelectorAll("section"));
    await expect(sections).toHaveLength(2);
    for (const section of sections) {
      const half = within(section);
      const positive = tokenColor("positive", { inside: section });
      for (const name of ["Save", "Create", "Save changes", "Add task", "Rename"]) {
        const button = half.getByRole("button", { name });
        await expect(getComputedStyle(button).backgroundColor).toBe(positive);
      }

      await userEvent.click(half.getByRole("button", { name: "Add task" }));
      await waitFor(() => expect(half.getByRole("button", { name: "Adding…" })).toBeDisabled());
      await userEvent.click(half.getByRole("button", { name: "Rename" }));
      await waitFor(() => expect(half.getByRole("button", { name: "Renaming…" })).toBeDisabled());
    }
  },
};

type RowKit = Kit & { FieldRow: typeof NativeFieldRow };

function NameForm({ kit }: { kit: RowKit }) {
  const { useAppForm, Form, FieldRow } = kit;
  const form = useAppForm({
    defaultValues: { first: "", last: "", middle: "" },
    onSubmit: () => {},
  });
  const hasMiddle = false;
  return (
    <form.AppForm>
      <Form className="flex flex-col gap-4">
        <FieldRow
          contentSlot={
            <>
              <form.AppField name="first">
                {(field) => <field.InputField label="First name" />}
              </form.AppField>
              {hasMiddle && (
                <form.AppField name="middle">
                  {(field) => <field.InputField label="Middle name" />}
                </form.AppField>
              )}
              <form.AppField name="last">
                {(field) => <field.InputField label="Last name" />}
              </form.AppField>
            </>
          }
        />
      </Form>
    </form.AppForm>
  );
}

/**
 * `FieldRow` takes `contentSlot`, as the web one does (#280): the fragment is opened into a cell
 * per field, so the two share a line, and the field that rendered nothing left no cell behind.
 */
export const Row: Story = {
  render: () => (
    <SideBySide
      native={<NameForm kit={{ ...NATIVE, FieldRow: NativeFieldRow }} />}
      compiled={
        <NameForm
          kit={{ ...COMPILED, FieldRow: CompiledFieldRow as unknown as typeof NativeFieldRow }}
        />
      }
    />
  ),
  play: async ({ canvasElement }) => {
    for (const half of halves(canvasElement)) {
      const first = half.getByRole("textbox", { name: "First name" });
      const last = half.getByRole("textbox", { name: "Last name" });
      const a = first.getBoundingClientRect();
      const b = last.getBoundingClientRect();
      await expect(Math.round(a.top)).toBe(Math.round(b.top));
      await expect(b.left).toBeGreaterThan(a.right);
      // Equal cells, so nothing sits in a third one.
      await expect(Math.round(a.width)).toBe(Math.round(b.width));
    }
  },
};

const TYPES = [
  { label: "Friend", value: "friend" },
  { label: "Colleague", value: "colleague" },
];

function RelationshipForm({ kit }: { kit: Kit }) {
  const { useAppForm, Form } = kit;
  const [types, setTypes] = useState(TYPES);
  const form = useAppForm({
    defaultValues: { type: "", role: "" },
    onSubmit: () => {},
  });
  return (
    <form.AppForm>
      <Form className="flex flex-col gap-4">
        <form.AppField name="type">
          {(field) => <field.SelectField label="Type" options={types} placeholder="Pick a type" />}
        </form.AppField>
        <form.AppField name="role">
          {(field) => (
            <field.SelectField label="Role" options={[]} placeholder="No roles yet" disabled />
          )}
        </form.AppField>
        <form.Subscribe selector={(state) => state.values.type}>
          {(type) => <output aria-label="Stored type">{type}</output>}
        </form.Subscribe>
        <button type="button" onClick={() => form.setFieldValue("type", "mentor")}>
          Create and pick
        </button>
        <button
          type="button"
          onClick={() => setTypes([...TYPES, { label: "Mentor", value: "mentor" }])}
        >
          Refetch
        </button>
      </Form>
    </form.AppForm>
  );
}

/**
 * `SelectField` takes `disabled`, and keeps a value its list does not hold yet (#278). The second
 * is the dialog that creates an option and picks it before the refetch lands: inside a `<form>`
 * the web select used to hand `""` back for a value with no item, so the field cleared itself and
 * its validator fired a moment before the option arrived.
 */
export const SelectKeepsAValueAheadOfItsOption: Story = {
  render: () => (
    <SideBySide
      native={<RelationshipForm kit={NATIVE} />}
      compiled={<RelationshipForm kit={COMPILED} />}
    />
  ),
  play: async ({ canvasElement }) => {
    for (const half of halves(canvasElement)) {
      // Named by its label, which is the wiring landing on the trigger and not on the root.
      const role = half.getByLabelText("Role");
      await expect(role).toHaveTextContent("No roles yet");
      await expect(role).toBeDisabled();

      await userEvent.click(half.getByRole("button", { name: "Create and pick" }));
      const stored = half.getByLabelText("Stored type");
      await waitFor(() => expect(stored).toHaveTextContent("mentor"));
      // The cleared value arrived on a later tick, so the wait is what makes this a test of it.
      await new Promise((resolve) => setTimeout(resolve, 100));
      await expect(stored).toHaveTextContent("mentor");

      await userEvent.click(half.getByRole("button", { name: "Refetch" }));
      await waitFor(() => expect(half.getByLabelText("Type")).toHaveTextContent("Mentor"));
      await expect(stored).toHaveTextContent("mentor");
    }
  },
};

const DESTINATIONS = [
  { label: "Stay here", value: "stay" },
  { label: "Review", value: "review", group: "Lanes" },
  { label: "Done", value: "done", group: "Lanes" },
  { separator: true as const },
  { label: "Archive it", value: "archive", group: "Off the board" },
];

function DestinationForm({ kit }: { kit: Kit }) {
  const { useAppForm, Form } = kit;
  const form = useAppForm({
    defaultValues: { destination: "stay", type: "friend" },
    onSubmit: () => {},
  });
  return (
    <form.AppForm>
      <Form className="flex flex-col gap-4">
        <form.AppField name="destination">
          {(field) => <field.SelectField label="On success" options={DESTINATIONS} />}
        </form.AppField>
        <form.AppField name="type">
          {(field) => <field.SelectField label="Type" options={TYPES} />}
        </form.AppField>
        <form.Subscribe selector={(state) => state.values}>
          {(values) => (
            <output aria-label="Stored">{`${values.destination} for a ${values.type}`}</output>
          )}
        </form.Subscribe>
      </Form>
    </form.AppForm>
  );
}

/** The rule a separator draws, found by the last class of the one constant both halves apply. */
const RULE = `[class~="${SELECT_SEPARATOR_CLASS.split(" ").pop()}"]`;

/** A row in the open menu: radix's `option`, the device sheet's `menuitem`. */
const ROW = '[role="option"], [role="menuitem"]';

/**
 * The row with these words in the open menu. Looked for by its role because radix also keeps the
 * options in a hidden native `<select>` inside the form, where the same words are found twice.
 */
function rowOf(body: HTMLElement, words: string): HTMLElement {
  const row = within(body)
    .getAllByText(words)
    .find((element) => element.closest(ROW));
  if (row === undefined) {
    throw new Error(`no row says "${words}"`);
  }
  return row;
}

/** The options drawn under the heading with these words, read off the open menu. */
function optionsUnder(body: HTMLElement, heading: string): string {
  return within(body).getByText(heading).closest('[role="group"]')?.textContent ?? "";
}

/**
 * `SelectField` takes the list the web one takes (#323): an option's `group` is a heading over it
 * and `{ separator: true }` is a rule, so a grouped choice is not bound by hand. A flat list is
 * the list it was, with no heading and no rule.
 */
export const SelectDrawsGroupsAndSeparators: Story = {
  render: () => (
    <SideBySide
      native={<DestinationForm kit={NATIVE} />}
      compiled={<DestinationForm kit={COMPILED} />}
    />
  ),
  play: async ({ canvasElement }) => {
    const { body } = canvasElement.ownerDocument;
    const page = within(body);
    for (const half of halves(canvasElement)) {
      const stored = half.getByLabelText("Stored");
      const trigger = half.getByLabelText("On success");
      await expect(trigger).toHaveTextContent("Stay here");

      // The list is in a portal, outside the half.
      await userEvent.click(trigger);
      await page.findByText("Lanes");
      await expect(optionsUnder(body, "Lanes")).toBe("LanesReviewDone");
      await expect(optionsUnder(body, "Off the board")).toBe("Off the boardArchive it");
      await expect(body.querySelectorAll(RULE)).toHaveLength(1);

      await userEvent.click(rowOf(body, "Archive it"));
      await waitFor(() => expect(stored).toHaveTextContent("archive for a friend"));
      await waitFor(() => expect(body.querySelector(ROW)).toBeNull());
      await expect(trigger).toHaveTextContent("Archive it");

      await userEvent.click(half.getByLabelText("Type"));
      await waitFor(() => rowOf(body, "Colleague"));
      const colleague = rowOf(body, "Colleague");
      await expect(body.querySelectorAll(RULE)).toHaveLength(0);
      await expect(colleague.closest('[role="group"]')?.textContent).toBe("FriendColleague");
      await userEvent.click(colleague);
      await waitFor(() => expect(stored).toHaveTextContent("archive for a colleague"));
      await waitFor(() => expect(body.querySelector(ROW)).toBeNull());
    }
  },
};

const MODELS = [
  { label: "gpt-4o-mini", value: "gpt-4o-mini", group: "Hosted" },
  { label: "claude-haiku", value: "claude-haiku", group: "Hosted" },
  { label: "llama3.1:8b", value: "llama3.1:8b", group: "Local", keywords: ["ollama"] },
  { label: "qwen2.5:7b", value: "qwen2.5:7b", group: "Local", keywords: ["ollama"] },
];

function ModelForm({ kit }: { kit: Kit }) {
  const { useAppForm, Form } = kit;
  const [opened, setOpened] = useState(0);
  const form = useAppForm({
    defaultValues: { model: "" },
    onSubmit: () => {},
  });
  return (
    <form.AppForm>
      <Form className="flex flex-col gap-4">
        <form.AppField
          name="model"
          validators={{
            onChange: ({ value }) =>
              value === "claude-haiku" ? "That model is not installed" : undefined,
          }}
        >
          {(field) => (
            <field.ComboboxField
              label="Model"
              description="What answers the run."
              options={MODELS}
              placeholder="Choose a model"
              searchable
              onOpenChange={(open) => {
                if (open) {
                  setOpened((count) => count + 1);
                }
              }}
            />
          )}
        </form.AppField>
        <form.Subscribe
          selector={(state) => [state.values.model, state.fieldMeta.model?.isTouched] as const}
        >
          {([model, isTouched]) => (
            <output aria-label="Stored model">
              {`${model === "" ? "nothing" : model}, ${isTouched ? "touched" : "untouched"}, opened ${opened}`}
            </output>
          )}
        </form.Subscribe>
      </Form>
    </form.AppForm>
  );
}

/**
 * `ComboboxField` (#323): the select with a search box, bound. Typing narrows the list,
 * choosing writes the field and marks it touched, the menu opening is reported, and the field's
 * error is drawn under it.
 */
export const ComboboxSearchesAndPicks: Story = {
  render: () => (
    <SideBySide native={<ModelForm kit={NATIVE} />} compiled={<ModelForm kit={COMPILED} />} />
  ),
  play: async ({ canvasElement }) => {
    const page = within(canvasElement.ownerDocument.body);
    for (const half of halves(canvasElement)) {
      const stored = half.getByLabelText("Stored model");
      await expect(stored).toHaveTextContent("nothing, untouched, opened 0");
      // Named by its label, which is the wiring landing on the trigger.
      const trigger = half.getByRole("combobox", { name: "Model" });
      await expect(trigger).toHaveTextContent("Choose a model");

      await userEvent.click(trigger);
      const search = await page.findByPlaceholderText("Search…");
      await expect(stored).toHaveTextContent("nothing, untouched, opened 1");
      await userEvent.type(search, "ollama 8b");
      await waitFor(() => expect(page.getAllByRole("option")).toHaveLength(1));
      await userEvent.click(page.getByRole("option", { name: "llama3.1:8b" }));
      await waitFor(() => expect(page.queryByRole("option")).toBeNull());
      await expect(stored).toHaveTextContent("llama3.1:8b, touched, opened 1");
      await expect(trigger).toHaveTextContent("llama3.1:8b");

      await userEvent.click(trigger);
      await userEvent.click(await page.findByRole("option", { name: "claude-haiku" }));
      await waitFor(() =>
        expect(half.getByRole("alert")).toHaveTextContent("That model is not installed"),
      );
      await waitFor(() => expect(page.queryByRole("option")).toBeNull());
      await expect(trigger).toHaveAttribute("aria-invalid", "true");
    }
  },
};

const PEOPLE = [
  { label: "Ada Lovelace", value: "ada" },
  { label: "Grace Hopper", value: "grace" },
];

function PeopleForm({ kit }: { kit: Kit }) {
  const { useAppForm, Form } = kit;
  const form = useAppForm({
    defaultValues: { owner: null as string | null, reviewer: null as string | null },
    onSubmit: () => {},
  });
  return (
    <form.AppForm>
      <Form className="flex flex-col gap-4">
        <form.AppField
          name="owner"
          validators={{
            onChange: ({ value }) => (value === null ? "Someone has to own it" : undefined),
          }}
        >
          {(field) => (
            <field.SelectField label="Owner" options={PEOPLE} clearable emptyLabel="Nobody" />
          )}
        </form.AppField>
        <form.AppField
          name="reviewer"
          validators={{
            onChange: ({ value }) => (value === null ? "Someone has to review it" : undefined),
          }}
        >
          {(field) => (
            <field.ComboboxField
              label="Reviewer"
              options={PEOPLE}
              searchable
              clearable
              emptyLabel="No reviewer"
            />
          )}
        </form.AppField>
        <form.Subscribe selector={(state) => state.values}>
          {(values) => <output aria-label="Stored people">{JSON.stringify(values)}</output>}
        </form.Subscribe>
      </Form>
    </form.AppForm>
  );
}

/**
 * `clearable` (#323): a first row for "nothing", saying `emptyLabel`. A field holding `null`
 * opens on that row, choosing it again writes `null` back, and no value stands in for it where a
 * caller can see: the store only ever holds an option's value or `null`.
 */
export const SelectClearsToNull: Story = {
  render: () => (
    <SideBySide native={<PeopleForm kit={NATIVE} />} compiled={<PeopleForm kit={COMPILED} />} />
  ),
  play: async ({ canvasElement }) => {
    const { body } = canvasElement.ownerDocument;
    const page = within(body);
    for (const half of halves(canvasElement)) {
      const stored = half.getByLabelText("Stored people");
      await expect(stored).toHaveTextContent('{"owner":null,"reviewer":null}');

      const owner = half.getByLabelText("Owner");
      await expect(owner).toHaveTextContent("Nobody");
      await userEvent.click(owner);
      await waitFor(() => rowOf(body, "Ada Lovelace"));
      await userEvent.click(rowOf(body, "Ada Lovelace"));
      await waitFor(() => expect(stored).toHaveTextContent('"owner":"ada"'));
      await waitFor(() => expect(body.querySelector(ROW)).toBeNull());
      await expect(owner).toHaveTextContent("Ada Lovelace");

      await userEvent.click(owner);
      await waitFor(() => rowOf(body, "Nobody"));
      await userEvent.click(rowOf(body, "Nobody"));
      await waitFor(() => expect(stored).toHaveTextContent('"owner":null'));
      await waitFor(() => expect(body.querySelector(ROW)).toBeNull());
      await expect(owner).toHaveTextContent("Nobody");
      // Leaving the trigger is what marks a select touched, and so what lets its error show.
      owner.focus();
      await userEvent.tab();
      await waitFor(() => expect(half.getByText("Someone has to own it")).toBeVisible());

      const reviewer = half.getByRole("combobox", { name: "Reviewer" });
      await expect(reviewer).toHaveTextContent("No reviewer");
      await userEvent.click(reviewer);
      await userEvent.click(await page.findByRole("option", { name: "Grace Hopper" }));
      await waitFor(() => expect(stored).toHaveTextContent('"reviewer":"grace"'));
      await waitFor(() => expect(page.queryByRole("option")).toBeNull());
      await expect(reviewer).toHaveTextContent("Grace Hopper");

      await userEvent.click(reviewer);
      await userEvent.click(await page.findByRole("option", { name: "No reviewer" }));
      await waitFor(() => expect(stored).toHaveTextContent('"reviewer":null'));
      await waitFor(() => expect(page.queryByRole("option")).toBeNull());
      await expect(reviewer).toHaveTextContent("No reviewer");
      await waitFor(() => expect(half.getByText("Someone has to review it")).toBeVisible());
    }
  },
};

const LABELS = [
  { value: "family", label: "Family" },
  { value: "work", label: "Work" },
  { value: "school", label: "School" },
];
const CHANNELS = [
  { value: "call", label: "Call" },
  { value: "email", label: "Email" },
  { value: "in-person", label: "In person" },
];

function InteractionForm({ kit }: { kit: Kit }) {
  const { useAppForm, Form } = kit;
  const form = useAppForm({
    defaultValues: { labelIds: ["work"] as string[], channel: "call" },
    onSubmit: () => {},
  });
  return (
    <form.AppForm>
      <Form className="flex flex-col gap-4">
        <form.AppField name="labelIds">
          {(field) => <field.ComboboxField multiple label="Labels" options={LABELS} />}
        </form.AppField>
        <form.AppField
          name="channel"
          validators={{
            onChange: ({ value }) => (value === "email" ? "Email is not logged here" : undefined),
          }}
        >
          {(field) => (
            <field.SegmentedField label="Channel" description="How you spoke." options={CHANNELS} />
          )}
        </form.AppField>
        <form.Subscribe selector={(state) => state.values}>
          {(values) => (
            <output aria-label="Stored">{`${values.labelIds.join("+")} by ${values.channel}`}</output>
          )}
        </form.Subscribe>
      </Form>
    </form.AppForm>
  );
}

/**
 * The two bound fields a form used to wire by hand (#279), passed to `createAppForm` as
 * `DateTimeField` is: a `Combobox multiple` over a list of strings and a `SegmentedGroup` over one. Each
 * is named by its label, writes the field, and shows the field's error.
 */
export const MultipleComboboxAndSegmented: Story = {
  render: () => (
    <SideBySide
      native={<InteractionForm kit={NATIVE} />}
      compiled={<InteractionForm kit={COMPILED} />}
    />
  ),
  play: async ({ canvasElement }) => {
    for (const half of halves(canvasElement)) {
      const stored = half.getByLabelText("Stored");
      await expect(stored).toHaveTextContent("work by call");

      const channel = half.getByRole("group", { name: "Channel" });
      await expect(within(channel).getByRole("button", { name: "Call" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      await userEvent.click(within(channel).getByRole("button", { name: "In person" }));
      await expect(stored).toHaveTextContent("work by in-person");

      await userEvent.click(within(channel).getByRole("button", { name: "Email" }));
      await waitFor(() => expect(half.getByRole("alert")).toHaveTextContent("Email is not logged"));
      await userEvent.click(within(channel).getByRole("button", { name: "Call" }));

      // The list is in a portal, outside the half.
      await userEvent.click(half.getByRole("combobox", { name: /Labels/ }));
      const page = within(canvasElement.ownerDocument.body);
      await userEvent.click(await page.findByRole("option", { name: "Family" }));
      await waitFor(() => expect(stored).toHaveTextContent("work+family by call"));
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(page.queryByRole("option", { name: "Family" })).toBeNull());
    }
  },
};

const SUGGESTED_MODELS = [
  { value: "gpt-4o-mini", label: "gpt-4o-mini" },
  { value: "llama3.1:8b", label: "llama3.1:8b" },
];

function FreeTextForm({ kit }: { kit: Kit }) {
  const { useAppForm, Form } = kit;
  const form = useAppForm({
    defaultValues: { model: "", cases: [] as string[] },
    onSubmit: () => {},
  });
  return (
    <form.AppForm>
      <Form className="flex flex-col gap-4">
        <form.AppField name="model">
          {(field) => <field.ComboboxField freeText label="Model" options={SUGGESTED_MODELS} />}
        </form.AppField>
        <form.AppField name="cases">
          {(field) => (
            <field.ComboboxField
              freeText
              multiple
              label="Cases"
              options={[]}
              createLabel="Add case"
            />
          )}
        </form.AppField>
        <form.Subscribe selector={(state) => state.values}>
          {(values) => (
            <output aria-label="Stored">{`${values.model} with ${values.cases.join("+")}`}</output>
          )}
        </form.Subscribe>
      </Form>
    </form.AppForm>
  );
}

/**
 * `freeText` (#363): the options are suggestions. One value takes a typed id that is not listed
 * and the trigger shows it; several is a tag input that refuses a case-folded duplicate, saying
 * so in the menu's status region and as the field's error until the search moves on.
 */
export const FreeTextComboboxField: Story = {
  render: () => (
    <SideBySide native={<FreeTextForm kit={NATIVE} />} compiled={<FreeTextForm kit={COMPILED} />} />
  ),
  play: async ({ canvasElement }) => {
    const page = within(canvasElement.ownerDocument.body);
    for (const half of halves(canvasElement)) {
      const stored = half.getByLabelText("Stored");

      const model = half.getByRole("combobox", { name: /Model/ });
      await userEvent.click(model);
      await userEvent.type(await page.findByLabelText("Search"), "my-own-model");
      await userEvent.click(await page.findByRole("option", { name: /Use .my-own-model./ }));
      await waitFor(() => expect(stored).toHaveTextContent("my-own-model with"));
      await expect(model).toHaveTextContent("my-own-model");
      // The closed menu hands focus back to its trigger as it leaves; opening the next one first
      // has that focus land outside it and dismiss it.
      await waitFor(() => expect(page.queryByLabelText("Search")).toBeNull());

      const cases = half.getByRole("combobox", { name: /Cases/ });
      await userEvent.click(cases);
      const search = () => page.findByLabelText("Search");
      await userEvent.type(await search(), "Yes");
      await userEvent.click(await page.findByRole("option", { name: /Add case .Yes./ }));
      await waitFor(() => expect(stored).toHaveTextContent("with Yes"));
      await userEvent.type(await search(), "No");
      // By the keyboard this time: the create row is the one highlighted.
      await expect(await page.findByRole("option", { name: /Add case .No./ })).toHaveAttribute(
        "aria-selected",
        "true",
      );
      await userEvent.keyboard("{Enter}");
      await waitFor(() => expect(stored).toHaveTextContent("with Yes+No"));
      await expect(cases).toHaveTextContent("Yes");

      await userEvent.type(await search(), "YES");
      // Read out from a status region beside the list, on both halves.
      await expect(
        await page.findByText("“YES” is already added.", { selector: "[role=status] *" }),
      ).toBeVisible();
      await expect(page.queryByRole("option", { name: /Add case/ })).toBeNull();
      await waitFor(() => expect(half.getByRole("alert")).toHaveTextContent("already added"));
      await expect(stored).toHaveTextContent("with Yes+No");

      // Closing clears the search, and the refusal goes with it.
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(half.queryByRole("alert")).toBeNull());
    }
  },
};

/** The field itself, and `InputField type="number"`, which is the same field under its old name. */
const NUMBER_BOXES = ["Amount", "Legacy"];

function AmountForm({ kit }: { kit: Kit }) {
  const { useAppForm, Form } = kit;
  const form = useAppForm({
    defaultValues: { amount: null as number | null, legacy: null as number | null },
    onSubmit: () => {},
  });
  return (
    <form.AppForm>
      <Form className="flex flex-col gap-4">
        <form.AppField
          name="amount"
          validators={{
            // `value` is `number | null`: a lone `-` is nothing yet, so it is not "too low".
            onChange: ({ value }) => (value !== null && value < -10 ? "Too low" : undefined),
          }}
        >
          {(field) => <field.NumberField label="Amount" description="In pounds." required />}
        </form.AppField>
        <form.AppField name="legacy">
          {(field) => <field.InputField label="Legacy" type="number" />}
        </form.AppField>
        <form.Subscribe selector={(state) => state.values}>
          {(values) => (
            // `String`, not JSON: JSON writes `NaN` as `null`, the value it must not be taken for.
            <output aria-label="Stored">
              {`${String(values.amount)} and ${String(values.legacy)}`}
            </output>
          )}
        </form.Subscribe>
      </Form>
    </form.AppForm>
  );
}

/**
 * What a number box shows. Both halves draw a DOM `type="number"` here, which reports a number
 * still being typed (`1.`, `-`, `1e`) as `""` whatever it draws, so only a finished one is read.
 */
async function expectDrawn(box: HTMLElement, text: string) {
  const finished = Number.isNaN(Number(text)) === false && text.endsWith(".") === false;
  if (finished) {
    await expect((box as HTMLInputElement).value).toBe(text);
  }
}

/**
 * A number can be typed (#321), into `NumberField` and into `InputField type="number"`, which is
 * the same field. Each step checks what is drawn and what the form holds: never `NaN`, and `null`
 * for an empty box. The device's text box, where the point was lost, is pinned in
 * `registry/lib/number-draft.test.ts`, because both halves here are the DOM input.
 */
export const ANumberCanBeTyped: Story = {
  render: () => (
    <SideBySide native={<AmountForm kit={NATIVE} />} compiled={<AmountForm kit={COMPILED} />} />
  ),
  play: async ({ canvasElement }) => {
    for (const half of halves(canvasElement)) {
      const stored = half.getByLabelText("Stored");
      for (const name of NUMBER_BOXES) {
        // A pattern, because a required field's label carries its mark.
        const box = half.getByLabelText(new RegExp(`^${name}`));
        const holds = async (value: string) => {
          const [amount, legacy] = (stored.textContent ?? "").split(" and ");
          await expect(name === "Amount" ? amount : legacy).toBe(value);
        };
        const typed = async (keys: string, drawn: string, value: string) => {
          await userEvent.type(box, keys);
          await expectDrawn(box, drawn);
          await holds(value);
        };

        await typed("0", "0", "0");
        await typed(".", "0.", "0");
        await typed("5", "0.5", "0.5");
        await userEvent.clear(box);
        await holds("null");

        await typed("4.05", "4.05", "4.05");
        await userEvent.clear(box);

        await typed("1.", "1.", "1");
        await typed("5", "1.5", "1.5");
        await userEvent.clear(box);

        // Not a number yet, so nothing is stored, and the text is left for the next key.
        await typed("-", "-", "null");
        await typed("3", "-3", "-3");
        await userEvent.clear(box);

        // The test driver writes `100` into the box for `1e2`, so only the store is read there.
        await typed("1e", "1e", "null");
        await userEvent.type(box, "2");
        await holds("100");

        // Leaving the box settles the text to the stored number.
        await userEvent.tab();
        await expect((box as HTMLInputElement).value).toBe("100");
        await userEvent.clear(box);
        await holds("null");
      }
    }
  },
};

function CountForm({ kit }: { kit: Kit }) {
  const { useAppForm, Form } = kit;
  const form = useAppForm({
    defaultValues: { count: null as number | null, offset: null as number | null },
    onSubmit: () => {},
  });
  return (
    <form.AppForm>
      <Form className="flex flex-col gap-4">
        <form.AppField name="count">
          {(field) => <field.NumberField label="Count" integer />}
        </form.AppField>
        <form.AppField name="offset">
          {(field) => <field.NumberField label="Offset" integer signed step={10} />}
        </form.AppField>
        <form.Subscribe selector={(state) => state.values}>
          {(values) => (
            <output aria-label="Stored">{`${String(values.count)} and ${String(values.offset)}`}</output>
          )}
        </form.Subscribe>
      </Form>
    </form.AppForm>
  );
}

/**
 * `integer` takes whole numbers only (#333): the digits keypad, a step of 1 unless one is given,
 * and a fraction stores `null` rather than a rounding. `signed` is a device keyboard's concern, so
 * the DOM box never sees it as an attribute.
 */
export const WholeNumbers: Story = {
  render: () => (
    <SideBySide native={<CountForm kit={NATIVE} />} compiled={<CountForm kit={COMPILED} />} />
  ),
  play: async ({ canvasElement }) => {
    for (const half of halves(canvasElement)) {
      const stored = half.getByLabelText("Stored");
      const count = half.getByLabelText("Count");
      const offset = half.getByLabelText("Offset");

      await expect(count).toHaveAttribute("inputmode", "numeric");
      await expect(count).toHaveAttribute("step", "1");
      await expect(offset).toHaveAttribute("step", "10");
      await expect(offset).not.toHaveAttribute("signed");

      await userEvent.type(count, "12");
      await expect(stored).toHaveTextContent("12 and null");
      await userEvent.clear(count);
      // The driver writes a fraction straight into a DOM number box, so only the store is read.
      await userEvent.type(count, "1.5");
      await expect(stored).toHaveTextContent("null and null");
      await userEvent.clear(count);

      await userEvent.type(offset, "-40");
      await expect(stored).toHaveTextContent("null and -40");
      await userEvent.clear(offset);
    }
  },
};

function SecretsForm({ kit }: { kit: Kit }) {
  const { useAppForm, Form } = kit;
  const form = useAppForm({
    defaultValues: { apiKey: "", token: "s3cret" },
    onSubmit: () => {},
  });
  return (
    <form.AppForm>
      <Form className="flex flex-col gap-4">
        <form.AppField
          name="apiKey"
          validators={{
            onChange: ({ value }) => (value.length < 4 ? "At least 4 characters" : undefined),
          }}
        >
          {(field) => (
            <field.PasswordField label="API key" description="From your account page." required />
          )}
        </form.AppField>
        <form.AppField name="token">
          {(field) => (
            <field.PasswordField label="Share token" showLabel="Reveal" hideLabel="Conceal" />
          )}
        </form.AppField>
        <form.Subscribe selector={(state) => state.values}>
          {(values) => (
            <output aria-label="Stored">{`${values.apiKey} and ${values.token}`}</output>
          )}
        </form.Subscribe>
        <form.SubmitButton createLabel="Save" />
      </Form>
    </form.AppForm>
  );
}

/**
 * `PasswordField` on `field.*` (#322): the label names the box, typing writes the field, and the
 * reveal button is named from the label, because most secrets in a form are not passwords.
 */
export const PasswordFieldBindsAndReveals: Story = {
  render: () => (
    <SideBySide native={<SecretsForm kit={NATIVE} />} compiled={<SecretsForm kit={COMPILED} />} />
  ),
  play: async ({ canvasElement }) => {
    for (const half of halves(canvasElement)) {
      // A masked box has no role, so it is found by its label: the wiring reached the input.
      const apiKey = half.getByLabelText(/^API key/);
      await expect(apiKey).toHaveAttribute("type", "password");
      await expect(apiKey).toHaveAccessibleDescription("From your account page.");
      await expect(apiKey).toHaveAttribute("aria-required", "true");

      await userEvent.type(apiKey, "abcd1234");
      await expect(half.getByLabelText("Stored")).toHaveTextContent("abcd1234 and s3cret");

      await userEvent.click(half.getByRole("button", { name: "Show API key" }));
      await expect(apiKey).toHaveAttribute("type", "text");
      await expect(apiKey).toHaveValue("abcd1234");
      await userEvent.click(half.getByRole("button", { name: "Hide API key" }));
      await expect(apiKey).toHaveAttribute("type", "password");
      await expect(half.getByRole("button", { name: "Show API key" })).toBeInTheDocument();
    }
  },
};

/** A caller's `showLabel` and `hideLabel` are used as given, whatever the label says. */
export const PasswordFieldKeepsItsOwnRevealNames: Story = {
  render: () => (
    <SideBySide native={<SecretsForm kit={NATIVE} />} compiled={<SecretsForm kit={COMPILED} />} />
  ),
  play: async ({ canvasElement }) => {
    for (const half of halves(canvasElement)) {
      const token = half.getByLabelText("Share token");
      await expect(half.queryByRole("button", { name: "Show Share token" })).toBeNull();

      await userEvent.click(half.getByRole("button", { name: "Reveal" }));
      await expect(token).toHaveAttribute("type", "text");
      await userEvent.click(half.getByRole("button", { name: "Conceal" }));
      await expect(token).toHaveAttribute("type", "password");
    }
  },
};

/** A failed validator is an alert, `aria-invalid` on the box, and the box described by it. */
export const PasswordFieldShowsItsError: Story = {
  render: () => (
    <SideBySide native={<SecretsForm kit={NATIVE} />} compiled={<SecretsForm kit={COMPILED} />} />
  ),
  play: async ({ canvasElement }) => {
    for (const half of halves(canvasElement)) {
      const apiKey = half.getByLabelText(/^API key/);
      await expect(half.queryByRole("alert")).toBeNull();

      await userEvent.type(apiKey, "ab");
      await userEvent.tab();
      await waitFor(() =>
        expect(half.getByRole("alert")).toHaveTextContent("At least 4 characters"),
      );
      await expect(apiKey).toHaveAttribute("aria-invalid", "true");
      await expect(apiKey).toHaveAccessibleDescription(/At least 4 characters/);

      await userEvent.type(apiKey, "cd");
      await waitFor(() => expect(half.queryByRole("alert")).toBeNull());
      await expect(apiKey).not.toHaveAttribute("aria-invalid", "true");
    }
  },
};

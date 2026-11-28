import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { Form as CompiledForm, createAppForm as compiledCreateAppForm } from "../compiled/form";
import { KeyValueEditor as Compiled } from "../compiled/key-value-editor";
import { KeyValueField as CompiledField } from "../compiled/key-value-field";
import { duplicateKeys, type KeyValueRow } from "../registry/lib/key-value";
import { Form as NativeForm, createAppForm as nativeCreateAppForm } from "../registry/ui/form";
import { KeyValueEditor as Native } from "../registry/ui/key-value-editor";
import { KeyValueField as NativeField } from "../registry/ui/key-value-field";
import { SideBySide } from "./side-by-side";

/**
 * The name and value editor on both halves: react-native-web on the left, the compiled DOM on the
 * right. What is asserted is what a screen reader hears — every box and button named by its row's
 * place — that the add button focuses the row it adds, and that on a phone's width the two boxes
 * of a row stack rather than squeezing.
 */
const meta = { title: "RN Parity/KeyValueEditor" } satisfies Meta;
export default meta;
type Story = StoryObj;

const HEADERS: KeyValueRow[] = [
  { key: "Authorization", value: "Bearer abc" },
  { key: "X-Team", value: "platform" },
];

type Editor = typeof Native;

function Headers({
  Editor,
  masked,
  initial = HEADERS,
}: {
  Editor: Editor;
  masked?: boolean;
  initial?: KeyValueRow[];
}) {
  const [rows, setRows] = useState(initial);
  return (
    <div className="flex flex-col gap-3">
      <Editor
        aria-label="Headers"
        value={rows}
        onValueChange={setRows}
        keyLabel="Name"
        valueLabel="Value"
        addLabel="Add header"
        emptyTitle="No headers"
        masked={masked}
      />
      <output aria-label="Stored">{rows.map((row) => `${row.key}=${row.value}`).join("&")}</output>
    </div>
  );
}

function halves(canvasElement: HTMLElement) {
  const sections = Array.from(canvasElement.querySelectorAll("section"));
  if (sections.length !== 2) {
    throw new Error("both halves should render");
  }
  return sections.map((section) => within(section));
}

/** Each box and button is named by its row's place, and a press adds, fills and removes rows. */
export const Rows: Story = {
  render: () => (
    <SideBySide native={<Headers Editor={Native} />} compiled={<Headers Editor={Compiled} />} />
  ),
  play: async ({ canvasElement }) => {
    for (const half of halves(canvasElement)) {
      const group = half.getByRole("group", { name: "Headers" });
      const rows = within(group);
      await expect(rows.getByRole("textbox", { name: "Name 1" })).toHaveValue("Authorization");
      await expect(rows.getByRole("textbox", { name: "Value 2" })).toHaveValue("platform");

      await userEvent.click(rows.getByRole("button", { name: "Add header" }));
      const added = rows.getByRole("textbox", { name: "Name 3" });
      await waitFor(() => expect(added).toHaveFocus());
      await userEvent.type(added, "Accept");
      await userEvent.type(rows.getByRole("textbox", { name: "Value 3" }), "text/plain");
      await expect(half.getByLabelText("Stored")).toHaveTextContent(
        "Authorization=Bearer abc&X-Team=platform&Accept=text/plain",
      );

      // The rows after a removed one move up a place, and their names with them.
      await userEvent.click(rows.getByRole("button", { name: "Remove row 1" }));
      await expect(half.getByLabelText("Stored")).toHaveTextContent(
        "X-Team=platform&Accept=text/plain",
      );
      await expect(rows.getByRole("textbox", { name: "Name 1" })).toHaveValue("X-Team");
      await expect(rows.queryByRole("textbox", { name: "Name 3" })).toBeNull();
    }
  },
};

/** No rows: the empty line and the add button, and no keyboard opened onto a blank row. */
export const Empty: Story = {
  render: () => (
    <SideBySide
      native={<Headers Editor={Native} initial={[]} />}
      compiled={<Headers Editor={Compiled} initial={[]} />}
    />
  ),
  play: async ({ canvasElement }) => {
    for (const half of halves(canvasElement)) {
      await expect(half.getByText("No headers")).toBeVisible();
      await expect(half.queryByRole("textbox")).toBeNull();
      await expect(half.getByRole("button", { name: "Add header" })).toBeVisible();
    }
  },
};

/** The values are password boxes, each with its own show button; the names are not masked. */
export const Masked: Story = {
  render: () => (
    <SideBySide
      native={<Headers Editor={Native} masked />}
      compiled={<Headers Editor={Compiled} masked />}
    />
  ),
  play: async ({ canvasElement }) => {
    for (const half of halves(canvasElement)) {
      const value = half.getByLabelText("Value 1");
      await expect(value).toHaveAttribute("type", "password");
      await expect(half.getByRole("textbox", { name: "Name 1" })).toHaveValue("Authorization");
      await userEvent.click(half.getByRole("button", { name: "Show Value 1" }));
      await expect(value).toHaveAttribute("type", "text");
      await expect(half.getByRole("button", { name: "Hide Value 1" })).toBeVisible();
    }
  },
};

/** Width of a phone's dialog body: a 390px screen less the dialog's and the page's padding. */
const PHONE_BODY = 342;

/**
 * At a phone's width the name sits over the value, with the remove button beside the pair; wide,
 * the two share the line. Neither half scrolls sideways.
 */
export const OnAPhone: Story = {
  render: () => (
    <SideBySide
      native={
        <div style={{ width: PHONE_BODY }}>
          <Headers Editor={Native} />
        </div>
      }
      compiled={
        <div style={{ width: PHONE_BODY }}>
          <Headers Editor={Compiled} />
        </div>
      }
    />
  ),
  play: async ({ canvasElement }) => {
    for (const half of halves(canvasElement)) {
      const group = half.getByRole("group", { name: "Headers" });
      const name = half.getByRole("textbox", { name: "Name 1" }).getBoundingClientRect();
      const value = half.getByRole("textbox", { name: "Value 1" }).getBoundingClientRect();
      const remove = half.getByRole("button", { name: "Remove row 1" }).getBoundingClientRect();
      await expect(value.top).toBeGreaterThanOrEqual(name.bottom);
      await expect(Math.abs(value.left - name.left)).toBeLessThan(1);
      await expect(remove.left).toBeGreaterThanOrEqual(name.right);
      await expect(Math.abs(remove.top - name.top)).toBeLessThan(1);
      await expect(group.scrollWidth).toBeLessThanOrEqual(group.clientWidth);
      await expect(group.getBoundingClientRect().width).toBeLessThanOrEqual(PHONE_BODY);
    }
  },
};

/** Wide enough for both, a row is one line: the name, the value and the remove button. */
export const Wide: Story = {
  render: () => (
    <SideBySide native={<Headers Editor={Native} />} compiled={<Headers Editor={Compiled} />} />
  ),
  play: async ({ canvasElement }) => {
    for (const half of halves(canvasElement)) {
      const name = half.getByRole("textbox", { name: "Name 1" }).getBoundingClientRect();
      const value = half.getByRole("textbox", { name: "Value 1" }).getBoundingClientRect();
      await expect(Math.abs(value.top - name.top)).toBeLessThan(1);
      await expect(value.left).toBeGreaterThan(name.right);
    }
  },
};

const native = nativeCreateAppForm({ KeyValueField: NativeField });
const compiled = compiledCreateAppForm({ KeyValueField: CompiledField });
type Kit = { useAppForm: typeof native.useAppForm; Form: typeof NativeForm };
const NATIVE: Kit = { useAppForm: native.useAppForm, Form: NativeForm };
// The compiled module is the same source through the compiler; its refs are DOM elements.
const COMPILED = { useAppForm: compiled.useAppForm, Form: CompiledForm } as unknown as Kit;

function HeadersForm({ kit }: { kit: Kit }) {
  const { useAppForm, Form } = kit;
  const form = useAppForm({ defaultValues: { headers: HEADERS }, onSubmit: () => {} });
  return (
    <form.AppForm>
      <Form className="flex flex-col gap-4">
        <form.AppField
          name="headers"
          validators={{
            onChange: ({ value }) =>
              duplicateKeys(value).length > 0 ? "Each header may be sent once." : undefined,
          }}
        >
          {(field) => (
            <field.KeyValueField
              label="Headers"
              description="Sent with every request."
              keyLabel="Name"
              valueLabel="Value"
              addLabel="Add header"
            />
          )}
        </form.AppField>
      </Form>
    </form.AppForm>
  );
}

/**
 * Bound to a form: the group is named by the field's label and described by its line, and a
 * validator over the whole list shows its error under it.
 */
export const Bound: Story = {
  render: () => (
    <SideBySide native={<HeadersForm kit={NATIVE} />} compiled={<HeadersForm kit={COMPILED} />} />
  ),
  play: async ({ canvasElement }) => {
    for (const half of halves(canvasElement)) {
      const group = half.getByRole("group", { name: "Headers" });
      await expect(group).toHaveAccessibleDescription("Sent with every request.");
      await userEvent.click(within(group).getByRole("button", { name: "Add header" }));
      await userEvent.type(within(group).getByRole("textbox", { name: "Name 3" }), "X-Team");
      await expect(await half.findByText("Each header may be sent once.")).toBeVisible();
      await expect(group).toHaveAttribute("aria-invalid", "true");
    }
  },
};

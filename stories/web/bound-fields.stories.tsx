import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { KeyValueField, useAppForm } from "@/components/app-form";
import { ColorField } from "@/components/color-field";
import { PasswordField } from "@/components/password-field";
import { Button } from "@/components/ui/button";
import { RadioGroupField } from "@/components/ui/radio-group-field";
import { duplicateKeys, type KeyValueRow } from "@/lib/key-value";

const VISIBILITY = [
  { value: "private", label: "Private", description: "Only you can open it." },
  { value: "team", label: "Team", description: "Everyone in the workspace can open it." },
  { value: "public", label: "Public", description: "Anyone with the link.", disabled: true },
];

const SWATCHES = ["#6366f1", "#ec4899", "#f59e0b", "#10b981"] as const;

type Values = { name: string; color: string; visibility: string; token: string };

/** The three fields this batch adds, over one form. */
function TagForm({
  loading = false,
  onSubmit,
}: {
  loading?: boolean;
  onSubmit?: (value: Values) => void;
}) {
  const form = useAppForm({
    defaultValues: { name: "", color: "", visibility: "private", token: "" } as Values,
    onSubmit: ({ value }) => onSubmit?.(value),
  });

  return (
    <form
      className="grid w-[520px] gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <form.AppField name="name">
        {(field) => <field.InputField label="Name" loading={loading} />}
      </form.AppField>
      <ColorField
        form={form}
        name="color"
        label="Colour"
        description="Shown on the tag itself."
        swatches={SWATCHES}
        loading={loading}
      />
      <RadioGroupField
        form={form}
        name="visibility"
        label="Visibility"
        required
        options={VISIBILITY}
        loading={loading}
      />
      <PasswordField
        form={form}
        name="token"
        label="Share token"
        autoComplete="off"
        loading={loading}
      />
      <Button type="submit" variant="positive" content="Save" />
    </form>
  );
}

const meta = {
  title: "Forms/BoundFields",
  component: TagForm,
  parameters: { layout: "centered" },
} satisfies Meta<typeof TagForm>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The form as it opens: each field shows the default it was given. */
export const Default: Story = {
  args: {},
  play: async ({ canvas }) => {
    expect(canvas.getByRole("textbox", { name: "Name" })).toHaveValue("");
    expect(canvas.getByRole("radio", { name: /Private/ })).toBeChecked();
    expect(canvas.getByRole("radio", { name: /Team/ })).not.toBeChecked();
    expect(canvas.getByLabelText("Share token")).toHaveValue("");
  },
};

/**
 * Every one of them is named, including the radio group — which is the one HTML would not let a
 * `<label for>` reach.
 */
export const EveryFieldIsLabelled: Story = {
  play: async ({ canvas }) => {
    expect(canvas.getByRole("textbox", { name: "Name" })).toBeVisible();
    // The label names the hex box: next's picker is inline, and the box is where its id lands.
    expect(canvas.getByRole("textbox", { name: /Colour/ })).toBeVisible();
    // And the swatch row, which a `<label for>` cannot name, points back at the same label.
    expect(canvas.getByRole("radiogroup", { name: "Colour" })).toBeVisible();
    expect(canvas.getByRole("radiogroup", { name: /Visibility/ })).toBeVisible();
    expect(canvas.getByLabelText("Share token")).toBeVisible();
  },
};

/** The asterisk is decoration; `aria-required` is the part that is said out loud. */
export const TheGroupCarriesRequired: Story = {
  play: async ({ canvas }) => {
    const group = canvas.getByRole("radiogroup", { name: /Visibility/ });
    expect(group).toHaveAttribute("aria-required", "true");
    expect(group).toHaveAccessibleName("Visibility");
  },
};

/** A per-option sentence is announced with that option, not with the group. */
export const AnOptionCarriesItsOwnDescription: Story = {
  play: async ({ canvas }) => {
    expect(canvas.getByRole("radio", { name: "Team" })).toHaveAccessibleDescription(
      "Everyone in the workspace can open it.",
    );
    expect(canvas.getByRole("radio", { name: "Private" })).toBeChecked();
  },
};

/** The whole option is the hit target, because each label is a real `<label for>`. */
export const ClickingTheLabelChoosesTheOption: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByText("Team"));
    expect(canvas.getByRole("radio", { name: "Team" })).toBeChecked();
    expect(canvas.getByRole("radio", { name: "Public" })).toBeDisabled();
  },
};

/**
 * The colour field is still a control the field shell reached: the id landed on the hex box, and
 * a swatch writes through to it.
 */
export const TheColourFieldIsARealControl: Story = {
  play: async ({ canvas }) => {
    const hex = canvas.getByRole("textbox", { name: /Colour/ });
    // The description reaches the swatch group, which is where the picker puts `aria-describedby`.
    const swatch = canvas.getByRole("radio", { name: "#f59e0b" });
    expect(swatch.closest("[role=radiogroup]")).toHaveAccessibleName("Colour");
    expect(swatch.closest("[role=radiogroup]")).toHaveAccessibleDescription(
      "Shown on the tag itself.",
    );

    await userEvent.click(canvas.getByRole("radio", { name: "#f59e0b" }));
    await waitFor(() => expect(hex).toHaveValue("#f59e0b"));
  },
};

/**
 * The reveal reaches the input the label points at, not the wrapper that positions the eye. Its
 * button is named from the field's label, which is not "password" here.
 */
export const ThePasswordFieldReveals: Story = {
  play: async ({ canvas }) => {
    const box = canvas.getByLabelText("Share token");
    await userEvent.type(box, "s3cret");
    expect(box).toHaveAttribute("type", "password");
    expect(canvas.queryByRole("button", { name: "Show password" })).toBeNull();

    await userEvent.click(canvas.getByRole("button", { name: "Show Share token" }));
    expect(box).toHaveAttribute("type", "text");
    await userEvent.click(canvas.getByRole("button", { name: "Hide Share token" }));
    expect(box).toHaveAttribute("type", "password");
  },
};

function NamedRevealForm() {
  const form = useAppForm({ defaultValues: { token: "s3cret" }, onSubmit: () => {} });
  return (
    <PasswordField
      form={form}
      name="token"
      label="Share token"
      showLabel="Reveal"
      hideLabel="Conceal"
    />
  );
}

/** A caller's `showLabel` and `hideLabel` are used as given, whatever the label says. */
export const ThePasswordFieldKeepsItsOwnRevealNames: Story = {
  render: () => <NamedRevealForm />,
  play: async ({ canvas }) => {
    expect(canvas.queryByRole("button", { name: "Show Share token" })).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: "Reveal" }));
    expect(canvas.getByLabelText("Share token")).toHaveAttribute("type", "text");
    expect(canvas.getByRole("button", { name: "Conceal" })).toBeVisible();
  },
};

/** What the form ends up holding — a hex string, a choice, and a secret. */
export const SubmittingCarriesEveryValue: Story = {
  args: { onSubmit: fn() },
  play: async ({ canvas, args }) => {
    await userEvent.type(canvas.getByRole("textbox", { name: "Name" }), "Urgent");
    await userEvent.click(canvas.getByText("Team"));
    await userEvent.type(canvas.getByLabelText("Share token"), "s3cret");

    await userEvent.click(canvas.getByRole("radio", { name: "#10b981" }));

    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(args.onSubmit).toHaveBeenCalledWith({
        name: "Urgent",
        color: "#10b981",
        visibility: "team",
        token: "s3cret",
      }),
    );
  },
};

/** Four skeletons, and the labels stay — they are literals, not data being waited on. */
export const Loading: Story = {
  args: { loading: true },
  play: async ({ canvas }) => {
    expect(canvas.getAllByText(/Name|Colour|Visibility|Share token/)).toHaveLength(4);
    expect(canvas.queryByRole("radiogroup")).toBeNull();
  },
};

function NewPasswordForm() {
  const form = useAppForm({
    defaultValues: { password: "", again: "" },
    onSubmit: () => {},
  });
  return (
    <form className="grid w-[320px] gap-4">
      <PasswordField form={form} name="password" label="Password" autoComplete="new-password" />
      <form.AppField
        name="again"
        validators={{
          onChangeListenTo: ["password"],
          onChange: ({ value, fieldApi }) =>
            value === fieldApi.form.getFieldValue("password") ? undefined : "The passwords differ",
        }}
      >
        {(field) => <field.PasswordField label="Password, again" autoComplete="new-password" />}
      </form.AppField>
    </form>
  );
}

/**
 * "Password, again": `field.PasswordField` on the form's own fields, and `onChangeListenTo`, so a
 * change to the first password checks the second again instead of leaving it marked as matching.
 */
export const ConfirmPassword: Story = {
  args: {},
  render: () => <NewPasswordForm />,
  play: async ({ canvas }) => {
    const password = canvas.getByLabelText("Password");
    const again = canvas.getByLabelText("Password, again");
    await userEvent.type(password, "hunter22");
    await userEvent.type(again, "hunter22");
    await userEvent.tab();
    await expect(canvas.queryByText("The passwords differ")).toBeNull();

    await userEvent.type(password, "!");
    await expect(await canvas.findByText("The passwords differ")).toBeVisible();
    await expect(again).toHaveAttribute("aria-invalid", "true");
  },
};

const HEADERS: KeyValueRow[] = [
  { key: "Authorization", value: "Bearer abc" },
  { key: "X-Team", value: "platform" },
];

const headersSubmitted = fn();

function HeadersForm() {
  const form = useAppForm({
    defaultValues: { headers: HEADERS },
    onSubmit: ({ value }) => headersSubmitted(value),
  });
  return (
    <form
      className="grid w-[520px] gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <KeyValueField
        form={form}
        name="headers"
        label="Headers"
        description="Sent with every request."
        keyLabel="Name"
        valueLabel="Value"
        addLabel="Add header"
        masked
        validators={{
          onChange: ({ value }) =>
            duplicateKeys(value).length > 0 ? "Each header may be sent once." : undefined,
        }}
      />
      <Button type="submit" variant="positive" content="Save" />
    </form>
  );
}

/**
 * `KeyValueField` from `@cubeui/app-form`, with no `@cubeui/form` behind it: the rows' group is
 * named by the field's label and described by its line, a validator over the whole list shows its
 * error under it, and the form submits the rows.
 */
export const TheKeyValueFieldBindsTheRows: Story = {
  args: {},
  render: () => <HeadersForm />,
  beforeEach: () => {
    headersSubmitted.mockClear();
  },
  play: async ({ canvas }) => {
    const group = canvas.getByRole("group", { name: "Headers" });
    await expect(group).toHaveAccessibleDescription("Sent with every request.");
    await expect(within(group).getByLabelText("Value 1")).toHaveAttribute("type", "password");

    await userEvent.click(within(group).getByRole("button", { name: "Add header" }));
    const name = within(group).getByRole("textbox", { name: "Name 3" });
    await userEvent.type(name, "X-Team");
    await expect(await canvas.findByText("Each header may be sent once.")).toBeVisible();
    await expect(group).toHaveAttribute("aria-invalid", "true");

    await userEvent.clear(name);
    await userEvent.type(name, "Accept");
    await userEvent.type(within(group).getByLabelText("Value 3"), "*/*");
    await waitFor(() => expect(canvas.queryByText("Each header may be sent once.")).toBeNull());

    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(headersSubmitted).toHaveBeenCalledWith({
        headers: [...HEADERS, { key: "Accept", value: "*/*" }],
      }),
    );
  },
};

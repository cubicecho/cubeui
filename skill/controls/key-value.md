# cubeui controls: Names and values

`KeyValueEditor` and `KeyValueField` for name and value pairs, and reading and writing `Name: value` lines.

Part of the cubeui skill. Read [SKILL.md](../SKILL.md) first, and [index.md](index.md) for what every control here shares.

**Contents**

- [Key value editor](#key-value-editor)
- [Bound to a form](#bound-to-a-form)
- [Name: value lines](#name-value-lines)

## Key value editor

Name and value pairs a person edits — HTTP headers, environment variables — as rows of two boxes,
each with a remove button, and an add button under them, on both halves. Do not write the row of
two `Input`s, the ✕ and the `value.map(…)` patch again:

```tsx
const [env, setEnv] = useState(() => recordToRows(server.env));

<KeyValueEditor
  aria-label="Environment"
  value={env}
  onValueChange={setEnv}
  keyLabel="Variable"
  valueLabel="Value"
  addLabel="Add variable"
  emptyTitle="No environment variables"
/>
```

<!-- props:KeyValueEditor -->
`KeyValueEditor`'s props, from the TSDoc in `registry/ui/key-value-editor.tsx`:

| Prop | Type | Default | What it is |
| --- | --- | --- | --- |
| `value` (required) | `readonly KeyValueRow[]` |  | The rows, in the order they are drawn. A row has no identity beyond its place. |
| `onValueChange` (required) | `((value: KeyValueRow[]) => void)` |  | Called with the whole new list on every keystroke, add and remove. |
| `keyLabel` (required) | `string` |  | What the name column is: "Name", "Variable". Each name box's placeholder, and with the row's place its accessible name, "Name 2". |
| `valueLabel` (required) | `string` |  | What the value column is: "Value". Each value box's placeholder, and "Value 2". |
| `addLabel` (required) | `string` |  | The add button's words: "Add header", "Add variable". |
| `removeLabel` | `string` | `"Remove row"` | The start of each row's remove button's name, which ends in the row's place: "Remove row 2". The default is "Remove row"; pass the app's own words or translation. |
| `masked` | `boolean` | `false` | Draw the values masked, each with a button that shows it — for secrets such as an `Authorization` header. The names are never masked. |
| `emptyTitle` | `string` |  | What the editor says with no rows: "No headers". Left out, only the add button is drawn. |
| `disabled` | `boolean` | `false` | Every box and button is drawn and none can be changed or pressed. |
| `onBlur` | `(() => void)` |  | Called when a box loses focus, which is what marks a form field touched. |
| `id` | `string` |  | The group's id. A bound field hands it down. |
| `aria-label` | `string` |  | The group's name, when no visible label names it: "Headers". |
| `aria-labelledby` | `string` |  | The id of the visible label that names the group, in place of `aria-label`. |
| `aria-describedby` | `string` |  | The id of the line that describes the group, and of its error. |
| `aria-invalid` | `boolean \| "true" \| "false"` |  | Whether the rows as a whole were refused, such as for a name used twice. |
| `className` | `string` |  | On the group, the column the rows and the add button stand in. |
<!-- /props -->

- `value` is a list of `{ key, value }` rows (`KeyValueRow`), not a record: a name is free text
  while it is typed, and two rows may hold the same one until a validator says so. Turn a record
  into rows with `recordToRows` and back with `rowsToRecord` (`@cubeui/key-value`), which drops a
  row with no name.
- Every box and button is named by its row's place: "Variable 2", "Value 2", "Remove row 2". The
  names stay put while the name is typed. Give the group its own name — `aria-label`, or the
  label of the field it is in — so a screen reader hears what the rows are.
- `keyLabel` and `valueLabel` are also each box's placeholder; `addLabel` is the add button's
  words. The add button is `info`, as every add is, and focuses the name box of the row it adds.
  There is no blank row kept at the end.
- On a phone the two boxes of a row stack, the name over the value, with the remove button
  beside the pair. Wide enough, they share the line. There is no breakpoint prop.
- `masked` draws each value as a `PasswordInput` with its own show button, for secrets such as an
  `Authorization` header. The names are never masked.
- `emptyTitle` is the `EmptyState compact` line drawn with no rows. Left out, only the add button
  is drawn.

## Bound to a form

`KeyValueField` is the editor bound to a field holding `KeyValueRow[]`, the way `SegmentedField`
binds a `SegmentedGroup`: the field's label names the rows' group, its description describes it,
and its error is the whole list's. It takes the editor's props, less `value` and `onValueChange`,
beside the field's own.

In a web app it comes with `@cubeui/app-form`, as one line or on `field.*`, like the other bound
fields:

```tsx
import { KeyValueField, useAppForm } from "@/components/app-form";

const form = useAppForm({
  defaultValues: { headers: recordToRows(provider.headers) },
  onSubmit: ({ value }) => save({ headers: rowsToRecord(value.headers) }),
});

<KeyValueField
  form={form}
  name="headers"
  label="Headers"
  description="Sent with every request. Kept as secrets."
  keyLabel="Name"
  valueLabel="Value"
  addLabel="Add header"
  masked
  validators={{
    onChange: ({ value }) =>
      duplicateKeys(value).length > 0 ? "Each header may be sent once." : undefined,
  }}
/>
```

On `@cubeui/form` — an Expo app, or a web app on that binding — it is `@cubeui/key-value-field`,
added to `field.*` with `createAppForm`:

```tsx
const { useAppForm } = createAppForm({ KeyValueField });

const form = useAppForm({
  defaultValues: { headers: recordToRows(provider.headers) },
  onSubmit: ({ value }) => save({ headers: rowsToRecord(value.headers) }),
});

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
      description="Sent with every request. Kept as secrets."
      keyLabel="Name"
      valueLabel="Value"
      addLabel="Add header"
      masked
    />
  )}
</form.AppField>
```

<!-- props:KeyValueField -->
`KeyValueField`'s props, from the TSDoc in `registry/ui/key-value-field.tsx`:

| Prop | Type | Default | What it is |
| --- | --- | --- | --- |

It also takes the props declared in `registry/ui/form.tsx`: `asGroup`, `className`, `description`, `descriptionClassName`, `descriptionIconSlot`, `descriptionPlacement`, `disabled`, `errorClassName`, `label`, `labelClassName`, `orientation`, `required`.

It also takes the props declared in `registry/ui/key-value-editor.tsx`: `addLabel`, `emptyTitle`, `keyLabel`, `masked`, `removeLabel`, `valueLabel`.
<!-- /props -->

- Install one, not both. A web app on `@cubeui/app-form` already has `KeyValueField`, and
  `@cubeui/key-value-field` would pull in `@cubeui/form`, a second binding, for nothing. The two
  take the same props.
- Validate the list, not a row: one validator over `value` — a name used twice
  (`duplicateKeys`), a name a header cannot have. The rows' boxes are not fields of their own.

## Name: value lines

The other way to edit the same pairs is one textarea, one `Name: value` per line — a provider's
extra headers. `@cubeui/key-value` reads and writes it, so an app keeps no parser of its own:

```tsx
<form.AppField
  name="headers"
  validators={{
    onChange: ({ value }) => parseKeyValueLines(value).errors[0]?.message,
  }}
>
  {(field) => <field.TextAreaField label="Headers" description="One Name: value per line." />}
</form.AppField>

// defaultValues: { headers: formatKeyValueLines(provider.headers) }
// onSubmit:      parseKeyValueLines(value.headers).record
```

- `parseKeyValueLines(text)` returns `{ record, errors }`. Each line splits at its first `:`, so a
  value may hold more (`Basic a:b`, a URL); the name and the value are trimmed and blank lines are
  skipped.
- Each line that is not a pair is an error, with its `line` (from 1), its `problem` —
  `no-separator`, `blank-name` or `duplicate-name` — and a `message` in English. It is left out
  of `record`, which is built from the rest, so a form can show every bad line at once. Translate
  from `problem` and `line` rather than the message.
- `formatKeyValueLines(record)` writes it back, one `Name: value` per line, in the record's order.
- `recordToRows`, `rowsToRecord(rows, { skipEmptyValues })` and `duplicateKeys(rows)` are the
  editor's side: a record to rows, rows to a record, and the names more than one row uses.
- `@cubeui/key-value` installs to `lib/key-value.ts`, over an app's own file of that name: move
  what the app keeps there to a name of its own before adding it
  ([install-paths.md](../install-paths.md#install-paths-and-imports)).

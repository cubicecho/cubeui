# Authoring an item

How an item is written: native-first, what the compiler refuses, the web-only tier, which packages a
file may import, and how the forms bind to TanStack Form. "Conventions §" is
[component-conventions.md](../docs/component-conventions.md); the look is [design.md](design.md).

**Contents:** [Author native-first](#author-native-first) · [Imports between files](#imports-between-files) ·
[What a registry source may import](#what-a-registry-source-may-import) ·
[The forms assume TanStack Form](#the-forms-assume-tanstack-form) · [Slots](#slots) · [Story tests](#story-tests)

## Author native-first

**Write it once, in React Native, and let the compiler make the web half.** An item in
`registry/ui/` (primitives) or `registry/layout/` (shells) is React Native source: `View`,
`Text`, `Pressable`, NativeWind classes. `npm run compile` runs `scripts/rn2web`, which rewrites
each one into a plain DOM component in `compiled/` — no react-native-web — and the web registry
ships `compiled/`, not the source. The rules that make that work:

- **The compiler refuses; it never guesses.** A construct it cannot translate faithfully is an
  error naming the file and line, not a best effort. When it refuses, change the source, or give
  the item a hand-written web half (below) — do not teach the compiler a guess.
- **`compiled/` is generated.** Every file there opens with a header naming its source. Edit the
  source and re-run `npm run compile`; `compile:check` fails CI on a `compiled/` file that no
  longer matches.
- **A primitive the DOM does differently gets a hand-written half.** `button.tsx` +
  `button.web.tsx`, with what both halves share (the `cva` variants, the prop types) in
  `button-base.ts`. The `.web.tsx` is copied into `compiled/` rather than compiled. A `.web.tsx`
  must have a `.tsx` beside it, and the two must export the same names — `registry:check` rules 1
  and 2.
- **Web-only classes go behind `Platform.select`.** A class Yoga cannot read (grid, arbitrary
  variants, `max-w-(--breakpoint-2xl)`) sits in `Platform.select({ web: …, default: … })`, which
  the compiler folds to its web branch. That is how the layout family is on both platforms.
- **But `web` is not only the compiled half.** An Expo web app runs the native source under
  react-native-web, where `Platform.OS === "web"` too and nothing is inherited: a bare `border`
  is black and a `Text` with no colour class is black. Name a border colour beside every border
  width (`border border-border`) and a text colour on every platform, never
  `Platform.select({ web: undefined, default: "text-foreground" })` — `registry:check` rule 14.
- **Declare the item in `registry.json`.** It is the native registry, and the web registry
  (`registry.web.json`) is generated from it plus `registry.web-only.json` — never edit
  `registry.web.json` by hand.

**The web-only tier is `registry/web/`.** Hand-written DOM components with no React Native half:
`FormField`, `app-form` and the bound fields, `table`, and the
rest. They are declared in `registry.web-only.json`, and the directory *is* the declaration — every
file there is web-only because of where it is. `registry/web/ui/` is the same tier for the
re-published primitives, so they still install to `components/ui/`. Put an item here only when an
RN source is genuinely impossible or unwanted (a Radix popover, a `<table>`), not
because the compiler refused once; and a layout does not go here at all — `registry:check`
rule 11 holds the layout family on both platforms, with no exceptions. The
tier only shrinks: rule 16 fails on a web-only item that `WEB_ONLY` in the script does not name with
its reason, and on a line left behind after its item gained a native half. Adding a line is a case
to make in the PR, not a way round the rule.

## Imports between files

Sources import each other as `@/components/ui/...`, `@/components/...` and `@/lib/...`; the CLI
rewrites those against the consuming project's own aliases on install. Pick the prefix by where the
*imported* file installs — its type, not its directory here: `registry:ui` is `@/components/ui/`,
`registry:component` is `@/components/`. A relative import never ships: the CLI does not rewrite
one, and `registry:check` rule 13 fails on it. `compiled/` uses `./x` internally and
`registry:build` puts the alias back.

## What a registry source may import

A file a device bundles (`registry/ui/*.tsx` with no `.web.tsx` beside it taking its place) never
imports the unified `radix-ui` package: Metro does not drop what is unused, so one import of it
ships every primitive and `react-dom`. The one primitive those files need is `Slot`, from
`@radix-ui/react-slot`.

Registry sources import `cn`, react, react-native, lucide, and other cubeui items — nothing else
(conventions §10). Anything further is a dependency every consuming project has to be told about,
and `registry:check` rule 7 holds each item's declared packages to the ones its files import. The
sanctioned exception is `@tanstack/react-form`, in the form items that bind to it.

`cmdk`, `date-fns` and `react-day-picker` do not count against that rule on the web: they are
what `command` and `calendar` are written on, so they arrive with the primitive rather than
because of a shell. `date-fns` and `react-day-picker` are still the reason `date-picker` is a
separate registry item — a form of plain inputs installs `@cubeui/app-form` and pulls in neither.
`cmdk` does arrive with it, through `combobox`, which `SelectField` renders.

`react-markdown` and `remark-gfm` are the same case: `markdown` is written on them, and they are
declared by that one item. `markdown` and `markdown-editor` are in no bundle for the same reason
`date-picker` is its own item — nothing installs a Markdown parser except the app that asked for
one. `markdown-code-editor` is the same again with CodeMirror (`@codemirror/*`, `@lezer/highlight`),
and is a default export so an app can load it with `lazy()`.

## The forms assume TanStack Form

**Every project these components are installed into runs [TanStack Form](https://tanstack.com/form).**
Assume it. `auto-cal` is the reference — `createFormHookContexts`, a `useAppForm` hook, and
`<form.AppField name="title">{(field) => <field.InputField label="Title" />}</form.AppField>` at
the call site — and its `client/src/components/ui/form.tsx` is the file to read before adding
anything here.

This is a decision, not an observation, and it is the one that lets a form component be worth
installing. A shell hedging across react-hook-form, TanStack and a bare `useState` can only
accept strings and nodes, so every call site keeps writing the three lines that pull the error
off the field, decide whether it has been touched yet, and pass it down — which is the
duplication. Do not add a prop, a branch or a doc sentence accommodating another form library.

The binding lives in two places, one per tier:

- **`registry/ui/form.tsx`** (`@cubeui/form`) is the universal one: `Form`, `useAppForm`,
  `InputField`, `NumberField`, `PasswordField` and the rest, written in React Native and compiled like any
  primitive.
  `registry/ui/date-time-field.tsx` and `registry/ui/color-picker-field.tsx` are its heavy fields,
  added to `field.*` with `createAppForm`; `combobox-field.tsx` and `segmented-field.tsx` join
  the same way. `registry/ui/radio-group-field.tsx`
  binds the same way beside it.
- **`registry/web/app-form.tsx`** (`@cubeui/app-form`) is the web-only one: the contexts,
  `useAppForm`, and `InputField`, `NumberField`, `TextareaField`, `SelectField`, `ComboboxField`,
  `CheckboxField`, `SwitchField`, `PasswordField`, `KeyValueField` and `SubmitButton`, each
  reading the store and handing `FormField` a string. `@cubeui/date-field` and
  `@cubeui/color-field` are the same layer in their own files, for the weight of what they import;
  `@cubeui/password-field` is the old import path of `PasswordField`, kept working, and
  `@cubeui/form-set` installs all of them. `@cubeui/key-value-field` is `@cubeui/form`'s
  `KeyValueField`, so a web app on `app-form` takes the one in `app-form` instead (#567).

`NumberField` is on both, with one contract: it writes `number | null`, empty is `null`, and the
text being typed is a draft that `registry/lib/number-draft.ts` reads for both files. Do not
store `Number(text)` per keystroke in a new field: on device the box is redrawn from the store,
and `1.` loses its point before the next digit.

Those three are the only files in the registry that import `@tanstack/react-form`. A web-only
field `app-form.tsx` does not hold is still bound through it: `bindToForm`, `splitProps` and
`useFieldError` are exported for exactly that, so `date-field.tsx` needs no second copy of the
render prop and no opinion about the form library.

The split to preserve is `auto-cal`'s. `FormField` is presentational: it takes `error` as a node
and asks nothing about where it came from. The bound fields read the store and hand it a string.
Keep new work on the right side of that line: a component that needs the form store is bound, and
one that only needs to be told goes below it. Presentational is what makes each bound field
fifteen lines instead of a fork, and it is what lets a field the binding does not cover yet be
written by hand without leaving the set.

**A field's `name` is checked against the form's values, and against their type.** `bindToForm`
takes the value type the control writes, so `<NumberField name="title">` over a string field and
`<DateField name="window">` over a `DateRange` are both build errors. This is the reason
`NumberField` is a component rather than a `type="number"` prop, and the reason `DateRangeField`
is not a `range` prop on `DateField` — rule 2 is about props that only change how something
looks, and neither of these does.

**`FormField` can name a group as well as a control.** `asGroup` swaps the `<label htmlFor>` for
a `FieldTitle` plus an `aria-labelledby` on the control, because HTML will not let a `<label>`
name a `<div role="radiogroup">` — the browser drops the association silently. Any grouped
control needs it: a segmented control, a swatch grid used as the field itself. `RadioGroupField`
does the same thing itself now that it is native-first.

## Slots

The slot vocabulary (`contentSlot`, `title`, `description`, `iconSlot`, `actionSlot`, `footerSlot`,
`footerActionsSlot`, `emptySlot`, `loading`, `<slot>ClassName`) is the part to know before writing
a prop; the skill teaches it in [`skill/vocabulary.md`](../skill/vocabulary.md).

**A prop that takes elements ends in `Slot`.** It is typed `SlotNode` (`registry/lib/utils.ts`):
an element, several, or nothing — never a bare string or number, because React Native draws text
only inside a `<Text>`. A prop that takes words (`title`, `description`, `label`) has no suffix,
and the component puts the `<Text>` around them itself. A prop that accepts either keeps the bare
name: `MenuItem`'s `trailing`, `Button`'s `content`. A slot's class prop is named without the
suffix — `contentClassName`, not `contentSlotClassName`.

**No shell takes `children`.** The body is `contentSlot`, a prop like every other slot, because in a
layout every part is dynamic and none of them earns the privileged position. A component that
accepts children is a component that has to answer "and what if both were passed?" — see rule 1
of the conventions doc. `Button` keeps the rule too — `iconSlot`, `content`, `trailingSlot`, `linkSlot` — which
is what lets `loading` swap the icon for a spinner; it is the one primitive whose web half is not a
superset of shadcn's. The compound primitives (`Card`, `Dialog`, `Tabs`) take children, as
shadcn's do.

## Story tests

**A `waitFor` callback only reads.** `waitFor` runs its callback again on every change to the
document, so a callback that changes it — appends a node, sets an attribute or a style — calls
itself in a loop of microtasks that `waitFor`'s own timer never gets between. A condition that
never comes true then hangs the renderer for the whole test timeout instead of failing in a
second (#497). `tokenColor` is safe there: it spells a colour out in a shadow root, which no
observer of the document sees. Work out anything else that touches the page before the `waitFor`.

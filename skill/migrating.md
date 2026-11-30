# Upgrading from the web-only cubeui

What changes in an app that installed cubeui when it was a web-only registry of shells over shadcn's own primitives, or in an Expo app that installed the native items before the two registries merged.

Part of the cubeui skill. Read [SKILL.md](SKILL.md) first. A DOM app keeps its `components.json`
line: the registry is at the same URL. The later renames and removals, item by item, are in
[the layouts migration](https://github.com/cubicecho/cubeui/blob/main/docs/migrations/2026-11-layouts.md).

**Contents:** [In a DOM app](#in-a-dom-app) · [In an Expo app](#in-an-expo-app)

## In a DOM app

- **`@cubeui/form` is a component, not a bundle.** It installs a `Form` component and its
  bound fields at `components/ui/form.tsx`, over shadcn's own if the app has one. The bundle of
  form items is **`@cubeui/form-set`**: rename it in any install script or doc. `layout`, `control`
  and `primitive` kept their names; `layout` also holds `sidebar`.
- **The primitives are `@cubeui/*` items and install over shadcn's.** `button`, `card`, `dialog`,
  `select`, `input`, `field`, `popover`, `tooltip` and the rest land at `components/ui/<name>.tsx`,
  and the CLI asks before overwriting unless it runs with `--overwrite`. They take shadcn's API as
  well as this registry's, so a call site keeps compiling, except `Button`, whose label and icon
  are `content` and `iconSlot` and whose link is `linkSlot`:
  `<Button>Save</Button>` becomes `<Button content="Save" />`.
- **`cn` comes from the app's `utils` alias**, never from the `cn` npm package. `@cubeui/utils`
  installs `lib/utils.ts` with `cn`, shared class constants and slot helpers, so check a customised
  `cn` before accepting the overwrite.
- **`@cubeui/tokens` is needed**, and its stylesheet imported: [setup.md](setup.md#install). Dark
  mode on the web is still `.dark` on an ancestor. shadcn's token names are emitted as aliases.
- **`Section`'s title is a `<span role="heading" aria-level>`, not an `<h2>`.** Its rank is the
  `level` prop (default `2`). `getByRole("heading", { level: 2 })` still finds it; a selector on
  `h2` does not, so use `[data-slot=section-title]`.
- **`RadioGroupField` is one source for both platforms, and is not built on `FormField`.** It
  takes `form`, `name`, `label`, `description`, `required`, `actionSlot` (was `action`), `loading`,
  `options` and the `*ClassName` props. It takes no `descriptionPlacement`, `descriptionIcon`,
  `htmlFor` or `asGroup`, and not radix's `name`, `dir` or `asChild`. `orientation` arranges the
  options rather than the field.
- **`SplitLayout` is flexbox, not grid tracks.** The `--cube-split-cols` custom property is gone, so
  a stylesheet that sets it does nothing.
- **`DialogLayout`'s discard question and `ConfirmButton`'s dialog are `ConfirmDialog`**, a
  `Dialog` with `role="alertdialog"`, not radix's `AlertDialog`. `getByRole("alertdialog")` finds
  them. Selectors on `alert-dialog-*` or `confirm-button-dialog` data-slots do not. A test that
  asked `ConfirmDialog` or `confirm()` for `getByRole("dialog")` asks for `"alertdialog"`.
- **`ColorPicker` is inline: a swatch row and a hex box, with no popover.** It installs at
  `components/ui/color-picker.tsx`; delete the old `components/color-picker.tsx` and fix the
  import. The old props (`onValueChange`, `swatches`, `clearable`) are accepted, and `popoverLabel`
  and `customLabel` are accepted and ignored. Only a whole `#rgb` or `#rrggbb`, or an empty box,
  reaches `onValueChange`.

## In an Expo app

- **The palette as TypeScript is `@/lib/cubeui-theme`**, not `@/lib/theme`. Delete the old
  `lib/theme.ts` if it was cubeui's.
- **`ErrorPage`'s default title is "Something went wrong"**, not "Failed to load", because a route
  boundary catches render crashes as well as failed fetches. Pass `title="Failed to load"` for the
  old wording.
- **A theme can be forced on Expo web** with `class="dark"` or `class="light"` on `<html>`.
  `@cubeui/theme-picker` does it, with the storage, on both platforms:
  [controls/theme.md](controls/theme.md#theme).

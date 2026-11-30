# cubeui on React Native: Across the halves

What differs between a cubeui component in an Expo app and its web half: names, props and the web supersets.

Part of the cubeui skill. Read [SKILL.md](../SKILL.md) first, and [index.md](index.md) for the native choosing table. The shapes are in its [Shapes on React Native](index.md#shapes-on-react-native) table; this is what differs between the halves.

## Across the halves

One name means different things across the halves, and it is worth knowing before you grep:

- **`Form`.** On the web `@cubeui/form-set` is the eight bound-field items and the form component
  is `useAppForm`; on native `@cubeui/form` is one file exporting `Form`, `useAppForm` and its bound
  fields. The item is called `form-set` on the web because `form` is the native component's
  name, and the shadcn CLI resolves a cross-item import by basename — the two cannot share it.

`PageHeader` is one component on both halves: `@cubeui/page-header`, the title block `PageLayout`
draws — `title`, `description`, `actionSlot`, `iconSlot`, `backSlot`, `loading`, and a
`level` (default 1) for the heading's rank.

Everything else in the native set is the primitive of the same name: `Button`, `Card`, `Input`,
`Label`, `Checkbox`, `Switch`, `Textarea`, `Select`, `Dialog`, `Popover`, `Menu`, `Tabs`, `Tooltip`,
`Command`, `Calendar`, `Badge`, `Segmented`, `ToggleChip`, `ColorPicker`, `Toast`, `Code`. They
take the props the web ones take, with four conversions that are the same everywhere:

- **`onPress` on a device, `onClick` on the web.** Every pressable in the native set takes
  `onPress`; its compiled web half renders a real `<button>` and takes `onClick`, with the rest of
  the `<button>` props. So a DOM app writes `onClick` on `Button`, `Card`, `ListItem`, `StatTile`,
  `SidebarItem` and the rest, and the examples in these files that say `onPress` read as
  `onClick` there. Code shared between the halves has no one name to write; keep the handler and
  pass it under each half's name.
- **`accessibilityLabel` names a `Checkbox` or a `Switch` on both halves.** The compiled ones take
  it as well as `aria-label`, so shared code names them once; an `aria-label` wins.
- **`onChangeText`, not `onChange`.** An RN `TextInput` hands you the string, not an event.
  The compiled web `Input` and `Textarea` take both, so a DOM call site written against shadcn
  still compiles — but shared code should use `onChangeText`, the one that exists on device.
- **`onSubmitEditing` and `onEscape`, not `onKeyDown`.** `Input` answers Enter with
  `onSubmitEditing` and Escape with `onEscape` on both halves, which is all an "Add lane" field
  needs: `onEscape={() => { setDraft(""); setAdding(false); }}`.
  For any other key, `onKeyPress` is React Native's, reading `e.nativeEvent.key`; the web half
  fires it from `keydown`, so it hears Escape and the arrows too. Do not drop to a raw
  `TextInput` for a key. `Textarea` takes the same three, with one difference: its
  `onSubmitEditing` is Enter **without Shift**, since Shift+Enter is a new line, and only on the
  web. On a device the return key adds a line and a send button is the way out. A `ref` on either
  gives `focus()`, for putting the caret back after a send.
- **`maxRows` on `Textarea`, not `onContentSizeChange` and a height in state.** With it the box
  grows with its text from `rows` (one line when left out) to `maxRows`, scrolls past that, and
  shrinks again when the text goes. A chat composer is
  `<Textarea rows={1} maxRows={6} onSubmitEditing={send} ref={box} />` on both halves. Without
  `maxRows`, `rows` is a fixed height as before. The rows are counted at the box's own `text-sm`
  line; a `className` that changes the text size changes what a row is.
- **`selection` and `onSelectionChange` on `Textarea`, not a ref and `selectionStart`.** Both
  halves report the caret as `{ start, end }` and hold it when `selection` is passed, which is
  what an `@mention` menu needs: find the word under `selection.start`, insert the name, then set
  `selection` to just after it. Keep `selection` in step from `onSelectionChange`, or it pins the
  caret. `autoFocus` is there too, as on `Input`.
- **No children and no `asChild` on `Button`.** The label is `content`, the icon is `iconSlot`, and a
  button that navigates takes the link as `linkSlot={<Link href="/docs" />}` — see
  [controls/buttons.md](../controls/buttons.md#button). `loading` is the state for "pressed, still working".

The web halves go the other way too: `Button`, `Dialog`, `Popover`, `Tooltip`, `Tabs`, `Label`
and `Badge` are a **superset of shadcn's own** there. Every part also takes the props of the radix
part or DOM element it renders, and shadcn's extra parts and sizes exist — `DialogClose`,
`DialogPortal`, `DialogOverlay`, `PopoverAnchor`, `PopoverClose`, `PopoverHeader`, controlled `Tabs`,
`TooltipContent sideOffset`, `Badge asChild`, `size="icon-sm"`. So a shadcn call site compiles
unchanged — except a `Button`'s inside, which is `iconSlot` and `content` rather than children. The new parts and sizes exist on native too; the radix and DOM passthrough props are
web only, and a native call site keeps to the shared contract.

`file-picker` is the one item whose native half does not do the job: it draws the zone and says
so on screen, and `FilePickerButton` draws a disabled button that says so as its hint, because picking a file needs `expo-document-picker` and a permission flow that is
the app's choice. The contract is there, including `multiple`, `read` and `onPickMany`. The
picking is not, and `directory` is web only.

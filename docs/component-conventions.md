# How a cubeui component is formed

The rules every item in this registry is written to. The point of writing them down is to argue
about them once rather than per component. They started as the rules the first four layout
shells shared; where a later item widened one — the form layer, the controls — the rule below is
the widened version, not the original.

They came across from cubeui, where every item was a web-only shell, and they still hold for the
layout family now that it is written once in React Native and compiled ([architecture.md](architecture.md), Stage 4). Where a
rule reads differently on this side of that move it says so. `npm run docs:check` holds rule 2 and
the skill's vocabulary (`skill/vocabulary.md`) to the same list of words.

## 1. Every slot is a named prop, including the body

Every part a component places is a prop with a name that says where it goes, and the body is not
an exception: it is `contentSlot`, never `children`. No cubeui shell takes children.

```tsx
<CardLayout
  title="Workspaces"
  actionSlot={<AddButton />}
  contentSlot={rows}
  footerActionsSlot={<SaveButton />}
/>
```

**The name says what the prop takes.** A prop that takes elements ends in `Slot` and is typed
`SlotNode` (`registry/lib/utils.ts`): an element, an array of them, `null`, `undefined` or
`false`. Not a string and not a number, because React Native draws text only inside a `<Text>`,
and a bare string handed to a slot is a crash on device that the web never shows. A prop that
takes words — `title`, `description`, `label` — has no suffix, and the component wraps them in
`<Text>` itself. A prop that accepts either keeps the bare name: `MenuItem`'s `trailing`, which
may be a shortcut's string, and `Button`'s `content`, its label. So a line of prose in a slot is
the caller's `<Text>`:

```tsx
<CardLayout
  title="Workspaces"
  contentSlot={rows}
  footerSlot={<Text className="text-foreground/60 text-sm">Updated 2 minutes ago</Text>}
/>
```

Three slots also take a function that returns elements, where the shell has something the
caller's node needs: `DialogLayout`'s `footerActionsSlot` (the guarded close), `SettingRow`'s
`actionSlot` (the ids to point a control at) and the web `FormField`'s `controlSlot` (the wired
props). A fourth is only a function: `wrapperSlot`, on the shells with a footer, which is handed
the shell's own parts to wrap and the class that keeps them laid out.

**Why the body is not `children`.** In a layout, *all* the parts are dynamic — the header is as
much a slot as the body is, and the footer as much as the header. Handing one of them the
privileged position of `children` says it is the real content and the rest are decoration, which
is exactly backwards for a component whose entire job is placing all of them. Passing them the
same way keeps them equal, keeps the call site a single self-closing element whose props read as
a list of positions, and makes an absent body as visible as an absent header: it is a prop that
is not there, not the absence of a nesting level.

It also removes the two-way question. With `children`, every shell has to decide whether it also
accepts `contentSlot`, and every call site has to be read to find out which was used.

Not compound components (`<Card><CardHeader>…`) either, because that is the shadcn primitive
underneath and re-exporting it adds nothing. The shell exists to answer "where does this go" once.

## 2. One vocabulary across the set

A word means the same thing in every component, and adding one is a decision about the whole set
rather than about the component that wanted it. The vocabulary is layered: the core words are in
everything that has the part, and each layer below adds only what its shape actually needs.

**Core — every shell.**

| Word | Means |
| --- | --- |
| `contentSlot` | The body. The one slot that grows, and the one that scrolls. |
| `title` | What the thing is called. |
| `description` | One line, sentence case, on what it is for. |
| `iconSlot` | Before the title. A bare `<Plus />`; the shell sizes and colours it. |
| `actionSlot` | The **header's** far end. One control, or a fragment of them. |
| `footerSlot` | The footer's start. A `<Text>` of prose, a timestamp, a destructive action held apart. |
| `footerActionsSlot` | The footer's end. The buttons, reading order, primary last. |
| `wrapperSlot` | Around the header, body and footer together, inside the shell: a function of the parts and the `className` its element takes. A `<form>`, so the footer's submit is inside it. |
| `emptySlot` | What the body says when `contentSlot` is empty. Not a slot the caller places. |
| `loading` | A boolean. The shell substitutes a skeleton for the part the request fills. |
| `className` | The root. Every other slot is `<slot>ClassName`, without the suffix: `contentClassName`. |

`loading` keeps its meaning while changing its target, and the target is always *the part that
came from the request*: on `CardLayout` the body, on `PageHeader` and `PageLayout` the title, on
`FormField` the control. On `Button` the request is the press's own, and what is substituted is
a spinner for the icon. It outranks whatever it competes with — `emptySlot` on a card, `error` on a
field — because data that has not arrived is not data that came back empty or wrong.

**Page, split and dialog shells add:**

| Word | Means |
| --- | --- |
| `backSlot` | The way back, on the line above the title: a back link, or a breadcrumb trail. Nodes, never a route. Not `iconSlot`, which is the page's own icon. `breadcrumbsSlot` is its deprecated name. |
| `headerContentSlot` | The row under the title: search, filters, tabs. `PageHeader` calls it `contentSlot`, because it has no body of its own. |
| `headerBarSlot` | Bars under the title that run the full width while the title keeps its column: a second toolbar, a pinned notice. On `PageLayout`, a slot of the header, so it wears the header's prefix; a bar because it spans the page, where `headerContentSlot` sits in the column. Two apps wrote the page out by hand for it. |
| `firstSlot`, `secondSlot` | The two panes of a `SplitLayout`, as equals. Numbered because a role pair lies about an even split and a side pair lies once the panes stack or the page is read right-to-left. |
| `firstWidth`, `secondWidth` | Which pane carries the width. One or the other, never both. |
| `sidebarSlot` | The second surface in a `SidebarLayout`. `contentSlot` stays the main one. |
| `sidebarPosition`, `sidebarWidth`, `sidebarHideBelow`, `sidebarClassName` | The sidebar's, by prefix. `sidebarHideBelow` is `Sidebar`'s `hideBelow` said once on the layout, so the rail and the bar that stands in for it read one breakpoint. |
| `brandSlot` | The start of an app's bar: the logo and the app's name. On `AppBar`, where the bar has no title — an app's name is not a page's, and a `title` there would be a second `h1` on every page — and so on `SidebarLayout`'s bar, an `AppBar` drawn only where the sidebar is not, so it carries what the sidebar's header shows. |
| `navSlot` | An app bar's navigation: the places as icon links — `AppBarItem`s — or text links, on `AppBar` and so on `SidebarLayout`'s bar. The shell draws the navigation landmark around them, for the same reason `as="nav"` exists — the hand-written one is the one that went unnamed; `navLabel` names it by prefix. |
| `cardClassName` | On `CenteredCardLayout`, the card, where `className` is the page around it. The card is not a slot the caller fills, so it takes its prefix from the shell it is: the one page shell whose root is not the thing it draws. |
| `as` | Not a slot: which landmark a part is. `as="nav"` on `SidebarSection`, named by its `title` or a `label`. A prop rather than a wrapper the caller writes, because the hand-written `<nav>` is the one every app forgot. |
| `width` | `page` / `prose` / `full` — the column, not a number. |
| `level` | Not a slot: `1 \| 2 \| 3`, which heading element the title is. |
| `size` | Not a slot: `lg` / `md` / `sm`, how large `PageHeader`'s title is drawn, following `level` unless given. A word apart from the level because min-agent's chat took `level={3}` on a top-level route only to get a small title, and lost its `h1`. |
| `triggerSlot` | What opens a dialog, when the dialog owns its own open state. |
| `open`, `onOpenChange` | Anything that opens, and being told when it does. Filed here because `DialogLayout` is the first thing that takes it, not the last: a collapsible row takes it, and so does a select whose menu is filled by the opening. |
| `defaultOpen` | Where a thing that opens starts, when it holds its own open state. The primitives' word already (`Dialog`, `Popover`, `Menu`), taken by a shell once `Collapsible` held its own: an uncontrolled shell with no starting state is a `useState` the caller writes anyway. |
| `hasUnsavedChanges` | Closing asks first. A boolean the caller is asked for, never one a shell computes — rule 8. |
| `requireText` | Confirming asks for a name first: the text to type before the destructive button unlocks, matched exactly. On `ConfirmDialog`, `confirm()` and `ConfirmButton`; its label is `requireTextLabel`, by prefix. The caller hands over the name, as it hands over `hasUnsavedChanges` — whether the typed text matches is the dialog's own interaction, so the dialog holds it. |

**Form components add:**

| Word | Means |
| --- | --- |
| `controlSlot` | The field's body — the one body in the set that is not `contentSlot`. |
| `label` | What the control is called. A real `<label htmlFor>`. |
| `error` | What is wrong with the value. Falsy draws nothing. |
| `required` | The asterisk, and `aria-required`. |
| `orientation` | `vertical` (default) or `horizontal`. |
| `asGroup` | The label names a group of controls rather than one. |

**Controls add:**

| Word | Means |
| --- | --- |
| `aria-label` | On a `Button` or `ConfirmButton` in an `icon*` size, the required accessible name. |
| `hint` | Why the control is unavailable, or what it will do. Read after the name. |
| `leadingSlot` | Inside a field, at its start: an icon, with the text padded past it. On `Input`, where `iconSlot` would read as the title's icon — a field has no title — and where the hand-written version was always an absolute glyph and a guessed `pl-8`. |
| `trailing` | The far end of a row, after its `label`: a shortcut, a count. On `MenuItem` and the menu's checkbox and radio rows, where `actionSlot` would read as a second button in the row. It takes a string as well as an element — a shortcut is words, and the row draws them — so it keeps the bare name. |
| `trailingSlot` | The same place where it takes elements only. On `Input` it is the far end of the field, inside it, and holds one icon-sized control, a clear button. On `Button` it is the far end of the button, after its `content`: a trigger's chevron. On `TabsTrigger` it is the far end of the tab: a dot, a count in a `Badge`. |
| `linkSlot` | The router's link as an element with no children, which the row is drawn inside. On `MenuItem`, where the inverted `<Link asChild>` nesting would hand radix a click the router has already cancelled, and the menu would stay open. On `Button` it is the same element, which the button is drawn *as* on the web and inside on a device — what shadcn's `asChild` was for. |
| `value`, `onValueChange` | Every control that holds a value, so a control is swappable for another. |
| `clearable` | The control can be put back to holding nothing. A button that empties it on `Combobox multiple`, `DateTimeInput`, `ColorPicker` and `SearchInput`; on `SelectField` and a single `ComboboxField` a first row for "nothing", which writes `null`. |
| `emptyLabel` | What a `clearable` select's row for "nothing" says, and so what its trigger reads while nothing is chosen. Not `placeholder`, which is a prompt and not a choice. |
| `selected` | Beside a press handler, the target is a toggle and this is whether it is on — `aria-pressed` on the web, `accessibilityState.selected` on device. On `ToggleChip` and `StatTile`. Left out, a plain button. On a row it is the current one, below. |
| `view`, `onViewChange` | Which of a control's named views is showing, and being told when its own toggle moves it. On `MarkdownEditor` — `edit`, `split`, `preview`. `open`/`onOpenChange` with more than two answers: a display state the caller may hold, in a URL or a preference, or leave to the control. |
| `defaultView` | The view a control starts in when it holds its own, as `defaultOpen` is for a thing that opens. |
| `labelHideBelow` | Under this width, or `always`, a control with an `iconSlot` draws the icon alone and its label is only its name. On `SegmentedGroup`, said once for the row. |
| `chartSlot` | A small chart of a figure, drawn and named by the caller: a sparkline. On `StatTile`, at the far end of the figure and its hint. Not `trailingSlot`, which holds an icon-sized control. |

**List rows and load states add:**

| Word | Means |
| --- | --- |
| `badgesSlot` | What a row is wearing: a status, a kind, a state. Before the title. |
| `selected` | The current row: the record open beside the list. The `active` tint, and `aria-current` on the row's link or button. On `ListItem` and `Item`; on `FileTree` the open file's path. |
| `status` | The state a thing is in, said in place. On `SidebarSection` a node between the title and the rows — the `LoadState compact` rungs. On `SidebarItem` a `{ label, iconSlot? }` before the count, whose `label` is part of the row's name and whose `iconSlot` is decoration drawn instead of it. On `AppBarItem` the same object, drawn as a dot on the icon. On `AppBar`, and so `SidebarLayout`'s bar, a node: one line of the app's own state, between `navSlot` and `actionSlot`, and the first part of the bar to give way. On `FilterBar` words, what the filters leave, before `actionSlot` and announced politely. |
| `isFiltered` | Whether any filter over a list is set, which is when `FilterBar` draws Clear filters. Asked of the caller, as `hasUnsavedChanges` is — rule 8. |
| `leadingSlot` | The start of a row, before the title: an avatar, a checkbox, an icon. On `ListItem`, where `iconSlot` would promise sizing and colouring that an avatar or a checkbox cannot take, and where `badgesSlot` would read as status. Outside the row's pressed area, so a checkbox there is its own control. |
| `meta` | The grey line of facts beside the title: a name, a time, a count. On `ListItem` it is the row's far end, before `actionSlot` — still facts about the title, placed where a list scans them. |
| `entries` | The things a tree is built from: a flat list of `{ path, type }`, in any order, each carrying whatever else the caller's rows hold. On `FileTree`, which nests and sorts them. Not `items` or `options`: those are rows drawn as given, and these are rearranged. |
| `pinned` | The entries kept above the rest, in the order given and out of the sort: a folder's README. On `FileTree`. |
| `query` | A `{ isPending, isError, error, refetch }`, structural — no shell names a data library. |
| `what` | What could not be fetched, in the reader's words. |
| `count` | How many rows the page is about to draw, which is not what came back. |
| `record` | The one record a detail screen asked for, once its query has answered; `null` or `undefined` is one that is not there. On `LoadState`, in place of `count`. |
| `notFoundLabel` | What a detail screen says when its `record` is not there. Drawn as the screen's heading, at `level`: `2` when the guard sits inside a page that already has its title, so there is one `h1`. |
| `rows` | How many placeholder rows stand in for a list while it loads. |
| `layout` | On `PropertyList`: `inline`, label beside value until the list is too narrow, or `stacked`. |

Notes on why the layering is where it is:

- **`controlSlot` is the one exception to "the body is `contentSlot`",** and it earns it: it is the only
  body in the set the shell *wires* rather than places. Everything else that renders a body
  renders it untouched.
- **`wrapperSlot` wraps the parts; it does not replace an element,** and that is why it is not
  `as`. `as` and radix's `asChild` say which element a part *is*; this one puts the caller's
  element *around* the parts, inside the shell, so a dialog keeps its role and focus trap and a
  card its border. Its job is a `<form>`: a browser submits on Enter through a submit button the
  form owns, and a `<form>` in `contentSlot` leaves `footerActionsSlot`'s button outside it, so a
  form of two fields ignored Enter in every dialog that had one. It is a function and never
  a component, because a component passed inline is a new type each render and React would remount
  the fields under it. It hands over a `className`, as `SettingRow`'s `actionSlot` hands over ids,
  because the shell knows the layout the wrapper has to keep — the dialog's scrolling body — and
  the caller cannot.
- **`selected` means two things, and the target says which.** On a control that toggles —
  `ToggleChip`, a filtering `StatTile` — it is whether the thing is on, `aria-pressed`. On a row —
  `ListItem`, `Item`, a `FileTree` file — it is which row is current, `aria-current`, because
  pressing that row opens it and does not turn it off. Both answer "is this the chosen one", and
  both draw the `active` tint; a second word would split one look in two. A row with nothing to
  press has no element to carry `aria-current`, so the tint is all it shows, and the caller says
  it in the row's words.
- **`label` means two different things,** and that is deliberate. On a field it is visible text
  pointed at a control; on an icon button it is the accessible name of a control with no visible
  text. Both answer "what is this control called", which is the test the vocabulary applies.
- **`Markdown` takes `content` as a string, and three props that are not this vocabulary's.**
  `content` is the body, and has no `Slot` on it because it is a string, for `CodeBlock`'s reason — the
  component draws the text, it does not place a node. `components`, `remarkPlugins` and
  `urlTransform` are react-markdown's names, kept because they are that library's contracts
  handed straight through and its documentation is what explains them; renaming them would be a
  second vocabulary for one library. The package is declared in `dependencies` as rule 10
  asks; the three props are not a licence for a shell to grow option props.
- **`MarkdownEditor`'s `view` is state a shell is allowed to hold** for the reason `defaultOpen`
  is: it is which part is showing, not data. The source is `value`/`onValueChange` and is never
  held. It also draws three words of its own — Edit, Split, Preview — as `ThemePicker` draws
  Light, Dark and System: a toggle every call site labels identically is three props nobody
  needed.
- **`FileTree`'s `linkSlot`, `meta` and `actionSlot` are functions of a row's node,** where every
  other shell takes the element itself. The tree draws its rows from `entries`, so there is no
  call site per row to hand an element to; the words keep their meaning and their place in the
  row, and the function is how one prop reaches each of them. Its `selected` is the open file's
  path and its `open` the open folders' paths for the same reason — the same words as a row's
  boolean, said once for the whole tree.
- **`CollapsibleRow` and `ListItem` take `actionSlot`, not `actionsSlot`,** though each usually holds three buttons. The
  core word already says "one control, or a fragment of them", and a second word for the same
  place would only ever be a plural.
- **`PropertyRow` reuses `label`, `hint`, `actionSlot` and `value` rather than growing words of its
  own.** `label` is what the fact is called, `hint` the line read after it, `actionSlot` the far end —
  each what it already means. `value` is the stretch: on a control it is the held value, on a row
  it is the value on display, words or a node. Both answer "what is it set to", and a read-only row that
  called it anything else would be a second word for the same question.
- **A monospace value on `PropertyRow` is `valueClassName="font-mono"`, not a `mono` prop.** A
  path or an id wants a different font, which is a look, and a boolean for a look is what
  `_agents/scope.md`'s rule 2 turns away: the next one is `muted`, then `small`. The slot already had a
  class prop; what it lacked was reach, because it stopped at the value's wrapper and on device a
  `Text` inherits nothing from one. So for a string value it is the class of the text itself, as
  `StatTile`'s already was, and no word was added.
- **`SettingRow`'s `actionSlot` may be a function,** handed `{ titleId, descriptionId }`, and that is
  not a new word. It is `footerActionsSlot`'s move on `DialogLayout`: the shell has something the
  caller's node needs — there a guarded close, here the id the control's `aria-labelledby` points
  at — and a function is the one way to hand it into a node the shell did not write. A plain node
  still works, and is right for a button whose own text is its name.
- **`CopyButton` takes `value` for the string it copies,** with no `onValueChange`, because it
  never changes it. The same stretch as `PropertyRow`'s: the button is set to that string. The
  call sites it replaced said `text`, and a new word for it would have been the only one in the
  set.
- **`layout`, not `orientation`,** on `PropertyList`. `orientation="horizontal"` on a field is
  horizontal at every width; `layout="inline"` stacks by itself once the list is too narrow for a
  label beside its value, so `horizontal` would be a lie below that width — the same reason the
  split panes are `firstSlot` and `secondSlot` rather than a left and a right.
- **`SidebarLayout`'s bar reuses `actionSlot` and takes `brandSlot` and `navSlot`, not a `mobileNav`.** The bar
  is a header, so its far end is the core `actionSlot`; `brandSlot` and `navSlot` are the words the top bar
  of an app without a sidebar takes too, so the same three parts are called the same thing
  whether a sidebar is beside them or not. `mobile` was the obvious prefix and a wrong one: the
  bar is drawn under a breakpoint, which is a narrow desktop window as often as it is a phone.
- **The bar's one line of words is `status`, and `AppBarItem` takes the row's props.** An app's
  "3/5 servers running" is the state a thing is in, said in place — the meaning `status` already
  has on `SidebarSection` and `SidebarItem` — so the bar's slot is that word rather than a new
  one. It is not `meta` (the smaller line under a title) and not `description` (prose under a
  heading): the bar has neither. `AppBarItem` is a second component rather than a `compact` prop
  on `SidebarItem`, because it is a different element with a different contract — `iconSlot` and
  the tooltip are required parts of it, and it is never a button — but its props are the row's
  own (`label`, `iconSlot`, `active`, `count`, `status`, `href`), so one array of places renders both.
- **`StatTile` reuses `PropertyRow`'s `label`, `value` and `hint`,** because a tile is the same
  three parts on a card: what the figure is called, the figure, the line read after it. Its one
  word of its own is `selected`, which `ToggleChip` already took and the vocabulary had not yet
  written down — `pressed` is the ARIA spelling of one platform, and a prop is read on both.
  `chartSlot` (#571) is the second, and is named for what goes there rather than where: a
  `trailingSlot` is an icon-sized control at a far end, and a sparkline is neither. The tile ships
  no chart of its own — one app drew a sparkline, and the other dashboard tiles said in a comment
  that they had nothing to plot — so the slot places the caller's.
- **`SidebarItem` takes `status`, not `badgesSlot` and not a node.** `SidebarSection` already said
  `status` for the section's own state, so the row's state is the same word one level down.
  `badgesSlot` is drawn before the title and is a node, and a row's marker sits after its label,
  before the count. It is an object rather than a node because its words have to reach the row's
  name: on the web the row is named by the text inside it, which a clipped label joins, but on
  device a pressable is one element named by an `accessibilityLabel` string, and a node's text
  cannot be read back out into one. Its fields are `label` and `iconSlot` with their usual meanings —
  the label is what is read, and the icon is sized and coloured by the row.
- **A prefix binds a word to a slot.** `sidebarWidth` is the sidebar's width and `contentClassName` is
  the body's class, so a new prop belonging to an existing slot needs no new word at all.
- **`labelHideBelow` is that prefix at work, on the group and not the pill.** `Sidebar` already
  says `hideBelow` for "gone under this width", and what goes here is the label, so the word is
  the two joined rather than an `iconOnly` that could say nothing about width. `always` is the
  one value `hideBelow` does not have, for a row that is icons at every width. It is on
  `SegmentedGroup` because a row where one pill has dropped its label and the next has not is a
  mistake no call site wants, and a prop on each pill would make it expressible. The label stays
  required: hidden, it is the pill's name, as an icon `Button`'s `aria-label` is.

## 3. Variants are literal class maps

```tsx
const SIZES = { sm: "sm:max-w-sm", md: "sm:max-w-lg" } as const;
```

Never `` `sm:max-w-${size}` ``. Tailwind's scanner reads source text, so a composed class name is
one that is never generated — and here the same is true twice over, because `rn2web` compiles a
class list it can read and refuses one it cannot. Where the value itself has to be dynamic, put it
on a style prop (on native) or a CSS custom property read by `var(--…)` (on the web, behind the
`Platform.select` the compiler folds).

## 4. Floors on every flex and grid cell

`min-h-0` and `min-w-0` on any cell that holds content of unknown width. A cell's floor is its
content, so one table or one long unbroken string grows the track and pushes its neighbour off
the screen instead of scrolling inside itself. Nested scrolling does not work at all without it.

## 5. An absent slot draws nothing

No empty wrapper `<div>`s. An empty slot in a gapped container spends the gap; an empty slot in a
fixed grid-row chassis pushes the body into the wrong row. Conditionally render, and prefer flex
over fixed grid tracks where slots are optional.

**Ask `hasSlot`, not truthiness.** `hasSlot` (`registry/lib/utils.ts`) is the one test of whether a
slot holds anything: an array is present when something in it is, and `false`, `null`,
`undefined` and `""` are absent. `filters.map(…)` over no filters is `[]`, which is truthy, so a
`PageHeader` that asked `contentSlot ?` drew an empty row and dropped its rule (#483), and two
files spelled the check two ways. A function slot is not a node; test it with `typeof`.

## 6. `data-slot` on every part

Matching shadcn's own convention, so a consumer can reach a part from the outside
(`has-data-[slot=header-content-footer-footer]:…`) without a `className` prop for every corner.

## 7. One chassis, several dressed shells

`HeaderContentFooter` is the only place "chrome that stays, a middle that moves, floors that let
it" is written. `DialogLayout` composes it; a card that scrolls its body will too. A shell that
needs that shape and reimplements it is the bug this set exists to stop — it is how the seven
dialogs in kanban ended up with seven `max-h-[85vh] overflow-y-auto`, six of which scroll the
title off the screen.

The corollary is that a shell overrides as little of its primitive as it can. `DialogLayout`
changes `display` and `overflow` on `DialogContent` and leaves the padding alone, because the
padding is the primitive's to decide and a shell that sets its own only fits one dialog.

## 8. Shells hold no state and no data

No fetching, no form state, no toasts, no router. A shell takes nodes and places them. This is
what keeps a component installable into any project in the registry.

**The line is who owns the state, not how much the shell does.** State about the shell's own
interaction is the shell's; state about the app's data is the caller's. `ConfirmButton` holds
whether its question is up. `DialogLayout` holds the same thing for `hasUnsavedChanges` — but
*whether* there are unsaved changes is a boolean it is handed, because only the caller knows what
its fields are. A shell that computed dirtiness would be reading the form, and that is the side of
the line this rule is about.

`hasUnsavedChanges` is also the case for putting behaviour in a shell rather than a hook. Three
projects wrote a `FormDialog`; kanban_server wrote the guard as `useDiscardGuard`, and six of its
seven dialogs called it. The seventh wired `onOpenChange` straight into `onClose` and silently
threw away what had been typed. A hook is a thing a caller can forget. **Where a defect class can
be closed by making the behaviour unforgettable, prefer the prop to the hook** — the guard the
caller cannot see is the guard the caller cannot skip.

The shell guards only what it owns — and where it cannot own a path, it hands the caller the
guard rather than a second copy of it. `DialogLayout` reaches Escape (and Android back), the overlay and the
close button, because all three arrive through the `Dialog` primitive's `onOpenChange`. A Cancel button in
`footerActionsSlot` does not: it is the caller's node calling the caller's setter. So `footerActionsSlot`
takes a **function** and hands it the shell's own guarded close, which is the same close the
other three go through.

That is the smallest thing that could work, and deliberately not the shell growing its own Cancel
button. A rendered Cancel would be unforgettable — the property the paragraph above argues for —
but it would put the footer's contents, its word and its button order inside a shell whose whole
job is to place nodes it did not write, and `discardLabel` is as far into a caller's vocabulary
as this component should reach. A caller who wires Cancel to their own setter still gets today's
behaviour; the function is right there in the prop's type, which is where a caller writing that
line is already looking.

Controlled/uncontrolled is delegated where it can be: pass `open`/`onOpenChange` straight through
to the primitive and let `undefined` mean uncontrolled. `DialogLayout` is the exception it has to
be — guarding every close path means the primitive is always handed an `open`, so an uncontrolled caller's
state lives in the shell instead of the primitive. A caller who passes `open` still owns it, and
still hears every change. The two never mirror.

**A control is not a shell, and this rule is about shells.** `ColorPicker` holds a half-typed hex,
`PasswordInput` holds whether the value is showing, `Combobox` holds its search term — and each
of those is state that belongs to the widget, not to the screen. The line is whether the state
outlives the interaction: a draft the control throws away on blur is the control's, and a value
anything else in the app can read is the caller's. The value itself is always `value` and
`onValueChange`, never held inside; the two never mirror.

Delegation is the same here as it is above, and a control that wraps a primitive has to be told
so: `Combobox` passes `open`/`onOpenChange` through to its `Select` because a menu whose list is
fetched has nowhere else to learn that it opened. It shipped without them and the one picker in
task-server whose options come from the server stayed hand-assembled — a control that swallows
the primitive's own state is a control the fetching call site cannot use, and the fix is to pass
it on rather than to grow a `loading` prop and a fetch.

The form binding is the same line seen from the other side. `FormField` takes `error` as a node
and asks nothing about where it came from, which is what lets it be installed into a project with
no form library at all; `app-form.tsx` is the one file that knows about TanStack. A component
that needs the form store goes there, and one that only needs to be told goes below it.

## 9. Props carry a comment saying why, not what

`/** The footer's end. The buttons. Given alone, the footer is simply right-aligned. */` — the
second sentence is the one that earns its place.

## 10. Imports are `cn`, react, react-native, lucide, and other cubeui items

Anything else is a dependency a consuming project has to be told about. `registryDependencies`
covers other items in this registry — the primitives included, since every one a shell uses is
published from here; `dependencies` covers npm packages; a fourth category means the component is
doing too much. A web-only item (`registry/web/`) reaches `react-dom`'s world through the compiled
primitives, not through `react-native`, and `lucide-react` rather than `lucide-react-native`.
`registry:check` rule 7 holds each item's declared packages to the ones its files import.

**Re-export with `import` + `export { … }`, never `export … from`.** The shadcn CLI rewrites
*import declarations* against a consumer's aliases and leaves *re-export declarations* alone, so
`export { PageHeader } from "@/components/page-header"` ships verbatim and points at wherever
this repo keeps the file, not wherever the consumer's `components.json` does. Import the symbol at the top of
the file the way everything else is imported, and export the local binding at the bottom. Same two
lines, and the one that moves is the one the CLI knows how to move. `registry:check` rule 12
fails on the other form in anything either registry ships.

## 11. Names are plain English

No vendor jargon, no house metaphors, no initialisms. A prop and a `data-slot` are both public
API — a consumer reads them without having read the source, and reaches a slot from outside
through `has-data-[slot=…]` (rule 6). `rail` was Material Design's word, `dirty` is Formik's, and
`hcf-` was ours. All three were renamed once noticed, and every rename was breaking.

The test: would someone who has never seen this registry guess what it holds? `sidebar` passes,
`rail` does not. Internal metaphors stay internal — *chassis*, *floors* and *rungs* earn their
keep in `docs/` and in source comments, and appear in no prop name.

A bare noun is a part of the component — its words, or with `Slot` on the end its elements (rule 1) — so a boolean never gets one: `hasUnsavedChanges`, not
`unsavedChanges`.

**No item may share a file name with a shadcn primitive**, and this is a hard rule rather than a
preference. `control/select.tsx` shipped beside `ui/select.tsx` for a day: the CLI resolves a
cross-item import by the file's *basename*, so `app-form`'s import of the control was rewritten
to the primitive on install. It resolved — to the wrong file — and failed on the members three
files from the cause. The argument for shipping it as `Select` was that a reader disambiguates
by import path, which is true and beside the point: the CLI rewrites the import path. Renaming
the item in `registry.json` is not enough either; the file is what is matched. `npm run
registry:check` now fails on it, and the component was renamed; it is `Combobox` now.

Words for slots the set does not have yet — a toolbar, a status bar, an aside — get decided when
the component that needs one arrives. Adding a word is a decision about the whole set (rule 2),
not about the component that happened to need it first.

## 12. A component is a domain object; a layout places it

A component names something in the app's domain: a Task, an Invoice, a ServerRow. A layout names
an arrangement and knows nothing about what it is arranging. That is the test for whether
something belongs in this registry at all — **the registry ships layouts and controls, and the
domain objects stay in the app.**

It holds about nine times in ten. `Section` is the smallest layout that is still a layout. The
standing exception is the controls: a `DatePicker` is not a domain object, but it is not placing
anything either — it is a widget, and rule 8's note is where that line is drawn.

## 13. Movement stops under reduced motion

Every part that moves honours the reader's reduced-motion setting (WCAG 2.3.3, #441), on both
halves, and a new one is not finished until it does. What stops is movement: a zoom, a slide, a
spin or a pulse that only decorates, a glide to a scroll position. What stays is what carries
information — a spinner that says work is going on, a short fade that says a thing arrived — and
a colour change, which is not motion.

- **An `animate-in` or `animate-out` needs nothing.** The tokens stylesheet sets tw-animate-css's
  movement variables to rest under `prefers-reduced-motion: reduce`, so the fade runs alone. The
  fade has to stay: radix unmounts a closed dialog, menu or popover on the exit animation's
  `animationend`, so `animation: none` there is a dialog that never leaves.
- **Any other movement class is written behind `motion-safe:`** — `motion-safe:animate-pulse` —
  or given `motion-reduce:transition-none` beside its `transition-transform`, literally, in the
  class map (rule 3).
- **On device it is `useReducedMotion()`** from `@cubeui/reduced-motion`, which is the one
  implementation. react-native-css has no `prefers-reduced-motion` feature, so both variants are
  false there: a `motion-safe:` class never runs on device and a `motion-reduce:` one never
  applies. An `Animated` loop reads the hook and does not start; a `scrollTo` passes
  `animated: false`.

The `reduced-motion` test project runs the stories tagged `reduced-motion` in a browser that asks
for reduced motion. A new animated part adds a check there.

## Open questions

1. ~~`children` vs `content` for the body.~~ **Settled: a named prop, everywhere — `contentSlot`
   since slots took their suffix — and no shell takes children.** Every part of a layout is dynamic, not just the body, so no part gets the
   privileged position — see rule 1, which carries the reasoning.
2. ~~`HeaderContentFooter` and `StickyHeaderContentFooter` are one component.~~ **Settled:** one
   component. `StickyHeaderContentFooter` was a preset that added `scroll` and `h-full`, and apps
   already wrote those two out, so it went: a pinned header over a scrolling body is
   `<HeaderContentFooter scroll className="h-full">`, given a height to divide.
3. ~~Deferred `CardLayout` props.~~ **Settled: `loading` in, `media` and `onClick`/`selected`
   out.**

   `loading` is in because it is the same move `emptySlot` already makes — the shell substituting the
   body for a state the caller would otherwise hand-roll — and because the two interact: `loading`
   outranks `emptySlot`, since data that has not arrived is not data that came back empty. Without
   that ordering in one place, every card re-derives it and some of them flash "nothing here"
   before the rows land. It is `loading?: boolean` with a skeleton the shell owns; a caller
   wanting its own placeholder passes it as `contentSlot`.

   `media` and `onClick`/`selected` are out for now. `media` is a slot with no ordering question
   to settle, so it buys a prop and saves nothing. `onClick`/`selected` makes the shell
   interactive — a focus ring, a role, a keyboard target — which is behaviour, and rule 5 keeps
   behaviour with the caller. Revisit either if three call sites in two projects disagree about
   the shape.

   That happened for `onClick`/`selected`, on a narrower shell rather than on this one: the
   status pages of kanban_server and task_server both hand-wrote a pressable count tile with
   `aria-pressed` and `border-neutral bg-hover`, and `StatTile` takes `onPress` and `selected`
   for them. Its press is `Card`'s own, so the focus ring, the role and the keyboard target are
   the primitive's rather than the shell's. `CardLayout` still takes neither.
4. **Where installed files land, and how items import each other.** *Settled — and verified by
   installing into a scratch project whose aliases deliberately differ from ours.* Registry
   sources import each other as a consumer would — `@/components/ui/button`,
   `@/components/header-content-footer`, `@/lib/utils` — and the two tsconfig projects resolve
   those to `registry/{ui,layout,lib}` (React Native) or `compiled/` and `registry/web/` (DOM).
   No `target` is set on the component items, so they land flat in the consumer's components
   alias. (On cubeui the sources used the official template's `@/registry/new-york/...` form;
   the finding below is from then, and is unchanged by the move.)
   Installing `@cubeui/dialog-layout` into a project aliased `~/* -> ./src/*` produced:

   ```
   src/components/dialog-layout.tsx          import { HeaderContentFooter } from "~/components/header-content-footer";
   src/components/header-content-footer.tsx  import { cn } from "~/lib/utils";
   src/components/ui/dialog.tsx              (pulled in as a registryDependency)
   ```

   So the CLI rewrites both our cross-references and `@/lib/utils` against the
   consumer's own aliases, and the transitive `@cubeui/header-content-footer` dependency resolves.

   **With one exception, found later: it rewrites imports, not re-exports.** The transform walks
   the file's import string literals, so `export { X } from "@/registry/new-york/control/x"` was
   left exactly as written and landed pointing at a `control/` directory that only existed in
   cubeui. Nothing warns; the install succeeds and `tsc` fails afterwards. Reproduced in the same
   scratch project — installing the four bound-field items from the published registry gave six
   `TS2307`s, and the same install with every re-export rewritten as an import plus a local
   `export { … }` gave none. That form is §10.
   Grouping components under `components/layout/` with a `target` stays rejected — it assumes a
   tree shape the consumer never agreed to.
5. ~~Namespace, and where the registry is served from.~~ **Settled:** `@cubeui/<item>` as the
   alias, served as static files from `https://cubicecho.github.io/cubeui/r/{name}.json`. Consuming
   projects add one line to `components.json` and need no auth:

   ```json
   "registries": { "@cubeui": "https://cubicecho.github.io/cubeui/r/{name}.json" }
   ```

   Live: `.github/workflows/pages.yml` builds and publishes on every push to `main`. The React
   Native registry is the same host at `/r/native/{name}.json`, and the consumer's URL is what
   picks a platform. Verified end to end by
   installing three items into a project scaffolded by `shadcn init --template vite`, which
   pulled two more cubeui items and five upstream primitives transitively and typechecked clean.

   A project Pages site, so `public/` is published as-is under `/cubeui/`. Note that upstream shadcn has since moved `cn` into an npm package — their
   primitives import `from "cn"` and `lib/utils.ts` is now a shim that re-exports it. Our items
   still import `@/lib/utils`, which `shadcn init` still creates, so this resolves. We do *not*
   declare `utils` as a registryDependency: `shadcn add utils` prompts to overwrite an existing
   file even under `--yes`, which would hang every install in CI.

6. ~~What a slot is *for*, and what fills it.~~ **Settled**, and the answers are rules 11 and 12
   plus the notes below. Original discussion in
   [#1](https://github.com/cubicecho/cubeui/issues/1).

   **Slots take nodes so the node can own its own async.** The working assumption is that
   consuming apps run GraphQL. A slot holds a component; that component holds its own loading and
   error state; the layout places it and knows nothing about either. Layouts nest, so a page runs
   several queries at once and each region fills in as its own request lands, rather than the page
   holding one `isLoading` across all of them.

   ```tsx
   function MyPage() {
     return (
       <PageLayout
         title="Some title"
         contentSlot={
           <SidebarLayout
             contentSlot={<MyComponent {...dataFromQuery} />}
             sidebarSlot={<MyOtherComponent {...dataFromQuery2} />}
           />
         }
       />
     );
   }
   ```

   **Most slot-filling components take their data as props; some may own a query.** Props are the
   default and the query is the exception. The consequence for this registry: **it ships no
   suspense or error boundary.** A component that owns a query brings its own, and a page that
   owns the data holds its own — either way that is the app's, not a shell's, which is rule 8.

   This is consistent with every `loading` prop already shipped. A shell's `loading` is for the
   part *the shell itself* would have drawn — a title, a control — never for the caller's data,
   which is why `SplitLayout` has no `loading` at all.

   **Nesting depth is not this library's concern.** How deep a page nests before it should be
   split by route is an app decision; the shells nest as far as the app wants. The
   list-and-detail note in the skill's `layout/splits.md` stays a suggestion rather than a limit.

   **Settled, and this is the last of it:** the symmetric split is `SplitLayout`, and
   `SidebarLayout` is a preset of it — the same shape as `PageLayout` over
   `HeaderContentFooter`, and settled the same way. The evidence was already in the component:
   `sidebarWidth` accepted `half` and `two-thirds` because four of the eleven call sites it
   replaced were `60%`, `2fr`, `3fr/2fr` and `1fr/4fr` — comparable columns, not sidebars. It had
   been doing two jobs since it shipped; only its name was single-purpose.

   The two neutral slots are **`firstSlot` and `secondSlot`**. Numbered rather than named, because neither
   alternative survives what the component already does: a role pair (`content`/`sidebar`) is a
   lie about a genuinely even split, and a side pair (`left`/`right`) is a lie below `stackBelow`,
   where the panes are one above the other, and again under RTL. `first` and `second` are true in
   all of those — first in reading order, wherever reading is going. `section_1`/`section_2` was
   the instinct behind them and was right about the equality; the numbering survived, the
   snake_case did not (nothing else in the API has it) and neither did the word `section` (rule 2
   — it is already the `Section` component).

   The preset emits the base's `data-slot` values, exactly as `PageLayout` emits
   `header-content-footer-*`. A preset is a set of defaults, not a second component, so it does
   not get a second set of public slot names to keep in step.

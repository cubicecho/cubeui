# What belongs in cubeui

Why the registry exists, the tests a new component passes before it is written, where the
duplication it replaces is found, and what was surveyed and turned down. "Conventions §" is
[component-conventions.md](../docs/component-conventions.md).

**Contents:** [Why this exists](#why-this-exists) · [Staying on task](#staying-on-task) ·
[Where the source material is](#where-the-source-material-is) ·
[Surveyed and deliberately not built](#surveyed-and-deliberately-not-built)

## Why this exists

**Code reduction and reuse.** Every app here reaches the same handful of shapes — a page with
chrome above and below a scrolling body, a card with a title and a footer of buttons, a dialog
with a form in it — and writes each one out again. The cost is not the typing. It is that ten
hand-written copies of a shape are ten places for it to drift, and the drift is invisible until
someone reads them side by side.

The dialogs are the example to keep in mind. Seven dialogs in `ai_tools/kanban_server` share one
shell; six of them close through a discard guard and the seventh, written before the guard
existed, silently throws away what you typed. Across the wider set, every one caps itself with
`max-h-[85vh] overflow-y-auto` on `DialogContent`, which scrolls the *whole* dialog — so on a
long form the title leaves the screen first and Save is somewhere past the end of the fields.
Nobody decided that. It is what a copied snippet does.

A component in this registry earns its place by **deleting** that. If adding it does not remove
code from real screens, it does not belong here yet. The same holds across platforms: an Expo app
and a DOM app drawing the same card from two hand-kept copies is the same drift, one level up,
which is why most items are written once and compiled.

## Staying on task

Read this before adding anything:

1. **Show the duplication first.** Name the call sites — file and line — that the component
   replaces. Three or more, in at least two projects, or it is premature. `git grep` across
   `~/code/cubicecho/*` and private project 1 is where the evidence is.
2. **A variant prop is not a component.** When a shell needs a fourth boolean to fit a screen,
   the screen wanted a different shell. Adding `compact`, `bare`, `variant="alt"` to make one
   more call site fit is how a library becomes a worse version of the primitive underneath.
3. **Do not wrap — or redraw — a primitive that already exists.** Re-exporting `Card` with a `cn`
   around it adds a file and removes nothing. The shell exists to answer "where does this node
   go", once.

   Wrapping is the obvious version of this and it is not the one that happens. The one that
   happens is *redrawing*: writing `<Text className="text-muted-foreground text-sm">` for a
   field's description when `FieldDescription` exists, and now the registry owns a second set of
   type scales to keep in step with a first. `FormField` shipped that way once and was rewritten
   to compose `Field`, `FieldLabel`, `FieldContent`, `FieldDescription` and `FieldError` — which
   also handed it `orientation` and the horizontal arrangement for free.

   **This registry now publishes its own primitives**, so "what shadcn ships" is two lists. The
   first is this repo's: `registry/ui/` holds a native-first `button`, `card`, `dialog`, `field`,
   `input`, `select`, `separator`, `skeleton`, `tabs`, `command` and the rest, and each one's web half is a **superset of shadcn's
   API** — installed over a DOM app's own `components/ui/`, so a shadcn call site keeps compiling
   ([architecture.md](../docs/architecture.md#the-web-halves-are-now-a-superset-of-shadcns)). `registry/web/ui/` re-publishes the
   upstream primitives the web tier needs — `table` (`alert-dialog`, `command`, `empty` and `item`
   were four, and are native-first now). **Check those two directories before you write markup**; a shell
   composes what is there. The second list is upstream's —
   `curl -s https://ui.shadcn.com/r/index.json` — and it is where to look before inventing a
   primitive this registry does not have yet.

   **Widening a primitive is not redrawing it.** When a shell needs something a primitive here
   lacks, the fix is on the primitive, on both halves where both can honour it: the port of the
   pre-native items added `SelectGroup`, `CardAction`, `DialogTrigger`, a native range calendar
   and more that way ([architecture.md](../docs/architecture.md#stage-4--the-pre-native-items-the-web-only-tier), Stage 4). Keep shadcn's API as the floor of every web half — a prop
   dropped from one is a DOM app that stops compiling, and
   `stories/web/shadcn-superset.type-assertions.tsx` is where that is proved.

   **Re-publishing is not wrapping** either. A file in `registry/web/ui/` is shadcn's, adapted
   only to import `cn` from `@/lib/utils` like everything else here. The point is the
   *distribution*: a project installing `@cubeui/alert-dialog` takes its confirm from here, so a change
   made once reaches all of them. The cost is owning shadcn's update cadence for those files, so
   the test for adding one is whether you would ever want to change it centrally — and whether a
   shell here imports it, since a bare upstream `registryDependencies` name splits a consumer's
   `cn` in two ([architecture.md](../docs/architecture.md#the-five-upstream-primitives-now-published-from-here)).

   The converse holds too: if a primitive covers the whole job, there is no component to write.
   `SplitLayout` is not resizable partly because dragging is `resizable`, which shadcn ships.
4. **Compose, do not re-derive.** `HeaderContentFooter` is the only implementation of "chrome
   that stays, a middle that moves". `DialogLayout` composes it, as the chassis it hands the
   `CardLayout` on its panel. A shell that reimplements a
   shape another shell already owns is the exact bug this registry is against.
5. **Shells hold no state, no data, no routing, no toasts.** They take nodes and place them.
   The line is *who owns the state*: state about the shell's own interaction is the shell's, and
   state about the app's data is the caller's. `DialogLayout` holds whether its discard question
   is up, and is *handed* `hasUnsavedChanges` rather than reading the form. See conventions §8.
6. **A component is a domain object; a layout places it.** A component names a thing in the app's
   domain — a Task, an Invoice, a ServerRow — and belongs in the app. A layout names an
   arrangement and knows nothing about what it arranges. That is the test for whether something
   belongs in this registry at all. It holds about nine times in ten; the controls are the
   standing exception. See conventions §12.
7. **Names are plain English.** No vendor jargon, no house metaphors, no initialisms — a prop and
   a `data-slot` are both public API, and every rename of one has been breaking. `rail` was
   Material's, `dirty` is Formik's, `hcf-` was ours. Internal metaphors (*chassis*, *floors*,
   *rungs*) stay in this file and in source comments, never in a prop name. See conventions §11.

## Where the source material is

The duplication these components replace, and the prior art worth reading before writing a new
one:

| Path | What is there |
| --- | --- |
| private project 1, `app/layouts/` | `header-content-footer`, `sticky-header-content-footer`, `split-pane` — the chassis this set is built on, and the best commentary on *why* a layout is a component |
| `~/code/cubicecho/ai_tools/kanban_server/web/components/` | `form-dialog`, `confirm-button`, `board-card` — a shell that already exists, and what it cost to not have one |
| `~/code/cubicecho/ai_tools/mcp/mcp-router/app/src/components/` | `workspace-dialog`, `members-card`, `connect-card` |
| `~/code/cubicecho/apps/eunomia/apps/web/src/components/` | `confirm-delete`, `rules/*-card`, `dashboard/stat-tiles` |
| `~/code/cubicecho/apps/philotes/app/src/components/layouts/` | `section`, `header`, and `dashboard/widget` |
| `~/code/cubicecho/ai_tools/task_server/web/components/app-shell.tsx` | `Page` — the same forty lines as kanban's, and the reason `PageLayout` exists |
| private project 1, `app/components/shared/` | the most mature version of this idea anywhere here: `fact-grid`, `list-page-header`, `field-section`, `tooltip-icon`, `confirm` |
| `~/code/cubicecho/ai_tools/min-agent/mobile/` | the Expo app whose hand-converted palette is why `tokens/` exists |

## Surveyed and deliberately not built

Recorded so the next pass does not re-derive them:

- **`AppShell`** (sidebar + header + main). Five apps hand-roll it — kanban, task_server,
  mcp-router, mcp-skills-manager, notes — and the two mcp apps are near-forks (their
  `token-gate.tsx` differs by 4 lines out of 67). Not built as a shell: the layout half is
  `@cubeui/sidebar`, and the genuinely shared part between the mcp apps is auth, which is rule 5.
  The one layout piece still hand-written in six of them — the `md:hidden` bar with the brand and
  icon nav over a rail hidden below `md` — is `SidebarLayout`'s `sidebarHideBelow` with `brandSlot`,
  `navSlot`, `status` and `actionSlot`, a widening rather than a new `app-shell` item, which would also
  have collided with mcp-ragdown's own `components/app-shell.tsx` on install. The links in that
  bar are `@cubeui/sidebar`'s `AppBarItem` — the rail's row with only the icon drawn — so the
  apps' own link classes, and the counts they dropped on the bar, go with it. The bar itself is
  `@cubeui/app-bar`'s `AppBar`, which an app with no sidebar puts over its page on its own.
- **The list row** (`badges`, `title`, `meta`, `actions`, `dim`). 99 instances of
  `flex items-start justify-between` across 8 projects. Settled: once kanban installed
  `@cubeui/item`, the plain row *was* `Item` and its `row-card.tsx` was deleted rather than
  upstreamed — `dim` is one `className` on `ItemContent`, which is not a component. What `Item`
  had no answer for was the row that **opens**, so `DisclosureRow`, now `CollapsibleRow`, is what
  shipped.
  `Item` had no answer for a React Native app either, and five Expo apps drew the row by hand,
  so `ListItem` (`registry/layout/list-item.tsx`) is that row on both halves — `leadingSlot`,
  `title`, `description`, `meta`, `actionSlot`, and an optional pressable middle. `Item` itself now
  has a native half (`registry/ui/item.tsx`, classes shared through `item-base.ts`), and the two
  are one drawing of a row: `ListItem` is `Item`'s parts at `size="sm"` — `Item` the box,
  `ItemMedia` the `leadingSlot`, `ItemContent`, `ItemTitle` and `ItemDescription` the words,
  `ItemActions` the `actionSlot` — and adds only what `Item` has no part for, the pressable middle
  and `meta`. `sm` is `ListItem`'s metrics and `default` stays shadcn's, so a DOM app's rows draw
  as they did and a row composed from the parts at `sm` lines up with the `ListItem`s beside it.
  `CollapsibleRow` is a `ListItem` that opens, built on the same `Item` at `sm`, `ListItem`'s words
  and `Collapsible`'s button, so the row that opens is on both halves too and looks like the rows
  beside it.
  The list around the rows came last (#325): llm-router wrapped its four lists in a `RowList` of
  its own, and three more apps wrote the `<ul>`, the `divide-y` and the row padding by hand, so
  `List` (`registry/layout/list.tsx`) is that `<ul>` on both halves. It wraps each element of
  `contentSlot` itself, as `GridLayout` does, and has no empty or loading state: `LoadState` sits
  above it.
- **`FileTree`** (#226). mcp-skills-manager drew a skill's files on raw `<li>` and `<button>`,
  and mcp-ragdown then carried a second copy for its notes, each with its own `buildTree`.
  Settled: `buildTree` is `registry/lib/tree.ts` and the look is `registry/layout/file-tree.tsx`,
  one source for both halves. A file's row is a link (`linkSlot`) or a button (`onSelect`), row
  actions are siblings of it and hidden only where a pointer can hover, folders fold, and it is
  a list of lists rather than a `role="tree"`, which would promise arrow keys on two platforms.
  A row is dragged onto a folder (#263) and the tree only says so: `onMove(from, into)`, with
  `canMove` to refuse a target. The drag is HTML's, so it is the web half with a pointer; the
  keyboard, a touch screen and a native build move a row through the app's own "Move to…"
  action, which is why `onMove` is never the only way in.
- **`EmptyState`**. ~30 files hand-roll "no results". `@cubeui/empty` is the primitive, and
  `CardLayout` already has the slot. `EmptyState` did ship later, as `@cubeui/empty-state`, and `empty`
  is now shadcn's parts on both halves drawn the same way — `EmptyState` is built on them.
- **`FactGrid`** (private project 1's is excellent — it replaced 10 hand-rolled `<dl>`s and 5
  copies of a `Fact` helper, one of which had lost its `<dt>`/`<dd>`). Fails rule 1's two-project
  bar: cubicecho has 4 `<dl>` files and they are all in one app. Superseded by
  `@cubeui/description-list` (#135), now `property-list`, once mcp-ragdown's settings page became
  the second app with a hand-built label / value / hint row — as a list of rows rather than a
  grid, because the rows are what those settings pages are made of.
- **Inline edits — never add them back.** `InlineTextEdit` and `InlineNumberEdit` (a value
  shown as text that became an input on press, committing on blur) were removed. Every form and
  input in this set is explicit: a field is always drawn as a field, and an edit goes through a
  form with a Save — a `DialogLayout` holding the form, for a rename. Do not rebuild the pattern under another name,
  as a prop on `Text` or a heading, or as a documented recipe, however many apps hand-roll it;
  rule 1's evidence does not apply to this one.
- **`FormDialog` — removed (#273).** `@cubeui/form-dialog` was dialog chrome that took `children`
  and a `FormDialogFooter`, on both halves, beside a `DialogLayout` that already owned the shape
  with slots and the unsaved-changes guard — and the skill said both "use it" and "there is none".
  A form in a dialog is `DialogLayout` on both halves. Do not add a second dialog shell for forms;
  what a form needs from its dialog goes on `DialogLayout`.
- **`FormButtons`**. Too bound to private project 1's `isNew`/`isDeleted`/restore vocabulary to
  port.
- **`SliderField` / a slider control.** Asked for and not built, and the grep that suggested it
  was wrong. Of the eight files matching `<Slider`, three are `rc-slider`, three more are a theme
  demo and a story, and exactly one is a real shadcn `Slider`: private project 1's
  `ut-ui/icon/icon-picker.tsx`, unbound, in one project. One call site in one project fails
  rule 1 twice over. There is also a blocker: Radix names a thumb only when there are two or more
  of them, and shadcn's `Slider` forwards nothing to its thumbs — so a single-thumb shadcn slider
  has an unnamed `role="slider"`, which axe reports.
- **`RadioGroupField` was built on the shell, not on the evidence.** All 20 `<RadioGroup` uses
  were private project 1's theme demos, its story and the primitive itself. It shipped because
  `asGroup` had to be built anyway and this is what proved it worked, and it is on both platforms
  now because a React Native app needed a radio group. Do not cite it as precedent for skipping
  rule 1.

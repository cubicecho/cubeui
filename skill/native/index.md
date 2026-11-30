# cubeui on React Native

The choosing table for an Expo app: which component draws each shape on a phone, and which files to read next.

Part of the cubeui skill, for an Expo app. Read [SKILL.md](../SKILL.md) first for the "no children" rule, and [vocabulary.md](../vocabulary.md) for the slot vocabulary. Each item's import line is in [install-paths.md](../install-paths.md).

**The native files.** Each holds one part; the choosing table below links straight to the section you need.

| File | What is in it |
| --- | --- |
| [setup.md](setup.md) | before the first install: the two react-native-css fixes |
| [root-layer.md](root-layer.md) | the layer tooltips and toasts are drawn in, at the root |
| [across-the-halves.md](across-the-halves.md) | one name across the halves, `PageHeader`, the four prop conversions, the web supersets, `file-picker` |
| [touch-targets.md](touch-targets.md) | 44pt touch targets, `touchTarget` and `touchRowClass` |

**Contents:** [Shapes on React Native](#shapes-on-react-native)

## Shapes on React Native

The native half is its own set: fewer shells, because a phone screen has fewer shapes in it. They
take their body as `contentSlot` like every other shell: `<PageLayout title="Projects" contentSlot={…} />`,
and `<GridLayout contentSlot={cards} />`, where the cards are an array or a fragment and each one
gets a cell.

A screen is `PageLayout`, on the phone as on the web: its title block pinned over a body that
scrolls. A detail screen for one record is a `PageLayout` that is always drawn, with `loading`
while the record loads, and `LoadState` in its body with `record`, `notFoundLabel` and
`level={2}`: the title's bar while it loads (`LoadState` draws no rows of its own there), the
failure or a not-found block with `description` and a way back in `actionSlot`, and nothing once
the record is there — see [layout/lists.md](../layout/lists.md#detail-pages).
A detail screen's header is that `PageLayout`'s own: the way back in `backSlot`, a colour dot in
`iconSlot`, the record's name as `title` (the kind of thing, "Project", until it is there), and
its badges with the buttons in `actionSlot`.

| The shape you are building | Use | Item |
| --- | --- | --- |
| A screen — a title, actions, a body that scrolls | `PageLayout` | `@cubeui/page-layout` |
| Chrome above, a body that scrolls, chrome below | `HeaderContentFooter scroll` | `@cubeui/header-content-footer` |
| The title block at the top of a screen | `PageHeader` | `@cubeui/page-header` |
| Two panes side by side, stacked when narrow | `SplitLayout`, `SidebarLayout` | `@cubeui/split-layout` |
| The app's sidebar on a tablet, a bar with the brand and icon links on a phone — see [layout/sidebar.md](../layout/sidebar.md#on-a-phone-a-bar-instead-of-the-rail) | `SidebarLayout sidebarHideBelow` | `@cubeui/split-layout` |
| A place in that bar: an icon link named by `label`, with a count badge or a status dot | `AppBarItem` | `@cubeui/sidebar` |
| An app's bar across the top — brand, places, a status line, actions — on its own; with no sidebar, in a `HeaderContentFooter`'s `headerSlot` over the screen — see [layout/app-bar.md](../layout/app-bar.md#app-bar) | `AppBar` | `@cubeui/app-bar` |
| An app's navigation sidebar: a header, titled lists of link rows, a footer of link or button rows | `Sidebar`, `SidebarSection`, `SidebarItem` | `@cubeui/sidebar` |
| A card with a title, actions and a footer | `CardLayout` | `@cubeui/card-layout` |
| A screen that is one card — a sign-in, a token gate — so its title is the heading: `level` 1–3, same size | `CardLayout level={1}` | `@cubeui/card-layout` |
| A sign-in or token screen: one card centred on the screen, scrolling above the keyboard — see [layout/centered-pages.md](../layout/centered-pages.md#centered-pages) | `CenteredCardLayout` | `@cubeui/centered-card-layout` |
| A dialog with a scrolling body and a discard guard | `DialogLayout` | `@cubeui/dialog-layout` |
| A heading over a group of fields or rows; on a card it is `CardLayout level={2}` | `Section` | `@cubeui/section` |
| Just the small muted label, as `title`, with an optional heading `level` | `SectionHeading` | `@cubeui/section-heading` |
| A settings row: a title and a line on what it does, a switch, select or button at the end — see [layout/facts.md](../layout/facts.md#setting-rows). A lone boolean with its caption is `SwitchField` | `SettingRow` | `@cubeui/setting-row` |
| A part of a screen that shows and hides — "Show completed (3)", a raw payload — see [layout/cards.md](../layout/cards.md#collapsible) | `Collapsible` | `@cubeui/collapsible` |
| Read-only facts: a label, a value, a hint under it, an action beside it — see [layout/facts.md](../layout/facts.md#property-lists) | `PropertyList`, `PropertyRow` | `@cubeui/property-list` |
| One figure on a card, or a pressable filter tile with a pressed state — see [layout/facts.md](../layout/facts.md#stat-tiles) | `StatTile` | `@cubeui/stat-tile` |
| A grid of cards or tiles, 1 to 4 to a row by width — see [layout/pages.md](../layout/pages.md#grids) | `GridLayout` | `@cubeui/grid-layout` |
| What an empty list says | `EmptyState` | `@cubeui/empty-state` |
| A screen that *is* its empty state — a first run, a record not found, a dead link — so its title is the heading: `level` 1–3, same size | `EmptyState level={1}` | `@cubeui/empty-state` |
| An empty list *inside* something — a card, a sidebar section, a popover: one muted line, optional small icon and action, never a heading — see [layout/lists.md](../layout/lists.md#empty-states) | `EmptyState compact` | `@cubeui/empty-state` |
| A form of any size — see [forms/native.md](../forms/native.md#on-react-native) | `useAppForm`, `Form` and its bound fields | `@cubeui/form` |
| A date or date and time, bound to a form field | `DateTimeField` | `@cubeui/date-time-field` |
| A `YYYY-MM-DD` day with no time, bound to a form field — see [forms/native.md](../forms/native.md#on-react-native) | `DayField` | `@cubeui/date-time-field` |
| A colour, bound to a form field | `ColorField` | `@cubeui/color-picker-field` |
| Several of a list, bound to a form field | `ComboboxField multiple` | `@cubeui/combobox-field` |
| One of a long, fetched or annotated list, bound to a form field — searchable, and `clearable` for a choice that may be left unmade | `ComboboxField` | `@cubeui/combobox-field` |
| One of a few short choices as pills, bound to a form field | `SegmentedField` | `@cubeui/segmented-field` |
| Name and value rows, bound to a form field | `KeyValueField` | `@cubeui/key-value-field` |
| A label, a control, a hint under it, and an error | `Field` and its parts | `@cubeui/field` |
| A row of pills that switches a view or a period — see [controls/combobox.md](../controls/combobox.md#segmented-control) | `SegmentedGroup`, `SegmentedButton` | `@cubeui/segmented` |
| Three or four exclusive choices, all on screen (a visibility, a plan) | `RadioGroup`, `RadioGroupItem` | `@cubeui/radio-group` |
| One value from a longer list, in a sheet — options as an array, with groups, rules and notes — see [controls/combobox.md](../controls/combobox.md#combobox) | `Combobox` | `@cubeui/combobox` |
| The app's light / dark / system setting and its palette, stored and applied — see [controls/theme.md](../controls/theme.md#theme) | `ThemePicker`, `useThemePreference`, `usePalettePreference`, `PaletteProvider` | `@cubeui/theme-picker` |
| The same, bound to a form field | `RadioGroupField` | `@cubeui/radio-group-field` |
| A date and a time as one `Date`, or an optional date only (`clearable mode="date"`) — see [controls/dates.md](../controls/dates.md#date-and-date-range) | `DateTimeInput` | `@cubeui/date-time-input` |
| A date, a date and time, or a date range, behind one trigger — see [controls/dates.md](../controls/dates.md#date-and-date-range) | `DatePicker`, `DateRangePicker` | `@cubeui/date-picker` |
| ‹ and › around a day, week or month, with Today — see [controls/dates.md](../controls/dates.md#period-stepper) | `PeriodStepper` | `@cubeui/period-stepper` |
| How much of something is done — an upload, a context window that warns as it fills — see [controls/progress.md](../controls/progress.md#progress) | `Progress`, `warningAt`, `negativeAt` | `@cubeui/progress` |
| A whole split into its parts, with a legend — tokens by source, time by kind — see [controls/progress.md](../controls/progress.md#breakdown-bar) | `BreakdownBar` | `@cubeui/breakdown-bar` |
| A dot for something live, connected, stale or failing, pulsing or still — see [controls/display.md](../controls/display.md#status-dot) | `Badge` with no children, `pulse` | `@cubeui/badge` |
| A colour-coded thing — see [controls/display.md](../controls/display.md#colour) | `ColorDot`, `Card accentColor`, `readableTextColor` | `@cubeui/color-dot`, `@cubeui/card`, `@cubeui/readable-text-color` |
| A count, a file size, a duration, a date or "3 days ago" as text, and a row of them joined with ` · ` — see [controls/dates.md](../controls/dates.md#numbers-sizes-and-dates-as-text) | `formatCount`, `formatBytes`, `formatDuration`, `formatDate`, `formatDateTime`, `formatAgo`, `joinStats` | `@cubeui/format` |
| A `YYYY-MM-DD` day; today kept live | `@/lib/day`, `useToday` | `@cubeui/day`, `@cubeui/today` |
| The signed-in token and signing out; an id for a row made here; a sign-in link; an Apollo result for `LoadState` — see [app-helpers.md](../app-helpers.md) | `createSessionToken`, `endSession`, `newId`, `magicLinkSearch`, `queryLike` | `@cubeui/session-token`, `@cubeui/new-id`, `@cubeui/magic-link`, `@cubeui/query-like` |
| A text field with an icon inside it — see [controls/inputs.md](../controls/inputs.md#an-icon-in-an-input) | `Input leadingSlot`, `Input trailingSlot` | `@cubeui/input` |
| A tag picker: chips on a trigger, a searchable list in a sheet, each chip removable — see [controls/combobox.md](../controls/combobox.md#several-at-once) | `Combobox multiple` | `@cubeui/combobox` |
| A search box; a debounced value — see [controls/inputs.md](../controls/inputs.md#search) | `SearchInput`, `useDebouncedValue` | `@cubeui/search-input` |
| Key caps, shortcuts — see [controls/menus.md](../controls/menus.md#keyboard-shortcuts) | `Kbd`, `useHotkey` | `@cubeui/kbd`, `@cubeui/hotkey` |
| A search box over rows that filter as you type, each chosen by a press — see [controls/menus.md](../controls/menus.md#command) | `Command` and its parts | `@cubeui/command` |
| A tag or filter chip the user can take off — see [controls/badges.md](../controls/badges.md#removable-badge) | `Badge onRemove` | `@cubeui/badge` |
| A status as a badge, from the app's map of statuses — see [controls/badges.md](../controls/badges.md#status-badge) | `StatusBadge` | `@cubeui/status-badge` |
| An icon-only button, its name as its tooltip, and a `hint` with a reason that survives `disabled` — see [controls/buttons.md](../controls/buttons.md#icon-buttons) | `Button` in an `icon*` size | `@cubeui/button` |
| A button that deletes, discards, revokes or resets and asks first — see [controls/buttons.md](../controls/buttons.md#destructive-buttons) | `ConfirmButton` | `@cubeui/confirm-button` |
| A button that copies a value and ticks when it has — see [controls/copy-and-download.md](../controls/copy-and-download.md#copy-button) | `CopyButton` | `@cubeui/copy-button` |
| A key or a secret shown once, with its warning and a copy button — see [controls/copy-and-download.md](../controls/copy-and-download.md#a-secret-shown-once) | `SecretReveal` | `@cubeui/secret-reveal` |
| Name and value pairs to edit — headers, environment variables — see [controls/key-value.md](../controls/key-value.md#key-value-editor) | `KeyValueEditor` | `@cubeui/key-value-editor` |
| A button that saves a file, `downloadBlob()` and `downloadUrl()` — see [controls/copy-and-download.md](../controls/copy-and-download.md#download-button) | `DownloadButton` | `@cubeui/download-button` |
| A block of preformatted text — a config file, a command, a payload, a log — or one value in a box with a copy button — see [controls/code-and-markdown.md](../controls/code-and-markdown.md#code-block) | `CodeBlock` | `@cubeui/code` |
| A callout — a warning, a note, the last error — see [controls/display.md](../controls/display.md#alert) | `Alert` | `@cubeui/alert` |
| A loading indicator — see [controls/display.md](../controls/display.md#spinner) | `Spinner` | `@cubeui/spinner` |
| A pulsing placeholder block — see [controls/display.md](../controls/display.md#skeleton) | `Skeleton` | `@cubeui/skeleton` |
| Whether the reader asked for reduced motion, for an `Animated` loop or a scroll of your own — see [controls/index.md](../controls/index.md#motion) | `useReducedMotion` | `@cubeui/reduced-motion` |
| The layer tooltips and toasts are drawn in, for an app with no `ToastProvider` — see [A layer at the root](root-layer.md#a-layer-at-the-root) | `OverlayHost` | `@cubeui/overlay` |
| A one-pixel rule between groups — see [controls/display.md](../controls/display.md#separator) | `Separator` | `@cubeui/separator` |
| An icon — see [controls/icons.md](../controls/icons.md#icons) | the lucide names | `@cubeui/icons` |
| A form in a modal, with the unsaved-changes guard — see [forms/app-form.md](../forms/app-form.md#forms-in-dialogs) | `DialogLayout hasUnsavedChanges` | `@cubeui/dialog-layout` |
| A page that asks before it is left with unsaved edits — see [layout/dialogs.md](../layout/dialogs.md#a-page-with-unsaved-edits) | `useUnsavedChangesGuard`, `UnsavedChangesDialog` | `@cubeui/unsaved-changes-guard` |
| An action that deletes, discards, revokes or resets — `requireText` to ask for its name first, see [controls/buttons.md](../controls/buttons.md#type-the-name-to-confirm) | `ConfirmDialog` | `@cubeui/confirm-dialog` |
| A popover of actions — a ⋯ menu, Rename / Move / Delete on a row — see [controls/menus.md](../controls/menus.md#menu) | `Menu`, `MenuItem` | `@cubeui/menu` |
| A popover of on/off rows that stays open, or a one-of-N filter behind a button — see [controls/menus.md](../controls/menus.md#menu) | `MenuCheckboxItem`, `MenuRadioGroup`, `MenuRadioItem` | `@cubeui/menu` |
| The list rows sit in: a `<ul>` with a rule between rows and the padding around each — see [layout/list-rows.md](../layout/list-rows.md#list) | `List` | `@cubeui/list` |
| A list row: an avatar or checkbox, a title over a line, a date and buttons at the far end, optionally pressable — see [layout/list-rows.md](../layout/list-rows.md#listitem) | `ListItem` | `@cubeui/list-item` |
| The row of filters over a list, with a count and Clear filters — see [layout/list-rows.md](../layout/list-rows.md#filterbar) | `FilterBar` | `@cubeui/filter-bar` |
| Load more under a paged list — see [controls/buttons.md](../controls/buttons.md#load-more) | `LoadMoreButton` | `@cubeui/load-more-button` |
| Files and folders nested from a flat list of paths, with folding folders, a selected file, row actions and a drag onto a folder — see [layout/trees-and-tables.md](../layout/trees-and-tables.md#filetree) | `FileTree` (and `buildTree` from `@/lib/tree`) | `@cubeui/file-tree` |
| A list row that opens onto detail: badges, a title, a line of facts, a body under it — see [layout/list-rows.md](../layout/list-rows.md#collapsiblerow) | `CollapsibleRow` | `@cubeui/collapsible-row` |
| A list screen's failed / loading / empty rungs, or a detail screen's failed / loading / not found (`record`, `notFoundLabel`) | `LoadState` | `@cubeui/load-state` |
| A route that threw — render it as the whole error boundary: `role="alert"`, `title` (the screen's heading), `details` (the raw message, for a bug report), `actionSlot` (a Reload beside Try again; `actionsSlot` is its old name, deprecated), drawn as `Empty`'s block with a red bubble and a 16px title, its line from `describeError` as `LoadError`'s is — see [layout/lists.md](../layout/lists.md#errorpage) | `ErrorPage` (once `RouteError`, deprecated) | `@cubeui/error-page` |

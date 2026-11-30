# cubeui controls: Badges

`Badge` with an ✕ that takes it off, and `StatusBadge`, which maps an app's statuses to words and colours.

Part of the cubeui skill. Read [SKILL.md](../SKILL.md) first, and [index.md](index.md) for what every control here shares. The badge's colours and its dot are in [display.md](display.md#colour).

**Contents**

- [Removable badge](#removable-badge)
- [Status badge](#status-badge)

## Removable badge

A tag or filter chip the user can take off is `Badge` with `onRemove`, on both halves:

```tsx
<Badge
  backgroundColor={tag.color}
  textColor={readableTextColor(tag.color)}
  onRemove={() => untag(tag)}
>
  {tag.name}
</Badge>
```

<!-- props:Badge -->
`Badge`'s props, from the TSDoc in `registry/ui/badge.tsx`:

| Prop | Type | Default | What it is |
| --- | --- | --- | --- |
| `variant` | `"default" \| "secondary" \| "destructive" \| "outline" \| "ghost" \| "link" \| "positive" \| "warning" \| "info" \| "destructive-soft" \| "positive-soft" \| "warning-soft" \| "info-soft"` | `"default"` | What the badge says, which picks its colours: `default` for a label with nothing to say; `positive`, `warning`, `destructive` and `info` for a status, filled; each `-soft` for the same status as a tint, quieter beside text; `outline` and `secondary` for a quiet tag. `ghost` and `link` are kept for shadcn code. |
| `backgroundColor` | `string` |  | Overrides the variant's background with a literal colour — for a badge standing in for a user-chosen tag or category. Passing it also drops the variant's label colour, since the caller's background is unknown and `text-neutral-foreground` would be a guess. Pair it with `readableTextColor` when the label has to stay legible on an arbitrary hue. |
| `textColor` | `string` |  | Overrides the label's colour, for the same case as `backgroundColor`: with an arbitrary hue behind it, neither the variant's label colour nor the `text-foreground` fallback is guaranteed to be legible. `readableTextColor` is what computes the value to pass. |
| `className` | `string` |  | On the badge's box, the pill or the dot. |
| `label` | `string` |  | What the dot stands for: its accessible name, and on the web its tooltip under the pointer. In the pill form the text is already the name, so there it only feeds `removeLabel`'s default when the children hold no text of their own. |
| `onRemove` | `(() => void)` |  | Draws a trailing ✕, a button of its own, that calls this — a tag or a filter chip the user can take off. The ✕ is in the label's colour, and pressing it reaches nothing else on the badge. Ignored by the dot, which has no room for it, and by the web half's `asChild`, whose one child is the whole badge. |
| `mono` | `boolean` | `false` | Sets the label in monospace at normal weight, for a machine string: an id, a tool name, a cron expression. It is on the label's type, not the container, so it reaches the `Text` on native. `variant` stays free for colour. |
| `pulse` | `boolean` | `false` | Pulses the dot, for something live: a run in progress, a connection that is up. The dot only; a badge with children ignores it. It stops for a reader who asked for reduced motion. |
| `removeLabel` | `string` |  | The ✕'s accessible name. Defaults to `Remove <text>`, the badge's own text. |
| `children` | `ReactNode` |  | The label: text, a number, or elements such as an icon beside text. Absent — including an empty string — collapses the badge to a dot. |
<!-- /props -->

- `variant` is shadcn's six (`default`, `secondary`, `destructive`, `outline`, `ghost`, `link`)
  and three meanings of cubeui's own: `positive`, `warning` and `info`. There is no `success`: the
  word is `positive`, as on `Button` and in the tokens. A toast's tone is the token's word too:
  `toast("Saved", "positive")`, beside `negative`, `warning` and `info`.
- Each coloured meaning has a `-soft` form: `destructive-soft`, `positive-soft`, `warning-soft` and
  `info-soft`. Use it for a badge that is not the main thing on its row, such as a status in a
  long list, where a solid fill on every row drowns the titles. It is a tint and an edge in the
  hue with a dot before the words, and the words stay the foreground, because the hue on its own
  tint is under 4.5:1. Do not pass `text-negative` to "fix" that. With no children a soft badge is
  the solid dot. `badgeVariants` gives the pill's classes but not the dot.
- It draws a trailing ✕ in the label's colour — the variant's, or `textColor` — at the badge's
  icon size. Do not wrap the badge in a second pill with a `Pressable` beside it.
- The ✕ is a button named `removeLabel`, default `Remove <text>`. On the web it is
  `type="button"`, so it never submits a form, and its press stops there: the badge's own
  `onClick` does not fire. The hit area is bigger than the glyph and the pill is no taller.
- The dot (no children) ignores `onRemove`, and so does the web's `asChild`.
- A dot with a `label` shows it as a tooltip under the pointer on the web, a soft variant's dot
  too: its colour is all a sighted reader has, and two status colours can be one colour to a
  reader with a colour-vision deficiency. Give every dot that means something a `label`. The
  tooltip is not its description, so the name is read once.
- `mono` sets the label in monospace at normal weight, for a machine string: a tool name, an id,
  a cron expression. Write `<Badge variant="outline" mono>{name}</Badge>`, not
  `className="font-mono font-normal"`: a class lands on the container, which on native does not
  reach the label's `Text`. It goes with any `variant` and with `onRemove`.
- `pulse` breathes a dot for something live: `<Badge variant="positive" label="Live" pulse />`.
  Do not hand-draw a `size-2 rounded-full animate-pulse` span. It pulses on device too (a CSS
  keyframe does nothing there), stops under the system's reduced-motion setting on both halves,
  and is ignored by a badge with children.

## Status badge

A status worn as a badge — a run's, a host's, a document's — is `StatusBadge`, on both halves. The
map from each status to its words and colour is the app's, because the statuses are its domain's;
`StatusBadge` looks the status up in it and draws the `Badge`. Do not write the lookup, the
`?? { label: status, variant: "outline" }` and the `<Badge>` once per status type:

```tsx
const HOST_STATUSES = {
  ONLINE: { label: "Online", variant: "positive-soft", iconSlot: <CircleCheck /> },
  UNREACHABLE: { label: "Unreachable", variant: "destructive-soft", iconSlot: <TriangleAlert /> },
  PENDING: { label: "Waiting", variant: "secondary" },
} as const satisfies Record<HostStatus, StatusLook>;

<StatusBadge status={host.status} statuses={HOST_STATUSES} />
```

<!-- props:StatusBadge -->
`StatusBadge`'s props, from the TSDoc in `registry/ui/status-badge.tsx`:

| Prop | Type | Default | What it is |
| --- | --- | --- | --- |
| `status` (required) | `NoInfer<Status> \| string & Record<never, never>` |  | The status as it came. Its type offers the map's keys, and takes any string as well, so a status from a newer server, or one typed as a plain `string`, still compiles and is drawn as its own text. |
| `statuses` (required) | `Readonly<Record<Status, StatusLook>>` |  | The app's map from each status to its label, colour and icon. Keyed by the status type (`satisfies Record<HostStatus, StatusLook>`), so a status added to the schema is a type error until it has a look. |
| `className` | `string` |  | On the badge. |
<!-- /props -->

- **Each entry is a `StatusLook`**: `label` (the reader's words), `variant` (`Badge`'s) and an
  optional `iconSlot`, all exported from `@cubeui/status-badge`.
- **Key the map by the status type**, with `satisfies Record<HostStatus, StatusLook>` or a
  `Record<HostStatus, StatusLook>` annotation, so a status added to the schema is a build error
  until it has a look. `status` itself takes any string as well as the map's keys, so a status
  typed `string` compiles.
- **A status the map does not know is drawn as it came, in `outline`**, rather than throwing or
  drawing nothing: the server can be newer than the bundle. Words on `Object.prototype`
  (`constructor`) are not entries.
- **Colour is never the only signal.** The label already says the status; give the statuses that
  are a verdict an `iconSlot` as well, so two of them still read apart in a row where the colour
  is the same to a reader with a colour-vision deficiency. The badge sizes the icon.
- `variant` is `Badge`'s: a `-soft` form for a status in a long list, the filled one where the
  status is the main thing on its row, `outline` or `secondary` for a state that is no verdict.
- A badge made in some other way — with `onRemove`, `mono`, a `backgroundColor` — is a `Badge`.

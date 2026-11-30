# cubeui controls: Progress and breakdowns

`Progress` for how much is done, and `BreakdownBar` for a whole split into its parts.

Part of the cubeui skill. Read [SKILL.md](../SKILL.md) first, and [index.md](index.md) for what every control here shares.

**Contents**

- [Progress](#progress)
- [Breakdown bar](#breakdown-bar)

## Progress

```tsx
<Progress value={done} max={turns} label="Re-embedding progress" valueLabel={`${done} of ${turns} turns`} />
<Progress value={job.progress * 100} label={`${job.name} upload`} />
<Progress value={used} max={window} warningAt={window * 0.8} negativeAt={window * 0.95} label="Context window" />
```

<!-- props:Progress -->
`Progress`'s props, from the TSDoc in `registry/ui/progress.tsx`:

| Prop | Type | Default | What it is |
| --- | --- | --- | --- |
| `value` | `number \| null` |  | How much is done, from 0 to `max`. Clamped to that range. Left out (or `null`), the bar is indeterminate: a third of the track sweeping across it, and announced with no value, as Radix's is. Under reduced motion the sweep holds still in the middle, off the start, so it is never read as an amount. |
| `max` | `number` | `100` | What `value` is out of. 100 unless given, so a percentage needs nothing. |
| `label` | `string` |  | What is progressing — "Re-embedding progress". The bar's accessible name. |
| `valueLabel` | `string` |  | The value in words, read instead of the bare number: "1,204 of 5,880 turns". Without it a screen reader says the percentage, which is right when the number means nothing else. |
| `className` | `string` |  | On the track, the full-width bar the fill is drawn in. A different height is an `h-*` here. |
| `warningAt` | `number` |  | The value, in `value`'s own units, from which the fill turns `warning`: a context window or a disk filling up. The bar's length already says how full it is; the colour says it matters. |
| `negativeAt` | `number` |  | The value from which the fill turns `negative`, past `warningAt` when both are given: a window about to overflow, a quota about to run out. |
| `indicatorClassName` | `string` |  | The filled part, for a look of its own. A fill that warns as it fills is `warningAt`. |
<!-- /props -->

`@cubeui/progress`, on both halves, for a bar showing how much of something is done — an upload,
a re-embed, a context window filling. It is one self-closing element: do not draw a track `div`
with a filled `div` and a `style.width` inside it.

- `value` is shadcn's: 0 to `max`, and `max` is 100 by default, so a percentage needs nothing
  else. It is clamped to `[0, max]`, so an overshoot draws a full bar, not a longer one.
- It is `role="progressbar"` with `aria-valuemin`, `aria-valuemax` and `aria-valuenow`. `label`
  is its accessible name; give one, since a bar with no name is read as "progress bar, 40%".
  `aria-label` works too, so a shadcn call site ports unchanged.
- `valueLabel` is the value in words, read instead of the number ("1,204 of 5,880 turns"). Leave
  it out when the percentage is what the number means.
- No `value` (or `null`) is indeterminate: announced with no value, and drawn as a third of the
  track sweeping across it, so it never looks like 0%. Under reduced motion the segment holds still
  in the middle third, on both halves. Use it where the bar will get a value soon, such as an
  upload before its first progress event; a wait with no bar to fill is a
  [`Spinner`](display.md#spinner).
- The track has a `border-foreground/50` edge, a control's, so its whole length is 3:1 from the
  page or a card in every palette; the fill sits inside it.
- `warningAt` and `negativeAt` turn the fill `warning`, and then `negative`, from the value each
  names, in `value`'s units: a context window or a quota filling up. Pass them rather than
  picking the fill's class with a function of your own. The colour is stepped, never a blend
  between the two: the tokens are the only colours, and each tone is 3:1 from the track in every
  palette. The bar's length and its value already say how full it is, so the colour is not the
  only signal; say in `valueLabel` or the text beside it when the amount matters.
- `className` is the track (`h-1.5` for a thinner one); `indicatorClassName` is the filled part,
  for a look of its own. Colours are tokens, as everywhere.
- A bar of several coloured parts (a breakdown, a stacked share) is not a progress bar and not
  this component: it is [`BreakdownBar`](#breakdown-bar).

## Breakdown bar

```tsx
<BreakdownBar
  parts={kinds.map((kind) => ({
    label: kind.label,
    value: kind.seconds,
    color: kind.color,
    valueLabel: formatSeconds(kind.seconds),
  }))}
/>
```

<!-- props:BreakdownBar -->
`BreakdownBar`'s props, from the TSDoc in `registry/ui/breakdown-bar.tsx`:

| Prop | Type | Default | What it is |
| --- | --- | --- | --- |
| `parts` (required) | `readonly BreakdownPart[]` |  | The parts, in the order the bar draws them from its start and the legend lists them. |
| `className` | `string` |  | On the whole: the bar and the legend under it. |
<!-- /props -->

`@cubeui/breakdown-bar`, on both halves, for a whole split into its parts: a request's tokens by
where they came from, a day's time by kind, a disk by what fills it. Do not draw a row of
`style.width` divs and a legend of dots by hand.

- It draws one bar of the parts, each as wide as its share of their sum, 2px apart, and a legend
  under it: a row per part with its dot, its `label`, its `valueLabel` when given and its share as
  a percentage, in a column at the far end.
- The legend is what a screen reader reads, as a list; the bar is decoration. So colour is never
  the only way to tell two parts apart, and there is no tooltip to find them by.
- A part's `color` is the caller's hex, as a tag's is, drawn through `hexToAccent` so it shows
  on the page and a card of the theme it is drawn in. The dots are `ColorDot`s of the same colours.
- `value` is in any unit; only the shares are drawn. A part of 0 keeps its legend row and draws
  nothing in the bar. When every part is 0 the bar is the empty track; a screen with nothing
  measured usually wants an `EmptyState` in its place.
- What the breakdown is of goes in the heading over it, a `CardLayout`'s `title` or a line of
  text: it has no title of its own.

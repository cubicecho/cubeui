# cubeui controls: Dates, and numbers as text

`DatePicker`, `DateRangePicker`, `DateTimeInput` and `PeriodStepper`, and the helpers that write numbers, sizes, dates and calendar days as text.

Part of the cubeui skill. Read [SKILL.md](../SKILL.md) first, and [index.md](index.md) for what every control here shares.

**Contents:** [Date and date range](#date-and-date-range) · [Period stepper](#period-stepper) ·
[Numbers, sizes and dates as text](#numbers-sizes-and-dates-as-text) · [Calendar days](#calendar-days)

## Date and date range

```tsx
<DatePicker value={dueAt} onValueChange={setDueAt} showTime />
<DateRangePicker value={window} onValueChange={setWindow} numberOfMonths={2} />
```

<!-- props:DatePicker -->
`DatePicker`'s props, from the TSDoc in `registry/ui/date-picker.tsx`:

| Prop | Type | Default | What it is |
| --- | --- | --- | --- |
| `aria-label` | `string` |  | The field's name. The trigger is named by it and the date after it — `"Due"` makes it `"Due, September 15th, 2026"`, or `"Due, Pick a date"` while empty — as `DateTimeInput`'s is. |
| `aria-labelledby` | `string` |  | The field's name by reference — the id of the `Label` above it. The trigger takes it followed by a reference to its own date text, so it is named "Due September 15th, 2026". |
| `id` | `string` |  | The trigger's id: what a `FieldLabel htmlFor` points at on the web, and a target for `aria-labelledby` on device. |
| `value` | `Date \| null` |  | The chosen day, or `null` (or `undefined`) for none, when the trigger reads `placeholder`. |
| `onValueChange` (required) | `((value: Date \| null) => void)` |  | Told the new day when the reader picks one, and `null` when they clear it. |
| `showTime` | `boolean` | `false` | Adds a time box under the calendar and keeps the clock through a day change. |
| `placeholder` | `string` | `"Pick a date"` | What the trigger reads with no date chosen. |
| `format` | `string` |  | How the chosen date reads on the trigger. Defaults to `PPP`, or `PPP p` with a time. |
| `disabledDates` | `DateMatcher \| DateMatcher[]` |  | Which days cannot be chosen — a `DateMatcher`, so `{ before: new Date() }` works. |
| `clearable` | `boolean` | `true` | A Clear row under the calendar while a date is chosen, which sets the value to `null`. Turn it off for a date the field cannot be without. |
| `disabled` | `boolean` |  | The trigger cannot be pressed, and the field reads as unavailable. |
| `className` | `string` |  | On the trigger, the field-shaped button that opens the calendar. |
| `contentClassName` | `string` |  | On the popover the calendar is drawn in. |
| `calendarProps` | `Omit<CalendarProps, "mode" \| "selected" \| "onSelect" \| "disabled">` |  | Anything else the calendar takes: `startMonth`, `numberOfMonths`, `weekStartsOn`. |
<!-- /props -->

<!-- props:DateRangePicker -->
`DateRangePicker`'s props, from the TSDoc in `registry/ui/date-picker.tsx`:

| Prop | Type | Default | What it is |
| --- | --- | --- | --- |
| `aria-label` | `string` |  | The field's name. The trigger is named by it and the date after it — `"Due"` makes it `"Due, September 15th, 2026"`, or `"Due, Pick a date"` while empty — as `DateTimeInput`'s is. |
| `aria-labelledby` | `string` |  | The field's name by reference — the id of the `Label` above it. The trigger takes it followed by a reference to its own date text, so it is named "Due September 15th, 2026". |
| `id` | `string` |  | The trigger's id: what a `FieldLabel htmlFor` points at on the web, and a target for `aria-labelledby` on device. |
| `placeholder` | `string` | `"Pick a date range"` | What the trigger reads with no date chosen. |
| `format` | `string` |  | How the chosen date reads on the trigger. Defaults to `PPP`, or `PPP p` with a time. |
| `disabledDates` | `DateMatcher \| DateMatcher[]` |  | Which days cannot be chosen — a `DateMatcher`, so `{ before: new Date() }` works. |
| `clearable` | `boolean` | `true` | A Clear row under the calendar while a date is chosen, which sets the value to `null`. Turn it off for a date the field cannot be without. |
| `disabled` | `boolean` |  | The trigger cannot be pressed, and the field reads as unavailable. |
| `className` | `string` |  | On the trigger, the field-shaped button that opens the calendar. |
| `contentClassName` | `string` |  | On the popover the calendar is drawn in. |
| `value` | `DateRange \| null` |  | The chosen range, or `null` (or `undefined`) for none. `to` is unset while only the start is picked. |
| `onValueChange` (required) | `((value: DateRange \| null) => void)` |  | Told the range on every pick, so first with only `from` set, and `null` when the reader clears it. |
| `numberOfMonths` | `number` | `2` | Months side by side. Two, because a range usually crosses one. |
| `calendarProps` | `Omit<CalendarProps, "mode" \| "selected" \| "onSelect" \| "disabled">` |  | Anything else the calendar takes: `startMonth`, `weekStartsOn`. |
<!-- /props -->

<!-- props:DateTimeInput -->
`DateTimeInput`'s props, from the TSDoc in `registry/ui/date-time-input.tsx`:

| Prop | Type | Default | What it is |
| --- | --- | --- | --- |
| `mode` | `"datetime" \| "date"` |  | `"datetime"` (default) draws the time field beside the date. `"date"` drops it: a picked day is committed at local midnight, which is what a due date or a birthday is. |
| `placeholder` | `string` |  | What the trigger reads while the value is `null`. Only reachable with `clearable`. |
| `disabled` | `boolean` |  | Neither the date nor the time can be changed. A bound `DateTimeField` passes its own `disabled` here, and fades its label with it. |
| `className` | `string` |  | On the row that holds the date's trigger and the time box. |
| `id` | `string` |  | The trigger's id — what a `FieldLabel htmlFor` points at on the web. React Native takes `id` as its `nativeID`, so on device it is a target for `aria-labelledby` rather than a label's. A `<label for>` names the trigger by the label alone — the date is not in the name — so pass `aria-labelledby` when the field has a label with an id. |
| `aria-label` | `string` |  | The field's name. The trigger is named by it and the date after it — `"Due"` makes it `"Due, September 15th, 2026"`, or `"Due, Pick a date"` while empty. In `"datetime"` mode the time box is named after it too — `"Due, time"` — so two of these in one form are not both "Time". |
| `aria-labelledby` | `string` |  | The field's name by reference — the id of the `Label` above it. The trigger takes it followed by a reference to its own date text, so it is named "Due September 15th, 2026". The time box takes it followed by its own id, and its own `aria-label` of "time" is what that second reference reads, so it is named "Due time". |
| `aria-describedby` | `string` |  | Web only, on the trigger: native has no description relation. A bound field's hint and error. |
| `aria-invalid` | `boolean \| "true" \| "false"` |  | The value was refused: the trigger's edge turns `negative` on both halves, as a field's does. The attribute itself is web only, on the trigger. |
| `aria-required` | `boolean \| "true" \| "false"` |  | Web only, on the trigger. |
| `clearable` | `boolean` |  | The value may be empty: the trigger shows `placeholder`, and a Clear row commits `null`. |
| `value` (required) | `Date \| null` |  | The date and time shown. Without `clearable` there is always one; with it, `null` is no date, and the trigger reads `placeholder`. |
| `onChange` (required) | `((next: Date) => void) \| ((next: Date \| null) => void)` |  | Told the new date and time on every change: a day picked, a time typed. With `clearable` it is handed `null` when the reader clears it. |
<!-- /props -->

**On both halves**, from `@cubeui/date-picker` (it installs to `components/date-picker`). The
web half is compiled from the React Native source and draws react-day-picker, as it always did; on
device the popover is a centred sheet and the months stack.

- `showTime` adds a time input inside the popover, which stays open after a day is picked so the
  time can follow. A first pick is the day at midnight; picking a new day keeps the value's clock.
- `format` is a `date-fns` pattern for the trigger's text; `disabledDates` is passed to the
  calendar. `calendarProps` takes the calendar's shared props (`startMonth`, `weekStartsOn`,
  `defaultMonth`) on both halves, and on the web the rest of react-day-picker's too.
- `clearable` (on by default) puts a clear in the popover, and clearing sets `null`.
- The range picker closes on the second press after it opens, so the first press starts a range
  rather than ending one. Its value is a `DateRange` (`{ from, to? }`), exported beside it.
- The trigger is a button, which is labelable, so `htmlFor` works on the web — but the `aria-*`
  props still need the function form of `controlSlot`. `aria-describedby`, `aria-invalid` and
  `aria-required` are web only as attributes; `aria-invalid` is drawn on both halves.
- The trigger looks like a field, as `Combobox`'s does: `bg-background` with no hover fill,
  focus turns its edge `active`, and `aria-invalid` turns it `negative`, with focus still
  winning. `DateRangePicker` and `DateTimeInput` draw the same trigger.
- `combineDateAndTime(day, clock)` and `setTime(day, "14:30")` are exported for the same
  arithmetic at a call site.

`DatePicker` owns a full-width trigger and puts its time box in the popover. The other date field
on both halves is `@cubeui/date-time-input` — the time box beside the trigger, and a date and a
time as one `Date` by default:

```tsx
<DateTimeInput value={startsAt} onChange={setStartsAt} />
```

The date comes from a `Calendar` in a `Popover` and the time from an `Input type="time"`, and the
two always commit one `Date` back — a caller never reassembles one. Picking a new day keeps the
clock.

Two props turn it into the optional, date-only field an Expo app needs for a due date:

```tsx
<DateTimeInput clearable mode="date" value={dueOn} onChange={setDueOn} placeholder="No due date" />
```

- `mode="date"` drops the time box, and a picked day is committed at local midnight.
- `clearable` is what lets the value be `null`: the trigger reads `placeholder` while it is, and a
  Clear row in the popover commits `null`. It is also what puts `null` in the types — without it
  `value` is `Date` and `onChange` is `(next: Date) => void`, so a caller holding `Date | null`
  has to say `clearable`. In `"datetime"` mode the time box waits, disabled, until a date is set.
- `disabled` locks the trigger and the time box. `DateTimeField` passes the field's own, and its
  label fades with them.
- It takes `onChange`, not `onValueChange` — it predates the vocabulary, and renaming it would
  break every caller.

Name it the way a form names any control. `aria-labelledby` and `aria-label` name the trigger by
the field **and** the date, so a screen reader hears "Due, September 15th, 2026" rather than just
"Due"; in `"datetime"` mode the time box is named after the field too, so a form with a start and
an end does not have two boxes called "Time":

```tsx
<Label id="starts-label">Starts</Label>                       {/* both halves */}
<DateTimeInput aria-labelledby="starts-label" value={startsAt} onChange={setStartsAt} />
{/* trigger "Starts September 3rd, 2026", time box "Starts time" */}

<DateTimeInput aria-label="Ends" value={endsAt} onChange={setEndsAt} />
{/* trigger "Ends, September 3rd, 2026", time box "Ends, time" */}

<DateTimeInput aria-label="Due" clearable mode="date" placeholder="No due date" value={null} … />
{/* trigger "Due, No due date" — the placeholder stands in for the date */}

<FieldLabel htmlFor="due">Due</FieldLabel>                  {/* web only, and loses the date */}
<DateTimeInput id="due" clearable mode="date" value={dueOn} onChange={setDueOn} />
{/* trigger "Due" — the date is only its text */}
```

- **Prefer `aria-labelledby` to `htmlFor`.** A `<label for>` replaces a button's contents as its
  name, so the trigger is just "Due" and the date is not in it. The component cannot fix that from
  inside: it never sees the label's id, and pointing the trigger at itself puts the date in the
  name in Chromium but doubles it when no label exists, and Playwright's name engine drops the
  label instead. Give the `FieldLabel` an `id` and pass that as
  `aria-labelledby`; `id` still makes the trigger a target for a label that has nothing better.
- `htmlFor` names the trigger only — a label points at one control — so the time box stays
  "Time". Another reason a `mode="datetime"` field takes `aria-labelledby` (or `aria-label`).
- `htmlFor` is web only: the native `Label` has nothing to associate. `Label id` is on both
  halves, so `aria-labelledby` is the one that works everywhere; on device React Native takes the
  `id` as a `nativeID`, and iOS reads no reference at all, so pass `aria-label` when VoiceOver has
  to hear the name — it is composed with the date on device too.
- With no name given, the trigger is read by its text — the date or the placeholder — and the
  time box is "Time", as before.
- In a form, `DateTimeField` or `DayField` (`@cubeui/date-time-field`) does the `aria-labelledby` wiring for
  you — see [forms/native.md](../forms/native.md#on-react-native).

`DatePicker` and `DateRangePicker` name their trigger the same way. Pass the field's name alone,
never the date with it: `aria-label={`Due, ${date}`}` reads the date twice. A test finds the
trigger by `/^Due/`, or by the whole name, not by `"Due"`.

`DatePicker` is the richer one — `format`, `disabledDates`, `calendarProps`, a range picker, and
a `FormField`'s `aria-*` on the trigger — and takes `onValueChange`.

## Period stepper

The control over a day, week or month view — ‹ and › around the period shown, and a way back to
today — is `PeriodStepper`, on both halves. It holds no dates: the caller works out the period,
its label, the steps either side and whether it is the current one (with `date-fns`, or the
app's own helpers), and this draws the answer.

```tsx
<PeriodStepper
  label={`Week of ${format(start, "d MMM")}`}
  previousLabel="Previous week"
  nextLabel="Next week"
  onPrevious={() => setWeeksBack(weeksBack + 1)}
  onNext={() => setWeeksBack(weeksBack - 1)}
  canGoNext={weeksBack > 0}
  isCurrent={weeksBack === 0}
  onToday={() => setWeeksBack(0)}
  todayLabel="This week"
/>

<PeriodStepper
  label={formatDay(date)}
  previousLabel="Previous day"
  nextLabel="Next day"
  previousLinkSlot={<Link to={`/${shiftDays(date, -1)}`} />}
  nextLinkSlot={<Link to={`/${shiftDays(date, 1)}`} />}
  canGoNext={date < today}
  nextHint="Tomorrow has not happened yet"
  isCurrent={date === today}
  todayLinkSlot={<Link to={`/${today}`} />}
  todayLabel="Back to today"
/>
```

<!-- props:PeriodStepper -->
`PeriodStepper`'s props, from the TSDoc in `registry/ui/period-stepper.tsx`:

| Prop | Type | Default | What it is |
| --- | --- | --- | --- |
| `label` | `string` |  | The period shown, in the reader's words: "Week of 23 Nov", "Thursday 26 November". Drawn between the steps and announced politely as it changes, so a step is heard as well as seen. Left out, ‹ and › sit one gap apart, with nothing between them. |
| `labelSlot` | `SlotNode` |  | A control in the label's place, for a period the reader can also pick: a date input or a `DatePicker`. It names itself, so nothing is announced for it. Wins over `label`. |
| `previousLabel` (required) | `string` |  | The ‹ button's name, which is all an icon says: "Previous week". |
| `nextLabel` (required) | `string` |  | The › button's name: "Next week". |
| `onPrevious` | `(() => void)` |  | Steps back a period. Or give `previousLinkSlot`. |
| `previousLinkSlot` | `ReactElement` |  | Steps back as a router link instead: an element with no children, `<Link to="/2026-11-25" />`. |
| `onNext` | `(() => void)` |  | Steps forward a period. Or give `nextLinkSlot`. |
| `nextLinkSlot` | `ReactElement` |  | Steps forward as a router link instead. Dropped while `canGoNext` is off, so it is no link. |
| `canGoPrevious` | `boolean` | `true` | Whether there is a period before this one to step to. Off, ‹ is disabled. |
| `canGoNext` | `boolean` | `true` | Whether there is a period after this one to step to: off once the next would be in the future. Off, › is disabled. |
| `nextHint` | `string` |  | Why › is disabled, read and shown as its tooltip while `canGoNext` is off: "Tomorrow has not happened yet". With it, the disabled button keeps its focus so it can be asked. |
| `isCurrent` | `boolean` | `false` | Whether the period shown is the current one: today, this week. On, Today is not drawn. |
| `onToday` | `(() => void)` |  | Jumps back to the current period. With it, or `todayLinkSlot`, Today is drawn. |
| `todayLinkSlot` | `ReactElement` |  | Jumps back as a router link instead. |
| `todayLabel` | `string` | `"Today"` | The Today button's label: "This week", "Back to today". |
| `className` | `string` |  | On the row. |
<!-- /props -->

- `previousLabel` and `nextLabel` are required: they are all the icon-only steps say. Name the
  period in them ("Previous week"), not just "Previous".
- Each step is a press (`onPrevious`, `onNext`, `onToday`) or a router link (`previousLinkSlot`,
  `nextLinkSlot`, `todayLinkSlot`), an element with no children, as `Button`'s `linkSlot` is.
- `canGoNext={false}` disables › — once the next period would be in the future — and drops its
  link, since a disabled anchor is still an anchor. `nextHint` says why, as the button's tooltip
  and description. `canGoPrevious` is the same for ‹.
- Today is drawn only while `isCurrent` is off and `onToday` or `todayLinkSlot` is given.
- `label` is announced politely as it changes, so a step is heard as well as seen. A date the
  reader can also pick goes in `labelSlot` instead: a `DatePicker`, which names itself. With
  neither, ‹ and › sit one gap apart: the empty label takes no room, so do not pass `label=""`
  or a `className` to close the gap.

## Numbers, sizes and dates as text

`@cubeui/format` installs `@/lib/format`: plain functions, the same on both halves. Use them
where an app would otherwise write its own `lib/format.ts`. It installs to that path, over the
app's own file: move what the app keeps there that is not below to a name of its own first
([install-paths.md](../install-paths.md#install-paths-and-imports)).

| Call | Gives |
|---|---|
| `formatCount(1204)` | `1,204` |
| `formatCount(3, "file")`, `formatCount(2, "entry", "entries")` | `3 files`, `2 entries` |
| `formatCompact(1234)`, `formatCompact(3_400_000)` | `1.2K`, `3.4M` — for a count whose last digits do not matter, such as tokens |
| `formatPercent(0.425)`, `formatPercent(0.425, 1)` | `43%`, `42.5%` — it takes a ratio, so divide a 0–100 reading by 100 |
| `formatMoney(1234.56, "USD")`, `formatMoney(0.0042, "USD")` | `$1,234.56`, `$0.0042` — to the currency's places, and under its smallest coin to two significant digits; not `formatCompact`, which writes `1.2K` |
| `formatBytes(1536)`, `formatBytes(500e9, { units: "decimal" })` | `1.5 KB`, `500 GB` — B to GB, a step is 1024; one decimal under 100 in a unit, none from 100 up |
| `formatBytes(size, { units: "binary" })`, `{ units: "decimal" }` | `1.5 KiB` up to PiB by 1024, `1.5 kB` up to PB by 1000 — when the reader picks, or a disk's label is what they compare |
| `formatRate(bytesPerSecond, { units: "binary" })` | `1.4 MiB/s` — `formatBytes`, per second |
| `formatDuration(11520)` | `3h 12m` — also `450ms`, `3.4s`, `42s`, `5m 12s`, `2d 4h`; it takes seconds, so divide milliseconds by 1000 |
| `formatDate(note.updatedAt)` | `Oct 3, 2026`, in the reader's locale |
| `formatDateTime(doc.addedAt)` | `Oct 3, 2026, 2:32 PM`, in the reader's locale |
| `formatAgo(note.updatedAt)` | `3 days ago`, `yesterday`, `now` under a minute; 23½ hours is `yesterday` |
| `formatAgo(call.at, undefined, { style: "narrow" })` | `5m ago`, `3d ago`, `in 2h` — for a dense column |
| `formatAgo(person.lastSeen, undefined, { by: "day" })` | `today`, `yesterday`, `3 days ago`, then weeks — calendar days crossed, so 11pm last night is `yesterday` at 9am |
| `formatAgo(host.lastSeen, undefined, { pastOnly: true })` | `now` for a moment a little ahead of the reader's clock, as a server's can be, rather than `in 5 minutes` |
| `joinStats(formatCount(1, "file"), formatCount(2, "chunk"), locked && "human-only")` | `1 file · 2 chunks · human-only` |

`formatDate`, `formatDateTime` and `formatAgo` take an ISO string, epoch milliseconds or a `Date`,
and return an empty string for one that does not parse, so a missing timestamp draws nothing.
`formatAgo` takes a second argument, the moment to count from, for a screen that ticks its own
clock, and a third, `{ style: "narrow" }`, for a column too tight for `5 minutes ago`, or
`{ by: "day" }` for a date whose hour does not matter, or `{ pastOnly: true }` for a moment that
can only have happened. Do not keep a `formatRelativeTime` of your
own for the short form, or a `relativeTime` that says "Today". The words are the locale's own and
lower case; a label that starts a line takes `capitalize`. A bare day, `"2026-10-03"`, is read as
that day in the reader's zone, not UTC's midnight, so it is never written as the day before.

None of them takes `null`. What a missing reading shows — a dash, "unknown", nothing — is that
screen's call: `bytes === null ? "—" : formatBytes(bytes)`.

`joinStats` is the line of facts under a title — an `Item`'s description, a card's subtitle. It
leaves out a part that is `""`, `false`, `null` or `undefined`, so a fact that only sometimes
applies is written inline with `&&`. Do not join them by hand with `" · "` and a `filter`.

## Calendar days

A day with no time — a habit's day, a page per day, a birthday, a chart's axis — is a `YYYY-MM-DD`
string, and `@cubeui/day` installs `@/lib/day` to work with it. Use it instead of a `today()`, an
`addDays` or a `parseLocalDay` of your own: those copies disagreed about time zones, and
`new Date("2026-10-03")` is the evening before anywhere west of Greenwich.

| Call | Gives |
|---|---|
| `today()`, `today(me.timeZone)` | `2026-10-03`, in the reader's zone or the one named |
| `dayOf(note.createdAt)`, `dayOf(at, "Europe/Berlin")` | The day a moment fell on, or `undefined` for one that does not parse |
| `parseDay(params.day)` | The day, or `undefined` for anything that is not `YYYY-MM-DD` or not on the calendar (`2026-02-31`) |
| `dayToDate(day)` | Its local midnight as a `Date`, for a `DatePicker` or a `Calendar` |
| `addDays(day, 1)`, `addDays(day, -7)` | `2026-10-04`, `2026-09-26` — across months and clock changes |
| `daysBetween(from, to)` | Whole days, negative when `to` is earlier |
| `startOfWeek(day)`, `startOfWeek(day, 0)` | The Monday of its week (ISO 8601), or the Sunday |
| `formatDay(day)`, `"short"`, `"long"`, `"full"` | `Oct 3, 2026` (what `formatDate` writes), `Oct 3`, `October 3, 2026`, `Saturday, October 3, 2026` |
| `formatDay(day, "weekday")`, `"longNoYear"`, `"fullNoYear"` | `3 Sat` (`Sat 3` in British English), `October 3`, `Saturday, October 3` — a week strip's column, a day this year |
| `formatDay(event.startsAt, "short")`, `formatDay(at, "medium", me.timeZone)` | The day a moment fell on, written: no `dayOf(x) ?? ""` first |

`addDays`, `daysBetween`, `startOfWeek` and `dayToDate` throw a `RangeError` for a string that is
not a day, so check one from a URL or a field with `parseDay` first. `formatDay` writes the day it
says in any zone, and a moment as the day it fell on in the reader's zone or the one named; it
keeps one `Intl` formatter per style, so a month grid can call it for every cell. "Today" or "Yesterday" over a day's rows is `formatAgo(day, undefined, { by: "day" })`.

**A screen that stays open holds `useToday()`** (`@cubeui/today`, both halves) rather than reading
`today()` once. It moves on at midnight and when the app comes back to the front — focus and
`visibilitychange` on the web, `AppState` on device — from one clock the whole app shares, and a
component re-renders only when the day changes. It takes the same `timeZone`:

```tsx
import { useToday } from "@/components/ui/today";
import { addDays } from "@/lib/day";

const day = useToday();
const { data } = useQuery({ queryKey: ["habits", day], queryFn: () => api.habits(day) });
const yesterday = addDays(day, -1);
```

# The look

What every item draws with: the colour tokens and their opacity steps, shadows, the heading rhythm,
the type and spacing scale, and the hover, focus and chosen states. `registry:check` and
`palette-contrast.test.mjs` hold most of it. `skill/controls/theme.md` is the scale in the skill's
voice.

**Contents:** [Colour](#colour) · [Elevation](#elevation) · [One heading rhythm](#one-heading-rhythm) ·
[Type and spacing](#type-and-spacing) · [Buttons and links](#buttons-and-links) ·
[Hover, focus and chosen](#hover-focus-and-chosen)

## Colour

**Tokens are `tokens/palette.mjs`**, and nowhere else. `npm run tokens:build` emits the web
stylesheet (`oklch()`), the native one (hex, because React Native cannot parse `oklch()`) and
`cubeui-theme.ts` into `dist/`, which is committed. A colour class names a token, never Tailwind's
palette and never `black` or `white` — `registry:check` rule 9.

**A token is named for what the colour means, :**

| Token | What it is |
|---|---|
| `background`, `foreground` | The page, and the text on it |
| `secondary` | The fill of a surface raised off the page: a card, a popover, a dialog. Its text is `foreground`. App chrome — a sidebar, a top or bottom bar — is not raised: it is `background` with a `/10` rule |
| `neutral`, `neutral-foreground` | A button or a badge with nothing to say |
| `positive`, `warning`, `negative`, `info` (each with `-foreground`) | What a thing says. `info` is the blue for a thing worth pointing out: a highlight with a name, and no icon or role of its own |
| `hover` | The transient fill under a pointer, a menu's keyboard highlight or keyboard focus: `active`'s hue, all but grey. Its text is `foreground` |
| `active`, `active-foreground` | Chosen, current and focused: the tint of a checked control or the current row (`bg-active/40`), a focused field's border. Nothing in the registry draws `active-foreground`: it is kept for an app's own solid `active` mark, such as a brand tile |
| `overlay` | The scrim behind a dialog |

**Muted is an opacity, not a token, and there are six steps.** A palette is only predictable if a
component cannot invent a seventh:

| Step | Is | Example |
|---|---|---|
| `/10` | A quiet fill, a tint, a border | `bg-foreground/10`, `bg-warning/10`, `border-foreground/10` |
| `/40` | The edge of a tint, an invalid ring, the tint of a chosen thing | `border-warning/40`, `ring-negative/40`, `bg-active/40` |
| `/50` | A control's edge — an input, a select, a checkbox, an unchecked switch — 3:1 on every surface (WCAG 1.4.11), held by `palette-contrast.test.mjs` | `border-foreground/50`, `bg-foreground/50` |
| `/60` | Secondary text, the scrim, a border under the pointer, a chosen thing under the pointer or focused | `text-foreground/60`, `bg-overlay/60`, `hover:bg-active/60` |
| `/90` | A fill under the pointer | `hover:bg-neutral/90` |
| none | Everything else | `bg-neutral`, `border-active` |

A floating surface is the exception, and is why `secondary` exists: a popover has to be opaque.

**Every palette takes the same steps.** `secondary` is 1.08–1.15:1 from the page, `hover`
1.15–1.3:1 beyond it, and the chosen tint 1.7–2.1:1 from what it is drawn on. The status colours
are held 0.06 apart in OKLab under normal vision and the three colour-vision deficiencies, which
takes a difference in lightness as well as hue, and the chart colours 0.05 from them.
`palette-contrast.test.mjs` holds all of it, and the reasons are in `tokens/palette.mjs`.

**shadcn's names are aliases, and not for us.** `primary`, `destructive`, `accent`, `muted`,
`border`, `ring`, `card`, `popover` and the rest are still emitted, each as the token it now is
(`ALIASES` in `tokens/palette.mjs`), so a vendored shadcn component keeps working. Rule 9 fails a
registry file that names one.

## Elevation

**A shadow means elevation.** Only something floating over the page draws one: a dialog, a menu, a
select's list, a popover, a tooltip, a toast, a control laid over content. A surface in the page's
flow (`Card`, `CardLayout`, `Alert`) is set apart by its border and fill, and never a
shadow (#342). Its size is the elevation, from a fixed map: `shadow-sm` for a part laid over a control (a
switch's thumb, a copy button over a code block), `shadow-md` for what floats over the page (a
popover, a menu, a select's list, a tooltip, a toast), and `shadow-lg` for a dialog alone.

## One heading rhythm

**Blocks and rows share one heading rhythm** (#473). `Card` and `CardLayout`, `Section`,
`SettingRow`, `Item` at `sm`, `ListItem`, `CollapsibleRow` and `Collapsible` lay out a title, the
line under it and an action the same way: the title 14px semibold in full ink, the description
14px at the `/60` step, 4px between them, and the action level with the title's top, never centred
on the text. Between two actions it is 8px, or 4px between `icon-xs` buttons, which `actionGap`
reads off the buttons' `size`. Beside an action the text keeps 10rem, or the action wraps under
it, 8px down: a block's to the start, a row's to the far end, clear of its leading slot. A
block's heading — `CardLayout`, `Section`, `DialogLayout` — stands 24px over its body, a step past
the 16px between the rows in it (#512): at 16px the heading was drawn exactly like the rows under
it and read as one more of them, and the space round a group has to be more than the space inside
it. The classes are `HEADING_TITLE`, `HEADING_DESCRIPTION`, `HEADING_GAP`, `HEADING_BODY_GAP`,
`HEADING_BODY_PAD`, `HEADING_WRAP_FLOOR`, `HEADING_WRAP_GAP` and `actionGap` in
`registry/lib/utils.ts`; every one of those shells takes them
from there, and a new block or row with a title does too, rather than spelling
`text-sm font-semibold` again. The title and its line are the same size on purpose: hierarchy
comes from weight and ink, so a card of rows reads as one type scale and not three. A block's
description runs beside its action, not under it, because a button taller than the title's line
would push it off the title. `Item`'s `default` size is shadcn's and stays outside the rhythm, and
`SectionHeading`'s overline is a label, not a block's title. `RN Parity/Heading rhythm` holds the
seven to it on both halves.

## Type and spacing

**Type and spacing are a named scale** (#480). The tokens hold colour and radius; type and spacing
are Tailwind's steps, and the registry uses these and no others. A scale is a few steps far enough
apart that two neighbours always look different (Refactoring UI's rule), so nobody asks "10px or
12px?" one component at a time. Each step has a job:

| Step | Size / line | Why it exists |
|---|---|---|
| `text-xs` | 12px / 16px | The floor: a badge, a caption, `meta`, a menu group's label. Nothing is smaller |
| `CODE_TEXT` | 12px / 20px | Code, in `--font-mono`: `Code`, `CodeBlock`, `MarkdownEditor`'s source, `MarkdownCodeEditor`. Mono reads larger than the sans, so 12px sits by 14px prose; a dense line needs the 20px |
| `text-sm` | 14px / 20px | The body of every control, field and row, and the heading rhythm's title and description |
| `text-sm leading-relaxed` | 14px / 22.75px | Prose read at length: a Markdown document, a hint's paragraph. A long line wants a taller one |
| `text-base` | 16px / 24px | The smallest title over a page or block: `PageHeader` `sm`, `###`, `EmptyTitle`, a legend |
| `text-lg` | 18px / 28px | `##`; a dialog's title with `leading-tight` (22.5px), so it holds together when it wraps |
| `text-xl` | 20px / 28px | `PageHeader` `md`, `#` |
| `text-2xl` | 24px / 32px | A page's title: `PageHeader` `lg`, `CenteredCardLayout`; a `StatTile`'s figure |

Line height follows the size: small text takes a tall line for its size and a large title a short
one. So the size's own line stands, and three steps are named beside it: `leading-5` (code, or
`text-sm`'s 20px said again where a parent's would carry over), `leading-relaxed` (prose) and
`leading-tight` (a title of 18px or more that may wrap). Weights are two, `font-normal` and
`font-semibold`, and hierarchy comes from weight and ink before size, as the heading rhythm says.

Spacing is 4px steps — `1`, `2`, `3`, `4`, `6`, `8` for padding, margins and gaps, further apart
as they grow — and two half-steps: `0.5` (2px), which nudges a 16px icon onto the middle of a 20px
line, pads a badge or inline code and packs a nav list's rows, and `1.5` (6px), the pad of a menu,
select or segment row, whose 20px line it makes 32px. As sizes, `3.5` (14px) is the icon in an
`xs` control or beside 12px text, `2.5` (10px) the dot beside a label (#487), and `7.5` (30px) a
tab or framed segment on the web, which its `p-1` and border frame to a control's 40px. Controls are 28,
36, 40 and 44px (`h-7`, `h-9`, `h-10`, `h-11`); icons 14, 16 and 20px. `registry:check` rule 17
fails on any other line height or half-step in a class under `registry/`; a use that has to stay
off the scale is a line in `scripts/scale-allow.json` with its reason, argued in review.
`skill/controls/theme.md` is the same scale in the skill's voice.

## Buttons and links

**A button looks like a button.** `ghost` and `link` stay as Button variants, for an app porting
shadcn code, and nothing in this registry or its stories uses them: a quiet action is `outline`,
and an icon inside a field's own border is `secondary`. The one exception is `DescriptionHint`,
which is `ghost`, round and `icon-xs` beside a title: it is the title's footnote mark, not an
action, and it sits on the title's line beside every field, card and row that folds a
description. An outlined box there drew a button on each of them, competing with the real
actions in `actionSlot`, and a border's height would no longer fit the line. It still turns
`hover` under the pointer and focused, so it reads as pressable where it is pressed. An action that adds something (Add, New,
Create) is `info`, one that keeps the work (Save) is `positive`, and one that destroys is
`destructive` or `destructive-outline`. A form's own submit keeps what was typed, so
`SubmitButton` is `positive` even when it says Create; `info` is the button that opened the form.

**A link is `info`.** `text-info`, in Markdown, in `Empty` and `Item`'s description, and in the
`link` variant of Button and Badge. `neutral` is a fill; as text it is green in Monokai.

## Hover, focus and chosen

**A focused field turns its border `active`, and draws no ring.** Input, textarea and the select
trigger are `focus:border-active`, and `aria-invalid:focus:border-active` on the web so an invalid
field still shows where focus is.

**Nothing draws a focus ring: a focused thing looks hovered** — as it looks under the pointer in
the state it is in. An unchosen row or an outline button turns `bg-hover` under the pointer, and
does the same under `focus-visible:`. An outline button's edge darkens with the fill, as
`secondary`'s does — `outline` to `border-foreground/60`, a coloured outline from its `/50` rest to
the full colour — because the fill alone changed 1.1–1.5:1; `palette-contrast.test.mjs` measures
the change. A row lights only for its own pressed part, `has-[>:focus-visible]:`, the one focusable
child of the row: a leading checkbox or an action button inside it shows its own look alone, or
the row and its button were the same `hover` and could not be told apart. An off switch keeps its
`/50` track, its 3:1, and is edged in `active`. A filled button keeps `hover:bg-neutral/90` (and the rest)
for the pointer, but focused it takes `focus-visible:bg-hover focus-visible:text-foreground`; a
label or icon that carries its own ink on a `Text` turns with it through a named group
(`group/button` and `group-focus-visible/button:text-foreground`). For a filled button the rule is
the 3:1 change of contrast (WCAG 2.4.13): every solid fill a control rests on is 3:1 or more from
`hover` in every palette, and `foreground` on `hover` is 4.5:1 or more —
`palette-contrast.test.mjs` holds both. A `/90` fill was 1.1–1.3:1 from its rest, which is why
focus is not drawn that way. A chosen thing — a checked checkbox, an on switch, the active tab,
segmented pill, toggle chip or sidebar row, a picked day, a chosen row — focused takes the `/60`
step it has under the pointer (`focus-visible:bg-active/60`, or `has-[>:focus-visible]:` on a row
whose focus is on its pressed part), so it still reads as chosen; its ink is `foreground` already and does
not change. The `/60` step is 1.39–1.57:1 from the `/40` rest, short of 2.4.13's 3:1; it was
chosen over `bg-hover`, which is no closer to 3:1 and made a focused chosen thing look unchosen.
A box that is a tab stop only so a keyboard can scroll it — an overflowing `Table`, a `CodeBlock`,
`HeaderContentFooter`'s scrolling body, a stacked `SplitLayout` — has no hover look, so it shows
focus as a field does, with `FOCUS_EDGE` (`registry/lib/utils.ts`): a transparent edge that turns
`active` under `focus-visible:`. The page body and the split draw that line as a 1px inset shadow,
`INSET_FOCUS_EDGE`, which takes no room. A tab's pane, a tab stop as radix's is, shows focus with
`FOCUS_EDGE` too, and not the inset line, which a card filling the pane would cover. The table, the code block, the body and the split are tab
stops only while they overflow, as `useOverflows` (`@cubeui/overflows`) measures it. A dialog that
opens with no field to focus focuses its own panel, which draws no ring and no edge for it:
otherwise its first button took focus, and a filled primary that looks hovered reads unfilled the
moment the dialog appears. With a field, the first field takes focus; an `alertdialog` keeps its
first answer, the safe one.

**A chosen thing is `active`, not `neutral`.** Checkbox, switch, radio, segmented pill, active tab,
current sidebar row, toggle chip, a calendar's picked day, a selected stat tile, a checked menu row,
the option a select or combobox is on: the `active` tint. `neutral` is for the thing to press.
Keeping the two apart is why a chosen option does not look like a button.

**Hover is the pale `hover` fill, chosen is the `active` tint, rest is no fill.** Every interactive thing has these
three states and no more, and none of them borrows another's colour:

- *Rest* — no fill (or the framed control's `bg-background`).
- *Hover, or a menu's keyboard highlight* — transient, and `bg-hover`. Secondary text
  (`text-foreground/60`) stays readable on it in every palette; `palette-contrast.test.mjs` holds
  that.
- *Chosen* — checked, pressed, current, on, selected: persistent, and the `active` tint,
  `bg-active/40` with its text in `foreground`, controls and rows alike. Its secondary text and
  quiet icons turn `foreground` too, because `/60` on the tint is under 4.5:1. The pointer over it
  tints it a step further (`hover:bg-active/60`) rather than turning it grey, and so does focus. A
  control whose edge is what shows it is there — a checkbox, a switch's track, a radio's circle, a
  toggle chip, a radio tile, a stat tile — is also edged in `border-active`, because the tint is not
  3:1 from the surface (WCAG 1.4.11) and `active` is; its mark — the check, the switch's thumb, the
  radio's dot — is `foreground`, 3:1 or more on the tint, on the `/60` step and on the surface.
  Foreground on both steps is 4.5:1 or more, the three fills (chosen, chosen under the pointer,
  hovered) are 1.3:1 apart, and the mark and the edge are 3:1, in every palette:
  `palette-contrast.test.mjs` holds all of it, and `Tokens/Chosen state` holds the controls to it.

A chosen state drawn in `hover` is the bug this rule exists for: it looks like a hover that stuck.
A chosen state drawn solid (`bg-active text-active-foreground`) was the look until the tint
replaced it everywhere: coloured content on the fill failed (2.7–3.4:1 for text, about 1:1 for an
`info` badge), and its pointer step, `/90`, was 1.15–1.24:1 from rest. Three looks were compared
side by side — solid everywhere, tinted rows beside solid controls, and the tint everywhere — and
the tint everywhere was chosen, accepting that a chosen control stands out less among its
neighbours than a filled one did.

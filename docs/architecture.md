# How cubeui is built

How the registry is put together and why, part by part: the tokens, the registry and its guards, the
compiler, the web-only tier, the landing page and the Storybook, and CI. The parts are numbered by
the stage that built them; [history.md](history.md) says in what order and what was decided.
[component-conventions.md](component-conventions.md) holds the rules a component is written to, and
[AGENTS.md](../AGENTS.md) the guidance for changing the repo.

**Contents:** [Stage 1 — tokens](#stage-1--tokens) · [Stage 2 — the registry](#stage-2--the-registry) ·
[Stage 3 — `rn2web`, the compiler](#stage-3--rn2web-the-compiler) ·
[Stage 4 — the pre-native items, the web-only tier](#stage-4--the-pre-native-items-the-web-only-tier) ·
[Commands](#commands) · [CI](#ci)

## Stage 1 — tokens

`tokens/palette.mjs` is the single source of truth: the tokens in light and dark, stored as
OKLCH components, each named for what the colour means (the list is in [`_agents/design.md`](../_agents/design.md#colour)). shadcn's 26
names are emitted beside them as aliases, so a vendored shadcn component keeps working.
`npm run tokens:build` emits three encodings of it into `dist/`:

| Output | Encoding | For |
|---|---|---|
| `tokens.web.css` | `oklch()` | Tailwind 4 on the web |
| `tokens.native.css` | hex / `rgba()` | NativeWind 5 on device |
| `cubeui-theme.ts` | JS strings | RN props that take a colour |

Three encodings because **React Native's style engine cannot parse `oklch()` at runtime**, and because
RN props like `placeholderTextColor`, icon tints and SVG fills are plain strings that cannot read a CSS
variable. The conversion is real colour maths (`scripts/oklch.mjs`, OKLCH → OKLab → LMS → linear sRGB →
gamma), not a lookup table, so changing a value in the palette produces a correct hex with nobody
hand-converting anything.

**The two stylesheets do not spell dark mode the same way, and cannot.** The web build emits `.dark
{ … }`, which is what every shadcn stylesheet has and what the pre-native cubeui shipped. The native
build emits `@media (prefers-color-scheme: dark) { :root { … } }`, because on device there is no DOM
and no root element to carry a class: react-native-css reads a bare `.dark` as an ordinary class
style, scoping the variables to whatever subtree gets `className="dark"` rather than to the root. So
native follows the **system** appearance, and an in-app toggle is `Appearance.setColorScheme("dark")`
rather than a class on a wrapper. That is the one place these two platforms' theming does not look
alike, and [settled decision 7](history.md#settled-decisions) is where it was found.

**An Expo web build gets the class override as well.** Nothing inside a web page can move
`prefers-color-scheme`, so a light / dark / system picker there needs a class that beats the media
query in both directions. The native stylesheet ends with two more palette blocks,
`:is(html.dark) { … }` and `:is(html.light) { … }`, generated like the rest: `class="dark"` or
`class="light"` on `<html>` wins over the system, and no class follows it. The spelling is the one
that works on both platforms. `:root.dark` — what an app would write by hand — fails the native
compile outright ("Class-qualified :root selectors are unsupported on native"), and `.dark` /
`html.dark` compile into the class style [settled decision 7](history.md#settled-decisions) removed. `:is(html.dark)` is (0,1,1), so it
outranks the media query's `:root`, and react-native-css drops it without a word;
`scripts/tokens-dark.test.mjs` asserts the compiled native output is identical with and without it.

**Scrollbars are in the palette.** Both stylesheets set `scrollbar-width: thin` and a
`scrollbar-color` of the foreground at 30% on a transparent track, so a scrolling region on the
web does not draw the browser's wide grey bar over a dark theme. In `tokens.web.css` it is one
rule in `@layer base`, a `color-mix` of `--foreground`, so any utility still overrides it. In
`tokens.native.css` it is a literal `rgba()` beside each block that sets `--foreground`, in the
same order, because react-native-css reads that file too and the same test shows it drops them.
Device scroll indicators are the platform's and are not touched.

**A palette is a second choice beside light and dark.** `palettes` in `tokens/palette.mjs` holds
each one's colours for the modes it has; Monokai has only `dark`, so choosing it makes the app dark.
Both stylesheets gain a block per palette keyed on `data-palette` on `<html>` — the native one as
`:is(html[data-palette="monokai"])`, which the device compile drops like the class overrides — and
`cubeui-theme.ts` gains `palettes`, `paletteFor(scheme, palette)` and `cssVariables(palette)`. On
device there is no `<html>`, so `PaletteProvider` hands `cssVariables` to NativeWind's
`VariableContextProvider`. `scripts/palette-contrast.test.mjs` holds every palette's text pairs to
4.5:1, which is why Monokai's comment grey and its classic pink are lightened.

**`theme-picker` is that picker, and the wiring beside it.** `ThemePicker` is a
`RadioGroup variant="card"` of Light, Dark and System, bound by default to `useThemePreference()`
and controlled when given `value`. `variant="compact"` is the same three choices as a
row of icon-only radios (`RadioGroup variant="segmented"`) for a sidebar footer or a header bar,
each named by its caption, which is also its tooltip on the web (#126). The hook is split by platform like any other item, as
`theme-preference.tsx` / `.web.tsx` over a shared `theme-preference-base.ts`, because
`Appearance` is not something the compiler can carry to the DOM:

- **On the web** (Expo's and the DOM's) the choice is stored in `localStorage` under
  `cubeui-theme` and applied as `dark` or `light` on `<html>`. System removes `light`, and it sets
  `dark` while the device is dark and follows it as it changes. `tokens.web.css` has no media query
  to fall back on, so a DOM app needs the class. The hook reads nothing at import, and its server
  snapshot is `system`.
- **On device** it is `Appearance.setColorScheme`, with `null` for System, and the choice is
  stored through a `{ getItem, setItem }` adapter the app passes. AsyncStorage fits as it is, so
  the item adds no storage dependency.
- **The first paint is `THEME_PRE_PAINT_SCRIPT`**, an exported string for an inline `<script>` in
  `<head>`, with the literal copy in the skill's `controls/theme.md` for a static `index.html`. It is
  not a `registry:file`. A file cannot put itself into `index.html`, so the head gets edited either
  way, and a `<script src>` would add a render-blocking request and break under a base path. A
  unit test holds the copy to the export.
- **The storage keys are fixed, and an older key is migrated, not configured.** An app that
  already stored `light` / `dark` / `system` under its own key calls
  `migrateThemePreference({ theme: ["myapp-theme"] })` at boot, and builds its head script with
  `themePrePaintScript({ legacyKeys })`. Both copy the first valid old value into cubeui's key
  when that key is empty and remove the old one, so the picker, the root hook and the first paint
  still read one key.

**The native stylesheet also carries the few lines of preflight a web build needs.** The first is
`*, ::before, ::after { box-sizing: border-box; }`. Preflight itself stays out — it would fight
react-native-web's unlayered reset — but it was the only thing setting `border-box` on `*`.
react-native-web sets it on every element it renders, so a `View` never noticed; a `.web.tsx` half
that renders a raw `<input>` or `<textarea>` fell back to `content-box`, and an `h-10 py-2` input
drew 58px tall beside a 40px button. It lives here rather than as `box-border` on each raw-DOM class
so the next raw-DOM half is covered too. Yoga is always border-box, and the native compiler drops
the rule. `stories/tokens.stories.tsx` measures the input beside the button.

The others are the same gap for the radix halves (#97) and the form fields (#103). A tab trigger
or a dialog's close is a raw `<button>`, and the browser drew it with a `2px outset` border, a grey
fill, and a colour and font of its own instead of inherited ones; a raw `<label>` drew in the
browser's serif, because nothing set a page font. The browser's `1px 6px` padding stayed on the
button too, which put the switch's thumb 6px in from its track and pushed it out past the far end
when on (#175). So `:where(button)` takes `border: 0 solid`, `padding: 0`, a transparent background
and `color` / `font: inherit`, and `:where(html)` takes react-native-web's font stack. The
`<input>` and `<textarea>` the `Input` and `Textarea` web halves render do not inherit that font
either — the browser drew them in Arial and monospace — so
`:where(input, select, textarea)` takes `color` / `font: inherit` and nothing else, since their
border and fill are the components' own classes. `color: inherit` reaches the element, not its
`::placeholder`, so `placeholder:text-muted-foreground` still colours the hint. Headings and
paragraphs lose their margins (#250): radix's dialog title and description are a raw `<h2>` and
`<p>`, and the browser's margins opened a 35px hole in every dialog header. All of them are
unlayered and specificity zero. That is only safe because this file imports the utilities
unlayered as well: an unlayered rule beats every layered one, so beside an `@layer utilities` it
would override `border` and `bg-*`. In one unlayered cascade a utility is a class and wins on
specificity. react-native-web's base class is a class too, so a `Pressable` keeps its look.
react-native-css drops an element selector on device just as it drops `*`, and
`tokens-dark.test.mjs` asserts it for each.

### Why this exists, in one table

Hand conversion is how the tree drifted. `ai_tools/min-agent/mobile/global.css` converted the same
palette by hand; 14 of its 18 tokens still match cubeui and **four no longer do**:

| Token | min-agent (hand) | cubeui (source of truth) |
|---|---|---|
| `accent` | `#262626` | `#404040` |
| `popover` | `#171717` | `#262626` |
| `border` | `rgba(255,255,255,0.12)` | `rgba(255,255,255,0.1)` |
| `input` | `rgba(255,255,255,0.16)` | `rgba(255,255,255,0.15)` |

## Stage 2 — the registry

`registry.json` → `shadcn build` → `public/r/*.json`, the same shape the pre-native cubeui used. Consumers add one
line to `components.json` and install with the stock shadcn CLI; there is no bespoke sync tool,
because the CLI already does the copying and the import-alias rewriting.

The registry is organised **by item, not by platform**. An item is one component and ships whichever
files it needs: `card` is a single file, `input` is three (`input-base.ts` + `input.tsx` +
`input.web.tsx`). `tsconfig.json`'s `paths` deliberately mirror where the CLI actually puts each file
in a consumer's tree, so an import that typechecks here is the import the consumer gets.

The **web-only** tier — the pre-native cubeui's shells — is declared separately in `registry.web-only.json` and
lives in `registry/web/`; see [Stage 4](#stage-4--the-pre-native-items-the-web-only-tier).

Every item, with the platforms it is on, is on the [landing page](https://cubicecho.github.io/cubeui/)
and in [`skill/install-paths.md`](../skill/install-paths.md) and
[`install-paths-ui.md`](../skill/install-paths-ui.md), all generated from the two indexes.

Everything generic in `auto-cal/client/src/components/ui` is now here. What was left behind was
left behind on purpose: its vocabulary was the app's, not the set's. `inline-length-edit` became
`inline-number-edit`, which was later removed with `inline-text-edit` (no inline edits: [`_agents/scope.md`](../_agents/scope.md#surveyed-and-deliberately-not-built)), and `status-chip` stopped naming a project's three lifecycle states — first as a tone, and then, in
[settled decision 4](history.md#settled-decisions), as `badge`.

**`file-picker` works on the web only.** It ships in `registry.json` with both halves, but its
native half is a placeholder: it draws the zone and says so on screen, and does not pick a file. Doing that needs `expo-document-picker` plus a file-system read, which is an app-level
choice with its own permission flow, so the registry ships the contract and the working web half
rather than a control that silently opens nothing. The contract stays one a native half can
implement: a picked file is a name, a path, a type, a size, its text and — with `read="bytes"` — a
`Uint8Array`, or with `read="none"` an unread `Blob`, never the DOM's `File`. `directory`, which picks a folder, is the one prop that is
web only.

The `tokens` item installs `dist/tokens.native.css` as `cubeui-tokens.css` at the project root —
`@import` it from the app's own `global.css` — and `dist/cubeui-theme.ts` as `@/lib/cubeui-theme`,
for the RN props that take a colour as a string and cannot read a CSS variable. The name is
namespaced on purpose: a `registry:lib` lands in the consumer's `lib/` by basename, and it used to be
`theme.ts`, which overwrote an app's own `lib/theme.ts` on `shadcn add` without asking.

### What the NativeWind 4 → 5 port actually changed

auto-cal is on NativeWind 4 / Tailwind 3; this repo targets 5 / 4. Two API changes are not
deprecations — the old names are **gone**, so an app still on 4 cannot take these files unchanged:

| NativeWind 4 | NativeWind 5 | Where |
|---|---|---|
| `cssInterop(C, { className: { nativeStyleToProp } })` | `styled(C, { className: { nativeStyleMapping } })` | `ui/icons.tsx` |
| `placeholderClassName="text-muted-foreground"` | `placeholder:text-muted-foreground` in `className` | `ui/textarea.tsx` |

The `placeholder:` variant is the better spelling regardless: react-native-css compiles it to the
`placeholderTextColor` prop on device and to a real `::placeholder` rule on web, so one class covers
both. NativeWind installs as **`5.0.0-rc.0`**, not the preview the plan assumed. It is pinned
exactly, with `react-native-css@3.1.0-rc.0` beside it: the two prereleases move together, and the
patch below is written against that `react-native-css`. npm saves both into the app with a caret
all the same, so an app pins them in its own `package.json` too.

### The two react-native-css fixes

Both are fixes to react-native-css, the library under NativeWind that applies styles on device. This
repo carries both (the `overrides` in `package.json` and `patches/`), so its native tests run the
same code a phone does. What an Expo app adds, and why, is in
[`skill/native/setup.md`](../skill/native/setup.md).

- **The lightningcss pin.** From lightningcss 1.30.2, the round trip react-native-css's compiler
  makes through it fails on any `var()`, and the Android bundle does not build.
- **The `colorMix` patch.** Tailwind writes an opacity class such as `border-foreground/50` as
  `color-mix(in oklab, var(--foreground) 50%, transparent)`. The compiler leaves the missing second
  percentage `undefined`, and Metro injects the stylesheet as JSON, which turns it into `null`. The
  runtime's `colorMix` then gave up on the leftover argument, so every `/NN` class resolved to no
  colour, and React Native draws an unset text, icon or border colour as black. The web is
  unaffected, because the browser mixes the colour itself. The patch drops the empty arguments
  before parsing.

`scripts/native-color-mix.test.mjs` compiles real opacity classes, makes Metro's JSON round trip and
resolves them with the real runtime function. Without the patch its three class assertions fail. It
also fails when the compiler stops writing the gap, which is the sign the patch can go.

### Guards

`scripts/check-registry-build.mjs` enforces seventeen rules, numbered in the script's header, and
each one is a failure that otherwise ships silently. The first six:

1. **No two source files claim the same item name.** The shadcn CLI resolves a cross-item import by
   the file's *basename*, so two files called `select.tsx` in different directories mean one import
   silently resolves to the wrong file. Renaming the item in `registry.json` does not help.
2. **A `.tsx` and its `.web.tsx` export the same names.** TypeScript only ever resolves the native
   file, so an export added to one half and not the other typechecks, builds, and fails at runtime on
   web only. Nothing upstream catches this.
3. **Every npm dependency carries a version range.** `"dependencies": ["nativewind"]` makes the CLI
   run `npm install nativewind`, which takes the latest *stable* — 4.2.7 — into an app whose
   components are written against 5, where `cssInterop` is gone and `styled` does not exist. This
   was a real bug, found by installing into a throwaway app and reading the `package.json` that
   came out; the check is what stops it coming back. A prerelease is pinned exactly, because a
   range on one takes the next: `nativewind@^5.0.0-rc.0` took rc.1 when it was published, which
   wants a `react-native-css` the item does not pin, and every fresh native install failed (#429).
   The one exception is a package the app's Expo SDK chooses the version of — `expo-clipboard`,
   `expo-sharing`, `react-native-svg` — which is declared bare. The CLI installs an Expo app's
   dependencies with `npx expo install -- <specs>`, and the `--` hands them to npm untouched, past
   Expo's version lookup. npm writes a version it is given over the app's, so
   `expo-clipboard@~57.0.2` moved SDK 56 apps onto SDK 57 (#566). A bare name the app already has
   stays where it is; one it does not have arrives at npm's latest, and `npx expo install --fix`
   after the add puts it on the app's SDK.
4. **Every built file carries content.** `shadcn build` writes `content: ""` for an empty file and
   reports success.
5. **Every cross-item dependency names `@cubeui`, and an item its own registry holds.** A
   `registryDependencies` entry resolves against the *consumer's* `components.json`, never against
   the registry the item came from — which is the whole trick behind the two-registry split and
   equally the trap. A stray namespace asks the consumer to have configured a key nobody mentioned,
   and a dependency on a missing item 404s *mid-install*, after files are already in their tree.
6. **Every built item file is still listed by the index beside it.** `shadcn build` writes an item
   file per item and never removes one. Renaming `status-chip` to `badge` left
   `public/r/status-chip.json` in place, complete and still served at its URL, with the index
   already correct and the orphan colliding with nothing — so every other check here passed. Since
   `public/` is committed, this one reports rather than deleting, and the fix is `git rm`.

Rule 7 holds that **an item declares exactly the packages its own files import**, in both
directions: `button` imported `radix-ui` without declaring it, and the web `calendar` declared a
`date-fns` nothing on the web imports. Rule 8 holds that **a shared class constant in a `-base.ts`
is applied by the component it is named for**. `SelectItem` once wore `SELECT_SEPARATOR_CLASS`
last, and every row of every web select menu was one pixel tall. Rule 10 is the published
stories' import rules, below.

It also holds that **every colour class names a token** (rule 9 in the script). Tailwind generates
nothing for a colour its theme does not hold and says nothing either — the class stays in the markup
and the element inherits. `button`'s `destructive` variant and `toast`'s error tone both wore
`text-destructive-foreground` while the palette had no such token. `scripts/colour-classes.mjs`
reads every `text-*`, `bg-*`, `border-*` (and `ring-*`, `fill-*`, `stroke-*`, `outline-*`) colour
out of the string literals in `registry/` — through the TypeScript parser, so TSDoc that talks about
classes is not read as markup — and each has to be a token both stylesheets define or a colour
Tailwind ships.

And that **every layout is on both platforms** (rule 11). The layout shells are written once in
`registry/layout/` and the web half is compiled from them, so a native layout with no web item beside
it — its compile was refused, and the web registry dropped it without failing — is an error, and so is
a layout in the web `layout` set with no native item. The rule has no exceptions: `section` was one
until #61, and `disclosure-row`, a `<button>` inside the then web-only `Item`, was the last, until it
was rebuilt on the native `item`. A layout that cannot be drawn natively is a case to argue in review.

And that **the web-only tier only shrinks** (rule 16). Every item is meant to come from React Native,
so each web-only item that ships a file is named in `WEB_ONLY` in the script with the reason it has
no native half — no table element on a device, or a port not done yet. A
web-only item the list does not name fails the build, and so does a line whose item has left the
tier, so a port takes its line with it and the list cannot quietly make room for the next one.

And that **nothing re-exports with `export … from` a path** (rule 12). The shadcn CLI rewrites a
file's import declarations against the consumer's aliases and leaves re-export declarations exactly
as written, so `export { PageHeader } from "@/components/page-header"` installs pointing at this
repo's layout rather than the consumer's. cubeui shipped it once (#9) and it came back here in `page`,
`input` and `textarea`; the fix is an `import` at the top and `export { … }` of the local binding.
The rule reads the built `content`, since that is what the CLI rewrites; a package specifier
(`icons.web.tsx` re-exporting `lucide-react`) is exempt.

And that **every import between shipped files resolves where the CLI installs them** (rule 13). The
CLI places a file by its type — `registry:ui` in `components/ui/`, `registry:component` in
`components/`, `registry:lib` in `lib/` — rewrites `@/` aliases against the consumer's, and leaves a
relative specifier as written. `compiled/` is flat, so the compiler's `./button` looked right, and
thirty-one items shipped with one: `app-form` installed into `components/` importing a `./button`
that had landed in `components/ui/`. `registry:build` now ends with
`scripts/rn2web/publish-imports.mjs`, which turns each `./x` in the built JSON back into the alias
for where `x` lands — `compiled/` keeps `./x`, because the side-by-side stories typecheck compiled
files under the React Native tsconfig, where the alias means the native half. The rule forbids a
relative import in anything shipped, and holds every `@/` specifier to a path the item or its
`registryDependencies` closure installs — which is also what caught `color-field` importing
`@/components/color-picker` (a `registry:ui`, so `components/ui/`) and the compiled `toast` using
`cn` without depending on `utils`.

And that **a native source names the colour of every border and every `Text` it draws** (rule 14).
Two things only the compiled half has — a stylesheet's `* { border-color: var(--border) }` and
inherited colour — do not hold under react-native-web, which is what an Expo web app runs the native
source on, and never held on device. react-native-web's base `View` class is `border: 0 solid black`
and beats the `*` rule, and its `Text` sets its own black `color`. So `card`, `section`'s card
surface and `route-error`'s details box drew black borders, and `PageHeader`'s title was black on the
dark theme because a `Platform.select({ web: undefined, … })` left its ink to inheritance — and
`Platform.OS === "web"` is true under react-native-web too (#78). In `registry/{ui,layout,lib}`, not
a `.web.tsx`, a class string with a border width has to carry a `border-*` colour somewhere in the
class list it is joined into (the same `cn`/`cva` call, conditional, array or object), and no
`Platform.select` may give a colour class to every platform but web. A constant coloured in another
file — `CHECKBOX_CLASS`, which each half colours from its checked state — says so with a
`@border-colour` comment above it. `stories/tokens.stories.tsx` asserts the resolved colours under
react-native-web.

And that **a web item wearing the reset's classes depends on `@cubeui/tokens`** (rule 15), the one
item that installs `cubeui-reset.css`. `toast`, `file-picker`, `card` and 28 more wore
`cube-rn-view` while depending only on `utils`, so installing one of them alone rendered a block
where a flex column was meant (#133). `deriveWebRegistry` adds the dependency to any item whose
emitted text names a `cube-rn-` class, and the rule asks the built `content` whether it did — run
over the registry as it stood before the fix, it named all 31.

And that **type and spacing stay on the named scale** (rule 17). The registry had come to six line
heights and about seventy half-step classes, each chosen on its own screen (#480).
`scripts/scale-classes.mjs` reads every line height (`leading-*`, and the `/6` of `text-sm/6`) and
every half-step of padding, margin, gap, offset or size out of the string literals in `registry/`,
and each has to be one of the steps `_agents/design.md` names. A use that has to stay off the scale is a
line in `scripts/scale-allow.json`, keyed by file and class, with its reason. A line whose class is
gone from its file fails too, so the list only shrinks.

Rules 1, 2, 3, 5 and 6 were negative-tested when they landed: breaking one export, duplicating one basename, leaving
one dependency bare, pointing one at an item that does not exist, and stranding one built file each
make it exit non-zero and name the cause.

### The install test

The registry is verified the way a consumer meets it, not only the way it is built:

```sh
npm run build
npm run install-test                 # all three apps below; needs the network for npm
node scripts/install-test.mjs web    # or a subset: web, web-moved-ui, native
```

`scripts/install-test.mjs` serves `public/` from an in-process HTTP server, writes three throwaway
apps (into a temp dir, or `INSTALL_TEST_DIR`), points each one's `components.json` at that server,
runs `shadcn add` for **every item in the index except the `*-stories`**, and then runs the app's own
`tsc --noEmit` over everything that arrived:

| App | Registry | What it is |
| --- | --- | --- |
| `web` | `r/` | Vite + React 19 + TS (strict) + Tailwind v4, the stock aliases |
| `web-moved-ui` | `r/` | the same with `"ui": "@/components/shadcn"` — proves every import is an alias the CLI rewrites, not a path that happens to match this repo's layout |
| `native` | `r/native/` | React Native 0.81 + NativeWind 5 types; typecheck only, `.web.tsx` halves included |

It uses this repo's pinned `shadcn` unless `SHADCN="npx shadcn@latest"` says otherwise. It is not in
`npm run check`, because it installs from npm; run it before a change to how files are placed,
imported or depended on reaches `main`. On the commit that added it, all three passed — 77 web items
into each web app, 53 into the native one — and the registry from before it failed the `web` app
with 47 errors across 17 files: the relative imports rule 13 now forbids, plus the shipped
`readable-text-color.test.ts` importing a `vitest` the app never installed (the item no longer ships
its test).

What an install proves, and nothing else does: every `-base.ts` / `.tsx` / `.web.tsx` of a split item
travels together, `@/` rewrites to the consumer's own alias in every file, each type lands where its
importers expect it, a `registry:file` lands at its `target` (`cubeui-tokens.css` at the project root)
while a `registry:lib` lands under the `lib` alias, and the npm dependencies that arrive resolve
together.

The web registry was also checked by hand, and the four things worth checking there held: not one
line of react-native or nativewind in anything installed, `cubeui-tokens.css` arriving as the
**oklch** encoding rather than the hex one, `lucide-react` and `radix-ui` installed where the Expo
side would have taken `lucide-react-native` and `nativewind`, and `@cubeui/select` pulling the
compiled `select` — the same item name the Expo project used for the `Modal` sheet.

## Stage 3 — `rn2web`, the compiler

`npm run compile` reads `registry/` and writes `compiled/`: the same components as plain DOM, with no
react-native-web anywhere in the output. **Every native file has a web half**, generated or
hand-written (a `.web.tsx`), and `registry.web.json`, derived
from `registry.json` and `registry.web-only.json` in the same run, publishes
every item, plus the story items. In `scripts/rn2web/`,
`tables.mjs` is all of the judgement and `compile.mjs`, with one module per pass in `passes/`, is the
ts-morph that applies it.

The stories from Stage 0 now render the **generated** files rather than hand-compiled stand-ins, so
the spike's assertions became the compiler's regression test without anything being rewritten.

### Two registries, one repo

The compiled half is published as a **second registry built from the same sources**. A consumer
points `@cubeui` at whichever one matches the platform it is:

```jsonc
// a DOM app
"registries": { "@cubeui": "https://cubicecho.github.io/cubeui/r/{name}.json" }
// an Expo app
"registries": { "@cubeui": "https://cubicecho.github.io/cubeui/r/native/{name}.json" }
```

On a Vite app the root `tsconfig.json` needs the `paths` too; see [`skill/setup.md`](../skill/setup.md#on-vite-put-paths-in-the-root-tsconfigjson).

The web half holds the shorter URL even though this registry is React Native first. That is not an
accident of which came first: `…/cubeui/r/{name}.json` was the string ten DOM consumers already
mapped to `@cubeui`, and this repo became that one. Keeping `/r/` meaning "web" is what made the
merge a no-op for every consumer that already existed. Pointing it at the native half instead would
have handed React Native source to ten DOM apps, silently, on merge day.

**The item names are the same on both sides** — `card` is `card`, and `shadcn add @cubeui/card`
installs the right one because of the URL, not because of the name. One registry could not do that:
the shadcn CLI resolves a cross-item import by the source file's *basename*, so `registry/ui/card.tsx`
and `compiled/card.tsx` in one registry would be ambiguous, and the way out would have been a
permanent `web-card` in every DOM consumer's file tree. Split in two, the basenames never meet.

`registryDependencies` need no rewriting at all, which is what makes this cheap. They are already
written `@cubeui/utils`, and `@cubeui` resolves against the **consumer's** `components.json` — so one
string reaches the React Native `utils` in an Expo app and the compiled one in a DOM app, with
nothing in this repo knowing which. The flip side is that it only works while `@cubeui` points here:
an item installed through some *other* key still resolves its own dependencies through `@cubeui`, and
lands in whatever registry that key names. See [settled decision 1](history.md#settled-decisions) for what that costs a migration.

`registry.web.json` is **derived, not maintained** (`scripts/rn2web/registry.mjs`), because a second
`registry.json` is a second place to forget. It collapses `X.tsx` and `X.web.tsx` to the one
`compiled/X.tsx`, keeps `-base.ts` where it is, swaps `dist/tokens.native.css` for the oklch one,
drops the npm dependencies only an Expo app needs, and drops an item whose web half was refused —
then drops whatever depended on *that*, to a fixed point. `check-registry-build.mjs` checks both
built registries, and asserts the basename rule **per registry, on the built output**, rather than
inferring it from the fact that the split happened.

### The rule the whole thing is built on: refuse, never guess

Every construct with no table entry produces a `file:line` diagnostic and the item gets **no web
half** — a partially-transformed file is the one output worse than none. `npm run compile` prints its
refusals and exits 0, because a refusal is not a failure. It is the compiler saying which of the
plan's four levels an item belongs to:

```
textarea — no web half (registry/ui/textarea.tsx)
  registry/ui/textarea.tsx:16  `TextInput` is out of scope for the compiler — an input's type,
  keyboard and placeholder vocabulary do not survive a table. Ship a hand-written `.web.tsx` for
  this item instead.
```

**The refusal list is empty today**, and that diagnostic is why — it is the last one, and writing the
file it asked for is what closed it. `textarea` was the only real refusal; `form` was refused solely
because it imports `textarea`, since a compiled tree cannot reach back into a React Native component.
Had either been published half-compiled, the failure would have surfaced in a consumer's app as a
`<div>` nobody could type into.

**Where the rule stops, and what catches the rest.** A prop with no entry in either table is *not*
refused — `transformElement` passes it through onto the host element, which looks like the one hole
in "refuse, never guess". It is not, because `compiled/` is on the typechecked path: every one of the
17 errors in [settled decision 6](history.md#settled-decisions) was tsc's, on generated code, before anything could ship. The compiler
does not need its own DOM attribute allowlist when the type system already holds one. All 27 props
that reach a host element in `compiled/` today are valid DOM or React (`aria-*`, `className`,
`disabled`, `onChange`, `ref`, `role`, `type`, …).

### What refusing bought

The interesting result of Stage 3 is not the 26 generated files. It is that **four defects in the
React Native source were found by trying to compile it**, none of which any RN tooling would report:

- **`card` picked its container at runtime.** `const Container = onPress ? Pressable : View` refuses,
  because the tag, the reset class and the inferred role all follow from knowing which one it is. The
  source now branches explicitly. It reads better — the two containers never shared a prop list.
- **`toast` shipped an alert nobody could dismiss with a keyboard.** It was a `Pressable` with
  `accessibilityRole="alert"`. A role *replaces* an element's semantics rather than adding to them,
  so that markup is an alert with a press handler that is not exposed — on web *and* on device,
  where the screen reader was told it was looking at a message rather than at something to activate.
  Compiled to markup a linter understands, biome's `useKeyWithClickEvents` said so immediately. The
  announcement and the dismiss target are now two elements.
- **`accessibilityState` is dropped by react-native-web**, which Stage 0 found by hand. It is now a
  permanent compiler guard: every key in an `accessibilityState` must also be said with an `aria-*`
  the web will actually read, checked against `ACCESSIBILITY_STATE_ARIA`, or the item is refused.
  The bug class cannot come back.
- **`textarea` rested on a premise that had quietly expired.** Its header said a `TextInput multiline`
  *is* a `<textarea>` on web, so a `.web.tsx` would be pure duplication. True — under
  react-native-web. The whole point of the compiled registry is that react-native-web is not there,
  and nothing else was going to notice, because the file still typechecked, still rendered in
  Storybook (which runs on RNW) and still worked in every Expo app. The compiler is what read the
  premise back and found it no longer held. It is now three files, like `input`.

### The four levels, as built

| Level | Mechanism | Where |
|---|---|---|
| 1 | element map — `View`→`div`, `Text`→`span`, `Pressable`→`button`, `ScrollView`→`div[overflow-auto]` | `ELEMENTS` |
| 2 | inference from ARIA already present — `role="heading"`+`aria-level={3}`→`<h3>`, `role="list"`→`<ul>` | `NATIVE_TAG_FOR_ROLE` |
| 3 | `webAs` — an explicit tag for what ARIA cannot say | `registry/lib/web-as.d.ts` |
| 4 | an existing `X.web.tsx` supplies the web half and nothing is generated | `passthroughSource` |

Level 3 exists because levels 1 and 2 cannot reach the markup whose semantics *are* the element:
`<section>`, `<nav>`, `<figure>` have no ARIA role a `<View>` could have carried. (`<aside>` was on
this list, wrongly: its role is `complementary`, which `sidebar` writes on its root and level 2 now
maps to `<aside>`. The role is what makes the source's `aria-label` legal under react-native-web,
where a role-less `<div>` may not be named and axe says so.)
`registry/lib/web-as.d.ts` augments React Native's `ViewProps` and `TextProps` with an optional
`webAs`, which the compiler reads and removes; on device React Native drops the unknown prop, so it
costs one type declaration and no runtime. `section` is the first item to need it: its root is a
`<View webAs="section">`, named by its title through `aria-labelledby`, which is what a
region landmark is on the DOM.

`section` also made level 2 give a little. Its title's rank is a prop, and an `<hN>` is chosen when
the file is compiled, so an `aria-level` that is an expression rather than a literal keeps
`role="heading"` + `aria-level` on the element map's tag — a `<span role="heading" aria-level={level}>`,
which is the same heading to assistive technology and exactly what react-native-web renders for the
same source. A literal still becomes the element; a heading with no `aria-level` is still refused.

Level 4 still runs the same passes. That surfaced the second reason it has to: `file-picker.web.tsx`
reaches for a React Native `<Text>`, which is free inside an Expo app on web and would have been the
one import dragging react-native-web back into a DOM app. It compiles to the `<span>`
react-native-web would have rendered anyway.

### Four things the compiler knows that a rename would not

- **The reset.** `compiled/cube-rn-reset.css` carries what react-native-web's per-component base class
  carried, because Yoga's defaults are not CSS's. It also carries the four `pointer-events` classes,
  transcribed rule for rule from react-native-web's style compiler — including the `!important`,
  because `box-none` and `box-only` describe a view and its children disagreeing, which CSS says with
  two rules and not one value. One thing it does not carry is the border *colour*: react-native-web's
  `border: 0 solid black` is `border-width` and `border-style` here, longhand, because the shorthand
  resets the colour too and a class outranks the `* { @apply border-border }` a shadcn app sets its
  default with — so a bare `border` in a caller's `className` drew in the text colour on a compiled
  root and in `--border` on the `<div>` beside it (#206). `stories/web/reset.stories.tsx` holds it,
  on both themes.
- **A `<button>` may not carry any role.** `BUTTON_ROLES` is the list it legitimately takes — the
  ARIA checkbox, radio, switch, tab and menu-item patterns are all built on a real `<button>`. Any
  other role and the `Pressable` compiles to the generic box with the role on it, which is what
  react-native-web renders too. This is what the toast finding became.
- **A `ScrollView` is two boxes.** The viewport and the content container, which is what
  `contentContainerClassName` styles. The compiler emits both; collapsing them would put the padding
  on the scroller, where it scrolls away instead of surrounding the content. It is the only element
  the compiler emits that the source did not write.
- **`Platform.OS` is a constant here.** `Platform.OS === "web"` folds to `true`, the ternary around it
  collapses, `Platform.select({ web, default })` resolves, and the import goes. That is what lets a
  source file carry web-only ARIA behind a platform guard and have the compiled half come out clean.
  Once the guard folds, a spread of an object literal is inlined as attributes — shorthands too, so
  `sidebar`'s `{...(Platform.OS === "web" ? { href, "aria-current": … } : {})}` comes out as
  `<a href={href} aria-current={…}>`, which is what lets the `accessibilityState` check see the
  `aria-current` that answers its `selected`.

### Where the compiled half is not a drop-in

**Props use DOM names.** `onPress` becomes `onClick`, `testID` becomes `data-slot`, and the prop
*types* change with them — the RN component takes `ComponentProps<typeof View>` and the compiled one
`ComponentPropsWithoutRef<"div">`. Both directions were possible and this is a real fork; see open
decision 6. The stories carry a note at each of the two places it shows.

**`useSemanticElements` is off for the compiled ui primitives and only there** (`color-picker`,
`field`, `radio-group` and `segmented` in `biome.json`, which is strict JSON and cannot hold the
comment, hence this paragraph). Those install into the consumer's ui folder, which the consumer
already exempts. The compiled shells install outside it, so they are linted here with the rule on
and carry a `biome-ignore` from their RN source instead. There it is written `// web: biome-ignore …`,
which Biome does not read: the rule has nothing to say about `<Text role="heading">`, so a live
comment in the source is reported as unused, here and in every Expo app that vendors the file
(#286). The compiler drops the `web: ` when it writes the `<span>` (#134). The rule asks for `<input type="checkbox">` where
the compiled tree writes `role="checkbox"` on a `<button>`, and `<fieldset>` where it writes
`role="group"`. Both are valid ARIA and both are the only thing the RN source could have said: there
is no `<input>` on a phone, so those patterns are built from a `Pressable` and a role. Every other
a11y rule stays on, and they earn more here than anywhere else in the repo, because a generated file
is the one nobody reads — the toast is the proof.

## Stage 4 — the pre-native items, the web-only tier

The pre-native cubeui's 28 items came across — plus the five upstream shadcn primitives they depend on, published
from here for the reason [below](#the-five-upstream-primitives-now-published-from-here) — and with
them this registry covered everything cubeui had published. They
are the plan's **third class**: web-only, hand-written, no React Native half and nothing for the
compiler to do. `SplitLayout` is CSS grid tracks driven by a custom property, `PageHeader` is
`max-w-(--breakpoint-2xl)` and `[&_svg]:size-5`; Yoga has no grid and NativeWind has no arbitrary
variants, so there was never an RN source for these to come from.

**The layout family has since left this tier** (#57). `header-content-footer`, `page-header`,
`page-layout`, `split-layout`, `card-layout` and `dialog-layout` are written once in
`registry/layout/` and compiled for the web — and `sidebar` (#59), which was never in this tier,
joined them there: the split is flex rather than grid tracks, and the web
classes Yoga cannot read sit behind a `Platform.select` the compiler folds, so the DOM output keeps
them. The one `PageHeader` replaced the smaller one `page` carried on device. Rule 11 of the guards
keeps the family on both sides.

| Class | Files | Declared by | Example |
|---|---|---|---|
| universal | compiled from RN, or `-base` + `.tsx` + `.web.tsx` | `registry.json` | `button`, `card`, `select` |
| native-only | `.tsx` only | `registry.json` | the `Modal` sheet half of `dialog` |
| **web-only** | `registry/web/*.tsx`, hand-written | `registry.web-only.json` | `FormField`, `AppForm`, `Table` |

**The directory is the declaration.** A `.web.tsx` inside `registry/ui` must have a `.tsx` beside
it — that rule is what catches a native half someone deleted — so a web-only item cannot live there
without either weakening the rule or carrying a marker field that has to be kept honest.
`registry/web/` needs neither: every file in it is web-only because of where it is, and
`registry/web/ui/` mirrors `registry:ui` vs `registry:component` so `empty` still installs to
`components/ui/` where cubeui's consumers already have it.

**And the published item says so.** The tier was invisible from outside this repo — `section` had
no native half, `card` does, and their item JSON was the same shape down to both shipping one file
out of `compiled/` — so the only ways to tell were installing it and reading the file header,
probing `/r/native/<name>.json` for a 404, or reading this table. `registry.mjs` now appends
*"Web-only: no React Native half."* to each of the web-only descriptions in the web registry, which is
the one field already published and already printed by the CLI at install time. It is appended
rather than written into `registry.web-only.json`, so the 29th item cannot be the one that forgets.
In the native registry the item simply is not there, which says it more plainly.

### The port was an API reconciliation, not a copy

This is the part worth reading before the next one of these. cubeui's shells were written against
**radix's and shadcn's full prop surface**; this registry's primitives are RN-derived and narrower,
because a `Pressable` honours none of `ComponentProps<"button">`. So roughly a dozen primitives had
to be **widened on both halves** before a single shell would typecheck — `select`, `card`, `field`,
`dialog`, `popover`, `tooltip`, `input`, `checkbox`, `switch`, `button`, `color-picker`, `calendar`.

The governing rule was that **the RN vocabulary wins**: a ported shell is rewritten to it
(`onChangeText`, not a DOM `onChange`; `backgroundColor`, not a `style` object), rather than the
primitive being widened to accept a DOM shape it cannot honour. What *was* added on both halves is
the list of genuine capability gaps the port found:

| Gap | Filled with |
|---|---|
| `Select` had no grouping | `SelectGroup`, `SelectLabel`, `SelectSeparator` |
| `Card` had no trailing header slot | `CardAction` — absolute on native, `col-start-2` on web |
| `Dialog` could not be opened by its own child | `DialogTrigger`, and `onEscapeKeyDown` wired to Android back |
| `Popover` was controlled-only | `defaultOpen`, and uncontrolled state on the native half |
| `Tooltip` had no placement | `side`, and a shared `TOOLTIP_SIDE_CLASS` map |
| `Input` could not be a password, a time or a colour | `InputType` widened, plus `inputMode` |
| `Calendar` was single-date only | **a native range implementation**: matchers, disabled days, multi-month |

The calendar is the one that was real work rather than a prop: `calendar-base.ts` now declares
`DateRange` and `DateMatcher` itself, discriminated on `mode`, so the shared type does not come from
react-day-picker — a library only one platform has — and `date-picker` no longer type-depends on it,
which is what let `date-picker` itself be written once in React Native later.
`calendar.tsx` evaluates the matchers and draws the range; `calendar.web.tsx` passes both branches
through to `DayPicker`.

### The web halves are now a superset of shadcn's

The rule above held for the port, and it has since been reversed **for the web halves only**. A
compiled item is installed over a DOM app's own shadcn primitive, and that app's call sites were
written against shadcn — so an `<Input onChange={(e) => …}>` that stopped compiling was a migration
cost this registry imposed for nothing, since the web half is a real `<input>` and can honour it.
The native halves still take the RN vocabulary and nothing else; a web half now takes both.

| Primitive | The web half also takes |
|---|---|
| `input` | every `<input>` prop: `onChange(event)` beside `onChangeText`, `name`, `defaultValue`, any `type`, `onKeyDown` and the other handlers (`onKeyPress` among them, fired from `keydown` as react-native-web does, so it hears Escape), `aria-*`/`data-*`; its `ref` is the `HTMLInputElement`, which already has `InputHandle`'s `focus` and `select` |
| `textarea` | the same, for `<textarea>`; uncontrolled when given no `value` |
| `checkbox` | now platform-split: radix on web — `defaultChecked`, `name`, `value`, `required`, `"indeterminate"`; the native half is uncontrolled too |
| `switch` | radix's props, `defaultChecked`, and shadcn's `size="sm"`; `onCheckedChange` optional on both |
| `select` | every shadcn part — the scroll buttons included — with radix's props on each, `SelectTrigger`'s `size`; content defaults to `item-aligned`, as shadcn's does |
| `field` | `FieldSet`, `FieldLegend`, `FieldSeparator`, `FieldError`'s `errors`, `orientation="responsive"`, and element props on every part (shared source, so on both halves) |
| `label` | radix's `Label.Root` props, which `FieldLabel` inherits |
| `combobox` | every `<button>` prop on the trigger again, taken from `SelectTrigger`'s own props now that it is compiled from the React Native source |
| `button` | shadcn's `xs`, `icon-xs`, `icon-sm`, `icon-lg` sizes (on both halves), and `style` — **but not its children or `asChild`**: the inside is `iconSlot`, `content` and `trailingSlot`, and a link is `linkSlot` (#243), so `<Button>Save</Button>` ports as `<Button content="Save" />` |
| `dialog` | radix's props on every part; `DialogClose`, `DialogPortal`, `DialogOverlay` and `DialogFooter showCloseButton` (on both halves); `defaultOpen` |
| `popover` | radix's props on every part; `PopoverAnchor`, `PopoverClose`, `PopoverHeader`, `PopoverTitle`, `PopoverDescription` (on both halves) |
| `tooltip` | radix's props on every part — `open`/`onOpenChange` on `Tooltip`, `sideOffset`/`align` on the content, `className` on the trigger |
| `tabs` | radix's props on every part; controlled `value`/`onValueChange` and `TabsTrigger disabled` (on both halves) |
| `badge` | now platform-split: a `<span>` with every span prop, `asChild`, element children; `ghost`/`link` variants and `badgeVariants` (on both halves) |
| `calendar` | the rest of react-day-picker's props — `captionLayout`, `showOutsideDays`, `classNames`, `components` |
| `radio-group` | `title` on `RadioGroupItem`, as `hint` (on both halves) |
| `color-picker` | `main`'s popover picker's API on both halves: `onValueChange`, `swatches`, a `null` value, `placeholder`, `hexLabel`, `swatchesLabel`, `clearable`/`clearLabel`, `disabled`, `contentClassName`, `id` and `aria-*`; `popoverLabel`/`customLabel` accepted and ignored |

`stories/web/shadcn-superset.type-assertions.tsx` and
`stories/web/shadcn-compat.overlays.type-assertions.tsx` hold a shadcn call site for each, typechecked
under `tsconfig.web.json` against `compiled/` — a line there that stops compiling is a DOM app that
stops compiling.

### Two names that could not come across unchanged

- **`form` → `form-set`.** The pre-native cubeui's `form` was a bundle of the eight bound-field
  items; this registry's `form` is the React Native `Form` component. The shadcn CLI resolves a cross-item
  import by *basename*, so the two cannot share the name. The bundle is `@cubeui/form-set`, and it
  is the one rename a migrating consumer has to make.
- **`color-picker`.** The pre-native cubeui installed it to `components/color-picker.tsx` and this registry installs it to
  `components/ui/color-picker.tsx`, because here it is a primitive rather than a shell. A consumer
  flipping over gets a second file rather than an overwrite; delete the old one and fix the import.

### The five upstream primitives, now published from here

`separator`, `skeleton`, `command`, `radio-group` and `alert-dialog` were the last bare
`registryDependencies` in this registry: names the consumer's CLI resolved against ui.shadcn.com
rather than against this repo. `vendor/shadcn/` held a copy of each so the web half had something to
typecheck against, and that directory doubled as the compiler's "leave this import alone" list.

They are `@cubeui/*` items now, out of `registry/web/ui/` beside `item` and `empty`, and `vendor/`
is gone. **The reason is `cn`.** Upstream's published primitives import it from an npm package
called `cn`; every file this registry ships imports it from `@/lib/utils`. Installing anything from
here therefore split a consumer's `components/` down the middle — the shells calling one `cn`, the
primitives under them calling another, both in the tree, and `cn` added to `dependencies` in
`package.json` by the CLI. Nothing errors. A project that has customised `cn` has customised it for
half its components, and the first sign is a class that should have been merged and was not.

The cost is owning shadcn's update cadence for five files, which is the price of the install being
one dialect. It is the same trade `item` and `empty` were already published on.

`radio-group` has since left the list. A React Native app needed it too, so it is now written in
native (`registry/ui/radio-group.tsx`) and compiled like any other universal item, with
`radio-group-field` beside it. The web API kept `RadioGroup` / `RadioGroupItem`, `value` /
`defaultValue` / `onValueChange`, `disabled`, `orientation` and `loop`, and a label-less
`RadioGroupItem` is still the bare circle for a caller's own `<Label htmlFor>`. What went with
radix: the hidden `<input>` behind `name` / `required` for a native `<form>` submit, `dir`, and
`asChild`.

`skeleton` has left it too: `registry/ui/skeleton.tsx` for React Native, with a hand-written
`skeleton.web.tsx` that is still shadcn's `<div>` with `animate-pulse`. On the web nothing changes.
The pulse on device is `Animated`, because the compiler refuses `Animated` and NativeWind resolves
`animate-pulse` on device only through Reanimated, which the registry does not depend on.

`separator` has left it the same way: `registry/ui/separator.tsx`, compiled, with shadcn's
`orientation` and `decorative`. Decorative is hidden from assistive tech on both halves
(`aria-hidden`, where Radix wrote `role="none"`), and `decorative={false}` is `role="separator"`.
The web half still writes `data-orientation`, so a shadcn call site's
`data-[orientation=vertical]:h-4` still sizes it. Its own size is now a plain class per orientation,
so a bare `h-4` from the caller wins too, which it did not over Radix's variant. `asChild` went
with Radix.

`empty` has left `registry/web/ui/` the same way (`registry/ui/empty.tsx`). It keeps shadcn's six
part names, `EmptyMedia`'s `variant`, the `data-slot`s and the `components/ui/empty` install path,
and it changed its look rather than its API: the parts draw what `EmptyState` draws — the muted
bubble, a `text-sm` title, `py-10` — because `EmptyState` is now built on them. A call site that
wants shadcn's `text-lg` title, `p-6 md:p-12` or `flex-1` passes it as a `className`.

`alert-dialog` has a native half as well, though it did not leave the list the same way: its web
half is still shadcn's file over radix, now `registry/ui/alert-dialog.web.tsx`, so a DOM app that
installed it gets the same file back. The native half is the same part names over the native
`Dialog`, as an `alertdialog` with no close button that a press beside it does not dismiss.
`AlertDialogAction` and `AlertDialogCancel` take `onPress` there, and the web half's source
declares `onPress` too, because an Expo web app runs that file under the native types. The copy
compiled for a DOM app declares it as `onClick`, with the mouse event, and still runs before the
close, so `preventDefault` holds the dialog open as it does in shadcn.

With no upstream names left, the compiler's third case for an import specifier goes too: every
`@/components/ui/*` an emitted file reaches for is now either compiled or passed through, so it is
rewritten to `./` like any other — inside `compiled/`. What ships gets the alias back (rule 13).

### The landing page

`https://cubicecho.github.io/cubeui/` is both the registry's host and its human URL — the only repo
in the org where those are the same string — and `public/` was `r/` and nothing else, so the bare
URL 404'd. Someone arriving from cubicecho.com, or from the end of a `components.json` line, had the
registry URL and no way to read what was behind it.

`scripts/build-page.mjs` writes `public/index.html`: the install snippet for both platforms, the
Vite `paths` note, and every item with a `both` / `web` / `native` tag. **Generated from the
two `registry.json` files**, because the item list is what a person comes for and a hand-written
copy of it is wrong the first time an item is added — silently, since nothing checks prose.
`npm run page:check` fails if the committed page has drifted, the same guard `dist/` and `compiled/`
are held to, and it runs in CI beside `git diff --exit-code -- public/r`.

One file, no build step of its own, no framework and no CDN font. The palette is this registry's
own default one, read from `tokens/palette.mjs` by the script and inlined under the names the
registry ships (`--background`, `--foreground`, `--secondary`, `--info`), so the page cannot
drift from the palette and fetches no stylesheet to render. The mark and `favicon.svg` are
cubesite's, both `currentColor`-driven and so correct in either theme from one file.

### The Storybook, deployed beside the registry

`pages.yml` builds it into `public/storybook`, so it ships in the same artefact the registry does
and lands at `https://cubicecho.github.io/cubeui/storybook/`. It is **not committed** — 9MB of
generated bundle with no consumer but that host, and a stale copy in git reads as current — so
`public/storybook/` is in `.gitignore` and the page is the only thing in `public/` besides `r/`
that a human is meant to open.

A consuming app composes it with one entry, which is the whole of what mechanism 1 of
[#45](https://github.com/cubicecho/cubeui/issues/45) asked for:

```ts
// .storybook/main.ts
refs: { cubeui: { title: "cubeui", url: "https://cubicecho.github.io/cubeui/storybook" } },
```

Composition needs exactly one thing from this side — `access-control-allow-origin: *`, which Pages
sends on every response — and it buys documentation, not a test: the stories render in cubeui's
iframe under **cubeui's** tokens, so "does `Button` still pass contrast after our `index.css`
override" is unanswered by it. That question needs a story compiled in the consumer, which is
mechanism 2, below.

`pages.yml` deploys from `main` only, so the Storybook, like the registry, is whatever `main` holds.

### The two galleries

A story per item answers "how does `Select` behave" and not "what is in here". For that there are
two stories under `Gallery`, each every item of one platform on one page, and the landing page
links to both as pages of their own:

- **`Gallery/Web`** (`stories/web/gallery.stories.tsx`) — the compiled DOM halves and the web-only
  tier, at page width. The link is `storybook/iframe.html?id=…`, the canvas without Storybook's
  sidebar around it.
- **`Gallery/Mobile`** (`stories/gallery/mobile.stories.tsx`) — the React Native sources at a
  phone's width. It is react-native-web drawing them, as every native story here is, so it shows
  the layout and the states and not a device's fonts or its native pickers. The link is
  `/mobile/`, a second page `page:build` generates (`public/mobile/index.html`) that holds the
  canvas in a frame 414 wide. **The frame is not decoration**: a breakpoint class reads the
  window, so the canvas opened at desktop width draws every shell at its desktop arrangement
  inside a narrow column — `Page`'s card grid went to four columns of one letter each. For the
  same reason the story sets `globals.viewport` to a phone inside Storybook.

Both render in the frame in `stories/gallery/gallery.tsx`, and both are **checked against the
registry they show**: the story's `play` fails if an item in `registry.json` (or
`registry.web.json`) is neither under a section nor named in the file's `NOT_SHOWN` list with the
reason it cannot be drawn. A hand-kept page of everything is wrong the first time an item is
added, which is the same reason the landing page is generated. `ci.yml` and `pages.yml` both check
the built `index.json` holds the two story ids the landing page links to.

### Stories through the registry

The other half of #45: a story installed *into* the consumer, where it renders under the app's own
`index.css` and runs as a test under the app's own addon-vitest.

```sh
npx shadcn add @cubeui/button-stories   # lands components/ui/button.stories.tsx, beside button.tsx
```

- **The file is the declaration.** Every `stories/web/published/<name>.stories.tsx` becomes a
  web-registry item `<name>-stories`, derived by `rn2web` alongside `registry.web.json` and
  depending on `@cubeui/<name>`. No hand-written entry, so no entry to drift.
- **A separate item, not part of the component.** Installing `button` does not drag a Storybook
  file into an app with no Storybook, and `-stories` is asked for by name.
- **It lands where the component does**, taking the component item's own type — `components/ui/`
  for a `registry:ui`, `components/` for a `registry:component` — so a stories glob over `src/`
  finds it, and it reads as the component's neighbour.
- **Written in the consumer's terms.** Imports are `@/components/ui/button`, which
  `tsconfig.web.json` resolves to `compiled/` here — so these stories typecheck and run in this
  Storybook too, and are tested before they ship.
- **Nothing the consumer's tree will not have.** No helper, no relative import, no decorator
  package: `react`, `storybook/test`, a *type-only* import from `@storybook/react-vite`, and the
  `@/` paths of the item's own dependency closure. It declares no npm dependency, so an install
  never moves the consumer's Storybook pin. The floor is Storybook 9 (`storybook/test`) and CSF3
  `args` / `play` with `within(canvasElement)`.
- **No colour is asserted.** The consumer owns the palette; axe's contrast pass is the colour check,
  and the assertions are the palette-free ones — a variant painted *something*, disabled dims,
  the state attribute is set.
- **Web only, for now.** On-device Storybook has no `play` and no addon-vitest, which is the whole
  reason to ship a story, so the native registry carries none.

Rule 10 in `check-registry-build.mjs` holds the import rules against the built JSON, which is what
a consumer actually receives. The stories in `stories/web/published/` are button, badge, card,
segmented, toggle-chip, section-heading, sidebar and theme-picker; the RN Parity stories stay unpublished, because they
compare against the native half and a consumer has no native half to compare.

**`staticDirs` is not the way to serve `public/`, and the default nearly broke this.** Vite's
`publicDir` defaults to `<root>/public`, and `public/` here is the deployed registry rather than
this app's assets — so every Storybook build was carrying a second copy of 160 item JSONs, and the
moment the landing page landed at `public/index.html` it **overwrote Storybook's own**: a static
build whose index was the registry page and whose UI could not be reached. `.storybook/main.ts`
sets `config.publicDir = false` in `viteFinal`. Setting `staticDirs: []` does not do it — Storybook
treats the empty array as unset and Vite's own default still applies.

### Two tsconfig projects, split by platform

`tsconfig.json` is React Native — `registry/{ui,layout,lib}`, `stories`, `scripts`, `tokens`.
`tsconfig.web.json` is everything DOM — `compiled/`, `registry/web/`, `stories/web/`. They are split by
**platform, not by directory-under-test**, because `@/components/ui/button` has to mean the compiled
web half in one and the React Native one in the other.

Leaving `compiled/` in both is how the web multi-select field (since folded into `combobox`) came to be typechecked against a
React Native `Badge` — silently, for the whole of stage 3. `npx tsc --explainFiles` is what found it:
`exclude` does not stop a file being pulled in by an import. The RN Parity stories need the same split
at runtime, so `.storybook/main.ts` adds a second `vite-tsconfig-paths` naming `tsconfig.web.json` —
the framework's own only ever loads a file called `tsconfig.json`.

### The skill

[`skill/`](../skill/SKILL.md) held `SKILL.md` plus `layout.md`, `forms.md` and `controls.md`. It was a registry
item, `@cubeui/skill`, that wrote them into `.claude/skills/cubeui/` with shadcn's `files[].target`.
That assumed one agent and one place to keep a skill, so the item was removed and the files are
now copied by whoever wants them. It came across with cubeui's three references nearly unchanged —
they describe the web-only tier, which did not change — and a rewritten `SKILL.md`, because the one
thing an agent now has to know first is **which half it is in**: the shells are a 404 in an Expo
project, and the native set is its own smaller vocabulary rather than a port of this one.

The three references later grew past what a skills server hands an agent in one read
(`controls.md` reached 103 KB), so they were split by component group into `layout/`, `forms/`
and `controls/`, and the native choosing table moved out of `SKILL.md` into `native.md` (#387), later split into `native/`. The slot
vocabulary followed it into `vocabulary.md`, which brought `SKILL.md` itself under 25 KB.
`scripts/check-skill-files.mjs` holds the sizes and the links between them.

The skill is also on the site. `npm run llms:publish` runs `agent-docs llms`, which indexes `skill/`
into `llms.txt` (`_agents/llms.json` names the folder), and copies both into `public/`, so
<https://cubicecho.github.io/cubeui/llms.txt> and every page it names are served beside the registry.
`pages.yml` runs it before the deploy and `ci.yml` on every pull request. Nothing it writes is
committed.

## Commands

```sh
npm run build          # tokens → compile → typecheck → registry:build → page:build → skill:build → registry:check
npm run check          # the same, read-only, plus docs:check, lint and the tests

npm run tokens:build   # emit dist/
npm run tokens:check   # fail if dist/ is stale (CI)
npm run compile        # registry/ → compiled/, the DOM half
npm run compile:check  # fail if compiled/ is stale (CI)
npm run registry:build # shadcn build → public/r (web) and public/r/native, then aliases back in
npm run registry:check # the seventeen rules under Guards, against both built registries
npm run install-test   # shadcn add every item into scratch apps and tsc them (network)
npm run page:build     # public/index.html, from the two registry indexes
npm run page:check     # fail if the landing page is stale (CI)
npm run skill:build    # skill/install-paths*.md and the skill's props tables, from the registry
npm run skill:check    # fail if either is stale (CI)
npm test               # colour maths (node --test) + registry libs + the stories (vitest)
npm run lint           # biome
npm run docs:check     # rule 2 of docs/component-conventions.md and the skill agree on every word;
                       # every skill file is within its size and every link between them resolves;
                       # `agent-docs check` over the README, AGENTS.md and the skill
npm run llms           # llms.txt, the index of skill/ (not committed)
npm run llms:publish   # the same, then llms.txt and skill/ into public/ for the site

npm run storybook      # the RN-vs-compiled comparison, on :3001
npm run build-storybook
```

Two test runners on purpose: `scripts/` is the token pipeline — plain node ESM, no JSX, no bundler —
and runs under `node --test` so it stays runnable with nothing installed. Everything else runs under
vitest, in two projects: `unit` in node for the registry libs, and `storybook` in a headless Chromium
for the stories, because an axe run and a `getComputedStyle` assertion both need a real browser.

`patches/storybook+10.6.0.patch` is for this repo's own story run, not for apps. Storybook 10.6
freezes animations before a story's `afterEach` and unfreezes them only if it returns, so one
failed a11y check left every later story in the shared page frozen, and the dialog close tests
timed out (#440). The patch backports the upstream fix (storybookjs/storybook#36107). Delete it
when Storybook moves to 11.

`compiled/` and `registry.web.json` are committed for the same reason `dist/` is, and
`compile:check` is what catches a compiler change that silently stops emitting for an item.

`dist/` is committed on purpose — the emitted tokens are the artefact consumers install, and committing
them is what lets `tokens:check` catch drift, the way CI catches registry drift with
`git diff --exit-code -- public/r`.

Until the merge, `npm run parity` compared the web emitter's output with the pre-native cubeui's
`preview/index.css`, token by token, so the two registries could not ship different palettes. It
was deleted with the merge, having passed against `main` one last time: there is no second
stylesheet left to compare with. `tokens/palette.mjs` is the one source, and `tokens:check` holds
`dist/` to it.

## CI

`.github/workflows/ci.yml` runs the same `npm run check` steps one at a time, so a failure names
itself, plus `git diff --exit-code -- public/r` — a drifted checkout means someone edited
`registry.json` without rebuilding, and the published JSON would not match the sources it names. The
same argument covers `compile:check`: `compiled/` is committed, so a stale one means someone changed a
component and shipped the old DOM half.

`.github/workflows/pages.yml` rebuilds the registry from source and publishes `public/`, then
refuses to deploy a tree missing anything `registry.json` promises: an item that 404s is invisible
until someone tries to install it. The agent docs go into the same tree, and an `llms.txt` naming a
page the site would not hold stops the deploy too.

# How cubeui got here

The order the registry was built in, the spike that decided the compiler, and the decisions settled
along the way. How it works now is in [architecture.md](architecture.md).

**Contents:** [How it got here](#how-it-got-here) · [Stage 0 — the spike, and its verdict](#stage-0--the-spike-and-its-verdict) ·
[Settled decisions](#settled-decisions)

## How it got here

cubeui began as a web-only registry of shells over shadcn's primitives. This repo started beside
it as `cubeui-rn`, to serve the Expo apps, and grew until it covered everything cubeui published.
It then became cubeui's `next` branch and was merged into `main`. The web registry kept the URL
the DOM consumers already mapped, so for them the change was a merge rather than a migration,
apart from the notes in [`skill/migrating.md`](../skill/migrating.md).

| Stage | What |
|---|---|
| 1 | `tokens`: one palette, three emitters |
| 2 | the React Native registry, ported from `auto-cal/client` |
| 0 | the compiler spike: three components compiled by hand and rendered beside the originals. Verdict: go |
| 3 | `rn2web`, the RN→web compiler, and the web registry it feeds |
| 4 | the pre-native cubeui's items ported in as the web-only tier; the layout shells and `section` since moved to both platforms |

Stage 0 is numbered before stage 3 and was run after stage 2 on purpose: it was the gate on stage
3, and it needed a real component set to have anything to compile. In the write-ups below,
"cubeui" on its own in a historical passage means that pre-native registry.

## Stage 0 — the spike, and its verdict

**Verdict: go.** The compiler is worth building. The evidence is in `compiled/`, `stories/` and the
assertions those stories carry, not in this paragraph — the point of the spike was to make the claim
falsifiable.

Three components were compiled **by hand-running the transform a compiler would run** —
`section-heading` (one `Text`), `card` (nested `View`/`Text`, a conditional `Pressable` root, a
`role="heading"`/`aria-level` title) and `segmented` (variants, press state, a selected pill) — plus
`color-bar`, which `card` needs. Each is rendered in Storybook **beside its React Native original**,
running through react-native-web, and each story asserts that the two halves agree.

### What it proved

**1. The reset gap closes.** This was open risk #1, the one that decides the whole stage. A compiled
plain-DOM component loses react-native-web's per-component base class, and RN source legitimately
omits classes web then needs because Yoga supplies those defaults. `compiled/cube-rn-reset.css`
carries them — the values lifted from react-native-web's own source, in `@layer base` so unlayered
Tailwind utilities still win. With it, the two halves of the card story measure **identically**:
100 / 98 / 24 / 20 px on both sides, asserted at `<= 1px`.

**2. Level-2 ARIA inference is not speculative — react-native-web already does it.** The plan
proposed inferring `<h3>` from `role="heading" aria-level={3}` and `<button>` from `role="button"`.
The spike found react-native-web *already performs that inference at runtime*: a `Pressable` with
`accessibilityRole="button"` renders a real `<button type="button">`, which is why the card story
asserts both halves are `BUTTON`. Compiling does not invent the semantics; it removes the runtime
that was deriving them on every render. The story asserts two `<h3>`s, one per half, for the same
reason.

**3. The one real divergence found was a bug in the RN source, not a limit of the compiler.**
`aria-selected` came back `null` on the native segmented pill. The cause: **react-native-web drops
`accessibilityState` entirely** — it forwards an allowlist of `aria-*` props and nothing else — so
the active pill was styled but silent to a screen reader. That is a live a11y bug in three shipped
registry files, and it was fixed in the RN source rather than papered over in the compiled output:

| Item | Was | Now also emits, on web |
|---|---|---|
| `segmented` | `accessibilityState={{ selected }}` | `aria-pressed` |
| `toggle-chip` | `accessibilityState={{ selected, disabled }}` | `aria-pressed`, `aria-disabled` |
| `color-picker` | `accessibilityState={{ selected }}` | `aria-checked`, inside a `radiogroup` |

`aria-pressed` rather than the naive `aria-selected`, because `aria-selected` is only defined on
`option`, `tab`, `row`, `gridcell` and `treeitem`; on a button axe rejects it as `aria-allowed-attr`.
That is the mapping the compiler's inference table has to encode, and the spike is what found it.

**4. The residual cost, stated rather than hidden.** The spread-props type diverges: the RN component
takes `ComponentProps<typeof View>` and the compiled one `ComponentPropsWithoutRef<"div">`. An escape
hatch used on one platform does not typecheck on the other. This is recorded in
`compiled/card.tsx`'s header, and it is the honest price of the transform.

### How the harness is kept honest

Two things, because a comparison harness that renders both halves unstyled agrees with itself
perfectly.

- **Every story asserts a computed value, not just a render.** `section-heading.stories.tsx` asserts
  the literal colour `text-muted-foreground` emits — `rgb(115, 115, 115)`. That single assertion
  caught three separate failures of the className polyfill that all looked correct in source.
- **axe is live and negative-tested.** `.storybook/preview.ts` sets `a11y: { test: "error" }`, so a
  violation fails the run. That setting was verified by deliberately writing the naive
  `aria-selected`-on-a-button markup and confirming the run went red with `aria-allowed-attr` —
  rather than assumed from the config.

### The one piece of harness machinery worth knowing about

`.storybook/rn-classname.ts` rewrites `from "react-native"` to `from "react-native-css/components"`
in this repo's own files only. NativeWind 5's `className` support on bare `react-native` components
is a **Metro-only** polyfill; Storybook runs on Vite, so without this the RN half renders with no
Tailwind classes at all. The file's header records the two shapes that do **not** work — a
`resolveId` hook (Vite's alias plugin runs ahead of every user plugin, including `enforce: "pre"`)
and an aliased `export *` shim (this bundler does not honour local-export shadowing) — so neither
gets retried.

## Settled decisions

Each of these was an open decision, and is settled. The questions still open are at the end of
[component-conventions.md](component-conventions.md#open-questions).

1. ~~**Registry namespace.**~~ **Settled: `@cubeui`, permanently.** Nothing in the repo changed — it
   was already the string in every item's `registryDependencies`. It was never really contested:
   ten DOM consumers already mapped `@cubeui`, so adoption needed no rename at all. The
   platform split does not reopen it, because both registries answer to the same string and the URL
   behind it is what differs. `@cubeuirn` would have been a permanent wart — `-rn` stops being true
   the moment a DOM app installs from it, which it already does.

   What *did* need settling is whether the two registries can coexist in one consumer during the
   migration, and installing from both says **only for leaf items**. Two registries in one
   `components.json` works, and the CLI's key format (`^@[a-zA-Z0-9][a-zA-Z0-9-_]*$`) allows a
   `@cubeui-legacy`. But `registryDependencies` resolve against the *consumer's* map, and cubeui's
   own items name `@cubeui` internally — so with `@cubeui` repointed here, `@cubeui-legacy/query-state`
   fetches cubeui's item, reads its `@cubeui/item` dependency, and goes looking for `item` in **this**
   registry, which has none. It fails. `@cubeui-legacy/split-layout` installs fine, because it
   declares no dependencies at all. The trap is symmetric — all 42 items here name `@cubeui` too, so
   whichever registry does not hold the key breaks its own cross-item imports.

   Of cubeui's 28 un-ported items, exactly **14 survive a renamed key** and 14 do not, split precisely
   on whether they carry an `@`-namespaced dependency. So the sequencing is: **port first, then flip
   once.** Do not plan a dual-registry window — it is only usable for leaves, and it is not needed if
   the porting lands before the consumer moves, which is the order this plan already has. If
   coexistence ever does become necessary, the fix belongs in the derivation and not in the namespace:
   `registry.mjs` can rewrite intra-registry dependencies to absolute URLs and make each registry
   self-contained, at the cost of the property directly below.
2. ~~**Sidebar tokens.**~~ **Closed: not a decision, a trigger — and it has not fired.** This entry
   said the blocker was byte-parity with cubeui, which framed it as a timing problem: wait for
   archival, then add them. It is a YAGNI problem instead, and those end differently.

   **Nothing in either repo consumes a sidebar token.** cubeui's stylesheet has none. The `sidebar`
   hits in cubeui's shells are a *prop* — `split-layout`'s `sidebar` / `sidebarPosition` /
   `sidebarWidth` slot — not a colour, and `page-layout` says outright that it does not own the
   sidebar and leaves the drawing to shadcn's own `sidebar` component. This registry ships no
   sidebar item either. Parity was never what stood in the way; there was simply nothing to theme.

   Two corrections to the entry while it is being closed. Upstream ships **eight** sidebar tokens
   (`--sidebar`, `-foreground`, `-primary`, `-primary-foreground`, `-accent`, `-accent-foreground`,
   `-border`, `-ring`), not four. `min-agent/mobile` defined four of them — and it is a dark-only
   app whose `:root` *is* the dark palette, so it is not evidence of what a themed set needs.

   **What reopens it:** a sidebar-shaped item landing here, which belongs to the "port cubeui's 23
   web-only shells" work. At that point the choice is the main palette (byte-parity is gone by then,
   or the check has been) or a separate `tokens-sidebar` item, which keeps the main blocks untouched
   and is the cheaper answer if only one app wants a sidebar. Not before.

   **It fired, and the answer was the main palette.** Every cubicecho app's sidebar uses the eight
   tokens, telos was defining all of them in its own `global.css` to keep working, and a sidebar
   layout was coming here next — it is `sidebar` now (#59), drawn on `bg-sidebar`,
   `border-sidebar-border` and `sidebar-accent`. A separate item would have been one more thing each of those apps had
   to know to install. The parity check compared around the additions for as long as it existed —
   every token the pre-native cubeui had still matched it in value and order, and a token it
   lacked was not drift.
3. ~~**Whether the `.web.tsx` split survives Stage 3.**~~ **Settled by the spike: it survives, as the
   escape hatch it already is.** Every web half kept so far is one the compiler could not have
   produced — `input.web.tsx` exists for `type="time"` and `min`/`max`, `label.web.tsx` for the radix
   `htmlFor` association — and the spike found nothing in the plain set that needs one. Level 4 of
   the plan (an existing `X.web.tsx` is emitted verbatim and codegen is skipped) stands unchanged.
4. ~~**`status-chip` and cubeui's `badge`.**~~ **Settled: one item, named `badge`.**

   This entry began from a false premise. It said "cubeui's `badge` has not been ported yet", and
   cubeui has no `badge` to port: the only mention of the name in its whole `registry.json` is a
   *bare* `"badge"` in the multi-select's dependencies (the item that is now `combobox`), which resolves to upstream shadcn's registry
   and not to cubeui. There was never a clash between the two repos to settle.

   The second argument against the name did not survive either. Taking `badge` collides with
   upstream shadcn's own `badge`, which installs to the same `components/ui/badge.tsx` — but this
   registry already claims 15 of upstream's names on the same terms (`button`, `card`, `input`,
   `select`, `dialog`, `switch`, `tabs`, `textarea`, `form` among them). It replaces the primitive
   layer rather than sitting beside it, so `badge` is no more of a collision than `button` was.

   So the real question was vocabulary, and the fold is a strict superset. Upstream's four variant
   names keep upstream's meanings, which is what lets a DOM call site port unchanged and what makes
   cubeui's multi-select — `variant="secondary"` plus a per-option colour — land here verbatim
   when its turn comes. The old `tone` values map onto them without an orphan: `neutral` →
   `secondary`, `info` → `default`, `danger` → `destructive`, leaving `success` and `warning` as the
   only two additions.

   **The token cost this entry was expected to pay did not come due.** Promoting `success` and
   `warning` to `--success` / `--warning` would have put this repo's `:root` block out of step with
   the pre-native cubeui's while the two were held to parity. They ship as palette colours instead,
   exactly as `status-chip` already shipped them. The promotion stays available and reaches no call
   site when it happens — it is an edit to `tokens/palette.mjs` and one class map.

   **It has happened.** `success`, `warning` and `info` are tokens, with the same values the
   palette classes had, and `registry:check` rule 9 no longer lets `black`, `white` or a shade of
   Tailwind's palette through (a dialog's scrim is `overlay`): a component names what a colour
   means, and `tokens/palette.mjs` says which shade it is.

   **And then the whole vocabulary followed.** The tokens are named for meaning (`neutral`,
   `positive`, `warning`, `negative`, `info`, `hover`, `active`, `secondary`, `overlay`), a muted
   colour is an opacity on the class (`text-foreground/60`, `border-foreground/10`) and no longer a
   token, and shadcn's names (`primary`, `destructive`, `accent`, `border`, `card`, …) are aliases a
   cubeui component may not name. `success` was renamed `positive` before it shipped.

   **The components took the word last.** `Badge`'s variant and a toast's tone were still
   `success` over a `positive` fill, beside a `Button` whose variant is `positive`. Both are
   `positive` now, so one word names the meaning in the token, the class and the prop.

   **A badge with no label collapses to a dot** — same variant, same meaning, no width needed. It
   does not overlap `color-dot`: that one takes a literal colour for a category whose hue is
   user-chosen data, this one takes a semantic variant. The dot is also the one form with no text
   to be named by, so it is named outright (`role="img"` + `aria-label`) or hidden
   (`aria-hidden`), and `stories/accessible-state.stories.tsx` holds that rather than this
   paragraph.

   That story earned its place immediately. `success` shipped as `green-600`, which is **3.22:1**
   against white — short of the 4.5:1 that 12px text needs — and the axe pass caught it, not
   review. Both semantic fills are now the 700s (4.95 and 5.03), which puts them beside
   `destructive`'s own 4.77.

   One thing this rename exposed: `shadcn build` writes item files and never removes one, so
   `public/r/status-chip.json` kept serving the old component at its old URL with the index
   already correct and nothing colliding. `check-registry-build.mjs` grew a sixth rule for it.
5. ~~**Publishing `compiled/` as registry items, and the `web-button` name it seemed to need.**~~
   **Settled: two registries from one repo.** The basename collision was a property of putting both
   halves in one registry, not of the halves. `public/r` and `public/r/native` are built from the
   same sources, hold the same item names, and a consumer picks one by URL. No DOM app ever types
   `web-button`. Verified by installing from it, not only by building it.
6. ~~**`onPress` or `onClick` on the compiled half.**~~ **Settled: `onClick`** — a DOM app installing
   a DOM component is not handed React Native's vocabulary, and gets the whole `<button>` prop
   surface with it: `onMouseEnter`, `onFocus`, `type`, `form`, and whatever `userEvent.click` expects.

   This entry used to claim the choice was *reversible in one line of `PROP_MAP`*. It is not, and
   deleting the line to find out is what settled it: **17 type errors across 14 files**, in two
   populations. Eight compiled files put `onPress` on a real `<button>`. Five more, plus a story,
   fail on `<Button onPress>` — and that group is the actual reason, because `ButtonProps` is
   `React.ComponentProps<typeof Pressable>` on native and `React.ComponentPropsWithoutRef<"button">`
   on web. It is not a renamed type, it is a different one, so removing the map entry does not give
   the compiled `Button` an `onPress`; it gives it no press prop at all. Offering `onPress` on the web
   half would mean the compiler **synthesizing an adapter** per component — declaring the prop, wiring
   it to the host's `onClick`, and narrowing the DOM prop surface so `onClick` is not also there.
   That is codegen of an API shim, not a table entry.

   The cost — the two halves are not interchangeable at the call site, which the side-by-side stories
   show directly — is smaller than it reads. The halves are never installed into the same app: an
   Expo app installs from `public/r/native` and a DOM app from `public/r`, so no call site sees both
   vocabularies. And only three items expose a press handler as public API at all (`card`,
   `segmented`, `toggle-chip`); the other 27 `onPress` occurrences are internal wiring on a
   `Pressable` that becomes a `<button>` either way. No `-base.ts` declares a press prop, so nothing
   in the shared contracts had to move.
7. ~~**Native dark mode wiring.**~~ **Settled: it was broken, and it needed no device to find out.**
   The entry was right to be suspicious and wrong about what it was waiting for.
   `react-native-css/compiler` is the same transform Metro runs and it imports in Node, so the
   committed stylesheet can simply be put through it:

   | `dist/tokens.native.css` | root variables | …carrying a dark value | stray class styles |
   |---|---|---|---|
   | as it shipped | 18 | **0** | `dark` |
   | after the fix | 18 | **18** | none |

   `.dark { … }` is correct on web and a silent no-op on native. There is no DOM and no root element
   to carry a class, so the compiler reads it as an ordinary class style — variables scoped to
   whatever subtree gets `className="dark"`, never the root set. It does not warn, the build stays
   green, and every Expo app installing the tokens renders light for ever. `--background` compiled to
   `[["#fff"]]`, with the whole dark palette parked in an unreachable class.

   The fix is one line in the native emitter: `@media (prefers-color-scheme: dark) { :root { … } }`.
   The web emitter keeps `.dark`, which is right for the DOM and is what the pre-native cubeui shipped — so
   this is the first place the two encodings differ by more than colour syntax.

   Two things worth keeping. `.dark:root` looks like the obvious fix and is rejected outright —
   *"Class-qualified :root selectors are unsupported on native"* — even though react-native-css's own
   `selectors.ts` still carries a matcher for that spelling, so reading the source rather than running
   it gives the wrong answer. And native now follows the **system** appearance: an in-app toggle is
   `Appearance.setColorScheme("dark")`, not a class on a wrapper.

   `scripts/tokens-dark.test.mjs` holds both halves — every token carries a dark value, and the
   stylesheet defines no classes — asserted against the compiler's output rather than our own, so an
   RC that changes which spelling it honours fails here instead of on someone's phone. Negative-tested
   by restoring the old `.dark` block: both assertions fire.

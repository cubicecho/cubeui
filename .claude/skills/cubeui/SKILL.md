---
name: cubeui
description: Router to the cubeui component skill, whose text lives in skill/. Read before building a page shell, a page title block, a card, a dialog, a two-pane screen, a section heading, a form, an icon-only button, or a destructive action — on the web or in React Native.
---

# cubeui

**The skill is [skill/SKILL.md](../../../skill/SKILL.md). Read that, and the
topic files its choosing table routes to.** This file is a pointer, so that the text a consumer
copies and the text an agent reads in this repo are the same files rather than two copies that
drift.

- [skill/SKILL.md](../../../skill/SKILL.md) — which platform half you are in,
  and which component owns which shape
- [skill/setup.md](../../../skill/setup.md) — the first install in a DOM app: the Vite alias, the
  stylesheet, Biome
- [skill/common-mistakes.md](../../../skill/common-mistakes.md) — what goes wrong installing and
  using cubeui, mostly without an error
- [skill/migrating.md](../../../skill/migrating.md) — upgrading an app from the web-only cubeui
- [skill/vocabulary.md](../../../skill/vocabulary.md) — the slot vocabulary: what a `…Slot` prop
  takes and the words every component shares. Read it before writing a slot prop
- [skill/native/](../../../skill/native/index.md) — the same choosing table for an Expo app, then
  setup, the root layer, what differs across the halves, and touch targets
- [skill/install-paths.md](../../../skill/install-paths.md) and
  [skill/install-paths-ui.md](../../../skill/install-paths-ui.md) — where every item lands and
  what to import from it, generated from the registry: the shells, forms, helpers and sets, then
  the primitives and controls
- [skill/layout/](../../../skill/layout/index.md) — the shells, one file per group: pages,
  page headers, centered pages, splits, sidebar, app bar, cards, facts, dialogs, lists, list
  rows and the filter bar, trees and tables
- [skill/forms/](../../../skill/forms/index.md) — `FormField`, `useAppForm` and the
  bound fields, and the native form
- [skill/controls/](../../../skill/controls/index.md) — the controls, one file per group:
  icons, buttons, copy and download buttons, menus, combobox, dates, code and Markdown, inputs,
  names and values, badges, display, progress, theme

Working *on* this registry rather than with it? [AGENTS.md](../../../AGENTS.md) is the one that
governs that, and [docs/component-conventions.md](../../../docs/component-conventions.md) holds
the authoring rules.

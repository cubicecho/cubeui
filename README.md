<!-- AI agents: read llms.txt and skill/SKILL.md for the full, registry-matched usage. -->

# cubeui

A shadcn component registry for the cubicecho projects. Its purpose is **code reduction and
reuse**: shapes that every app was re-deriving live here once, as components installed through the
shadcn CLI. Examples are a card with a title and a footer of buttons, a dialog whose body scrolls
under a header that does not, and a page with pinned chrome.

It serves **React Native and the DOM from one set of sources.** Most items are written once in
React Native and compiled to plain DOM components by this repo's own compiler, `rn2web`, so the web
half has no react-native-web in it. A smaller tier is web-only and hand-written. The same tokens
feed both.

Components are copied into your tree and rewritten against your own path aliases. There is no
runtime dependency on this package, and the shells take every part, the body included, as a named
prop rather than as children. The forms assume [TanStack Form](https://tanstack.com/form).

## Install

Point `@cubeui` at the half that matches the platform, once per project:

```jsonc
// components.json. A DOM app:
"registries": { "@cubeui": "https://cubicecho.github.io/cubeui/r/{name}.json" }
// An Expo app:
"registries": { "@cubeui": "https://cubicecho.github.io/cubeui/r/native/{name}.json" }
```

An Expo app also needs
[two fixes to react-native-css](https://github.com/cubicecho/cubeui/blob/main/skill/native/setup.md)
before its first install.

## Quick start

In a Vite + React + Tailwind v4 app with a `components.json` (`npx shadcn@latest init`) and the `@/`
alias in both `vite.config.ts` and the **root** `tsconfig.json`, where the CLI reads it
([why](https://github.com/cubicecho/cubeui/blob/main/skill/setup.md#on-vite-put-paths-in-the-root-tsconfigjson)):

```bash
npx shadcn@latest add @cubeui/tokens @cubeui/card-layout @cubeui/button
```

```css
/* src/index.css */
@import "tailwindcss";
@import "../cubeui-tokens.css";
/* your own :root / .dark overrides after this */
```

```tsx
// src/App.tsx
import { useState } from "react";
import { CardLayout } from "@/components/card-layout";
import { Button } from "@/components/ui/button";

export default function App() {
  const [count, setCount] = useState(0);
  return (
    <CardLayout
      title="Visits"
      description="Counted in this tab only."
      contentSlot={<p>{count} so far</p>}
      footerActionsSlot={
        <Button content="Add one" variant="info" onClick={() => setCount(count + 1)} />
      }
    />
  );
}
```

Without the `@import`, a compiled component lays out in the wrong direction and nothing reports an
error.

## The agent skill

How to use these components, written for an agent, is the Markdown in
[`skill/`](https://github.com/cubicecho/cubeui/tree/main/skill): `SKILL.md`, which routes,
and one file per concept or component group, which it routes to. They are plain files and not a
registry item, so nothing installs them for you. Download the directory and put it wherever your
agent reads skills, or hand it the `llms.txt` below. Keep it whole, because the files link each
other by relative path, and fetch it again when the registry changes. No file is over 25 KB, so a
skills server can hand each one over whole.

## Documentation

- [Every item, with the platforms it is on](https://cubicecho.github.io/cubeui/), and
  [the Storybook](https://cubicecho.github.io/cubeui/storybook/).
- For agents: [llms.txt](https://cubicecho.github.io/cubeui/llms.txt), the index of
  [the skill](https://github.com/cubicecho/cubeui/blob/main/skill/SKILL.md).
- Using it:
  [setup in a DOM app](https://github.com/cubicecho/cubeui/blob/main/skill/setup.md),
  [setup in an Expo app](https://github.com/cubicecho/cubeui/blob/main/skill/native/setup.md),
  [common mistakes](https://github.com/cubicecho/cubeui/blob/main/skill/common-mistakes.md).
- Upgrading:
  [from the web-only cubeui](https://github.com/cubicecho/cubeui/blob/main/skill/migrating.md),
  [the layouts migration](https://github.com/cubicecho/cubeui/blob/main/docs/migrations/2026-11-layouts.md).
- Why it is this way:
  [how a component is formed](https://github.com/cubicecho/cubeui/blob/main/docs/component-conventions.md),
  [how cubeui is built](https://github.com/cubicecho/cubeui/blob/main/docs/architecture.md),
  [how it got here](https://github.com/cubicecho/cubeui/blob/main/docs/history.md).
- Changing it: [AGENTS.md](https://github.com/cubicecho/cubeui/blob/main/AGENTS.md), for anyone,
  human or agent.

## License

[MIT](https://github.com/cubicecho/cubeui/blob/main/LICENSE)

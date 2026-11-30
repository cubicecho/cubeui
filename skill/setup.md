# Setup in a DOM app

What a web app needs before and after its first install: the registry line, the Vite path alias, the stylesheet import, and the one Biome rule to turn off.

Part of the cubeui skill. Read [SKILL.md](SKILL.md) first for which half you are in. An Expo app's
setup is [native/setup.md](native/setup.md). What goes wrong when a step is missed is in
[common-mistakes.md](common-mistakes.md).

**Contents:** [Install](#install) · [On Vite, put `paths` in the root `tsconfig.json`](#on-vite-put-paths-in-the-root-tsconfigjson) · [In a Biome project](#in-a-biome-project)

## Install

The app has Tailwind v4 and a `components.json` (`npx shadcn@latest init` writes one). Add the
registry to it:

```jsonc
// components.json
"registries": { "@cubeui": "https://cubicecho.github.io/cubeui/r/{name}.json" }
```

```bash
npx shadcn@latest add @cubeui/tokens @cubeui/card-layout @cubeui/button
```

Import the stylesheet once, after Tailwind and before the app's own palette, so an override of
yours wins. The path is relative to the CSS file; `cubeui-tokens.css` lands next to
`components.json`, and imports `cubeui-reset.css` and `tw-animate-css` itself:

```css
/* src/index.css */
@import "tailwindcss";
@import "../cubeui-tokens.css";
/* your own :root / .dark overrides after this */
```

Then compose:

```tsx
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

The files are copied into the app and their imports rewritten to its aliases. Nothing from cubeui
is a runtime dependency, and there are no versions: the published registry is the newest one. A
file that lands on one of the app's own (`components/ui/button.tsx`, `lib/utils.ts`) is asked about
first, unless the CLI runs with `--overwrite`.

## On Vite, put `paths` in the root `tsconfig.json`

A Vite app's root `tsconfig.json` is a list of `references`, and its compiler options are in
`tsconfig.app.json`. The shadcn CLI reads the alias from the root file only, so `paths` goes in
both:

```jsonc
// tsconfig.json
{
  "files": [],
  "references": [{ "path": "./tsconfig.app.json" }, { "path": "./tsconfig.node.json" }],
  "compilerOptions": { "paths": { "@/*": ["./src/*"] } }
}
```

The bundler needs the alias as well:

```ts
// vite.config.ts
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": new URL("./src", import.meta.url).pathname } },
});
```

## In a Biome project

What the registry ships passes Biome's recommended preset with no errors once one rule is off for the
ui folder. `a11y/useSemanticElements` asks for `<input type="checkbox">` or `<fieldset>` where a
compiled primitive writes `role="radio"` or `role="group"`, which is all its React Native source
could say. Use the folder the app's `ui` alias points at:

```jsonc
// biome.json
"overrides": [
  {
    "includes": ["src/components/ui/**"],
    "linter": { "rules": { "a11y": { "useSemanticElements": "off" } } }
  }
]
```

- **The shells need no override.** They install beside the ui folder and carry their own
  `biome-ignore` where they write a `role` on purpose. Turning the rule off for the whole project
  makes each of those an unused suppression.
- **Some warnings remain**, so `--error-on-warnings` fails: `!important` in `cubeui-tokens.css`,
  and suppressions of stricter rules the app may not run (`style/noMagicNumbers` and others).
- **Use Biome 2.5 or later.** An older one also reports `role="status"` in `load-state`,
  `combobox` and `filter-bar`, which carry no ignore because 2.5 does not report them. Where the upgrade has to
  wait, widen `includes` to `src/components/**`; the shells' ignores then show as unused, as
  warnings.
- **Leave the formatter off for these files, or let it reformat them once.** They are written with
  double quotes at 100 columns. Their lint also passes the stricter cubicecho rules (block
  statements, no magic numbers, no non-null assertion, `x === false` over `!x`).
- **A primitive installed from ui.shadcn.com brings its own findings.** Turn the linter off for
  that file rather than editing it: the next `shadcn add` overwrites the edit.

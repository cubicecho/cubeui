# cubeui on React Native: Setup

What an Expo app adds before its first install: two fixes to react-native-css, with the versions pinned.

Part of the cubeui skill. Read [SKILL.md](../SKILL.md) first, and [index.md](index.md) for the native choosing table.

## Before the first install: two react-native-css fixes

An Expo app installing from `r/native` needs both, or the screen looks wrong on device and right on
the web:

```jsonc
// package.json
"scripts": { "postinstall": "patch-package" },
"dependencies": { "nativewind": "5.0.0-rc.0", "react-native-css": "3.1.0-rc.0" },
"devDependencies": { "patch-package": "^8.0.1" },
"overrides": { "react-native-css": { "lightningcss": "1.30.1" } }
```

and cubeui's `patches/react-native-css+3.1.0-rc.0.patch` in the app's `patches/`.

- **Without the pin** the Android bundle does not build: *"failed to deserialize; expected an
  object-like struct named Specifier"*.
- **Without the patch** every opacity class (`text-foreground/60`, `border-foreground/50`,
  `bg-negative/10`) resolves to no colour on device, which React Native draws as black. Black icons,
  black input borders and missing tints are this, not a wrong class.

A `postinstall` and a `patches/` file both change an Expo runtime fingerprint, so adding them means
one new native build.

- **A Dockerfile that installs with `npm ci --omit=dev`** has no `patch-package`, so the
  `postinstall` fails. Add `--ignore-scripts` to that install. The patch is needed only where the
  native bundle is built.
- **An existing lockfile can keep its newer lightningcss.** If `npm ls lightningcss` shows it
  `invalid` after you add the override, delete the `lightningcss*` entries from
  `package-lock.json` and run `npm install` again.
- **A root `"overrides": { "lightningcss": "1.30.1" }` works too.** It pins Tailwind's copy as
  well, and Tailwind builds with 1.30.1.
- **Pin `nativewind` and `react-native-css` exactly, by hand.** The install asks npm for
  exactly these versions, but npm saves them with a caret. A caret takes `nativewind` rc.1, which
  needs `react-native-css` rc.1, and the patch is written for rc.0. The lockfile holds rc.0 until
  something resolves again without it.

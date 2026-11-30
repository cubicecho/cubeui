# Common mistakes

The mistakes agents make installing and using cubeui, most of which raise no error: what each one looks like, and the fix.

Part of the cubeui skill. Read [SKILL.md](SKILL.md) first. The full setup is
[setup.md](setup.md) for a DOM app and [native/setup.md](native/setup.md) for an Expo app.

**Contents:** [No stylesheet import](#no-stylesheet-import) · [On Vite, `paths` only in `tsconfig.app.json`](#on-vite-paths-only-in-tsconfigappjson) · [The wrong half](#the-wrong-half) · [`@cubeui/form` for the set of form fields](#cubeuiform-for-the-set-of-form-fields) · [Children on a shell or a `Button`](#children-on-a-shell-or-a-button) · [Words in a slot](#words-in-a-slot) · [`onPress` in a DOM app](#onpress-in-a-dom-app) · [An Expo app without the `colorMix` patch](#an-expo-app-without-the-colormix-patch) · [An Expo app on a newer lightningcss](#an-expo-app-on-a-newer-lightningcss) · [`postinstall` under `npm ci --omit=dev`](#postinstall-under-npm-ci---omitdev)

## No stylesheet import

Every compiled web component lays out as stacked blocks, and nothing errors. `shadcn add` puts
`cubeui-tokens.css` and `cubeui-reset.css` in the project, but the app has to load them:

```css
@import "tailwindcss";
@import "../cubeui-tokens.css";
```

## On Vite, `paths` only in `tsconfig.app.json`

`shadcn add` writes a literal `@/` directory at the project root and reports success. The first
symptom comes later: `Cannot find module '@/components/ui/card'`. Delete that directory, put
`paths` in the root `tsconfig.json` too, and add the items again.

```jsonc
// tsconfig.json
"compilerOptions": { "paths": { "@/*": ["./src/*"] } }
```

## The wrong half

`@cubeui` points at one URL: `r/{name}.json` in a DOM app, `r/native/{name}.json` in an Expo app.
Most items exist at both under the same name, so an Expo app pointed at `r/` installs DOM
components without complaint. An item that is web-only (`app-form`, `table`) and the sets
(`layout`, `form-set`, `control`, `primitive`) are a 404 in `r/native/`: choose from
[native/index.md](native/index.md) instead.

```jsonc
// components.json, an Expo app
"registries": { "@cubeui": "https://cubicecho.github.io/cubeui/r/native/{name}.json" }
```

## `@cubeui/form` for the set of form fields

`@cubeui/form` is one `Form` component with its bound fields, at `components/ui/form.tsx`, where
shadcn's own form goes. The web set (`app-form`, `form-field` and the fields that install on
their own) is `form-set`:

```bash
npx shadcn@latest add @cubeui/form-set
```

## Children on a shell or a `Button`

The types refuse both. A shell's body is `contentSlot`, and a `Button`'s label is `content`:

```tsx
<CardLayout title="Rows" contentSlot={rows} />
<Button content="Save" iconSlot={<Check />} />
```

## Words in a slot

A prop ending in `Slot` is typed `SlotNode`: elements, never a string or a number, because a bare
string in a `View` crashes on a device. Wrap words in an element; a prop that takes words
(`title`, `description`, `label`) has no `Slot` in its name.

```tsx
<CardLayout title="Workspaces" contentSlot={<p>No workspaces yet.</p>} />
```

## `onPress` in a DOM app

A compiled component takes DOM names: `onClick`, not `onPress`, and the rest of the `<button>`
props. `onPress` is the native half's. The four conversions are in
[native/across-the-halves.md](native/across-the-halves.md#across-the-halves).

```tsx
<Button content="Save" onClick={save} />
```

## An Expo app without the `colorMix` patch

Every opacity class (`border-foreground/50`, `text-foreground/60`) resolves to no colour on device,
which React Native draws as black. Nothing errors, and the web looks right. Copy
[react-native-css+3.1.0-rc.0.patch](https://github.com/cubicecho/cubeui/blob/main/patches/react-native-css%2B3.1.0-rc.0.patch)
into the app's `patches/` and run `patch-package` from `postinstall`:
[native/setup.md](native/setup.md#before-the-first-install-two-react-native-css-fixes).

## An Expo app on a newer lightningcss

From lightningcss 1.30.2 the Android bundle does not build: *"failed to deserialize; expected an
object-like struct named Specifier"*. Pin it, and if `npm ls lightningcss` still shows a newer copy
as `invalid`, delete the `lightningcss*` entries from `package-lock.json` and install again.

```jsonc
// package.json
"overrides": { "react-native-css": { "lightningcss": "1.30.1" } }
```

## `postinstall` under `npm ci --omit=dev`

`patch-package` is a dev dependency, so the `postinstall` fails in an install that leaves those
out, usually a Dockerfile's. The patch matters only where the native bundle is built:

```bash
npm ci --omit=dev --ignore-scripts
```

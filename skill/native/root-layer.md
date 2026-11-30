# cubeui on React Native: A layer at the root

The layer at an Expo app's root that tooltips and toasts are drawn in.

Part of the cubeui skill. Read [SKILL.md](../SKILL.md) first, and [index.md](index.md) for the native choosing table.

## A layer at the root

A tooltip and a toast are drawn in a layer over the screen, not where they were opened, so a
`ScrollView` does not clip a tooltip and an open dialog does not hide a toast. The layer goes at
the root, inside the palette's provider, which what is drawn in it reads:

```tsx
// app/_layout.tsx
<PaletteProvider>
  <ToastProvider>{/* draws the layer itself */}
    <Stack />
  </ToastProvider>
</PaletteProvider>
```

- **An app with no `ToastProvider`** puts `<OverlayHost>` from `@cubeui/overlay` there instead.
  Without either, a tooltip is drawn beside its trigger, where a `ScrollView` clips it.
- **A dialog, a popover, a menu and a select draw their own layer**, so what is raised while one is
  open is drawn over it. Nothing to add.
- **A router's own modal screen is not one of them.** On iOS an expo-router screen with
  `presentation: "modal"` is over the root's layer, so a toast raised on it is not seen until it
  closes. Say a failure there on the screen itself.

# cubeui on React Native: Touch targets

How cubeui's controls reach 44pt on a device, and how to give a pressable of your own the same.

Part of the cubeui skill. Read [SKILL.md](../SKILL.md) first, and [index.md](index.md) for the native choosing table.

## Touch targets

On a device everything a finger presses is 44pt or more each way, and cubeui's controls already
are: do not add a `hitSlop` to one. The web keeps the drawn sizes, which are 24px or more (WCAG
2.5.8). How each gets there on device:

- **A row pressed as a whole is 44pt tall**: `ListItem`'s middle, `CollapsibleRow`, `Collapsible`'s
  header, `FileTree` rows, `SidebarItem`, menu rows, a select's options and a `RadioGroup` row. The
  press covers the whole lit row, its padding included, on both halves.
- **A small control keeps its look and takes a `hitSlop` to 44pt**: `Checkbox`, `Switch`, the bare
  radio circle, a toast's ✕ and a badge's ✕.
- **A control with words in it is 44pt tall and as wide as its label**: `Button`, `ToggleChip` and
  a plain `SegmentedButton`. They sit side by side, so only the height grows.
  `icon`, `icon-sm` and `icon-lg` are 44pt square. `icon-xs` is 36 by 44: it sits 4px from the next
  button, and where two targets overlap the later one takes the press. On a phone, use `icon-sm`
  for an icon button that stands alone.
- **`AppBarItem` is a 44pt box with its 36pt look inside**, an `icon-sm` action's square. The top
  bar sets no gap between the boxes on device, so the looks sit 8pt apart as on the web; along the
  bottom bar each place takes its whole share of the bar.
- **A bound `CheckboxField` or `SwitchField`'s caption presses its control** on device too, as a
  `<label>` does on the web.
- **A tab is 44pt tall itself**, and its list grows to hold it. The list scrolls, and a scroller
  clips a touch at its edge, so a `hitSlop` there would reach nothing. On the web a tab is 30px, so
  the list is 40px, a field's height. A framed `SegmentedButton` and a radio segment are the same:
  44pt themselves on device, in a frame that grows round them, so they are one height with a tab
  list.

A pressable of your own takes the same two helpers, from `@/lib/utils`:

```tsx
// A small control with room around it: a `hitSlop` on device, nothing on the web.
const DRAWN = { width: 20, height: 20 } as const;
<Pressable {...touchTarget(DRAWN)} onPress={toggle} className="size-5" />

// A row, or anything stacked against the next one: `min-h-11` on device.
<Pressable onPress={open} className={cn("flex-row items-center px-3 py-2", touchRowClass())} />
```

Give `touchTarget` only the sides you know: `{ height: 28 }` grows a text control's height and
leaves its width alone. A `hitSlop` does not reach past a `ScrollView` or an `overflow-hidden` box,
nor, on Android, past its parent's edge, and of two overlapping targets the later sibling takes
the touch. So a row takes `touchRowClass()`, which is real height, and a `hitSlop` is for a control
with room around it.

/**
 * A key cap, for a shortcut written beside the action it starts: in a tooltip, a menu row or a
 * shortcuts dialog. `kbd.web.tsx` is the web counterpart, shadcn's `<kbd>`, and `kbd-base.ts` holds
 * the look they share.
 *
 * Three apps drew this by hand, each with its own border, padding and type size. `KbdGroup` sets
 * the caps of one chord side by side; `chordKeys` (`@cubeui/hotkey`) is what goes on them, ⌘ on a
 * Mac and Ctrl elsewhere:
 *
 * ```tsx
 * <KbdGroup>{chordKeys("mod+k").map((key) => <Kbd key={key}>{key}</Kbd>)}</KbdGroup>
 * ```
 *
 * On a device it draws the same cap, for a shortcuts list on a tablet with a keyboard; React
 * Native has no app-wide key events, so `useHotkey` does not fire there.
 */
import type * as React from "react";
import { Text, View } from "react-native";
import { KBD_CLASS, KBD_GROUP_CLASS, KBD_TEXT_CLASS } from "@/components/ui/kbd-base";
import { cn } from "@/lib/utils";

type KbdProps = Omit<React.ComponentProps<typeof View>, "className" | "children"> & {
  /** What is on the key: `⌘`, `K`, `Esc`. Words are drawn in the cap's own type. */
  children?: React.ReactNode;
  /** Classes for the cap. */
  className?: string | undefined;
};

/** One key, as its cap is labelled. */
function Kbd({ className, children, ...props }: KbdProps) {
  const isWords = typeof children === "string" || typeof children === "number";
  return (
    <View {...props} className={cn(KBD_CLASS, className)}>
      {isWords ? <Text className={KBD_TEXT_CLASS}>{children}</Text> : children}
    </View>
  );
}

type KbdGroupProps = Omit<React.ComponentProps<typeof View>, "className"> & {
  /** Classes for the row of caps. */
  className?: string | undefined;
};

/** The caps of one chord, side by side: `<Kbd>⌘</Kbd><Kbd>K</Kbd>`. */
function KbdGroup({ className, ...props }: KbdGroupProps) {
  return <View {...props} className={cn(KBD_GROUP_CLASS, className)} />;
}

export type { KbdGroupProps, KbdProps };
export { Kbd, KbdGroup };

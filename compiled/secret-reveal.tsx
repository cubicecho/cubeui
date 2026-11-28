/**
 * Compiled from `registry/ui/secret-reveal.tsx` by `scripts/rn2web`.
 * Do not edit — edit the source and re-run `npm run compile`.
 *
 * The prose below is the source's own, carried across untouched, which is the property that makes
 * a compiled registry worth having: this is the same component, not a second one to keep in step
 * by hand. Where a comment names a React Native component it is describing the source; the
 * element map in `scripts/rn2web/tables.mjs` says what that became here.
 */

/**
 * A key or a secret shown the one time it can be: the warning that it will not be shown again,
 * the value in a code block, and the button that copies it.
 *
 * Seven screens in six apps drew this by hand when an API key or a pairing secret was made: an
 * `Alert`, a `CodeBlock` with `wrap`, and a `CopyButton` named for the key. One drew the key as a
 * selectable `<Text>` with no copy button at all, which on a phone meant a long-press, a drag
 * across forty characters and a hope. The words stay the app's — what the key reaches and why it
 * cannot be shown again differ per app — and the arrangement is here.
 *
 * It is a body, not a dialog: it goes in a `DialogLayout`'s or a `CardLayout`'s `contentSlot`,
 * and the Done that closes it stays in that shell's footer.
 */
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Alert } from "./alert";
import { CodeBlock } from "./code";
import { CopyButton } from "./copy-button";

export type SecretRevealProps = {
  /** The secret itself, drawn in full and wrapped at any character, since it has no spaces. */
  value: string;
  /**
   * What it is: "API key", "Pairing secret". The code block's title, and so the copy button's
   * name, "Copy API key". Left out, the block has no header and the button is "Copy".
   */
  label?: string | undefined;
  /**
   * The warning's title, in a few words: "Copy it now". The warning is drawn when this or
   * `description` is given; leave both out when the dialog's own title already says it.
   */
  title?: ReactNode | undefined;
  /**
   * The warning's line: why it will not be shown again, and what to do if it is lost — "Only its
   * hash is kept, so it will not be shown again. A lost key is revoked and replaced."
   */
  description?: ReactNode | undefined;
  /** The copy button's name, when "Copy {label}" is not the right one. */
  copyLabel?: string | undefined;
  /** On the root, the column the warning and the block stand in. */
  className?: string | undefined;
};

/** A secret shown once: a warning that it will not be shown again, and the value with a copy button. */
export function SecretReveal({
  value,
  label,
  title,
  description,
  copyLabel,
  className,
}: SecretRevealProps) {
  const warned = Boolean(title) || Boolean(description);
  return (
    <div data-slot="secret-reveal" className={cn("cube-rn-view", "min-w-0 gap-4", className)}>
      {warned ? <Alert variant="warning" title={title} description={description} /> : null}
      <CodeBlock
        title={label}
        content={value}
        // A key is one long word: wrapped, all of it is on screen to check against what was pasted.
        wrap
        actionSlot={<CopyButton value={value} label={copyLabel} />}
      />
    </div>
  );
}

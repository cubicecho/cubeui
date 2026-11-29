/**
 * Copied from `registry/ui/copy-button.web.tsx` by `scripts/rn2web`.
 * Do not edit — edit the source and re-run `npm run compile`.
 *
 * This is level 4 of the plan: the item has a hand-written web half, so nothing was generated. The
 * same passes still ran over it, and for a file already written against the DOM they find nothing
 * to do beyond pointing its sibling imports at the web tree. That is deliberate — running one
 * pipeline over the whole output tree is what guarantees a hand-written half and a compiled one
 * speak the same prop vocabulary, instead of the two drifting where nobody is looking.
 */

/**
 * The web copy button: the browser's clipboard as the writer, handed to the same
 * `copy-button-view.tsx` the native half uses. `copy-button.tsx` is that
 * counterpart and `copy-button-base.ts` holds the timing.
 *
 * Hand-written rather than compiled because the native half's clipboard is
 * `expo-clipboard`, which the compiler has no DOM translation for — and a DOM app
 * should not install an Expo module to reach `navigator.clipboard`.
 *
 * `navigator.clipboard` exists only in a secure context, so on a LAN address over
 * plain http it is `undefined` rather than a function that fails. The fallback is
 * the old hidden-textarea `execCommand("copy")`, which still works there and is
 * what kanban_server's settings page carried for exactly that case.
 *
 * A fetched `value` arrives here as a promise, still inside the press. Browsers
 * allow a clipboard write only while the press's user activation lasts, and Safari
 * ends it at the first `await`: `writeText(await fetchSpec())` is refused there
 * with `NotAllowedError`. So the write starts at once, as a `ClipboardItem` whose
 * `text/plain` is the promise — the form Safari documents for exactly this, and
 * which Chrome and Firefox take too. Where `ClipboardItem` is missing or refuses a
 * promise, the text is awaited and written the plain way, which Chrome and Firefox
 * allow for the few seconds their activation lasts.
 */
import type { CopyButtonProps } from "@/components/ui/copy-button-base";
import { CopyButtonView } from "./copy-button-view";

export type { CopyButtonProps };

async function writeText(text: string) {
  if (navigator.clipboard) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.append(area);
  area.select();
  const ok = document.execCommand("copy");
  area.remove();
  if (ok === false) {
    throw new Error("The clipboard refused the text");
  }
}

async function write(text: string | Promise<string>) {
  if (typeof text === "string") {
    await writeText(text);
    return;
  }
  if (typeof navigator.clipboard?.write === "function" && typeof ClipboardItem === "function") {
    const blob = text.then((resolved) => new Blob([resolved], { type: "text/plain" }));
    // The item may never read it (a constructor that throws), and a rejection nobody reads is
    // reported as unhandled; the fetch's own error is rethrown below.
    blob.catch(() => undefined);
    try {
      await navigator.clipboard.write([new ClipboardItem({ "text/plain": blob })]);
      return;
    } catch {
      // A fetch that failed is the error to report, not the clipboard's word for it: awaiting
      // `text` rethrows it. One that succeeded means the browser refused the item itself — an
      // older one that takes no promise — so the text is written the plain way.
      await text;
    }
  }
  await writeText(await text);
}

/**
 * An icon button that copies `value` — or what a function `value` fetches on the press — to the
 * clipboard and shows a tick for a moment.
 */
export function CopyButton(props: CopyButtonProps) {
  return <CopyButtonView write={write} {...props} />;
}

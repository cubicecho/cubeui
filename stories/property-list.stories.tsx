import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ComponentType, ReactElement, ReactNode } from "react";
import { expect, fn, spyOn, userEvent, waitFor, within } from "storybook/test";
import { Button as CompiledButton } from "../compiled/button";
import {
  DescriptionList as CompiledOld,
  PropertyRow as CompiledOldRow,
} from "../compiled/description-list";
import { PropertyList as Compiled, PropertyRow as CompiledRow } from "../compiled/property-list";
import {
  DescriptionList as NativeOld,
  PropertyRow as NativeOldRow,
} from "../registry/layout/description-list";
import { PropertyList as Native, PropertyRow as NativeRow } from "../registry/layout/property-list";
import { Button as NativeButton } from "../registry/ui/button";
import { SideBySide } from "./side-by-side";

/**
 * One source, two sets of semantics. The native half is a list of list items, which is what
 * VoiceOver and TalkBack count; the compiled half is a `<dl>` of `<div>`-grouped `<dt>`/`<dd>`
 * pairs with neither list role left on it — the compiler drops them, because a role on a `<dl>`
 * or one of its groups is what axe's `definition-list` rule fails. The a11y addon runs as an error
 * on every story here, so each one is also that audit.
 */
const meta = {
  title: "RN Parity/PropertyList",
  component: Native,
} satisfies Meta<typeof Native>;

export default meta;
type Story = StoryObj<typeof meta>;

type Row = ComponentType<{
  label: ReactNode;
  value: ReactNode;
  hint?: ReactNode;
  actionSlot?: ReactElement;
  valueClassName?: string;
}>;

const nativeCopy = <NativeButton size="sm" variant="outline" content="Copy path" />;
const compiledCopy = <CompiledButton size="sm" variant="outline" content="Copy path" />;

/** The ragdown settings page the issue was filed from, drawn with either half's parts. */
function rows(PropertyRow: Row, copy: ReactElement) {
  return [
    <PropertyRow
      key="embedder"
      label="Embedder"
      value="bge-small"
      hint="Set with RAGDOWN_EMBEDDER"
    />,
    <PropertyRow key="docs" label="Docs folder" value="/data/notes" actionSlot={copy} />,
    <PropertyRow key="index" label="Index" value="1,204 chunks" hint="Synced 2 minutes ago" />,
  ];
}

export const Inline: Story = {
  render: () => (
    <SideBySide
      native={<Native className="native-root" contentSlot={rows(NativeRow, nativeCopy)} />}
      compiled={
        <Compiled className="compiled-root" contentSlot={rows(CompiledRow, compiledCopy)} />
      }
    />
  ),
  play: async ({ canvasElement }) => {
    const native = canvasElement.querySelector<HTMLElement>(".native-root");
    const compiled = canvasElement.querySelector<HTMLElement>(".compiled-root");
    if (!native || !compiled) {
      throw new Error("both halves should render");
    }

    // Device: a list of three items. (react-native-web draws `role="list"` as a `<ul>`.)
    await expect(native.getAttribute("role") ?? native.tagName).toMatch(/^(list|UL)$/);
    await expect(within(native).getAllByRole("listitem")).toHaveLength(3);

    // Web: a `<dl>`, each row a role-less `<div>` of one `<dt>` and one `<dd>`.
    await expect(compiled.tagName).toBe("DL");
    await expect(compiled.hasAttribute("role")).toBe(false);
    const groups = Array.from(compiled.children);
    await expect(groups).toHaveLength(3);
    for (const group of groups) {
      await expect(group.tagName).toBe("DIV");
      await expect(group.hasAttribute("role")).toBe(false);
      await expect(Array.from(group.children).map((c) => c.tagName)).toEqual(["DT", "DD"]);
    }
    const web = within(compiled);
    await expect(web.getAllByRole("term").map((t) => t.textContent)).toEqual([
      "Embedder",
      "Docs folder",
      "Index",
    ]);

    // The hint and the action belong to the value: both are inside its `<dd>`.
    const [embedder, docs] = web.getAllByRole("definition");
    if (!embedder || !docs) {
      throw new Error("the rows should have values");
    }
    await expect(embedder.textContent).toBe("bge-smallSet with RAGDOWN_EMBEDDER");
    await expect(within(docs).getByRole("button", { name: "Copy path" })).toBeTruthy();

    // Inline and wide enough: the label sits beside the value, on the same line.
    const term = web.getByText("Embedder");
    const value = web.getByText("bge-small");
    const termBox = term.getBoundingClientRect();
    const valueBox = value.getBoundingClientRect();
    await expect(valueBox.left).toBeGreaterThan(termBox.right);
    await expect(Math.abs(valueBox.top - termBox.top)).toBeLessThan(4);

    // And the two halves draw it alike.
    const nativeTerm = within(native).getByText("Embedder");
    await expect(getComputedStyle(term).color).toBe(getComputedStyle(nativeTerm).color);
    await expect(getComputedStyle(term).fontSize).toBe(getComputedStyle(nativeTerm).fontSize);
    await expect(nativeTerm.getBoundingClientRect().width).toBe(termBox.width);
  },
};

/** `inline` in a column too narrow for a label beside its value reads as `stacked`, with no prop. */
export const InlineWhenNarrow: Story = {
  render: () => (
    <SideBySide
      native={
        <div style={{ width: 240 }}>
          <Native className="native-root" contentSlot={rows(NativeRow, nativeCopy)} />
        </div>
      }
      compiled={
        <div style={{ width: 240 }}>
          <Compiled className="compiled-root" contentSlot={rows(CompiledRow, compiledCopy)} />
        </div>
      }
    />
  ),
  play: async ({ canvasElement }) => {
    for (const root of [".native-root", ".compiled-root"]) {
      const list = canvasElement.querySelector<HTMLElement>(root);
      if (!list) {
        throw new Error(`${root} should render`);
      }
      const term = within(list).getByText("Embedder").getBoundingClientRect();
      const value = within(list).getByText("bge-small").getBoundingClientRect();
      await expect(value.top).toBeGreaterThanOrEqual(term.bottom);
      await expect(Math.abs(value.left - term.left)).toBeLessThan(1);
    }
  },
};

export const Stacked: Story = {
  render: () => (
    <SideBySide
      native={
        <Native
          layout="stacked"
          className="native-root"
          contentSlot={rows(NativeRow, nativeCopy)}
        />
      }
      compiled={
        <Compiled
          layout="stacked"
          className="compiled-root"
          contentSlot={rows(CompiledRow, compiledCopy)}
        />
      }
    />
  ),
  play: async ({ canvasElement }) => {
    for (const root of [".native-root", ".compiled-root"]) {
      const list = canvasElement.querySelector<HTMLElement>(root);
      if (!list) {
        throw new Error(`${root} should render`);
      }
      const term = within(list).getByText("Docs folder").getBoundingClientRect();
      const value = within(list).getByText("/data/notes").getBoundingClientRect();
      await expect(value.top).toBeGreaterThanOrEqual(term.bottom);
    }
  },
};

/**
 * A row with a 36px button beside its value keeps the value on its label's line, inline, and
 * right under its label, stacked; the button is level with the value's top, as every action in
 * the heading rhythm is. The value cell centred its contents, so the button pushed the value 8px
 * down (#484).
 */
export const ValueBesideAction: Story = {
  render: () => (
    <SideBySide
      native={
        <div className="flex flex-col gap-6">
          <Native className="native-inline" contentSlot={rows(NativeRow, nativeCopy)} />
          <Native
            layout="stacked"
            className="native-stacked"
            contentSlot={rows(NativeRow, nativeCopy)}
          />
        </div>
      }
      compiled={
        <div className="flex flex-col gap-6">
          <Compiled className="compiled-inline" contentSlot={rows(CompiledRow, compiledCopy)} />
          <Compiled
            layout="stacked"
            className="compiled-stacked"
            contentSlot={rows(CompiledRow, compiledCopy)}
          />
        </div>
      }
    />
  ),
  play: async ({ canvasElement }) => {
    const LABEL_TO_VALUE = 4;
    const boxes = (root: string) => {
      const list = canvasElement.querySelector<HTMLElement>(root);
      if (!list) {
        throw new Error(`${root} should render`);
      }
      const label = within(list).getByText("Docs folder").getBoundingClientRect();
      const value = within(list).getByText("/data/notes").getBoundingClientRect();
      const action = within(list)
        .getByRole("button", { name: "Copy path" })
        .getBoundingClientRect();
      return { label, value, action };
    };
    for (const half of ["native", "compiled"]) {
      const inline = boxes(`.${half}-inline`);
      await expect(Math.abs(inline.value.top - inline.label.top)).toBeLessThan(1);
      await expect(Math.abs(inline.action.top - inline.value.top)).toBeLessThan(1);

      const stacked = boxes(`.${half}-stacked`);
      await expect(stacked.value.top - stacked.label.bottom).toBe(LABEL_TO_VALUE);
      await expect(Math.abs(stacked.action.top - stacked.value.top)).toBeLessThan(1);
    }
  },
};

const LONG_PATH = "/var/lib/ragdown/workspaces/engineering-handbook/documents/2026/onboarding";

/**
 * Machine values: a path, a version, a port. A number is drawn through the same `Text` a string
 * is, so it takes the class too.
 */
function machineRows(PropertyRow: Row, path: string) {
  return [
    <PropertyRow
      key="docs"
      label="Docs folder"
      value={path}
      valueClassName="font-mono"
      hint="Set with RAGDOWN_DOCS_DIR"
    />,
    <PropertyRow key="port" label="Port" value={8787} valueClassName="font-mono" />,
    <PropertyRow key="embedder" label="Embedder" value="bge-small" />,
  ];
}

const isMonospace = (el: Element) => /mono/i.test(getComputedStyle(el).fontFamily);

/**
 * `valueClassName` reaches a string value's own text, so a path is monospace on both halves with
 * no `<code>` at the call site. The native half is the one that matters: a `Text` there inherits
 * nothing, so a class left on the wrapper around it never arrived.
 */
export const MonospaceValue: Story = {
  render: () => (
    <SideBySide
      native={
        <Native className="native-root" contentSlot={machineRows(NativeRow, "/data/notes")} />
      }
      compiled={
        <Compiled className="compiled-root" contentSlot={machineRows(CompiledRow, "/data/notes")} />
      }
    />
  ),
  play: async ({ canvasElement }) => {
    const sizes: string[] = [];
    for (const root of [".native-root", ".compiled-root"]) {
      const list = canvasElement.querySelector<HTMLElement>(root);
      if (!list) {
        throw new Error(`${root} should render`);
      }
      const path = within(list).getByText("/data/notes");
      await expect(isMonospace(path)).toBe(true);
      await expect(isMonospace(within(list).getByText("8787"))).toBe(true);

      // Only the font changed: the size and the colour are still the plain value's.
      const plain = within(list).getByText("bge-small");
      await expect(isMonospace(plain)).toBe(false);
      await expect(getComputedStyle(path).fontSize).toBe(getComputedStyle(plain).fontSize);
      await expect(getComputedStyle(path).color).toBe(getComputedStyle(plain).color);
      await expect(isMonospace(within(list).getByText("Docs folder"))).toBe(false);
      // Nor the hint, on either half: the class is on the text, not on the `<dd>` the hint is in.
      await expect(isMonospace(within(list).getByText("Set with RAGDOWN_DOCS_DIR"))).toBe(false);
      sizes.push(getComputedStyle(path).fontSize);
    }
    await expect(sizes[0]).toBe(sizes[1]);
  },
};

/**
 * A long path with no spaces in a narrow column: it breaks inside the row rather than widening
 * the list, in monospace as it did in the page font.
 */
export const MonospaceValueWhenNarrow: Story = {
  render: () => (
    <SideBySide
      native={
        <div style={{ width: 240 }}>
          <Native className="native-root" contentSlot={machineRows(NativeRow, LONG_PATH)} />
        </div>
      }
      compiled={
        <div style={{ width: 240 }}>
          <Compiled className="compiled-root" contentSlot={machineRows(CompiledRow, LONG_PATH)} />
        </div>
      }
    />
  ),
  play: async ({ canvasElement }) => {
    for (const root of [".native-root", ".compiled-root"]) {
      const list = canvasElement.querySelector<HTMLElement>(root);
      if (!list) {
        throw new Error(`${root} should render`);
      }
      const path = within(list).getByText(LONG_PATH);
      await expect(isMonospace(path)).toBe(true);

      const listBox = list.getBoundingClientRect();
      const pathBox = path.getBoundingClientRect();
      await expect(listBox.width).toBeLessThanOrEqual(240);
      await expect(list.scrollWidth).toBeLessThanOrEqual(list.clientWidth);
      await expect(pathBox.right).toBeLessThanOrEqual(listBox.right + 0.5);
      // More than one line of `text-sm`, so it wrapped rather than being clipped.
      await expect(pathBox.height).toBeGreaterThan(30);
    }
  },
};

/**
 * The old name and its old item, kept for one release: `DescriptionList` and `PropertyRow` from
 * `description-list` draw what `PropertyList` draws, so an app moves its call sites across one at
 * a time.
 */
export const OldName: Story = {
  render: () => (
    <SideBySide
      native={<NativeOld className="native-root" contentSlot={rows(NativeOldRow, nativeCopy)} />}
      compiled={
        <CompiledOld className="compiled-root" contentSlot={rows(CompiledOldRow, compiledCopy)} />
      }
    />
  ),
  play: async ({ canvasElement }) => {
    const native = canvasElement.querySelector<HTMLElement>(".native-root");
    const compiled = canvasElement.querySelector<HTMLElement>(".compiled-root");
    if (!native || !compiled) {
      throw new Error("both halves should render");
    }
    await expect(within(native).getAllByRole("listitem")).toHaveLength(3);
    await expect(compiled.tagName).toBe("DL");
    await expect(within(compiled).getByText("bge-small")).toBeVisible();
  },
};

const CLIENT_ID = "c9f1e2a4-7b3d-4e8f-9a6c-2d5b8e1f4a7c";

/** heautou's client page: an id and a URL as code, each with the copy button its row drew by hand. */
function copyRows(PropertyRow: typeof NativeRow) {
  return [
    <PropertyRow key="id" label="Client ID" value={CLIENT_ID} code copyValue={CLIENT_ID} />,
    <PropertyRow
      key="issuer"
      label="Issuer"
      value="https://id.example.com/realms/engineering"
      code
      copyValue="https://id.example.com/realms/engineering"
      copyLabel="Copy issuer URL"
      hint="For an app that asks for the issuer instead."
    />,
    <PropertyRow key="name" label="Name" value="Grafana" />,
  ];
}

/**
 * `copyValue` puts a `CopyButton` at the row's end, named "Copy {label}" unless `copyLabel` says
 * otherwise, and `code` draws the value in `Code`'s type, breaking inside a word only where the
 * line will not hold it — at a phone's width, a UUID breaks rather than widening the list.
 */
export const CopyableCode: Story = {
  render: () => (
    <SideBySide
      native={
        <div style={{ width: 300 }}>
          <Native className="native-root" contentSlot={copyRows(NativeRow)} />
        </div>
      }
      compiled={
        <div style={{ width: 300 }}>
          <Compiled
            className="compiled-root"
            contentSlot={copyRows(CompiledRow as typeof NativeRow)}
          />
        </div>
      }
    />
  ),
  play: async ({ canvasElement }) => {
    const sizes: string[] = [];
    for (const root of [".native-root", ".compiled-root"]) {
      const list = canvasElement.querySelector<HTMLElement>(root);
      if (!list) {
        throw new Error(`${root} should render`);
      }
      const rows = within(list);
      await expect(rows.getByRole("button", { name: "Copy client ID" })).toBeVisible();
      await expect(rows.getByRole("button", { name: "Copy issuer URL" })).toBeVisible();
      await expect(rows.getAllByRole("button")).toHaveLength(2);

      const id = rows.getByText(CLIENT_ID);
      await expect(isMonospace(id)).toBe(true);
      await expect(isMonospace(rows.getByText("Grafana"))).toBe(false);
      // The hint keeps the page's font: `code` is the value's, not the row's.
      await expect(isMonospace(rows.getByText(/For an app that asks/))).toBe(false);
      await expect(list.scrollWidth).toBeLessThanOrEqual(list.clientWidth);
      await expect(id.getBoundingClientRect().right).toBeLessThanOrEqual(
        list.getBoundingClientRect().right + 0.5,
      );
      sizes.push(getComputedStyle(id).fontSize);
    }
    await expect(sizes[0]).toBe(sizes[1]);
  },
};

/** Labels, and the copy name each gets by default (#571). */
const COPY_NAMES = [
  ["Checksum", "Copy checksum"],
  ["Docs folder", "Copy docs folder"],
  ["Client ID", "Copy client ID"],
  ["URL", "Copy URL"],
  ["SHA-256", "Copy SHA-256"],
  ["API key", "Copy API key"],
  ["iOS build", "Copy iOS build"],
  ["A record", "Copy A record"],
] as const;

function nameRows(PropertyRow: typeof NativeRow) {
  return COPY_NAMES.map(([label]) => (
    <PropertyRow key={label} label={label} value="x" copyValue="x" />
  ));
}

/**
 * The default copy name reads as a sentence: "Copy checksum", not "Copy Checksum". The label's
 * first letter is lowered only when its first word is a plain word in title case — an acronym, a
 * word with a capital inside it or a one-letter word keeps its case, since lowering it would change
 * what it says.
 */
export const CopyNames: Story = {
  render: () => (
    <SideBySide
      native={<Native className="native-root" contentSlot={nameRows(NativeRow)} />}
      compiled={
        <Compiled
          className="compiled-root"
          contentSlot={nameRows(CompiledRow as typeof NativeRow)}
        />
      }
    />
  ),
  play: async ({ canvasElement }) => {
    for (const root of [".native-root", ".compiled-root"]) {
      const list = canvasElement.querySelector<HTMLElement>(root);
      if (!list) {
        throw new Error(`${root} should render`);
      }
      const buttons = within(list).getAllByRole("button");
      await expect(buttons).toHaveLength(COPY_NAMES.length);
      for (const [index, [, name]] of COPY_NAMES.entries()) {
        await expect(buttons[index]).toHaveAccessibleName(name);
      }
    }
  },
};

const SECRET = "sk-live-4f9a2c71e0b8";

/** A promise and the function that settles it, so the play test decides when the fetch lands. */
function deferred<T>() {
  let resolve: (value: T) => void = () => undefined;
  const promise = new Promise<T>((settle) => {
    resolve = settle;
  });
  return { promise, resolve };
}

let nextKey = deferred<string>();
const fetchKey = fn(() => nextKey.promise);

function fetchedRows(PropertyRow: typeof NativeRow) {
  return [
    <PropertyRow key="key" label="API key" value="sk-live-…e0b8" code copyValue={fetchKey} />,
    <PropertyRow key="name" label="Name" value="Grafana" />,
  ];
}

/**
 * A `copyValue` that is a function: the masked key's row fetches the whole key on the press. The
 * row hands the function to its `CopyButton` as it is, so the button is busy while it runs and
 * writes what it returns — and the button is drawn, and named from the label, before it has run.
 */
export const AFetchedCopyValue: Story = {
  render: () => (
    <SideBySide
      native={<Native className="native-root" contentSlot={fetchedRows(NativeRow)} />}
      compiled={
        <Compiled
          className="compiled-root"
          contentSlot={fetchedRows(CompiledRow as typeof NativeRow)}
        />
      }
    />
  ),
  play: async ({ canvasElement }) => {
    fetchKey.mockClear();
    const written: string[] = [];
    const write = spyOn(navigator.clipboard, "write").mockImplementation(async (items) => {
      const blob = await items[0]?.getType("text/plain");
      written.push((await blob?.text()) ?? "");
    });
    const writeText = spyOn(navigator.clipboard, "writeText").mockResolvedValue(undefined);
    try {
      await expect(fetchKey).not.toHaveBeenCalled();
      for (const root of [".native-root", ".compiled-root"]) {
        const list = canvasElement.querySelector<HTMLElement>(root);
        if (!list) {
          throw new Error(`${root} should render`);
        }
        await expect(within(list).getAllByRole("button")).toHaveLength(1);
        const button = within(list).getByRole("button", { name: "Copy API key" });

        nextKey = deferred<string>();
        written.length = 0;
        fetchKey.mockClear();
        await userEvent.click(button);
        await expect(fetchKey).toHaveBeenCalledTimes(1);
        await waitFor(() => expect(button).toHaveAttribute("aria-busy", "true"));

        nextKey.resolve(SECRET);
        await waitFor(() => expect(button).toHaveAccessibleName("Copied"));
        await expect(written).toEqual([SECRET]);
      }
      await expect(writeText).not.toHaveBeenCalled();
    } finally {
      write.mockRestore();
      writeText.mockRestore();
    }
  },
};

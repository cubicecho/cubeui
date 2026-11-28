import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ComponentType, useState } from "react";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import { Combobox, type ComboboxSingleProps, type SelectEntry } from "../compiled/combobox";
import { Combobox as Native, type SelectOption } from "../registry/ui/combobox";
import { SELECT_SEPARATOR_CLASS } from "../registry/ui/select-base";
import { SideBySide } from "./side-by-side";

/**
 * Mostly the compiled half, because the file in `compiled/` is the one a DOM consumer installs and
 * its radix listbox is where the wiring can go wrong. `BothHalves` stands the React Native source
 * beside it.
 *
 * `FormField` is written out by hand below rather than imported. `stories/` belongs to the native
 * tsconfig project, and `compiled/form-field` reaches for `@/components/ui/skeleton`, which is a
 * web-only vendored primitive that project cannot resolve. What is being asserted is where the
 * wiring lands, not which component handed it over, so the label, the description and the error
 * are spelled out here and passed the same way `FormField`'s function form passes them.
 */

/**
 * kanban-server's "On success" picker, unbound: where a card goes when it passes. Three kinds of
 * answer — stay where it is, one of the other lanes, or archive it, which is not a lane at all.
 */
const DESTINATIONS: readonly SelectEntry[] = [
  { value: "stay", label: "Stay here" },
  { value: "review", label: "Review", group: "Lanes" },
  { value: "qa", label: "QA", group: "Lanes" },
  { value: "done", label: "Done", group: "Lanes" },
  { separator: true },
  { value: "archive", label: "Archive it" },
];

const LISTS: readonly SelectEntry[] = [
  { value: "inbox", label: "Inbox" },
  { value: "work", label: "Work" },
];

/** task-server's model list: identifiers, which is why they are `font-mono`. */
/**
 * Finds the separator by the last class it wears. An attribute selector and not `.class`,
 * because that class carries an opacity (`bg-foreground/10`) and a `/` is not valid in one.
 */
const RULE = `[class~="${SELECT_SEPARATOR_CLASS.split(" ").pop()}"]`;

const MODELS = ["gpt-4o-mini", "llama3.1:8b"];

/**
 * The sixth select. Its list belongs to the server, so nothing is asked for until the menu opens
 * — and the menu opens before the list exists, which is what the note is for.
 */
function Fetched() {
  const [value, setValue] = useState("");
  const [fetches, setFetches] = useState(0);
  const [models, setModels] = useState<readonly string[] | null>(null);

  const options: readonly SelectEntry[] = models
    ? models.map((id) => ({ value: id, label: id, className: "font-mono" }))
    : [{ note: "Loading…" }];

  return (
    <div className="w-[320px]">
      <Combobox
        aria-label="Model"
        placeholder="Choose a model"
        options={options}
        value={value}
        onValueChange={setValue}
        onOpenChange={(open) => {
          if (!open || models) {
            return;
          }
          setFetches((n) => n + 1);
          // Slow enough that the story can see the menu waiting, which is the state being tested.
          setTimeout(() => setModels(MODELS), 50);
        }}
      />
      {/* How many times the server was asked, so a story can assert that a closed menu asks
          nothing — the reason `onOpenChange` is here rather than a fetch on mount. */}
      <p data-testid="fetches">{fetches}</p>
      <p data-testid="value">{value === "" ? "—" : value}</p>
    </div>
  );
}

function Harness({
  options = DESTINATIONS,
  initial = "",
  ...props
}: Partial<ComboboxSingleProps> & {
  options?: readonly SelectEntry[];
  initial?: string;
}) {
  const [value, setValue] = useState(initial);

  return (
    <div className="w-[320px]">
      <Combobox
        aria-label="On success"
        placeholder="Pick one"
        {...props}
        options={options}
        value={value}
        onValueChange={setValue}
      />
      {/* The value, read back out, so a story can assert what the control committed rather than
          what its trigger happens to be showing. */}
      <p data-testid="value">{value === "" ? "—" : value}</p>
    </div>
  );
}

const meta = {
  title: "RN Parity/Combobox",
  component: Harness,
  parameters: { layout: "centered" },
} satisfies Meta<typeof Harness>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Open the list, do something in it, and leave it closed.
 *
 * The closing wait is not politeness. Radix animates the list out and holds `pointer-events:
 * none` on the body until it has finished, and the axe run every story gets catches the listbox
 * on its way out and reports it as one with no accessible name.
 */
async function inTheList(
  trigger: HTMLElement,
  assert: (list: HTMLElement) => void | Promise<void>,
) {
  await userEvent.click(trigger);
  await assert(await screen.findByRole("listbox"));
  await userEvent.keyboard("{Escape}");
  await waitFor(() => {
    expect(screen.queryByRole("listbox")).toBeNull();
  });
}

/** Before anything is picked: the placeholder on a closed trigger, and no value committed. */
export const Default: Story = {
  args: {},
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("combobox", { name: "On success" });
    expect(trigger).toHaveTextContent("Pick one");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(canvas.getByTestId("value")).toHaveTextContent("—");
  },
};

/**
 * The reason the file exists: a select outside a form.
 *
 * `SelectField` needs a TanStack form object, so a filter bar, a search box or a `useState`
 * screen had no answer but to assemble the trigger, the value, the content and the mapped items
 * by hand — ten of those across these projects, each one a chance to put the wiring somewhere
 * radix does not read it.
 */
export const ItIsAControlWithAValue: Story = {
  args: {},
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("combobox", { name: "On success" });
    expect(trigger).toHaveTextContent("Pick one");
    expect(canvas.getByTestId("value")).toHaveTextContent("—");

    await userEvent.click(trigger);
    await userEvent.click(await screen.findByRole("option", { name: "Archive it" }));
    await waitFor(() => {
      expect(screen.queryByRole("listbox")).toBeNull();
    });

    expect(canvas.getByTestId("value")).toHaveTextContent("archive");
    expect(trigger).toHaveTextContent("Archive it");
  },
};

/**
 * The detail every hand-written select field gets wrong. The listbox's radix root renders no
 * DOM, so an `id` or an `aria-invalid` put on it goes nowhere at all — silently, because nothing
 * errors and the attribute simply is not in the document. They belong on the trigger, and this
 * takes the rest of a `<button>`'s props there.
 *
 * Which is what makes it drop into `FormField`'s function form: the label's `htmlFor` finds the
 * trigger, the error is what the trigger is described by, and the invalid state is on the thing
 * a screen reader is standing on.
 */
export const TheWiringLandsOnTheTrigger: Story = {
  args: {},
  render: (args) => (
    <div>
      <label htmlFor="on-success">On success</label>
      <Harness
        {...args}
        id="on-success"
        aria-invalid={true}
        aria-describedby="on-success-description on-success-error"
        aria-label={undefined}
      />
      <p id="on-success-description">Where the card goes when it passes.</p>
      <p id="on-success-error">Pick a destination</p>
    </div>
  ),
  play: async ({ canvas }) => {
    // Found by its label, which means `htmlFor` resolved to the trigger and not to a root that
    // drew nothing.
    const trigger = canvas.getByLabelText(/^On success/);
    expect(trigger).toHaveAttribute("aria-invalid", "true");

    const describedBy = trigger.getAttribute("aria-describedby")?.split(" ") ?? [];
    expect(describedBy.length).toBeGreaterThan(0);
    const described = describedBy.map((id) => document.getElementById(id)?.textContent).join(" ");
    expect(described).toContain("Pick a destination");
  },
};

/**
 * The row that is not a lane is not drawn as one. Without a rule above it, "Archive it" sits
 * flush against the lane names and reads as another of them — and the workaround is a sentence
 * doing a divider's job, `"Archive it — off the board"`, which does not survive a long list.
 */
export const AnOptionThatIsNotALaneIsNotDrawnAsOne: Story = {
  args: {},
  play: async ({ canvas }) => {
    await inTheList(canvas.getByRole("combobox", { name: "On success" }), (list) => {
      // Found by the class both halves share rather than by a slot attribute: this select carries
      // no `data-slot`, and `select-base.ts` is where the two platforms agree on what a rule is.
      const rule = list.querySelector(RULE);
      expect(rule).not.toBeNull();

      const archive = within(list).getByRole("option", { name: "Archive it" });
      const done = within(list).getByRole("option", { name: "Done" });

      expect(done.compareDocumentPosition(rule as Node)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
      expect(archive.compareDocumentPosition(rule as Node)).toBe(Node.DOCUMENT_POSITION_PRECEDING);
    });
  },
};

/**
 * And the rows are rows. The bug this measures against was invisible to every query in this file:
 * each option was in the document, had its role, had its name, and was one pixel tall — `SelectItem`
 * wore `SELECT_SEPARATOR_CLASS` beside its own classes, `cn` is tailwind-merge and last-wins, so
 * `h-px` took the height. `registry:check` rule 8 catches that authoring mistake at the source; this
 * catches anything else that arrives at the same geometry.
 *
 * `offsetHeight` and not `getBoundingClientRect`, because the menu is mid-`zoom-in-95` when the
 * listbox first resolves and a transform would scale the measurement. Layout height ignores it.
 */
export const RowsAreRowsAndTheRuleIsAHairline: Story = {
  args: {},
  play: async ({ canvas }) => {
    await inTheList(canvas.getByRole("combobox", { name: "On success" }), (list) => {
      // `:not([role="option"])` because the bug being measured for puts the separator's own class
      // on every row, and without it this finds a row and reports its height as the rule's.
      const rule = list.querySelector<HTMLElement>(`:not([role="option"])${RULE}`);
      expect(rule).not.toBeNull();
      // A hairline. Loose enough to survive a border-width change, tight enough that no padding
      // scale in this registry produces it.
      expect((rule as HTMLElement).offsetHeight).toBeLessThanOrEqual(2);

      for (const option of within(list).getAllByRole("option")) {
        // A thing a finger can land on. Well under the smallest row this registry draws, and well
        // over the one pixel the bug drew.
        expect(option.offsetHeight).toBeGreaterThan(16);
      }
    });
  },
};

/**
 * And options sharing a `group` are drawn under it, in the order they were given, with the heading
 * starting where their labels do (#485). It was `px-2` over `pl-8` options, so it sat out over the
 * ticks' column and read as a heading of the whole list.
 *
 * Padding and not position, because the menu is mid-`zoom-in-95` when the listbox resolves.
 */
export const AGroupIsAHeadingOverItsOptions: Story = {
  args: {},
  play: async ({ canvas }) => {
    await inTheList(canvas.getByRole("combobox", { name: "On success" }), (list) => {
      const lanes = within(list).getByRole("group", { name: "Lanes" });
      const options = within(lanes).getAllByRole("option");
      expect(options.map((row) => row.textContent)).toEqual(["Review", "QA", "Done"]);

      const heading = lanes.querySelector<HTMLElement>("[data-slot=select-label]");
      expect(heading).not.toBeNull();
      expect(getComputedStyle(heading as HTMLElement).paddingLeft).toBe(
        getComputedStyle(options[0] as HTMLElement).paddingLeft,
      );
    });
  },
};

/**
 * The trigger ends in `Select`'s chevron (#485). It shares `fieldTriggerClass` with the select's
 * trigger, so a `ChevronsUpDown` here was the one thing telling two of the same field apart.
 */
export const TheTriggerEndsInTheSelectChevron: Story = {
  args: {},
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("combobox", { name: "On success" });
    expect(trigger.querySelector("svg.lucide-chevron-down")).not.toBeNull();
    expect(trigger.querySelector("svg.lucide-chevrons-up-down")).toBeNull();
  },
};

/**
 * And a list of peers is still a list of peers: nothing is written until an option is not one, so
 * a plain `{ value, label }[]` draws no heading and no rule.
 */
export const AFlatListIsStillFlat: Story = {
  args: { options: LISTS },
  play: async ({ canvas }) => {
    await inTheList(canvas.getByRole("combobox", { name: "On success" }), (list) => {
      expect(list.querySelectorAll(RULE)).toHaveLength(0);
      expect(within(list).queryAllByRole("group", { name: /./ })).toHaveLength(0);
      expect(within(list).getAllByRole("option")).toHaveLength(2);
    });
  },
};

/**
 * The case this control could not express: a menu whose list is fetched when it opens.
 *
 * The fetch is `enabled: opened`, so a form of twenty fields asks the server nothing for the
 * eighteen the reader never touches — and `onOpenChange` is the only way to know, because radix's
 * root is what holds the open state and the root is the one element this control does not hand
 * back. Without it, the sixth of task-server's six selects stayed on the primitives.
 */
export const TheMenuFillsWhenItOpens: Story = {
  args: {},
  render: () => <Fetched />,
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("combobox", { name: "Model" });

    // Nothing was asked for until it was opened.
    expect(canvas.getByTestId("fetches")).toHaveTextContent("0");

    await userEvent.click(trigger);
    const list = await screen.findByRole("listbox");
    expect(canvas.getByTestId("fetches")).toHaveTextContent("1");

    // The menu is open and there is nothing in it yet, which is the whole point: it says so
    // rather than standing empty.
    expect(within(list).queryAllByRole("option")).toHaveLength(0);
    expect(list).toHaveTextContent("Loading…");

    await within(list).findByRole("option", { name: "gpt-4o-mini" });
    expect(list).not.toHaveTextContent("Loading…");

    await userEvent.click(within(list).getByRole("option", { name: "llama3.1:8b" }));
    await waitFor(() => {
      expect(screen.queryByRole("listbox")).toBeNull();
    });
    expect(canvas.getByTestId("value")).toHaveTextContent("llama3.1:8b");
  },
};

/**
 * And a note is not an option.
 *
 * The workaround everywhere else is a disabled option with the message as its label, which is a
 * row the keyboard walks onto and a reader hears as a choice they may not have. This is neither:
 * the row in the menu is `aria-hidden`, because a listbox may own only options and groups, and
 * the words are announced from a live region beside the control that is always mounted — a live
 * region added to the document in the same breath as its text is announced unreliably, and here
 * the menu opens *before* the list exists.
 */
export const ANoteIsNotAChoice: Story = {
  args: { options: [...LISTS, { note: "Two more are still loading…" }] },
  play: async ({ canvas }) => {
    // Always mounted, and it carries the words whether or not the menu is open.
    const live = canvas.getByRole("status");
    expect(live).toHaveTextContent("Two more are still loading…");

    await inTheList(canvas.getByRole("combobox", { name: "On success" }), (list) => {
      // Visible in the menu, and not a row anything can land on.
      expect(list).toHaveTextContent("Two more are still loading…");
      expect(within(list).getAllByRole("option")).toHaveLength(2);
      // Present, and out of the accessibility tree — so it is neither an option nor a row the
      // listbox owns, and it is not read twice.
      expect(within(list).getByText("Two more are still loading…")).toHaveAttribute(
        "aria-hidden",
        "true",
      );
    });
  },
};

/**
 * An option's `className` is the row's, not the label's.
 *
 * Model ids, SHA prefixes and file paths are identifiers and want `font-mono`. The only way in
 * before this was to wrap the label, which styles the text and leaves the row's padding, tick and
 * highlight in the body face.
 */
export const AnOptionCanCarryAClass: Story = {
  args: {
    options: [
      { value: "gpt-4o-mini", label: "gpt-4o-mini", className: "font-mono" },
      { value: "inbox", label: "Inbox" },
    ],
  },
  play: async ({ canvas }) => {
    await inTheList(canvas.getByRole("combobox", { name: "On success" }), (list) => {
      const identifier = within(list).getByRole("option", { name: "gpt-4o-mini" });
      const prose = within(list).getByRole("option", { name: "Inbox" });

      // On the row itself, which is what carries the padding and the highlight.
      expect(identifier).toHaveClass("font-mono");
      expect(getComputedStyle(identifier).fontFamily).not.toBe(getComputedStyle(prose).fontFamily);
    });
  },
};

/** Disabled reaches the trigger through the root, so there is nothing to open. */
export const Disabled: Story = {
  args: { disabled: true, initial: "stay" },
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("combobox", { name: "On success" });
    expect(trigger).toBeDisabled();
    expect(trigger).toHaveTextContent("Stay here");
  },
};

/**
 * The React Native source beside the compiled one: the same options, the same trigger, and on
 * both the chosen option's label in it — which the device has to be handed, because its sheet is
 * not mounted while it is closed and has nothing to mirror the label from.
 */
export const BothHalves: Story = {
  args: {},
  render: () => (
    <SideBySide
      native={
        <div className="flex w-[280px] flex-col gap-2">
          <Native
            aria-label="Native, chosen"
            options={DESTINATIONS}
            value="qa"
            onValueChange={() => {}}
          />
          <Native
            aria-label="Native, empty"
            placeholder="Pick one"
            options={[...LISTS, { note: "Still loading…" }]}
            onValueChange={() => {}}
          />
        </div>
      }
      compiled={
        <div className="flex w-[280px] flex-col gap-2">
          <Combobox
            aria-label="Compiled, chosen"
            options={DESTINATIONS}
            value="qa"
            onValueChange={() => {}}
          />
          <Combobox
            aria-label="Compiled, empty"
            placeholder="Pick one"
            options={[...LISTS, { note: "Still loading…" }]}
            onValueChange={() => {}}
          />
        </div>
      }
    />
  ),
  play: async ({ canvas }) => {
    for (const half of ["Native", "Compiled"]) {
      expect(canvas.getByLabelText(`${half}, chosen`)).toHaveTextContent("QA");
      expect(canvas.getByLabelText(`${half}, empty`)).toHaveTextContent("Pick one");
    }
    // Every one keeps a live region mounted, and the note is announced from it on both halves
    // whether or not the menu is open.
    const live = canvas.getAllByRole("status");
    expect(live).toHaveLength(4);
    expect(live.filter((region) => region.textContent?.includes("Still loading…"))).toHaveLength(2);
  },
};

/** An Ollama box's tags: more than a menu can show, which is what the search box is for. */
const TAGS: readonly SelectEntry[] = [
  "gemma2:9b",
  "llama3.1:8b",
  "llama3.1:70b",
  "mistral:7b",
  "phi3:mini",
  "qwen2.5:14b",
].map((id) => ({ value: id, label: id, group: "Local", className: "font-mono" }));

function Searchable({ half }: { half: "native" | "compiled" }) {
  const [value, setValue] = useState("");
  const Select = half === "native" ? Native : Combobox;
  return (
    <div className="flex w-[280px] flex-col gap-2">
      <Select
        searchable
        aria-label={`${half} model`}
        placeholder="Choose a model"
        options={TAGS}
        value={value}
        onValueChange={setValue}
      />
      <Select
        aria-label={`${half} plain`}
        placeholder="Pick one"
        options={LISTS}
        onValueChange={() => {}}
      />
    </div>
  );
}

/**
 * `searchable` (#244): a box above the list, on both halves. Typing narrows the rows, in any word
 * order; choosing one closes the menu and the trigger says it. Without the prop there is no box —
 * the second select on each half is the plain listbox it always was.
 */
export const SearchableList: Story = {
  args: {},
  render: () => (
    <SideBySide native={<Searchable half="native" />} compiled={<Searchable half="compiled" />} />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    for (const half of ["native", "compiled"] as const) {
      const trigger = canvas.getByRole("combobox", { name: `${half} model` });
      await expect(trigger).toHaveTextContent("Choose a model");
      // The same box as the plain select under it, so a form mixing the two stays one column.
      const plain = canvas.getByRole("combobox", { name: `${half} plain` });
      const [box, plainBox] = [trigger.getBoundingClientRect(), plain.getBoundingClientRect()];
      await expect({ half, height: box.height, width: box.width }).toEqual({
        half,
        height: plainBox.height,
        width: plainBox.width,
      });
      await userEvent.click(trigger);

      const search = await screen.findByPlaceholderText("Search…");
      await expect(search).toHaveAccessibleName("Search");
      await userEvent.type(search, "8b llama");
      await waitFor(() => expect(screen.getAllByRole("option")).toHaveLength(1));

      await userEvent.click(screen.getByRole("option", { name: "llama3.1:8b" }));
      await waitFor(() => expect(screen.queryByRole("option")).not.toBeInTheDocument());
      await expect(trigger).toHaveTextContent("llama3.1:8b");

      // Off, there is no search box in the menu.
      await userEvent.click(canvas.getByRole("combobox", { name: `${half} plain` }));
      await screen.findByRole("option", { name: "Inbox" });
      await expect(screen.queryByPlaceholderText("Search…")).not.toBeInTheDocument();
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(screen.queryByRole("option")).not.toBeInTheDocument());
    }
  },
};

/** Labels on a task: several at once, coloured, grouped, and one of them retired. */
const LABELS: SelectOption[] = [
  { value: "backend", label: "Backend infrastructure", group: "Area" },
  { value: "frontend", label: "Frontend", group: "Area" },
  { value: "work", label: "Work", color: "#1d4ed8", group: "Kind" },
  { value: "urgent", label: "Urgent", color: "#dc2626", group: "Kind", meta: "3" },
  {
    value: "someday",
    label: "Someday",
    disabled: true,
    group: "Kind",
    hint: "Retired: nothing new is filed as someday",
  },
];

type Picker = ComponentType<{
  multiple: true;
  options: readonly SelectOption[];
  value: readonly string[];
  onValueChange: (value: string[]) => void;
  onCreateOption?: ((name: string) => void) | undefined;
  "aria-label"?: string | undefined;
}>;

function MultipleHarness({ Picker, name }: { Picker: Picker; name: string }) {
  const [value, setValue] = useState<string[]>(["work"]);
  const [extra, setExtra] = useState<SelectOption[]>([]);
  return (
    <div className="w-80">
      <Picker
        multiple
        aria-label={name}
        options={[...LABELS, ...extra]}
        value={value}
        onValueChange={setValue}
        onCreateOption={(label) => {
          const created = { value: label.toLowerCase(), label };
          setExtra((all) => [...all, created]);
          setValue((all) => [...all, created.value]);
        }}
      />
    </div>
  );
}

/**
 * `multiple` on both web halves: the React Native source under react-native-web on the left —
 * which is what an Expo web app runs, over the web halves of `popover` and `command` — and the
 * compiled DOM on the right. The behaviour the web tier's own stories hold it to is in
 * `stories/web/combobox.stories.tsx`, against the compiled file a DOM app installs; this one is
 * that the React Native source opens, filters, chooses, creates and clears the same way.
 *
 * On device the popover is the native sheet and the command list the native one, which a story in
 * a browser cannot reach; `command.stories.tsx` holds that list to the same filter.
 */
export const MultipleOnBothHalves: Story = {
  args: {},
  render: () => (
    <SideBySide
      native={<MultipleHarness Picker={Native as Picker} name="Native tags" />}
      compiled={<MultipleHarness Picker={Combobox as Picker} name="Compiled tags" />}
    />
  ),
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);

    for (const name of ["Native tags", "Compiled tags"]) {
      const trigger = canvas.getByRole("combobox", { name });

      await step(`${name}: the trigger shows the chosen chip and no button inside it`, async () => {
        await expect(trigger).toHaveTextContent("Work");
        await expect(trigger.querySelectorAll("button")).toHaveLength(0);
      });

      await step(`${name}: pressing the trigger opens the list, grouped`, async () => {
        await userEvent.click(trigger);
        await screen.findByRole("listbox");
        await waitFor(() => expect(trigger).toHaveAttribute("aria-expanded", "true"));
        await expect(screen.getByRole("option", { name: "Work" })).toHaveAttribute(
          "aria-checked",
          "true",
        );
        await waitFor(() => expect(screen.getByText("Area")).toBeVisible());
      });

      await step(`${name}: a disabled row says why, as a description`, async () => {
        const someday = screen.getByRole("option", { name: "Someday" });
        const hint = document.getElementById(someday.getAttribute("aria-describedby") ?? "");
        // `testID` is `data-slot` once compiled and `data-testid` under react-native-web.
        await expect(hint?.getAttribute("data-slot") ?? hint?.getAttribute("data-testid")).toBe(
          "combobox-option-hint",
        );
        await expect(hint).toHaveTextContent(/Retired/);
      });

      await step(`${name}: choosing adds a chip, and every word filters`, async () => {
        await userEvent.click(screen.getByRole("option", { name: "Frontend" }));
        await waitFor(() => expect(trigger).toHaveTextContent("Frontend"));

        await userEvent.type(screen.getByLabelText("Search"), "infra back");
        await waitFor(() =>
          expect(
            screen
              .getAllByRole("option")
              .filter((row) => /^Add /.test(row.textContent ?? "") === false),
          ).toHaveLength(1),
        );
        await expect(screen.getByRole("option", { name: /Backend/ })).toBeVisible();
      });

      await step(`${name}: a new name is offered and created`, async () => {
        const search = screen.getByLabelText("Search");
        await userEvent.clear(search);
        await userEvent.type(search, "Roadmap");
        await userEvent.click(await screen.findByRole("option", { name: /Add .Roadmap./ }));
        await waitFor(() => expect(trigger).toHaveTextContent("Roadmap"));
      });

      await step(`${name}: Clear empties it, and Escape closes`, async () => {
        await userEvent.click(screen.getByRole("button", { name: "Clear" }));
        await waitFor(() => expect(trigger).toHaveTextContent("Select…"));
        await userEvent.keyboard("{Escape}");
        await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
      });
    }
  },
};

function FreeTextHarness({ Picker, name }: { Picker: typeof Native; name: string }) {
  const [model, setModel] = useState("");
  const [cases, setCases] = useState<string[]>([]);
  const [refusal, setRefusal] = useState<string | undefined>(undefined);
  return (
    <div className="flex w-80 flex-col gap-2">
      <Picker
        freeText
        aria-label={`${name} model`}
        placeholder="Choose a model"
        options={MODELS.map((id) => ({ value: id, label: id }))}
        value={model}
        onValueChange={setModel}
      />
      <Picker
        freeText
        multiple
        aria-label={`${name} cases`}
        options={[]}
        value={cases}
        onValueChange={setCases}
        onRefusalChange={setRefusal}
        createLabel="Add case"
      />
      <output aria-label={`${name} stored`}>{`${model} with ${cases.join("+")}`}</output>
      <output aria-label={`${name} refusal`}>{refusal ?? ""}</output>
    </div>
  );
}

/**
 * `freeText` (#363) on both halves: a typed model id that is not listed is held and shown, and a
 * tag input takes each typed value as a chip and refuses one already held, ignoring case.
 */
export const FreeText: Story = {
  args: {},
  render: () => (
    <SideBySide
      native={<FreeTextHarness Picker={Native} name="Native" />}
      compiled={<FreeTextHarness Picker={Combobox as typeof Native} name="Compiled" />}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    for (const name of ["Native", "Compiled"]) {
      const stored = canvas.getByLabelText(`${name} stored`);

      const model = canvas.getByRole("combobox", { name: `${name} model` });
      await userEvent.click(model);
      await userEvent.type(await screen.findByLabelText("Search"), "my-own-model");
      await userEvent.click(await screen.findByRole("option", { name: /Use .my-own-model./ }));
      await waitFor(() => expect(stored).toHaveTextContent("my-own-model with"));
      await expect(model).toHaveTextContent("my-own-model");
      // The closed menu hands focus back to its trigger as it leaves; opening the next one first
      // has that focus land outside it and dismiss it.
      await waitFor(() => expect(screen.queryByLabelText("Search")).toBeNull());

      const cases = canvas.getByRole("combobox", { name: `${name} cases` });
      await userEvent.click(cases);
      for (const typed of ["Yes", "No"]) {
        await userEvent.type(await screen.findByLabelText("Search"), typed);
        await userEvent.click(
          await screen.findByRole("option", { name: new RegExp(`Add case .${typed}.`) }),
        );
      }
      await waitFor(() => expect(stored).toHaveTextContent("with Yes+No"));

      await userEvent.type(await screen.findByLabelText("Search"), "YES");
      // Read out from a status region beside the list, on both halves.
      await expect(
        await screen.findByText("“YES” is already added.", { selector: "[role=status] *" }),
      ).toBeVisible();
      await expect(canvas.getByLabelText(`${name} refusal`)).toHaveTextContent("already added");
      await expect(screen.queryByRole("option", { name: /Add case/ })).toBeNull();
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(canvas.getByLabelText(`${name} refusal`)).toHaveTextContent(""));
      await expect(stored).toHaveTextContent("with Yes+No");
    }
  },
};

/**
 * What the server knows about each model and the label does not say: who made it. A search for
 * "meta" finds the llamas, which is the case a second, client-side filter would hide.
 */
const MADE_BY: Record<string, string> = {
  "gpt-4o-mini": "openai",
  "llama3.1:8b": "meta",
  "llama3.1:70b": "meta",
  "mistral:7b": "mistral",
};

/** Long enough for a story to see the menu waiting on the answer. */
const SERVER_DELAY_MS = 50;

/**
 * task-server's `CompletionField`, unbound: the rows are the server's answer for what has been
 * typed so far. A real one settles the text with `useDebouncedValue` first; this one answers
 * every keystroke and draws only the answer to the latest, which is what the debounce is for.
 */
function ServerSearch({ Picker, name }: { Picker: typeof Native; name: string }) {
  const [value, setValue] = useState("");
  const [asked, setAsked] = useState<string[]>([]);
  const [answer, setAnswer] = useState<{ search: string; ids: string[] } | null>(null);
  const [search, setSearch] = useState("");

  const onSearchChange = (next: string) => {
    setSearch(next);
    setAsked((all) => [...all, next]);
    setTimeout(() => {
      const ids = Object.keys(MADE_BY).filter((id) =>
        `${id} ${MADE_BY[id]}`.includes(next.toLowerCase()),
      );
      setAnswer({ search: next, ids });
    }, SERVER_DELAY_MS);
  };

  const pending = answer === null || answer.search !== search;
  const options: readonly SelectEntry[] = [
    ...(answer?.ids ?? []).map((id) => ({ value: id, label: id, className: "font-mono" })),
    ...(pending ? [{ note: "Asking the server…" }] : []),
  ];

  return (
    <div className="flex w-80 flex-col gap-2">
      <Picker
        aria-label={`${name} model`}
        placeholder="Choose a model"
        shouldFilter={false}
        onSearchChange={onSearchChange}
        onOpenChange={(open) => {
          // Nothing is asked for until the menu opens, as in `TheMenuFillsWhenItOpens`.
          if (open && answer === null) {
            onSearchChange("");
          }
        }}
        emptyMessage="The server has no model by that name."
        options={options}
        value={value}
        onValueChange={setValue}
      />
      <output aria-label={`${name} asked`}>{asked.map((typed) => `[${typed}]`).join("")}</output>
      <output aria-label={`${name} chosen`}>{value}</output>
    </div>
  );
}

/**
 * `onSearchChange` and `shouldFilter={false}` (#570) on both halves: options the server finds as
 * the reader types. Passing `onSearchChange` draws the search box on its own; every change is
 * handed over, and the rows are drawn as the server answered rather than matched again against
 * their labels. While the answer is on its way the note says so, and "No matches." does not
 * contradict it; once the server answers with nothing, the empty message is what the menu says.
 */
export const OptionsTheServerFinds: Story = {
  args: {},
  render: () => (
    <SideBySide
      native={<ServerSearch Picker={Native} name="Native" />}
      compiled={<ServerSearch Picker={Combobox as typeof Native} name="Compiled" />}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const names = (list: HTMLElement) =>
      within(list)
        .queryAllByRole("option")
        .map((option) => option.getAttribute("aria-label"));
    for (const name of ["Native", "Compiled"]) {
      const asked = canvas.getByLabelText(`${name} asked`);
      await userEvent.click(canvas.getByRole("combobox", { name: `${name} model` }));
      const search = await screen.findByLabelText("Search");
      const list = await screen.findByRole("listbox");

      // Opened, and still waiting: the note, and no empty message beside it.
      await expect(list).toHaveTextContent("Asking the server…");
      await expect(list).not.toHaveTextContent("The server has no model by that name.");
      await waitFor(() => expect(names(list)).toHaveLength(4));

      // "meta" is in no label. Matched again here, the server's two rows would be hidden.
      await userEvent.type(search, "meta");
      await waitFor(() => expect(asked).toHaveTextContent("[][m][me][met][meta]"));
      await waitFor(() => expect(list).not.toHaveTextContent("Asking the server…"));
      await expect(names(list)).toEqual(["llama3.1:8b", "llama3.1:70b"]);

      await userEvent.type(search, "x");
      await waitFor(() => expect(list).toHaveTextContent("The server has no model by that name."));
      await expect(names(list)).toHaveLength(0);

      await userEvent.clear(search);
      await userEvent.type(search, "70b");
      await waitFor(() => expect(names(list)).toEqual(["llama3.1:70b"]));
      await userEvent.click(within(list).getByRole("option", { name: "llama3.1:70b" }));
      await waitFor(() => expect(screen.queryByLabelText("Search")).toBeNull());
      await expect(canvas.getByLabelText(`${name} chosen`)).toHaveTextContent("llama3.1:70b");
      // Closing empties the box, and the caller is told, so it can stop asking about "70b".
      await expect(asked.textContent?.endsWith("[70b][]")).toBe(true);
    }
  },
};

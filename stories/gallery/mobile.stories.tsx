import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useState } from "react";
import { Text, View } from "react-native";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { AppBar } from "../../registry/layout/app-bar";
import { CardLayout } from "../../registry/layout/card-layout";
import { CenteredCardLayout } from "../../registry/layout/centered-card-layout";
import { Collapsible } from "../../registry/layout/collapsible";
import { CollapsibleRow } from "../../registry/layout/collapsible-row";
import { DialogLayout } from "../../registry/layout/dialog-layout";
import { EmptyState } from "../../registry/layout/empty-state";
import { ErrorPage } from "../../registry/layout/error-page";
import { FileTree } from "../../registry/layout/file-tree";
import { FilterBar } from "../../registry/layout/filter-bar";
import { GridLayout } from "../../registry/layout/grid-layout";
import { HeaderContentFooter } from "../../registry/layout/header-content-footer";
import { List } from "../../registry/layout/list";
import { ListItem } from "../../registry/layout/list-item";
import { LoadError, LoadState, RowSkeleton } from "../../registry/layout/load-state";
import { PageHeader } from "../../registry/layout/page-header";
import { PageLayout } from "../../registry/layout/page-layout";
import { PropertyList, PropertyRow } from "../../registry/layout/property-list";
import { Section } from "../../registry/layout/section";
import { SectionHeading } from "../../registry/layout/section-heading";
import { SettingRow } from "../../registry/layout/setting-row";
import { Sidebar, SidebarItem, SidebarSection } from "../../registry/layout/sidebar";
import { SidebarLayout, SplitLayout } from "../../registry/layout/split-layout";
import { StatTile } from "../../registry/layout/stat-tile";
import type { KeyValueRow } from "../../registry/lib/key-value";
import { Alert } from "../../registry/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "../../registry/ui/alert-dialog.tsx";
import { Badge } from "../../registry/ui/badge.tsx";
import { BreakdownBar } from "../../registry/ui/breakdown-bar";
import { Button } from "../../registry/ui/button";
import { Calendar } from "../../registry/ui/calendar";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "../../registry/ui/card";
import { Checkbox } from "../../registry/ui/checkbox.tsx";
import { Code, CodeBlock } from "../../registry/ui/code";
import { ColorBar } from "../../registry/ui/color-bar";
import { ColorDot } from "../../registry/ui/color-dot";
import { ColorPicker } from "../../registry/ui/color-picker";
import { ColorField } from "../../registry/ui/color-picker-field";
import { Combobox } from "../../registry/ui/combobox";
import { ComboboxField } from "../../registry/ui/combobox-field";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "../../registry/ui/command.tsx";
import { ConfirmProvider, useConfirm } from "../../registry/ui/confirm";
import { ConfirmButton } from "../../registry/ui/confirm-button";
import { ConfirmDialog } from "../../registry/ui/confirm-dialog";
import { DatePicker } from "../../registry/ui/date-picker";
import { DateTimeField } from "../../registry/ui/date-time-field";
import { DateTimeInput } from "../../registry/ui/date-time-input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../../registry/ui/dialog.tsx";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "../../registry/ui/empty";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "../../registry/ui/field";
import { FilePicker, FilePickerButton } from "../../registry/ui/file-picker.tsx";
import { createAppForm, Form } from "../../registry/ui/form";
import { FormElement } from "../../registry/ui/form-element.tsx";
import {
  ArrowLeft,
  CircleCheck,
  Download,
  FileText,
  Folder,
  Info,
  Pencil,
  Plus,
  Search,
  Settings,
  Tag,
  Trash2,
  TriangleAlert,
} from "../../registry/ui/icons.tsx";
import { Input } from "../../registry/ui/input.tsx";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemSeparator,
  ItemTitle,
} from "../../registry/ui/item.tsx";
import { Kbd, KbdGroup } from "../../registry/ui/kbd.tsx";
import { KeyValueEditor } from "../../registry/ui/key-value-editor";
import { KeyValueField } from "../../registry/ui/key-value-field";
import { Label } from "../../registry/ui/label.tsx";
import { LoadMoreButton } from "../../registry/ui/load-more-button";
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from "../../registry/ui/menu.tsx";
import { PasswordInput } from "../../registry/ui/password-input";
import { PeriodStepper } from "../../registry/ui/period-stepper";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "../../registry/ui/popover.tsx";
import { Progress } from "../../registry/ui/progress.tsx";
import { RadioGroup, RadioGroupItem } from "../../registry/ui/radio-group";
import { RadioGroupField } from "../../registry/ui/radio-group-field";
import { SearchInput } from "../../registry/ui/search-input.tsx";
import { SecretReveal } from "../../registry/ui/secret-reveal";
import { SegmentedButton, SegmentedGroup } from "../../registry/ui/segmented";
import { SegmentedField } from "../../registry/ui/segmented-field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../registry/ui/select.tsx";
import { Separator } from "../../registry/ui/separator";
import { Skeleton } from "../../registry/ui/skeleton.tsx";
import { Spinner } from "../../registry/ui/spinner.tsx";
import { StatusBadge } from "../../registry/ui/status-badge";
import { Switch } from "../../registry/ui/switch.tsx";
import { SwitchField } from "../../registry/ui/switch-field.tsx";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../registry/ui/tabs.tsx";
import { Textarea } from "../../registry/ui/textarea.tsx";
import { ThemePicker } from "../../registry/ui/theme-picker";
import { ToastProvider, useToast } from "../../registry/ui/toast";
import { ToggleChip } from "../../registry/ui/toggle-chip";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../registry/ui/tooltip.tsx";
import registry from "../../registry.json";
import { Gallery, type GallerySection, unaccountedItems } from "./gallery";

/**
 * Every React Native registry item on one page, each section a phone-width column, so someone
 * choosing what to build on can scroll the whole native registry instead of opening a story per
 * item. The sources are the ones under `registry/`, run through react-native-web.
 *
 * An item with a web half is imported by its full file name, because Vite would otherwise resolve
 * `<name>.web.tsx`. The `@/components/ui/…` imports inside a native source still resolve that way,
 * so a control nested in another item (the input inside a form field) may be its web half here.
 * `calendar` is left to resolve that way on purpose: its native day cells come out of
 * react-native-web as `aria-selected` on an element with no role. `icons` was too, while its native
 * source asked for `trash-2`, a file lucide-react-native dropped at 1.41 when it renamed the glyph
 * `trash` (#534); it has asked for `trash` since, so the page draws the device's icons.
 *
 * `play` fails when a registry item is neither under a section nor in `NOT_SHOWN` with a reason, so
 * the page cannot fall behind the registry without a red test.
 */
const meta = {
  title: "Gallery/Mobile",
  parameters: {
    layout: "fullscreen",
    a11y: {
      config: {
        // Each shell is a whole screen with its own banner and main, and here several of them sit
        // on one page, each inside the labelled section the gallery frame draws. A real screen
        // has one shell at the top level, so these five say nothing about the shells themselves.
        rules: [
          { id: "landmark-no-duplicate-banner", enabled: false },
          { id: "landmark-no-duplicate-main", enabled: false },
          { id: "landmark-unique", enabled: false },
          { id: "landmark-banner-is-top-level", enabled: false },
          { id: "landmark-main-is-top-level", enabled: false },
        ],
      },
    },
  },
} satisfies Meta;
export default meta;
type Story = StoryObj;

/** The registry items with no section, and why each cannot be drawn here. */
const NOT_SHOWN: Record<string, string> = {
  tokens:
    "The palette as CSS variables. Every section is drawn in it; there is no element to show.",
  utils: "The `cn` class-name helper. A function, not a component.",
  color: "Colour maths helpers. Functions, not components.",
  "readable-text-color": "Picks black or white text for a background. A function, not a component.",
  format: "Writes a count, a size, a duration and a date as text. Functions, not components.",
  day: "Works with a `YYYY-MM-DD` day: today, parsed, moved, counted, written out. Functions.",
  today: "A hook: the day it is, kept current across midnight and when the app comes back.",
  "debounced-value": "A hook: a value once it has held still. Not a component.",
  hotkey:
    "A hook for a keyboard shortcut, which does nothing on device: React Native has no app-wide key events.",
  "bottom-bar": "Two hooks a toast rises above a layout's bottom bar through. Not a component.",
  "frame-focus-guard":
    "Keeps a framed page from taking focus out of an open overlay. Web only: a device has no frames.",
  "error-message":
    "Turns a validator's error into the text a field shows. A function, not a component.",
  "description-hint":
    'The button and pane behind `descriptionPlacement="popover"`. Drawn by the fields, cards, sections and rows that take it.',
  "form-binding": "The types a field bound to a form takes, and one function. Not a component.",
  "number-draft": "Two functions NumberField reads the text being typed with. Not a component.",
  "select-options":
    "The types a select's options list holds, and the walk into groups. Not a component.",
  "new-id": "A function; it makes an id.",
  "magic-link": "A function; it reads a sign-in link.",
  "query-like": "A function; it hands `LoadState` an Apollo result.",
  "session-token": "Functions and a hook; they hold a signed-in token and draw nothing.",
  "key-value":
    "Reads `Name: value` lines and turns rows into a record and back. Functions, not components.",
  tree: "`buildTree` nests a flat list of paths. A function; the file tree is drawn from it.",
  "roving-focus":
    "A hook: one tab stop for a radio group, the swatches and the tabs. Web only in effect: a device has no Tab key.",
  "reduced-motion":
    "A hook: whether the reader asked for reduced motion. The skeleton and the badge's dot hold still by it.",
  overlay:
    "The layer a tooltip and a toast are drawn in, over the app and inside each modal. Nothing of its own to draw.",
  "surface-colors":
    "A hook: the page and card colours of the theme a node is in. The colour bar and dot read them.",
  overflows:
    "A hook: whether a box that scrolls has anything to scroll. Always false on device, which has no tab stops.",
  "unsaved-changes-guard":
    "A hook and a question that stays closed until a page with edits is left. Its own story opens it.",
  "copy-button":
    "The native source imports expo-clipboard, which this repo only declares in types/, so it cannot run in a browser.",
  "download-button":
    "The native source imports expo-file-system and expo-sharing, which this repo only declares in types/, so it cannot run in a browser.",
  "query-state":
    "The old name of `load-state`, kept for one release. It draws what `load-state` draws.",
  "route-error":
    "The old name of `error-page`, kept for one release. It draws what `error-page` draws.",
  disclosure:
    "The old name of `collapsible`, kept for one release. It draws what `collapsible` draws.",
  "disclosure-row":
    "The old name of `collapsible-row`, kept for one release. It draws what `collapsible-row` draws.",
  "description-list":
    "The old name of `property-list`, kept for one release. It draws what `property-list` draws.",
  "centered-layout":
    "The old name of `centered-card-layout`, kept for one release. It draws what `centered-card-layout` draws.",
};

const onButtonPress = fn();

const noop = () => {};

/** How each run status reads in the gallery, an icon beside the two that are a verdict. */
const RUN_STATUSES = {
  ok: { label: "Finished", variant: "positive-soft", iconSlot: <CircleCheck /> },
  error: { label: "Failed", variant: "destructive-soft", iconSlot: <TriangleAlert /> },
  queued: { label: "Queued", variant: "outline" },
} as const;

function Stack({ children }: { children: ReactNode }) {
  return <View className="flex-col gap-3">{children}</View>;
}

function Row({ children }: { children: ReactNode }) {
  return <View className="flex-row flex-wrap items-center gap-2">{children}</View>;
}

function Caption({ children }: { children: string }) {
  return <Text className="text-foreground/60 text-xs">{children}</Text>;
}

/** The fixed-height box a full-screen shell is drawn in, so it does not take the page over. */
function Screen({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-[640px] flex-col overflow-hidden rounded-lg border border-foreground/10">
      {children}
    </div>
  );
}

function Lines({ count }: { count: number }) {
  return (
    <View className="flex-col gap-2">
      {Array.from({ length: count }, (_, index) => `Line ${index + 1}`).map((line) => (
        <Text key={line} className="text-foreground text-sm">
          {line} of the screen's content.
        </Text>
      ))}
    </View>
  );
}

function Toggles() {
  const [agreed, setAgreed] = useState(true);
  const [alerts, setAlerts] = useState(true);
  const [digest, setDigest] = useState(false);
  return (
    <Stack>
      <Row>
        <Checkbox
          checked={agreed}
          onCheckedChange={setAgreed}
          accessibilityLabel="Agree to terms"
        />
        <Checkbox defaultChecked={false} accessibilityLabel="Subscribe to updates" />
        <Checkbox defaultChecked disabled accessibilityLabel="Locked option" />
      </Row>
      <Row>
        <Switch checked={alerts} onCheckedChange={setAlerts} accessibilityLabel="Alerts" />
        <Switch defaultChecked={false} accessibilityLabel="Sounds" />
        <Switch defaultChecked disabled accessibilityLabel="Locked setting" />
      </Row>
      <SwitchField
        id="gallery-mobile-digest"
        label="Weekly digest"
        checked={digest}
        onCheckedChange={setDigest}
      />
    </Stack>
  );
}

function Choices() {
  const [plan, setPlan] = useState("team");
  const [view, setView] = useState("list");
  return (
    <Stack>
      <RadioGroup value={plan} onValueChange={setPlan} aria-label="Plan">
        <RadioGroupItem value="solo" label="Solo" description="One person, one workspace." />
        <RadioGroupItem value="team" label="Team" description="Shared projects and roles." />
      </RadioGroup>
      <RadioGroup defaultValue="month" variant="segmented" aria-label="Billing period">
        <RadioGroupItem value="month" label="Monthly" />
        <RadioGroupItem value="year" label="Yearly" />
      </RadioGroup>
      <SegmentedGroup value={view} onValueChange={setView} aria-label="View">
        <SegmentedButton value="list">List</SegmentedButton>
        <SegmentedButton value="board">Board</SegmentedButton>
        <SegmentedButton value="table">Table</SegmentedButton>
      </SegmentedGroup>
      <Tabs defaultValue="overview">
        <TabsList aria-label="Project">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="activity">Activity</TabsTrigger>
          <TabsTrigger value="archive" disabled>
            Archive
          </TabsTrigger>
        </TabsList>
        <TabsContent value="overview">
          <Text className="text-foreground text-sm">Twelve open tasks, three due this week.</Text>
        </TabsContent>
        <TabsContent value="activity">
          <Text className="text-foreground text-sm">Nothing has changed since Monday.</Text>
        </TabsContent>
      </Tabs>
    </Stack>
  );
}

const LABEL_OPTIONS = [
  { value: "bug", label: "Bug" },
  { value: "feature", label: "Feature" },
  { value: "docs", label: "Docs" },
];

function Selects() {
  const [fruit, setFruit] = useState("apple");
  const [status, setStatus] = useState("open");
  const [labels, setLabels] = useState<string[]>(["bug"]);
  return (
    <Stack>
      <Select value={fruit} onValueChange={setFruit}>
        <SelectTrigger aria-label="Fruit">
          <SelectValue placeholder="Pick a fruit" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="apple">Apple</SelectItem>
          <SelectItem value="banana">Banana</SelectItem>
          <SelectItem value="cherry">Cherry</SelectItem>
        </SelectContent>
      </Select>
      <Combobox
        aria-label="Status"
        value={status}
        onValueChange={setStatus}
        options={[
          { value: "open", label: "Open" },
          { value: "paused", label: "Paused" },
          { separator: true },
          { value: "closed", label: "Closed" },
        ]}
      />
      <Combobox
        multiple
        aria-label="Labels"
        placeholder="Pick labels"
        options={LABEL_OPTIONS}
        value={labels}
        onValueChange={setLabels}
      />
    </Stack>
  );
}

const SAMPLE_DAY = new Date(2026, 2, 14, 9, 30);

function Dates() {
  const [day, setDay] = useState<Date | undefined>(SAMPLE_DAY);
  const [moment, setMoment] = useState(SAMPLE_DAY);
  const [due, setDue] = useState<Date | null>(SAMPLE_DAY);
  return (
    <Stack>
      <Calendar mode="single" selected={day} onSelect={setDay} defaultMonth={SAMPLE_DAY} />
      <DateTimeInput value={moment} onChange={setMoment} aria-label="Starts at" />
      <DatePicker value={due} onValueChange={setDue} aria-label="Due date" />
    </Stack>
  );
}

function ColourAndTheme() {
  const [colour, setColour] = useState("#2563eb");
  return (
    <Stack>
      <ColorPicker value={colour} onValueChange={setColour} aria-label="Label colour" />
      <ThemePicker variant="card" aria-label="Theme" />
      <ThemePicker variant="compact" aria-label="Theme, compact" />
    </Stack>
  );
}

function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  return (
    <>
      <Button variant="outline" onPress={() => setOpen(true)} content="Open command list" />
      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput value={search} onValueChange={setSearch} placeholder="Search actions…" />
        <CommandList>
          <CommandEmpty>No action matches.</CommandEmpty>
          <CommandGroup heading="Actions">
            <CommandItem onSelect={() => setOpen(false)}>New project</CommandItem>
            <CommandItem onSelect={() => setOpen(false)}>Invite a teammate</CommandItem>
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  );
}

function Overlays() {
  const [compact, setCompact] = useState(false);
  return (
    <Stack>
      <Dialog>
        <DialogTrigger asChild>
          <Button variant="outline" content="Open dialog" />
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Share project</DialogTitle>
            <DialogDescription>Anyone with the link can read it.</DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="outline" content="Open alert dialog" />
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Discard the draft?</AlertDialogTitle>
            <AlertDialogDescription>What you wrote will be lost.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep writing</AlertDialogCancel>
            <AlertDialogAction variant="destructive">Discard</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline" content="Open popover" />
        </PopoverTrigger>
        <PopoverContent aria-label="Storage">
          <PopoverHeader>
            <PopoverTitle>Storage</PopoverTitle>
            <PopoverDescription>4.2 GB of 10 GB used.</PopoverDescription>
          </PopoverHeader>
        </PopoverContent>
      </Popover>
      <Menu>
        <MenuTrigger asChild>
          <Button variant="outline" content="Open menu" />
        </MenuTrigger>
        <MenuContent aria-label="Project actions">
          <MenuItem label="Rename" iconSlot={<Pencil />} onSelect={noop} />
          <MenuCheckboxItem label="Compact rows" checked={compact} onCheckedChange={setCompact} />
          <MenuSeparator />
          <MenuItem label="Delete" iconSlot={<Trash2 />} destructive onSelect={noop} />
        </MenuContent>
      </Menu>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="outline" content="Long-press for a tooltip" />
        </TooltipTrigger>
        <TooltipContent>Saved a minute ago</TooltipContent>
      </Tooltip>
      <CommandPalette />
    </Stack>
  );
}

function ConfirmAndToastButtons() {
  const confirm = useConfirm();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  return (
    <Stack>
      <Button variant="outline" onPress={() => setOpen(true)} content="Open confirm dialog" />
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Archive this project?"
        description="It can be restored from the archive."
        confirmLabel="Archive"
        onConfirm={() => setOpen(false)}
      />
      <Button
        variant="outline"
        onPress={async () => {
          const ok = await confirm({
            title: "Remove this teammate?",
            description: "They lose access straight away.",
            confirmLabel: "Remove",
          });
          toast(ok ? "Teammate removed" : "Nothing changed", ok ? "positive" : "negative");
        }}
        content="Ask, then toast the answer"
      />
      <Button
        variant="outline"
        onPress={() => toast("Changes saved", "positive")}
        content="Show a toast"
      />
    </Stack>
  );
}

function ConfirmAndToast() {
  return (
    <ToastProvider>
      <ConfirmProvider>
        <ConfirmAndToastButtons />
      </ConfirmProvider>
    </ToastProvider>
  );
}

const { useAppForm } = createAppForm({
  DateTimeField,
  ColorField,
  ComboboxField,
  SegmentedField,
});

const { useAppForm: useHeadersForm } = createAppForm({ KeyValueField });

function KeyValues() {
  const [env, setEnv] = useState<KeyValueRow[]>([{ key: "LOG_LEVEL", value: "info" }]);
  const form = useHeadersForm({
    defaultValues: { headers: [{ key: "Authorization", value: "Bearer abc" }] as KeyValueRow[] },
    onSubmit: noop,
  });
  return (
    <Stack>
      <KeyValueEditor
        aria-label="Environment"
        value={env}
        onValueChange={setEnv}
        keyLabel="Variable"
        valueLabel="Value"
        addLabel="Add variable"
      />
      <form.AppForm>
        <Form>
          <form.AppField name="headers">
            {(field) => (
              <field.KeyValueField
                label="Headers"
                description="Sent with every request."
                keyLabel="Name"
                valueLabel="Value"
                addLabel="Add header"
                emptyTitle="No headers"
                masked
              />
            )}
          </form.AppField>
        </Form>
      </form.AppForm>
    </Stack>
  );
}

const OWNER_OPTIONS = [
  { value: "ada", label: "Ada Lovelace", group: "Design" },
  { value: "grace", label: "Grace Hopper", group: "Engineering" },
  { value: "linus", label: "Linus Torvalds", group: "Engineering" },
];
const PRIORITY_OPTIONS = [
  { value: "low", label: "Low" },
  { value: "normal", label: "Normal" },
  { value: "high", label: "High" },
];
const TAG_OPTIONS = [
  { value: "finance", label: "Finance" },
  { value: "planning", label: "Planning" },
  { value: "people", label: "People" },
];

const VISIBILITY_OPTIONS = [
  { value: "private", label: "Private", description: "Only people you invite." },
  { value: "team", label: "Team", description: "Everyone in the workspace." },
];

function ProjectForm() {
  const form = useAppForm({
    defaultValues: {
      name: "Quarterly review",
      notes: "",
      budget: 1200 as number | null,
      shareToken: "tok_4f9a2c",
      visibility: "team",
      priority: "normal",
      owner: "grace",
      tags: ["planning"] as string[],
      pinned: false,
      notify: true,
      due: SAMPLE_DAY as Date | null,
      colour: "#16a34a" as string | null,
    },
    onSubmit: noop,
  });
  return (
    <form.AppForm>
      <Form className="flex flex-col gap-4">
        <form.AppField name="name">{(field) => <field.InputField label="Name" />}</form.AppField>
        <form.AppField name="notes">
          {(field) => <field.TextAreaField label="Notes" />}
        </form.AppField>
        <form.AppField name="budget">
          {(field) => <field.NumberField label="Budget" description="In pounds." />}
        </form.AppField>
        <form.AppField name="shareToken">
          {(field) => <field.PasswordField label="Share token" />}
        </form.AppField>
        <RadioGroupField
          form={form}
          name="visibility"
          label="Visibility"
          options={VISIBILITY_OPTIONS}
        />
        <form.AppField name="priority">
          {(field) => <field.SegmentedField label="Priority" options={PRIORITY_OPTIONS} />}
        </form.AppField>
        <form.AppField name="owner">
          {(field) => <field.ComboboxField label="Owner" options={OWNER_OPTIONS} searchable />}
        </form.AppField>
        <form.AppField name="tags">
          {(field) => <field.ComboboxField multiple label="Tags" options={TAG_OPTIONS} />}
        </form.AppField>
        <form.AppField name="pinned">
          {(field) => <field.CheckboxField label="Pin to the top" />}
        </form.AppField>
        <form.AppField name="notify">
          {(field) => <field.SwitchField label="Notify the team" />}
        </form.AppField>
        <form.AppField name="due">
          {(field) => <field.DateTimeField label="Due" mode="date" />}
        </form.AppField>
        <form.AppField name="colour">
          {(field) => <field.ColorField label="Colour" />}
        </form.AppField>
        <form.SubmitButton createLabel="Save project" />
      </Form>
    </form.AppForm>
  );
}

function PlainFields() {
  return (
    <FormElement onSubmit={noop}>
      <FieldGroup>
        <Field>
          <FieldLabel>Workspace name</FieldLabel>
          <Input defaultValue="Acme" aria-label="Workspace name" />
          <FieldDescription>Shown in the sidebar and in invitations.</FieldDescription>
        </Field>
        <Field>
          <FieldLabel>Billing email</FieldLabel>
          <Input defaultValue="billing@" aria-label="Billing email" />
          <FieldError errors={[{ message: "Enter a full email address." }]} />
        </Field>
      </FieldGroup>
    </FormElement>
  );
}

function Rows() {
  const [open, setOpen] = useState(false);
  return (
    <Stack>
      <Section
        title="Notifications"
        description="What reaches your inbox."
        contentSlot={
          <>
            <SettingRow
              title="Mentions"
              description="When someone names you."
              actionSlot={<Switch defaultChecked accessibilityLabel="Mentions" />}
            />
            <SettingRow
              title="Weekly summary"
              actionSlot={<Switch defaultChecked={false} accessibilityLabel="Weekly summary" />}
            />
          </>
        }
      />
      <PropertyList
        contentSlot={
          <>
            <PropertyRow label="Owner" value="Dana Whitfield" />
            <PropertyRow label="Region" value="eu-west-1" hint="Set when created" />
            <PropertyRow label="Plan" value={<Badge variant="secondary">Team</Badge>} />
            <PropertyRow
              label="Workspace ID"
              value="ws_8f2c41d07a"
              code
              copyValue="ws_8f2c41d07a"
            />
          </>
        }
      />
      <Collapsible
        title="Advanced"
        description="Rarely needed."
        contentSlot={<Text className="text-foreground text-sm">Retention is ninety days.</Text>}
      />
      <CollapsibleRow
        open={open}
        onOpenChange={setOpen}
        title="Deploy 482"
        meta="2 minutes ago"
        badgesSlot={<Badge variant="positive">Passed</Badge>}
        contentSlot={<Text className="text-foreground text-sm">All 214 checks passed.</Text>}
      />
    </Stack>
  );
}

const idleQuery = { isPending: false, isError: false, error: null, refetch: noop };
const pendingQuery = { ...idleQuery, isPending: true };

const navLink = "rounded-md px-3 py-1.5 text-foreground/60 text-sm";

const sections: GallerySection[] = [
  {
    title: "Buttons",
    items: ["button", "confirm-button"],
    description:
      "Every variant, then every size. The confirm button opens its question when pressed.",
    content: (
      <Stack>
        <Row>
          <Button onPress={onButtonPress} content="Save changes" />
          <Button variant="secondary" content="Secondary" />
          <Button variant="outline" content="Outline" />
          <Button variant="ghost" content="Ghost" />
          <Button variant="link" content="Link" />
          <Button variant="destructive" content="Delete" />
          <Button variant="destructive-outline" content="Remove" />
          <Button disabled content="Disabled" />
        </Row>
        <Row>
          <Button size="xs" content="Extra small" />
          <Button size="sm" content="Small" />
          <Button size="default" content="Default" />
          <Button size="lg" content="Large" />
        </Row>
        <Row>
          <Button
            size="icon-xs"
            variant="outline"
            aria-label="Add, extra small"
            iconSlot={<Plus />}
          />
          <Button size="icon-sm" variant="outline" aria-label="Add, small" iconSlot={<Plus />} />
          <Button size="icon" variant="outline" aria-label="Add" iconSlot={<Plus />} />
          <Button size="icon-lg" variant="outline" aria-label="Add, large" iconSlot={<Plus />} />
        </Row>
        <Row>
          <Button
            aria-label="Download report"
            hint="Saves it to this device"
            variant="outline"
            size="icon"
            onPress={noop}
            iconSlot={<Download />}
          />
          <ConfirmButton
            title="Delete this project?"
            description="Its tasks go with it."
            confirmLabel="Delete"
            onConfirm={noop}
            content="Delete project"
          />
        </Row>
      </Stack>
    ),
  },
  {
    title: "Key caps",
    items: ["kbd"],
    content: (
      <Row>
        <KbdGroup>
          <Kbd>Ctrl</Kbd>
          <Kbd>K</Kbd>
        </KbdGroup>
        <Kbd>?</Kbd>
        <Kbd>Esc</Kbd>
      </Row>
    ),
  },
  {
    title: "Badges and chips",
    items: ["badge", "toggle-chip", "status-badge"],
    content: (
      <Stack>
        <Row>
          <Badge>Default</Badge>
          <Badge variant="secondary">Secondary</Badge>
          <Badge variant="outline">Outline</Badge>
          <Badge variant="positive">Positive</Badge>
          <Badge variant="warning">Warning</Badge>
          <Badge variant="destructive">Destructive</Badge>
          <Badge variant="ghost">Ghost</Badge>
          <Badge variant="secondary" onRemove={noop}>
            Removable
          </Badge>
        </Row>
        <Row>
          <ToggleChip selected onPress={noop}>
            Selected
          </ToggleChip>
          <ToggleChip selected={false} onPress={noop}>
            Not selected
          </ToggleChip>
          <ToggleChip selected={false} size="sm" onPress={noop}>
            Small
          </ToggleChip>
        </Row>
        <Row>
          <StatusBadge status="ok" statuses={RUN_STATUSES} />
          <StatusBadge status="error" statuses={RUN_STATUSES} />
          <StatusBadge status="queued" statuses={RUN_STATUSES} />
          <StatusBadge status="cancelled" statuses={RUN_STATUSES} />
        </Row>
      </Stack>
    ),
  },
  {
    title: "Icons",
    items: ["icons"],
    description: "A sample of the set. Each takes its size and colour from className.",
    content: (
      <Row>
        <Search className="h-5 w-5 text-foreground" />
        <Settings className="h-5 w-5 text-foreground" />
        <Folder className="h-5 w-5 text-foreground" />
        <FileText className="h-5 w-5 text-foreground" />
        <Tag className="h-5 w-5 text-foreground" />
        <Info className="h-5 w-5 text-foreground/60" />
        <CircleCheck className="h-5 w-5 text-positive" />
        <TriangleAlert className="h-5 w-5 text-destructive" />
      </Row>
    ),
  },
  {
    title: "Text, code and dividers",
    items: ["label", "code", "separator", "section-heading"],
    content: (
      <Stack>
        <SectionHeading level={3} title="Section heading" />
        <SectionHeading variant="overline" level={3} title="Overline heading" />
        <Label>A label</Label>
        <Separator />
        <Text className="text-foreground text-sm">
          Run <Code>npm test</Code> before you push.
        </Text>
        <CodeBlock content={"npx shadcn add @cubeui/button\nnpx shadcn add @cubeui/card"} />
      </Stack>
    ),
  },
  {
    title: "Colour marks",
    items: ["color-dot", "color-bar"],
    content: (
      <Stack>
        <Row>
          <ColorDot color="#2563eb" label="Blue" />
          <ColorDot color="#16a34a" label="Green" />
          <ColorDot color="#dc2626" label="Red" />
          <Caption>Dots</Caption>
        </Row>
        {/* The bar is absolute, so each row it marks is the box it sits in. */}
        <View className="relative h-10 justify-center overflow-hidden rounded-md border border-foreground/10 pl-5">
          <ColorBar color="#2563eb" label="Blue" />
          <Caption>A row with a blue bar</Caption>
        </View>
        <View className="relative h-10 justify-center overflow-hidden rounded-md border border-foreground/10 pl-5">
          <ColorBar color="#16a34a" label="Green" />
          <Caption>A row with a green bar</Caption>
        </View>
      </Stack>
    ),
  },
  {
    title: "A secret shown once",
    items: ["secret-reveal"],
    content: (
      <SecretReveal
        value="mcp_live_7f3c9a1e5b2d4f60a8c1e9b7d3f5a2c4"
        label="API key"
        title="Copy it now"
        description="Only its hash is kept, so it will not be shown again."
      />
    ),
  },
  {
    title: "Names and values",
    items: ["key-value-editor", "key-value-field"],
    description: "Rows of two boxes; on a phone the name sits over the value.",
    content: <KeyValues />,
  },
  {
    title: "Alerts",
    items: ["alert"],
    content: (
      <Stack>
        <Alert title="Heads up" description="Your trial ends in three days." />
        <Alert variant="info" title="New version" description="Reload to get the update." />
        <Alert variant="warning" title="Storage nearly full" description="92% of 10 GB used." />
        <Alert
          variant="destructive"
          title="Payment failed"
          description="Update your card to keep the workspace."
        />
      </Stack>
    ),
  },
  {
    title: "Progress and loading",
    items: ["progress", "breakdown-bar", "spinner", "skeleton"],
    content: (
      <Stack>
        <Progress value={40} label="Upload" valueLabel="40%" />
        <Progress value={100} label="Import" valueLabel="Done" />
        <Progress value={86} warningAt={80} negativeAt={95} label="Context window" />
        <BreakdownBar
          parts={[
            { label: "Focus", value: 5400, color: "#0284c7", valueLabel: "1h 30m" },
            { label: "Distracting", value: 1800, color: "#d97706", valueLabel: "30m" },
          ]}
        />
        <Row>
          <Spinner label="Loading projects" />
          <Caption>Spinner</Caption>
        </Row>
        <View className="flex-col gap-2">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-16 w-full" />
        </View>
      </Stack>
    ),
  },
  {
    title: "Card",
    items: ["card"],
    content: (
      <Stack>
        <Card>
          <CardHeader>
            <CardTitle>Quarterly review</CardTitle>
            <CardDescription>Due on Friday</CardDescription>
          </CardHeader>
          <CardContent>
            <Text className="text-card-foreground text-sm">Twelve open tasks, three overdue.</Text>
          </CardContent>
          <CardFooter>
            <Button size="sm" content="Open" />
          </CardFooter>
        </Card>
        <Card accentColor="#16a34a" accentLabel="Green">
          <CardHeader>
            <CardTitle>With an accent</CardTitle>
            <CardDescription>The bar carries the project's colour.</CardDescription>
          </CardHeader>
        </Card>
      </Stack>
    ),
  },
  {
    title: "Empty",
    items: ["empty"],
    content: (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Folder />
          </EmptyMedia>
          <EmptyTitle>No projects yet</EmptyTitle>
          <EmptyDescription>Create one to start tracking work.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    ),
  },
  {
    title: "List rows",
    items: ["item", "list", "list-item"],
    content: (
      <Stack>
        <ItemGroup>
          <Item variant="outline">
            <ItemMedia variant="icon">
              <FileText />
            </ItemMedia>
            <ItemContent>
              <ItemTitle>Launch plan</ItemTitle>
              <ItemDescription>Edited yesterday</ItemDescription>
            </ItemContent>
            <ItemActions>
              <Button size="sm" variant="outline" content="Open" />
            </ItemActions>
          </Item>
          <ItemSeparator />
          <Item variant="muted" size="sm">
            <ItemContent>
              <ItemTitle>Muted and small</ItemTitle>
            </ItemContent>
          </Item>
        </ItemGroup>
        <List
          label="Members"
          contentSlot={
            <>
              <ListItem
                title="Dana Whitfield"
                description="Owner"
                leadingSlot={<ColorDot color="#2563eb" label="Blue" />}
                meta="2 projects"
              />
              <ListItem title="Pressable row" description="Opens the member" onPress={noop} />
            </>
          }
        />
      </Stack>
    ),
  },
  {
    title: "File tree",
    items: ["file-tree"],
    content: (
      <FileTree
        label="Skill files"
        pinned={[{ path: "SKILL.md", type: "file" }]}
        entries={[
          { path: "references/api/endpoints.md", type: "file" },
          { path: "references/forms.md", type: "file" },
          { path: "notes.md", type: "file" },
        ]}
        selected="references/forms.md"
        onSelect={noop}
        meta={(node) => (node.type === "file" ? "1 KB" : null)}
      />
    ),
  },
  {
    title: "Filter bar, period stepper and Load more",
    items: ["filter-bar", "period-stepper", "load-more-button"],
    content: (
      <Stack>
        <FilterBar
          contentSlot={
            <>
              <SearchInput label="Search runs" placeholder="Search runs" wrapperClassName="w-48" />
              <ToggleChip selected onPress={noop}>
                Failed
              </ToggleChip>
            </>
          }
          status="3 of 40 runs"
          isFiltered
          onClear={noop}
        />
        <PeriodStepper
          label="Week of 16 Nov"
          previousLabel="Previous week"
          nextLabel="Next week"
          onPrevious={noop}
          onNext={noop}
          onToday={noop}
          todayLabel="This week"
        />
        <LoadMoreButton hasMore onLoadMore={noop} />
      </Stack>
    ),
  },
  {
    title: "Text inputs",
    items: ["input", "search-input", "password-input", "textarea"],
    content: (
      <Stack>
        <Input placeholder="Project name" aria-label="Project name" />
        <SearchInput defaultValue="roadmap" label="Search projects" placeholder="Search…" />
        <PasswordInput defaultValue="hunter2" aria-label="Password" />
        <Textarea placeholder="Notes" rows={3} aria-label="Notes" />
      </Stack>
    ),
  },
  {
    title: "Checkbox and switch",
    items: ["checkbox", "switch", "switch-field"],
    description: "Checked, unchecked and disabled.",
    content: <Toggles />,
  },
  {
    title: "Radio, segmented and tabs",
    items: ["radio-group", "segmented", "tabs"],
    content: <Choices />,
  },
  {
    title: "Selects",
    items: ["select", "combobox"],
    description: "Each list opens from its trigger.",
    content: <Selects />,
  },
  {
    title: "Dates",
    items: ["calendar", "date-time-input", "date-picker"],
    content: <Dates />,
  },
  {
    title: "Colour and theme",
    items: ["color-picker", "theme-picker"],
    content: <ColourAndTheme />,
  },
  {
    title: "File picker",
    items: ["file-picker"],
    description: "On a phone the picker says where picking is available instead of opening one.",
    content: (
      <Stack>
        <FilePicker label="Drop a CSV here" onPick={noop} />
        <FilePickerButton label="Upload a file" variant="outline" onPick={noop} />
      </Stack>
    ),
  },
  {
    title: "Overlays",
    items: ["dialog", "alert-dialog", "popover", "menu", "tooltip", "command"],
    description: "Each stays closed until its trigger is pressed.",
    content: <Overlays />,
  },
  {
    title: "Confirm and toast",
    items: ["confirm-dialog", "confirm", "toast"],
    content: <ConfirmAndToast />,
  },
  {
    title: "Form",
    items: [
      "form",
      "radio-group-field",
      "date-time-field",
      "color-picker-field",
      "combobox-field",
      "segmented-field",
    ],
    description: "One bound form, a field of each kind.",
    content: <ProjectForm />,
  },
  {
    title: "Fields without a form library",
    items: ["form-element", "field"],
    content: <PlainFields />,
  },
  {
    title: "Sections and rows",
    items: ["section", "setting-row", "property-list", "collapsible", "collapsible-row"],
    content: <Rows />,
  },
  {
    title: "Stat tiles",
    items: ["stat-tile"],
    content: (
      <View className="flex-row flex-wrap gap-3">
        <StatTile label="Open tasks" value="12" hint="3 due this week" />
        <StatTile label="Overdue" value="3" selected onPress={noop} />
        <StatTile label="Members" value="" loading />
      </View>
    ),
  },
  {
    title: "Page headers",
    items: ["page-header"],
    content: (
      <Stack>
        <PageHeader
          level={3}
          title="Projects"
          description="Everything your team is working on."
          actionSlot={<Button size="sm" variant="info" content="New project" />}
        />
        <Separator />
        <PageHeader
          level={3}
          backSlot={
            <Button
              variant="outline"
              size="icon"
              onPress={noop}
              aria-label="Back to projects"
              iconSlot={<ArrowLeft />}
            />
          }
          iconSlot={<ColorDot color="#16a34a" label="Green" />}
          title="Quarterly review"
          description="Due on Friday"
          actionSlot={
            <>
              <Badge variant="positive">On track</Badge>
              <Button
                variant="outline"
                size="sm"
                onPress={noop}
                iconSlot={<Pencil />}
                content="Edit"
              />
            </>
          }
        />
      </Stack>
    ),
  },
  {
    title: "Load state and error page",
    items: ["load-state", "error-page"],
    description:
      "Loading, failed, empty, a record not found, then the screen a route shows when it throws.",
    content: (
      <Stack>
        <RowSkeleton rows={2} />
        <LoadError error={new Error("The server did not answer.")} onRetry={noop} what="projects" />
        <LoadState
          query={idleQuery}
          what="projects"
          count={0}
          emptySlot={<EmptyState compact title="No projects match." />}
        />
        <LoadState query={pendingQuery} what="members" count={0} rows={1} compact />
        <LoadState
          query={idleQuery}
          what="this project"
          record={null}
          notFoundLabel="Project not found."
        />
        <ErrorPage error={new Error("Project not found.")} reset={noop} />
      </Stack>
    ),
  },
  {
    title: "Grid layout",
    items: ["grid-layout", "empty-state"],
    description: "A screen's grid of cards, and its empty state.",
    content: (
      <Screen>
        <PageLayout
          level={3}
          title="Projects"
          description="Two active."
          contentClassName="gap-4"
          contentSlot={
            <>
              <GridLayout
                contentSlot={
                  <>
                    <Card>
                      <CardHeader>
                        <CardTitle>Quarterly review</CardTitle>
                      </CardHeader>
                    </Card>
                    <Card>
                      <CardHeader>
                        <CardTitle>Launch plan</CardTitle>
                      </CardHeader>
                    </Card>
                  </>
                }
              />
              <EmptyState
                level={3}
                icon={Folder}
                title="Nothing archived"
                description="Archived projects show up here."
              />
            </>
          }
        />
      </Screen>
    ),
  },
  {
    title: "Page layout",
    items: ["page-layout"],
    content: (
      <Screen>
        <PageLayout
          title="Settings"
          description="For this workspace."
          actionSlot={<Button size="sm" variant="positive" content="Save" />}
          footerSlot={<Caption>Last saved a minute ago</Caption>}
          contentSlot={<Lines count={6} />}
        />
      </Screen>
    ),
  },
  {
    title: "Header, content, footer",
    items: ["header-content-footer"],
    description: "The header and footer stay put; the content scrolls between them.",
    content: (
      <Screen>
        <HeaderContentFooter
          scroll
          headerSlot={<Text className="p-3 font-semibold text-foreground">Inbox</Text>}
          footerSlot={
            <View className="p-3">
              <Button variant="info" content="Compose" />
            </View>
          }
          contentSlot={
            <View className="p-3">
              <Lines count={30} />
            </View>
          }
        />
      </Screen>
    ),
  },
  {
    title: "Card layout and centred layout",
    items: ["card-layout", "centered-card-layout"],
    description: "A card with named parts, then the same card centred on a screen.",
    content: (
      <Stack>
        <CardLayout
          level={3}
          title="Team"
          description="Three members."
          actionSlot={<Button size="sm" variant="info" content="Invite" />}
          contentSlot={<Lines count={2} />}
          footerSlot={<Caption>Seats are billed monthly</Caption>}
        />
        <Screen>
          <CenteredCardLayout
            level={3}
            title="Sign in"
            description="Use your work email."
            contentSlot={<Input placeholder="you@example.com" aria-label="Email" />}
            footerActionsSlot={<Button content="Continue" />}
          />
        </Screen>
      </Stack>
    ),
  },
  {
    title: "Dialog layout",
    items: ["dialog-layout"],
    content: (
      <DialogLayout
        title="Invite a teammate"
        description="They get an email with a link."
        triggerSlot={<Button variant="outline" content="Open dialog layout" />}
        contentSlot={<Input placeholder="name@example.com" aria-label="Teammate's email" />}
        footerActionsSlot={(close) => (
          <Button variant="info" onPress={close} content="Send invite" />
        )}
      />
    ),
  },
  {
    title: "Sidebar",
    items: ["sidebar"],
    content: (
      <Screen>
        <Sidebar
          label="Workspace"
          headerSlot={<Text className="font-semibold text-foreground">Acme</Text>}
          footerSlot={<Text className="text-foreground text-xs">Signed in as Dana</Text>}
          contentSlot={
            <SidebarSection
              as="nav"
              label="Workspace pages"
              title="Workspace"
              contentSlot={
                <>
                  <SidebarItem label="Projects" iconSlot={<Folder />} count={12} active href="#" />
                  <SidebarItem label="Documents" iconSlot={<FileText />} href="#" />
                  <SidebarItem label="Settings" iconSlot={<Settings />} href="#" />
                </>
              }
            />
          }
        />
      </Screen>
    ),
  },
  {
    title: "Split layout",
    items: ["split-layout"],
    description: "Two panes, then a screen with a sidebar, both stacked as they are on a phone.",
    content: (
      <Stack>
        <Screen>
          <SplitLayout
            className="h-full"
            stackBelow="xl"
            divider="line"
            firstSlot={
              <View className="p-3">
                <Lines count={3} />
              </View>
            }
            secondSlot={
              <View className="p-3">
                <Lines count={3} />
              </View>
            }
          />
        </Screen>
        <Screen>
          <SidebarLayout
            className="h-full"
            sidebarPosition="start"
            stackBelow="xl"
            divider="line"
            sidebarSlot={<Text className="p-3 font-semibold text-foreground">Filters</Text>}
            contentSlot={
              <View className="p-3">
                <Lines count={4} />
              </View>
            }
          />
        </Screen>
      </Stack>
    ),
  },
  {
    title: "App bar",
    items: ["app-bar"],
    description:
      "An app with no sidebar: the bar in a HeaderContentFooter's header, the page under it.",
    content: (
      <Screen>
        <HeaderContentFooter
          scroll
          className="h-full"
          headerSlot={
            <AppBar
              brandSlot={<Text className="font-semibold text-foreground">Acme</Text>}
              navLabel="App pages"
              navSlot={
                <>
                  <Text role="link" className={navLink}>
                    Projects
                  </Text>
                  <Text role="link" className={navLink}>
                    Team
                  </Text>
                </>
              }
              status="2 online"
              actionSlot={<Button size="sm" variant="outline" content="Sign out" />}
            />
          }
          contentSlot={
            <View className="p-3">
              <Lines count={5} />
            </View>
          }
        />
      </Screen>
    ),
  },
];

/**
 * The whole native registry. `play` checks the page against `registry.json`, that each section has
 * its heading, and that a button and an overlay still answer a press in the middle of it all.
 */
export const Everything: Story = {
  // A phone's viewport, not a narrow column in a wide one: a breakpoint class reads the window, so
  // at desktop width every shell here would lay itself out for a desktop inside 390px.
  globals: { viewport: { value: "mobile2", isRotated: false } },
  render: () => (
    <Gallery
      layout="phone"
      title="Mobile gallery"
      description="Every React Native item in the registry, at the width of a phone."
      sections={sections}
    />
  ),
  play: async ({ canvasElement }) => {
    await expect(unaccountedItems(registry.items, sections, NOT_SHOWN)).toEqual([]);

    // Counted by the frame's own marker: a specimen may draw an `h2` of its own.
    const drawn = canvasElement.querySelectorAll("section[data-gallery-items]");
    await expect(drawn).toHaveLength(sections.length);
    for (const section of Array.from(drawn)) {
      await expect(section.querySelector(":scope > div > h2")).not.toBeNull();
    }

    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Save changes" }));
    await expect(onButtonPress).toHaveBeenCalledTimes(1);

    // An overlay renders in a portal, outside the canvas.
    const page = within(canvasElement.ownerDocument.body);
    await userEvent.click(canvas.getByRole("button", { name: "Open confirm dialog" }));
    // Waited for: the dialog fades in from nothing, and is in the tree before it can be seen.
    const title = await page.findByText("Archive this project?");
    await waitFor(() => expect(title).toBeVisible());
    await userEvent.click(page.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(page.queryByText("Archive this project?")).toBeNull());

    // `play` runs for a reader too, and the presses above scroll to what they pressed.
    canvasElement.ownerDocument.defaultView?.scrollTo(0, 0);
  },
};

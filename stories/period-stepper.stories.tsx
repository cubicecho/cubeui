import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { PeriodStepper as Compiled } from "../compiled/period-stepper";
import { PeriodStepper as Native } from "../registry/ui/period-stepper";
import { SideBySide } from "./side-by-side";

/**
 * The period stepper on both halves, over a week view the way ethos's overview steps its weeks:
 * ‹ and › named for what they do, the week between them and announced as it changes, › refused
 * on the current week with the reason as its hint, and This week only while another week is
 * shown. The weeks are counted back from now; the date maths is the story's, as it is the app's.
 */
const meta = { title: "RN Parity/PeriodStepper" } satisfies Meta;
export default meta;
type Story = StoryObj;

function Weeks({ Stepper }: { Stepper: typeof Native }) {
  const [weeksBack, setWeeksBack] = useState(0);
  const isCurrent = weeksBack === 0;
  return (
    <Stepper
      label={isCurrent ? "This week" : `${weeksBack} weeks ago`}
      previousLabel="Previous week"
      nextLabel="Next week"
      onPrevious={() => setWeeksBack(weeksBack + 1)}
      onNext={() => setWeeksBack(weeksBack - 1)}
      canGoNext={isCurrent === false}
      nextHint="Next week has not happened yet"
      isCurrent={isCurrent}
      onToday={() => setWeeksBack(0)}
      todayLabel="This week"
    />
  );
}

export const Default: Story = {
  render: () => (
    <SideBySide native={<Weeks Stepper={Native} />} compiled={<Weeks Stepper={Compiled} />} />
  ),
  play: async ({ canvasElement }) => {
    for (const half of Array.from(canvasElement.querySelectorAll("section"))) {
      const scope = within(half as HTMLElement);
      const previous = scope.getByRole("button", { name: "Previous week" });
      const label = scope.getByText("This week");

      // On the current week: › is refused and says why, and there is no way back to go.
      const next = scope.getByRole("button", { name: "Next week" });
      await expect(next).toHaveAttribute("aria-disabled", "true");
      await expect(next).toHaveAccessibleDescription("Next week has not happened yet");
      await expect(scope.queryByRole("button", { name: "This week" })).toBeNull();

      // ‹, the period, › in that order on one line, the period announced.
      const nextBox = next.getBoundingClientRect();
      await expect(previous.getBoundingClientRect().right).toBeLessThanOrEqual(
        label.getBoundingClientRect().left,
      );
      await expect(label.getBoundingClientRect().right).toBeLessThanOrEqual(nextBox.left);
      await expect(label).toHaveAttribute("aria-live", "polite");

      // A step back: › works again, and This week takes you home.
      await userEvent.click(previous);
      await userEvent.click(previous);
      await expect(scope.getByText("2 weeks ago")).toBeVisible();
      await userEvent.click(scope.getByRole("button", { name: "Next week" }));
      await expect(scope.getByText("1 weeks ago")).toBeVisible();
      await userEvent.click(scope.getByRole("button", { name: "This week" }));
      await waitFor(() => expect(scope.queryByRole("button", { name: "This week" })).toBeNull());
      await expect(scope.getByText("This week")).toBeVisible();
    }
  },
};

/** Router links in place of presses, as ephemeris's journal steps its days, and a picker's slot. */
export const Links: Story = {
  render: () => (
    <SideBySide
      native={
        // A device's link is expo-router's, which takes the button as its child: the native
        // half is drawn with presses here, and the links are the compiled half's.
        <Native
          labelSlot={<input type="date" aria-label="Native day" defaultValue="2026-11-25" />}
          previousLabel="Previous day"
          nextLabel="Next day"
          onPrevious={() => undefined}
          onNext={() => undefined}
          canGoNext={false}
          onToday={() => undefined}
          todayLabel="Back to today"
        />
      }
      compiled={
        <Compiled
          labelSlot={<input type="date" aria-label="Compiled day" defaultValue="2026-11-25" />}
          previousLabel="Previous day"
          nextLabel="Next day"
          previousLinkSlot={<a href="#2026-11-24" />}
          nextLinkSlot={<a href="#2026-11-26" />}
          canGoNext={false}
          todayLinkSlot={<a href="#2026-11-27" />}
          todayLabel="Back to today"
        />
      }
    />
  ),
  play: async ({ canvasElement }) => {
    const [native, compiled] = Array.from(canvasElement.querySelectorAll("section")).map((half) =>
      within(half as HTMLElement),
    );
    if (!native || !compiled) {
      throw new Error("both halves should be drawn");
    }
    // The slot takes the label's place, on both halves.
    await expect(native.getByLabelText("Native day")).toBeVisible();
    await expect(compiled.getByLabelText("Compiled day")).toBeVisible();
    await expect(native.getByRole("button", { name: "Next day" })).toBeDisabled();

    // Each step is the link, and a refused step is no link at all.
    await expect(compiled.getByRole("link", { name: "Previous day" })).toHaveAttribute(
      "href",
      "#2026-11-24",
    );
    await expect(compiled.queryByRole("link", { name: "Next day" })).toBeNull();
    await expect(compiled.getByRole("button", { name: "Next day" })).toBeDisabled();
    await expect(compiled.getByRole("link", { name: "Back to today" })).toHaveAttribute(
      "href",
      "#2026-11-27",
    );
  },
};

/** Steps with no label between them, as ephemeris's journal draws them beside its own heading. */
function Bare({ Stepper }: { Stepper: typeof Native }) {
  return (
    <Stepper
      previousLabel="Previous day"
      nextLabel="Next day"
      onPrevious={() => undefined}
      onNext={() => undefined}
    />
  );
}

/** `gap-2` between the stepper's parts. */
const ROW_GAP = 8;

/**
 * With no `label`, ‹ and › sit one gap apart (#571): the live region is still in the tree, for a
 * label that arrives later, but it is out of the row's flow and takes no gap of its own.
 */
export const NoLabel: Story = {
  render: () => (
    <SideBySide native={<Bare Stepper={Native} />} compiled={<Bare Stepper={Compiled} />} />
  ),
  play: async ({ canvasElement }) => {
    for (const half of Array.from(canvasElement.querySelectorAll("section"))) {
      const scope = within(half as HTMLElement);
      const previous = scope.getByRole("button", { name: "Previous day" }).getBoundingClientRect();
      const next = scope.getByRole("button", { name: "Next day" }).getBoundingClientRect();
      // One `gap-2`: an empty label in the flow drew a second gap beside it.
      await expect(next.left - previous.right).toBeCloseTo(ROW_GAP, 0);
      const region = half.querySelector<HTMLElement>("[aria-live=polite]");
      await expect(region).not.toBeNull();
      await expect(region?.textContent).toBe("");
    }
  },
};

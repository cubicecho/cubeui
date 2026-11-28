import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor, within } from "storybook/test";
import { useToday as compiledUseToday } from "../compiled/today";
import { addDays, today } from "../registry/lib/day";
// `today.web.tsx`, as an Expo web build runs it. The device half listens to `AppState`, which a
// browser has no equal of.
import { useToday as expoWebUseToday } from "../registry/ui/today";
import { SideBySide } from "./side-by-side";

/**
 * `useToday` on the web: today's day, moved on as soon as the page comes back to the front after
 * midnight, without a reload.
 */
const meta = { title: "RN Parity/useToday" } satisfies Meta;
export default meta;
type Story = StoryObj;

function Harness({ half, useToday }: { half: string; useToday: typeof compiledUseToday }) {
  return <p data-testid={half}>{useToday()}</p>;
}

const MS_PER_DAY = 86_400_000;

/** Runs `inside` with the clock a day ahead, as it is after the page slept through midnight. */
async function tomorrow(inside: () => Promise<void>) {
  const RealDate = Date;
  class Tomorrow extends RealDate {
    // The page's own dates take one argument; only the clock's `new Date()` takes none.
    constructor(...args: [] | [string | number | Date]) {
      if (args.length === 0) {
        super(RealDate.now() + MS_PER_DAY);
      } else {
        super(args[0]);
      }
    }
    static override now() {
      return RealDate.now() + MS_PER_DAY;
    }
  }
  globalThis.Date = Tomorrow as DateConstructor;
  try {
    await inside();
  } finally {
    globalThis.Date = RealDate;
  }
}

export const Default: Story = {
  render: () => (
    <SideBySide
      native={<Harness half="expo-web" useToday={expoWebUseToday} />}
      compiled={<Harness half="compiled" useToday={compiledUseToday} />}
    />
  ),
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    const day = today();

    await step("both read today", async () => {
      await expect(canvas.getByTestId("expo-web")).toHaveTextContent(day);
      await expect(canvas.getByTestId("compiled")).toHaveTextContent(day);
    });

    await step("the page coming back after midnight moves both on", async () => {
      await tomorrow(async () => {
        window.dispatchEvent(new Event("focus"));
        await waitFor(() =>
          expect(canvas.getByTestId("compiled")).toHaveTextContent(addDays(day, 1)),
        );
        await expect(canvas.getByTestId("expo-web")).toHaveTextContent(addDays(day, 1));
      });
      document.dispatchEvent(new Event("visibilitychange"));
      await waitFor(() => expect(canvas.getByTestId("compiled")).toHaveTextContent(day));
    });
  },
};

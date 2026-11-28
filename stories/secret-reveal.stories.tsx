import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { SecretReveal as Compiled } from "../compiled/secret-reveal";
import { SecretReveal as Native } from "../registry/ui/secret-reveal";
import { SideBySide } from "./side-by-side";

/**
 * A key shown once, on both halves: react-native-web on the left, the compiled DOM on the right.
 * What is asserted is what the reader is told and can do — the warning read as a status, the
 * whole key on screen, and a copy button named for it.
 */
const meta = { title: "RN Parity/SecretReveal" } satisfies Meta;
export default meta;
type Story = StoryObj;

const KEY = "s3a_live_7f3c9a1e5b2d4f60a8c1e9b7d3f5a2c4e6b8d0f1a3c5e7b9";

function halves(canvasElement: HTMLElement) {
  const sections = Array.from(canvasElement.querySelectorAll("section"));
  if (sections.length !== 2) {
    throw new Error("both halves should render");
  }
  return sections.map((section) => within(section));
}

/** The s3-artifacts-mcp dialog's body: the warning, then the key titled "API key". */
export const WithWarning: Story = {
  render: () => {
    const props = {
      value: KEY,
      label: "API key",
      title: "Copy it now",
      description:
        "Only its hash is kept, so it will not be shown again. A lost key is revoked and replaced.",
    };
    return (
      <SideBySide
        native={
          <div style={{ width: 320 }}>
            <Native {...props} />
          </div>
        }
        compiled={
          <div style={{ width: 320 }}>
            <Compiled {...props} />
          </div>
        }
      />
    );
  },
  play: async ({ canvasElement }) => {
    for (const half of halves(canvasElement)) {
      const warning = half.getByRole("status");
      await expect(warning).toHaveTextContent("Copy it now");
      await expect(half.getByText("API key")).toBeVisible();
      await expect(half.getByRole("button", { name: "Copy API key" })).toBeVisible();

      // The warning is read before the key, and the whole key is drawn, wrapped to the width.
      const key = half.getByText(KEY);
      await expect(warning.getBoundingClientRect().bottom).toBeLessThanOrEqual(
        key.getBoundingClientRect().top,
      );
      await expect(key.scrollWidth).toBeLessThanOrEqual(key.clientWidth + 1);
      await expect(key.getBoundingClientRect().height).toBeGreaterThan(20);
    }
  },
};

/** Where the dialog's own title already warns: the key alone, its copy button named by the app. */
export const WithoutWarning: Story = {
  render: () => (
    <SideBySide
      native={<Native value={KEY} copyLabel="Copy key" />}
      compiled={<Compiled value={KEY} copyLabel="Copy key" />}
    />
  ),
  play: async ({ canvasElement }) => {
    for (const half of halves(canvasElement)) {
      await expect(half.queryByRole("status")).toBeNull();
      await expect(half.getByText(KEY)).toBeVisible();
      await expect(half.getByRole("button", { name: "Copy key" })).toBeVisible();
    }
  },
};

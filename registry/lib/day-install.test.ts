import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(import.meta.dirname, "../..");
const read = (path: string) => readFileSync(resolve(root, path), "utf8");

type Item = { name: string; registryDependencies?: string[] };

// `day` took one type from `format`, and the import made every install of `day` bring `format`
// with it, into an app's `lib/format.ts` and through a server's typecheck (#565).
describe("@cubeui/day", () => {
  it("imports nothing from another item", () => {
    expect(read("registry/lib/day.ts")).not.toMatch(/from "@\//);
  });

  it("installs on its own", () => {
    const { items } = JSON.parse(read("registry.json")) as { items: Item[] };
    const day = items.find((item) => item.name === "day");
    expect(day).toBeDefined();
    expect(day?.registryDependencies ?? []).toEqual([]);
  });
});

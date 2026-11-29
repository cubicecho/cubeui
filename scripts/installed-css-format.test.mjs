/**
 * Every stylesheet the registry installs lands in the consumer's tree exactly as it is shipped —
 * the CLI writes a `registry:file` verbatim — so it has to pass the consumer's formatter as it
 * stands. This repo's Biome never reads those files (`dist/` and `public/r/` are outside its
 * `includes`), which is how the native `cubeui-tokens.css` shipped with two blank lines in a row:
 * every Expo app that re-added `@cubeui/tokens` had a file that failed `biome check` (#571).
 *
 * The test reads the built items, as an install would, on both halves, and runs each `.css` file
 * through Biome with a consumer's settings: two-space indent and Tailwind's directives on.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const biome = join(root, "node_modules/.bin/biome");

/** A consumer's project: its own `biome.json`, so this repo's `includes` cannot skip the file. */
const app = mkdtempSync(join(tmpdir(), "cubeui-css-format-"));
writeFileSync(
  join(app, "biome.json"),
  JSON.stringify({
    formatter: { indentStyle: "space", indentWidth: 2, lineWidth: 100 },
    css: { parser: { tailwindDirectives: true } },
  }),
);
after(() => rmSync(app, { recursive: true, force: true }));

/** Each installed `.css` file of every item in one half's built registry. */
function stylesheets(dir) {
  return readdirSync(join(root, dir))
    .filter((name) => name.endsWith(".json") && name !== "registry.json")
    .flatMap((name) => {
      const item = JSON.parse(readFileSync(join(root, dir, name), "utf8"));
      return (item.files ?? [])
        .filter((file) => (file.target ?? file.path).endsWith(".css") && file.content)
        .map((file) => ({ label: `${dir}/${name} ${file.target ?? file.path}`, file }));
    });
}

const shipped = [...stylesheets("public/r"), ...stylesheets("public/r/native")];

test("the registry ships stylesheets to check", () => {
  // Both halves' tokens, at the least: a test that finds nothing passes for the wrong reason.
  assert.ok(shipped.some(({ label }) => label.startsWith("public/r/tokens.json")));
  assert.ok(shipped.some(({ label }) => label.startsWith("public/r/native/tokens.json")));
});

for (const { label, file } of shipped) {
  test(`${label} is Biome-clean as installed`, () => {
    const { content } = file;
    // The two checks a formatter makes on any file, spelled out so the failure says which.
    assert.ok(content.endsWith("\n") && content.endsWith("\n\n") === false, "one final newline");
    assert.equal(content.indexOf("\n\n\n"), -1, "no two blank lines in a row");

    const result = spawnSync(biome, ["format", "--stdin-file-path=installed.css"], {
      cwd: app,
      input: content,
      encoding: "utf8",
    });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, content, "Biome would reformat it");
  });
}

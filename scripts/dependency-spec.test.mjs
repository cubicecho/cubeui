/**
 * Rule 3 of `check-registry-build.mjs`, asked the two things it has to get right: a package the
 * Expo SDK versions is declared bare (#566), and everything else carries a range, exact on a
 * prerelease (#429).
 */
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { isExpoSdkPackage, specProblem } from "./dependency-spec.mjs";

test("a package the Expo SDK versions passes bare and fails with any version (#566)", () => {
  for (const name of ["expo-clipboard", "expo-sharing", "@expo/vector-icons", "react-native-svg"]) {
    assert.equal(specProblem(name), null, name);
  }
  for (const spec of [
    "expo-clipboard@~57.0.2",
    "expo-file-system@^57.0.7",
    "react-native-svg@~15.15.4",
    "@expo/vector-icons@15.0.3",
  ]) {
    assert.match(specProblem(spec) ?? "", /Expo SDK chooses/, spec);
  }
});

test("a package the SDK does not version keeps its range, and an exact prerelease", () => {
  assert.equal(isExpoSdkPackage("react-native-css"), false);
  assert.equal(isExpoSdkPackage("lucide-react-native"), false);
  assert.equal(specProblem("lucide-react-native@^1.41.0"), null);
  assert.equal(specProblem("react-native-css@3.1.0-rc.0"), null);
  assert.equal(specProblem("@types/react-dom@~19.2.0"), null);
  assert.match(specProblem("nativewind") ?? "", /no version range/);
  assert.match(specProblem("@tanstack/react-form") ?? "", /no version range/);
  assert.match(specProblem("nativewind@^5.0.0-rc.0") ?? "", /prerelease/);
});

test("no item in registry.json puts a version on an Expo SDK package", async () => {
  const registry = JSON.parse(await readFile("registry.json", "utf8"));
  const versioned = registry.items.flatMap((item) =>
    [...(item.dependencies ?? []), ...(item.devDependencies ?? [])]
      .filter((spec) => /Expo SDK chooses/.test(specProblem(spec) ?? ""))
      .map((spec) => `${item.name}: ${spec}`),
  );
  assert.deepEqual(versioned, []);
});

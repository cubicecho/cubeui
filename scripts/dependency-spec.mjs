/**
 * Rule 3 of `check-registry-build.mjs`: how an item spells the npm packages it declares.
 *
 * Two kinds of package, spelt two ways:
 *
 * - **A package the Expo SDK chooses the version of** is declared bare: `expo-clipboard`, not
 *   `expo-clipboard@~57.0.2`. The shadcn CLI installs an Expo app's dependencies with
 *   `npx expo install -- <specs>`, and that `--` hands the specs straight to npm, past Expo's
 *   own version lookup (shadcn 4.21–4.23). npm writes a version it is given over the app's —
 *   so `~57.0.2` moved every SDK 56 app that added `copy-button` onto SDK 57's clipboard, and
 *   each had to put `~56.0.4` back by hand (#566); the `~` from #409 only chose *which* SDK every
 *   app was moved to. A bare name the app already has, npm leaves where it is. One the app does
 *   not have yet arrives at npm's latest, and `npx expo install --fix` after the add puts it on
 *   the app's SDK — which no version written here could do for every SDK.
 * - **Everything else carries a range**, and a prerelease is pinned exactly. See rule 3's header.
 */

import { packageName } from "./imports.mjs";

/**
 * The packages an Expo SDK versions that are not named `expo` or `expo-*` or `@expo/*`: the rest
 * of the keys of `expo/bundledNativeModules.json` (SDK 57). `react`, `react-dom` and
 * `react-native` are in it too, and an app already has them. A package added to an item that is
 * in that file and not here would pass rule 3 with a version on it, so add it here first.
 */
export const EXPO_SDK_PACKAGES = new Set([
  "@react-native-async-storage/async-storage",
  "@react-native-community/datetimepicker",
  "@react-native-community/netinfo",
  "@react-native-community/slider",
  "@react-native-community/viewpager",
  "@react-native-masked-view/masked-view",
  "@react-native-picker/picker",
  "@react-native-segmented-control/segmented-control",
  "@sentry/react-native",
  "@shopify/flash-list",
  "@shopify/react-native-skia",
  "@stripe/stripe-react-native",
  "eslint-config-expo",
  "jest-expo",
  "lottie-react-native",
  "react",
  "react-dom",
  "react-native",
  "react-native-bootsplash",
  "react-native-gesture-handler",
  "react-native-get-random-values",
  "react-native-keyboard-controller",
  "react-native-maps",
  "react-native-pager-view",
  "react-native-reanimated",
  "react-native-safe-area-context",
  "react-native-screens",
  "react-native-svg",
  "react-native-view-shot",
  "react-native-web",
  "react-native-webview",
  "react-native-worklets",
  "react-server-dom-webpack",
  "sentry-expo",
  "unimodules-app-loader",
  "unimodules-image-loader-interface",
]);

/** Whether `expo install` chooses `name`'s version from the app's SDK. */
export const isExpoSdkPackage = (name) =>
  name === "expo" ||
  name.startsWith("expo-") ||
  name.startsWith("@expo/") ||
  EXPO_SDK_PACKAGES.has(name);

/**
 * What is wrong with how `dependency` is spelt, or `null`.
 *
 * @param dependency - one entry of an item's `dependencies` or `devDependencies`
 * @returns the problem as a sentence that follows the item's name, or `null`
 */
export function specProblem(dependency) {
  const name = packageName(dependency);
  // A scoped name is `@scope/name`, so the `@` that separates the range is never the first
  // character.
  const bare = dependency.slice(1).includes("@") === false;
  if (isExpoSdkPackage(name)) {
    return bare
      ? null
      : `declares \`${dependency}\`, a version on a package the app's Expo SDK chooses — declare \`${name}\``;
  }
  if (bare) {
    return `declares \`${dependency}\` with no version range`;
  }
  const range = dependency.slice(name.length + 1);
  if (range.includes("-") && /^\d/.test(range) === false) {
    return `declares \`${dependency}\`, a range on a prerelease`;
  }
  return null;
}

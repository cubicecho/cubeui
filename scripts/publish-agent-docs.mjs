#!/usr/bin/env node
/**
 * Puts the agent docs on the site: `llms.txt` at the root of `public/`, with `skill/`, which it
 * indexes, beside it. `npm run llms:publish` writes the index first. Both copies are gitignored:
 * the site is the only place they are read from, and `skill/` is the source.
 *
 * It fails on a link in `llms.txt` that the site would not serve, because a 404 there is invisible
 * until an agent follows it.
 */

import { cpSync, existsSync, readFileSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = new URL("..", import.meta.url);
const site = new URL("public/", root);
const path = (name, base) => fileURLToPath(new URL(name, base));

rmSync(path("skill", site), { recursive: true, force: true });
cpSync(path("skill", root), path("skill", site), { recursive: true });
cpSync(path("llms.txt", root), path("llms.txt", site));

const index = readFileSync(path("llms.txt", site), "utf8");
const links = [...index.matchAll(/\]\(([^)\s]+)\)/g)]
  .map((match) => match[1])
  .filter((href) => /^[a-z]+:/.test(href) === false);
const missing = links.filter((href) => existsSync(path(href, site)) === false);
if (links.length === 0 || missing.length > 0) {
  console.error(
    links.length === 0
      ? "public/llms.txt links to no page: run `npm run llms`."
      : `public/llms.txt links to pages the site does not hold:\n  ${missing.join("\n  ")}`,
  );
  process.exit(1);
}
console.log(`public/llms.txt: each of its ${links.length} pages is in public/skill/.`);

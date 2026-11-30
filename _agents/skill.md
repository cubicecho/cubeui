# Keeping the skill in sync

How `skill/` is laid out, what in it is generated, and what a new component, prop or word has to change there.

[`skill/SKILL.md`](../skill/SKILL.md) is how an agent in a *consuming* project learns these
components. A new component, a renamed prop or a changed default is not finished until it is in
there. Consumers copy these files from this repository, so a stale skill is a stale skill in
every project that took it.

The skill is not a registry item. It is plain files, and how a consumer gets them to their agent
(a skills directory, a skills server, something else) is theirs to choose, so do not write an
install path into the skill or the README.

**Edit it in `skill/`, never in `.claude/`.** That directory is a tool's working directory, not a
source directory — this repo ignores `.claude/worktrees/` and most projects ignore the whole
thing. `.claude/skills/cubeui/SKILL.md` is a pointer at these files so that this repo's own
agent reads the copy consumers take, rather than a second copy that drifts from it.

The split is load-bearing. `SKILL.md` is the router — which platform half you are in, the install
line, the web choosing table, the rule that no shell takes children, and no inline edits — and it
is short because it is the part that is always in context. [`vocabulary.md`](../skill/vocabulary.md)
is the slot vocabulary, layer by layer, loaded by anyone writing a slot prop; it left `SKILL.md`
when that file passed 25 KB. [`native/`](../skill/native/index.md) is the choosing table for an Expo app, with its setup, root layer, prop conversions and touch targets beside it. The rest is one file per component group —
[`layout/`](../skill/layout/index.md), [`forms/`](../skill/forms/index.md) and
[`controls/`](../skill/controls/index.md), each with an `index.md` holding what its files share —
read when the table sends the agent to one of them. Something only one path needs goes in that
path's file, not in `SKILL.md`.

**Keep every file small enough to read whole.** A skills server hands an agent a file in one read
and refuses or truncates a large one (#387), so no file is over 25 KB, `SKILL.md` included, a file
over 300 lines opens with a contents list, and every link between the files resolves to a heading
that exists. `npm run docs:check` fails on each of those. When a file outgrows its budget, split
it by component group and update the links, not the budget.

**`skill/install-paths.md` and `install-paths-ui.md` are generated** — every item's half, where
it lands and its import line, from `registry.json`, `registry.web.json` and `components.json`.
The `registry:ui` items (the primitives and the controls) are the second file, since one table
of every item passed 25 KB. `npm run build` rewrites both and `npm run skill:check` fails CI on a
stale one; never edit them by hand.

**The props tables are generated too.** A `<!-- props:CardLayout -->` … `<!-- /props -->` pair in
a skill file is filled by `scripts/build-props-tables.mjs` from the TSDoc on that component's
props type: one row per prop declared in the item's own files, a line naming the props it takes
from another item's. So the TSDoc *is* the props documentation — write each prop's first
paragraph for a reader choosing it — and a new shell or control gets a marker beside its first
example. `skill:check` fails on a table that no longer matches.

A union props type is one table. A prop is one row, its type what any member allows, and its text
from the member that allows it — so the TSDoc goes there, not on a `never`. A prop only some
members allow says which: `notFoundLabel` (required with `record`). A type written as a constant
(`keyof typeof SIZES`) or as an alias of values (`SplitWidth`, exported or not) is printed as its
values, and cva's `| null` on a variant is left off (#492). Both modes fail on a row typed `never`
or still reading `keyof typeof` (#463), and on a row with no description: a prop with no TSDoc is
a prop the reader cannot choose (#492).

A new item goes in its topic file **and** gets a row in the choosing table; a new slot word
goes in `vocabulary.md` and in rule 2 of the conventions doc, because those two are the
same list. `npm run docs:check` is what makes that true rather than intended — it compares the
words layer by layer and fails CI on a word written into one of them and not the other. Say it in
both voices: the conventions doc argues the word, the skill hands it to an agent. A new file
is linked from its directory's `index.md`, from `SKILL.md`'s choosing table, and from the pointer
in `.claude/skills/cubeui/SKILL.md`.

**Each file opens with a one-sentence summary under its `#` title**, above the "Part of the cubeui
skill" line. It is the file's entry in `llms.txt`, which `npm run llms` generates from `skill/` and
the site serves beside it (`npm run llms:publish`). `agent-docs check`, in `npm run docs:check`,
fails on a file over 100 lines whose contents list does not link each `##` heading, a shorter limit
than `check-skill-files.mjs` holds.

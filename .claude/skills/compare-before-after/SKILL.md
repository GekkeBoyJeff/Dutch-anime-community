---
name: compare-before-after
description: Proves that a change which must not change the screen really changed nothing a visitor or editor sees — the check, the computed style of every element before and after, screenshots side by side, and the built site — and explains every difference that remains. Use when moving, renaming, restyling or restructuring code that must look and work the same, when restructuring a stylesheet, or when the user says refactor, herstructureren, opruimen, vereenvoudigen, hernoemen, "mag niets veranderen", "ziet het er nog hetzelfde uit", bewijzen, vergelijken.
---

# Proving nothing changed

A restructure is done when before and after were compared and every difference is explained. "It should look the
same" is not proof: a rule nested one level deeper wins where it used to lose, without any error message.

## Rules

- **Capture "before" before you touch anything, and "after" on the same day.** The test data hangs on today: a con
  day, "Gisteren" and greetings change at midnight, so a baseline from another day shows changes the code did not make.
- **Moving and rewriting are separate steps.** First move or rename (TypeScript then checks every import), then change
  the logic in a step of its own, so a bug can always be traced to one step.
- **Every difference gets a reason** in the report: intended (say why) or a mistake (fix it).
- **Your own Storybook** when port 6006 is taken (CLAUDE.md, Environment): `npx storybook dev -p 6007 --ci --no-open`,
  and stop only that one afterwards.

## Steps

1. **Set up the scripts** in the scratchpad (they need `playwright-core`, which the project does not install): copy
   `${CLAUDE_SKILL_DIR}/scripts/` there, run `npm init -y && npm i playwright-core` in that folder, and run the scripts
   from it with Node 26. They use the installed Chrome.
2. **Capture before:** `node capture.mjs before <url> …`, with every page or story the change touches. A story is
   `http://localhost:<port>/iframe.html?id=<story-id>&viewMode=story`; the ids are in `http://localhost:<port>/index.json`.
3. **Make the change.**
4. **Check:** `nvm use`, then `npm run check`, and read the whole output.
5. **Capture after** with the same pages, then compare per page and width: `node diff.mjs before/<name>-<width>.json
   after/<name>-<width>.json`. Look at every page that differs: `node side-by-side.mjs before/….png after/….png
   compare.png`, and read the image.
6. **For the public site as a whole:** `npm run build` with `LOCAL_DEV=true` before and after, serve each `out/`
   (`python3 -m http.server`) and capture both. Also compare the files of `out/`, after taking out hashed file names and
   relative dates ("over 3 dagen").
7. **For the dashboard:** `capture.mjs` cannot sign in. Open each screen the change touches in the browser, signed in
   with the test accounts (`.claude/rules/database.md`, "Trying things with data") as every role it differs for; take a
   screenshot before and after at 1440 and 390 wide, and put each pair side by side with `side-by-side.mjs`.
8. **Report:** what changed (files), the output of each check, what you could not check, and every remaining difference
   with its reason.

## Forgot to capture "before"?

Put the changed files back from the last commit (`git show HEAD:<path> > <path>`, never `git checkout` or `git
restore`), capture, then put your version back. Save your version in the scratchpad first.

## Known noise

Before blaming the code for one of these, capture the old version twice and compare those two.
- **Moving parts:** the scripts run with reduced motion and leave the mouse in a corner; a hover would show up as a
  change. The countdown on "Start" ("over N uur en M minuten") still changes between captures.
- **MemberCard** (on "Over DAC", "Word lid", the card on "Jij") differs by up to ~0.3% in its text and rim between two
  runs of the same build.
- **Lazy pictures:** a picture below the fold may not have loaded yet, so what depends on its size (a logo's
  `--logo-ratio`) can differ. Capture again.
- **Storybook after a branch switch** loses its stories (`404` on the stories module, an empty `#storybook-root`).
  Restart it before you capture.

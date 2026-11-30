---
name: executing-the-readability-plan
description: Carries out the approved readability plan (docs/context/LEESBAARHEID.md) phase by phase — cleaning up test data, moving shared code, rebuilding the page builder, bringing components back to their meaning, names, comments and the README map — while proving nothing changed on screen. Use when the user says to start, continue or check a phase ("fase 0", "ga verder", "volgende fase"), mentions LEESBAARHEID, the plan, refactor, opruimen or vereenvoudigen, or when a session resumes this work.
---

# Executing the readability plan

The plan lives in `docs/context/LEESBAARHEID.md`, and the progress log in `docs/context/VOORTGANG.md`. Both are
gitignored, because the repo is public. Read VOORTGANG first and then the plan, before doing anything. The goal: a junior
understands the codebase, and **the site and dashboard behave exactly as before**, except for changes the owner approved
by name.

## Critical rules

- **Never touch the git index**: no add, commit, stash, checkout, restore or push. The owner commits after each phase.
  To put one file back, use `git show HEAD:<path> > <path>`.
- **One phase at a time.** After each phase, report and wait for the owner's approval. Do not start the next one on your
  own.
- **The owner decides his open points.** The plan lists them (unused components per item, Stories wall, visible
  changes, CI, ESLint, squashing migrations). Never decide them for him, and never delete a component he has not ticked.
- **Discuss before deciding.** When something comes up that the plan does not cover, bring the findings and the options
  with their trade-offs, then wait. Do not present a finished decision.
- **ESLint stays, but the owner fears its upkeep.** Add only the lint changes the plan names (the `@/app` import rule,
  and `no-img-element` switched off once). Whenever `npm run check` fails, explain in plain words what the message means
  and how it was fixed.
- **Moving and rewriting are separate steps.** First move or rename, where TypeScript checks every import. Then change
  logic in its own step. Then a bug can always be traced to one step.
- **Hosted Supabase**: the test project is covered by the plan's approval; live needs approval at that moment (see the
  testing-with-data skill).

## Each phase

1. Read the phase in the plan, and the skills it touches:
   - designing-components for phase 5;
   - placing-code for phase 3;
   - building-content-blocks for phase 4;
   - writing-readable-code for phases 6–8.
2. Do the work in small steps that each leave the app building.
3. Prove nothing changed:
   - `nvm use` (Node 26), then `npm run check`, and read the whole output;
   - `npm run build` with `LOCAL_DEV=true`, then compare `out/` with the baseline from phase 0. Normalise hashed file
     names and relative dates ("over 3 dagen");
   - capture the screenshots (Playwright, the test accounts per role, 1440 and 390 wide) **right before the phase
     starts and again right after it, on the same day**. Compare them pixel by pixel (ImageMagick `compare`), and look
     at every screen that differs side by side.
     - The test data hangs on "today": a con day, "Gisteren" and greetings change at midnight. A baseline from another
       day shows changes the code did not make.
     - The capture parks the mouse in a corner and runs with reduced motion. A hover on whatever sits under the mouse
       otherwise shows up as a "change". Known remaining noise: the countdown on Start ("over N uur en M minuten").
     - For the public site, serve the `out/` of before and after (`python3 -m http.server`) and run
       `captureStatic.mjs` on both. It captures the whole page (the site scrolls inside `.page-frame-scroll`) at 1440,
       1024 and 390 wide, with every image loaded. A tablet width catches what 1440 and 390 miss.
     - Known render noise, also between two runs of the same build: MemberCard (Het team on Over DAC, Word lid, the card
       on Jij) differs by up to ~0.3% in its text and rim, and now and then a 390-wide capture of a long page does not
       grow (390x900). Before blaming the code for a difference there, capture the old build twice.
     - The scripts live in the session scratchpad (`captureScreens.mjs`, `compareShots.sh`, `compareOut.mjs`). If the
       scratchpad was cleared, write them again before the phase starts;
   - run `supabase test db` locally when a migration changed.
4. Update `docs/context/VOORTGANG.md` straight away, not at the end of the session.
5. Report to the owner:
   - what changed (files, line counts);
   - the output of each check;
   - what you could not check;
   - any visible difference, and why.

   Then wait.

## Working with subagents

- A task given to a subagent is still a decision. Put the critical rules above in every brief, word for word.
- Subagents may read in parallel. Edits to the same files, and Playwright runs, happen one at a time.
- Check what agents actually did (`git status`, their report, the files) before saying "they are done".

## When something does not fit

- Behaviour you were about to change "while you are here": stop. Note it for the owner instead.
- A fix that needs more than 6 new files for one feature: stop and explain why first (CLAUDE.md).
- A check that fails: report it with its output. Never hide it, and never call a phase done without the checks.

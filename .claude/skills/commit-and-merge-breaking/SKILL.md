---
name: commit-and-merge-breaking
description: Temporary. Commits one step of the move to src/modules on a branch of its own and merges it into the long-lived branch feature/change-src-structure instead of develop, so develop never holds a half-finished move. Use for every step of that move, when the owner starts it with /commit-and-merge-breaking or asks to commit a step of the move. For any other change, use commit-and-merge.
disable-model-invocation: false
argument-hint: "[which step of the move]"
---

# Committing a step of a change that may break

Moving every subject into `src/modules/` takes many steps, and halfway the code may not be whole. Those steps are
collected on one long-lived branch, `feature/change-src-structure` (below: the collecting branch). `develop`, and with
it the test site, gets the move in one go, once nothing is broken any more.

The step the owner asked for, if given: $ARGUMENTS

**Everything in `.claude/skills/commit-and-merge/SKILL.md` holds here: read it first.** Its "Never", its commit message
and its pull request are the same. This skill only says what differs.

## What differs

| | commit-and-merge | here |
| --- | --- | --- |
| A step's branch starts from | `develop` | the collecting branch |
| `gh pr create --base` | `develop` | `feature/change-src-structure` |
| After the merge | two deploys to follow | nothing: only `develop` and `main` deploy |
| Back to | `develop` | the collecting branch |
| A red check | never merged | only when the pull request names it (below) |

GitHub protects only `develop` and `main`. Nothing stops a red merge into the collecting branch but this skill.

## Steps

1. **Look first**, as in commit-and-merge. Also `gh pr list --state open`: a pull request into `develop` that touches files
   this step moves goes first, or waits until the move is done. Ask the owner which.
2. **The collecting branch.** `git fetch origin`. It does not exist yet: `git switch -c feature/change-src-structure
   origin/develop` and push it. It does: switch to it and `git pull --ff-only`.
3. **The step's branch:** `git switch -c feature/change-<module>-module`.
4. **Take in what `develop` got since:** `git merge origin/develop`. A file that someone changed or added in a folder that
   has moved belongs in the new place: look for every folder that should be empty by now, and move what is in it.
5. **Check** once, with the whole output read: `npm run check` and `npm test`.
6. **Stage by name.** A move of many files: write the old and the new paths to a file in the scratchpad and run
   `git add --pathspec-from-file=<file>`. Then `git status --short`: a moved file shows as `R`, and nothing else is staged.
7. **Commit, push and open the pull request** as commit-and-merge says, with `--base feature/change-src-structure`.
   A move and a change of what the code does are separate commits.
8. **Wait for the checks**, which run on every pull request, whatever branch it goes into.
9. **Merge** with `gh pr merge <number> --merge`, switch back to the collecting branch, pull, and delete the step's branch.
10. **Report** the pull request, the checks, and what is broken now, if anything.

## When something is broken

A step may leave something broken only when a later step repairs it. The pull request then has a heading `### Broken`
with, per item: what does not work, and which step repairs it. Without that heading a red check is not merged.

Never merged, also not here: a failing database test, a change that opens data to someone who may not see it, or a secret.

## What does not belong here

- **A migration or an Edge Function.** It goes to `develop` with commit-and-merge, because the database of the test site
  follows `develop`, and a date that waits here would be older than what already ran there.
- **A fix or a feature that has nothing to do with the move.** Also commit-and-merge, so the test site gets it now.

## The end: into develop

Only when the owner asks for it in that message. Then:

1. Every `### Broken` item of the merged steps is repaired, and no folder that should be empty holds a file.
2. Merge `origin/develop` into the collecting branch, through a step's branch, as above.
3. `npm run check`, `npm test` and `npm run build` are clean, and the screens that moved were opened in the dev server.
4. Delete this skill's folder and its sentence in CLAUDE.md ("Git"): the next change goes through commit-and-merge again.
5. A pull request from `feature/change-src-structure` into `develop`, merged and followed as commit-and-merge says: green
   checks only, and both deploys watched.

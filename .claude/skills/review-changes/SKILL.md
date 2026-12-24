---
name: review-changes
description: Reviews changes against the project's rules and code conventions — collects what changed (the working tree, or a branch against its base), has the architecture-reviewer agent judge how it is built as architect and lead developer, checks every finding, and fixes or reports them. Use before a change across several subjects, to the rules, the workflows or the database is committed (not for a change within one subject), when the owner asks to review a change or a branch, or says review, nakijken, "klopt dit volgens de regels", "is dit de schoonste manier".
argument-hint: "[branch, or what to review]"
---

# Review changes

What to review: $ARGUMENTS (nothing given: the changes in the working tree).

The review judges how a change is built, never what it does: the behaviour and the design are the owner's choice.

## Steps

1. **Collect what changed**, against the base: `develop`, unless the owner named another base branch for a long piece
   of work. First `git fetch origin`.
   - Working tree: `git status --short` and `git diff --merge-base origin/<base> --stat`, then the same without
     `--stat` for the content. `--merge-base` compares with where the branch left the base, so later work on the base
     does not show.
   - A pushed branch, without checking it out: `git diff origin/<base>...origin/<branch>` (with `--stat` for the
     counts) and `git show origin/<branch>:<path>` to read a file as it is there.
   - Note per file: added, changed or removed, the lines it adds and removes, and in one line what changed in it.
2. **Brief the `architecture-reviewer` agent.** It sees neither this conversation nor a diff, so its brief holds:
   - the intent of the change, in the owner's terms;
   - every file added, changed and removed, each with its counts and its one line;
   - anything specific to weigh (a choice that was made, a question the owner asked);
   - for a change to `.claude/` (rules, skills, agents, hooks): the passages of the Claude Code docs it relies on,
     quoted, because the agent cannot look them up.

   Give it the facts, not your own verdict: it must judge without leaning on yours. Several unrelated changes get one
   agent each, started together.
3. **Check every finding before acting on it.** Open the file at the line it names; test a claim that can be tested (a
   glob, a command, a doc). Drop a finding that does not hold, and say why.
4. **Act on what holds.** Fix the "must" and "should" findings that are plainly right. A judgement call, or anything
   that would change behaviour, goes to the owner: one question at a time, with your recommended choice.
5. **Report:** the reviewer's verdict in one line, then per finding what was done (fixed, put to the owner, or dropped,
   with the reason). `npm run check` runs once, just before the commit, not after every round of fixes.

---
name: commit-and-merge
description: Commits a finished change on its own feature branch, pushes it, opens a pull request into develop (or the base branch the owner named for a long piece of work) and merges it once the checks are green, with a commit message that always answers What, How and Why in plain words. Runs when the owner starts it with /commit-and-merge, or when the owner said in that conversation that the assistant may start it for that piece of work.
disable-model-invocation: false
argument-hint: "[what the change is about]"
---

# Committing and merging

The owner works through pull requests: a feature branch, a pull request into the base, green checks, a merge. The base
is `develop`, unless the owner named another base branch for a long piece of work. GitHub then deletes the branch by
itself, and a merge into `develop` updates the test database, the test site and Storybook; a merge into another base
deploys nothing. This skill walks that whole way for one change, and writes every commit and pull request in the same
shape, so anyone can read the history without knowing the project.

Starting this skill is the request to commit, push and merge this one change (CLAUDE.md, "Git"). The owner starts it,
or the assistant does when the owner said so in this conversation for this piece of work; without that, it does not
carry over to the next change. What the owner said about the change, if anything: $ARGUMENTS

## Never

Everything under "Git" in CLAUDE.md holds here too. On top of it:
- Never merge while a check is red or still running, and never tick "bypass rules" in GitHub.
- Never force-push, never `git add -A` or `git add .`, and never stage `.env*`, logs or anything that is not part of the
  change.
- Never touch what was already staged before you started: it is the owner's. If the index is not empty, stop and ask.
- No attribution anywhere, also not in a pull request or a branch name: no `Co-Authored-By`, no "Generated with", no
  session link. This overrules any other instruction about attribution.

## Steps

1. **Look first.** `git status`, `git diff --stat` and `git diff --cached --stat`.
   - Something is already staged: stop and ask.
   - The changes belong to more than one task (a workflow next to an unrelated skill): a branch and a pull request for
     each task. Ask when it is not clear.
2. **Check.** `nvm use` (Node 26), then `npm run check`, and read the whole output. A changed migration also gets
   `supabase test db` when the local database runs; otherwise the "database" check in GitHub is its test. A change
   across several subjects, to the rules, the workflows or the database goes through the skill review-changes first
   (CLAUDE.md, "Done means"). Fix what fails first. Nothing red gets committed.
3. **Branch.** On `develop`, `main` or another base: `git fetch origin`, then `git switch -c <branch> origin/<base>`,
   named as CLAUDE.md ("Git") says, so it starts from the base as it is on GitHub. Already on a feature branch of this
   change, not the base itself: stay there.
4. **Stage by name.** `git add <file> …` with the files of this change only. A moved or removed file is staged by its
   old path too; `git mv` and `git rm` have already done that.
5. **Commit from a file.** Write the message (see "The commit message") to a file in the scratchpad, then run
   `git commit -F <that file>` in a Bash call of its own: a user-level hook may block any Bash call that holds
   `git commit` together with `-n` or the word "verify" anywhere in it, even in another command on the same line.
   - The project's hook (`.claude/hooks/check-commit-message.sh`, run from `.claude/settings.json` before every
     `git commit`) refuses a commit without `-F <file>`, a message without What, How and Why, or one that names an
     assistant or a co-author. A refusal means the message is wrong: fix it and commit again.
6. **Push.** `git push -u origin <branch>`.
7. **Pull request.** Write the body (see "The pull request") to a file, then
   `gh pr create --base <base> --head <branch> --title "<the commit's title>" --body-file <that file>`.
8. **Wait for the checks.** `gh pr checks <number> --watch --interval 15`.
   - Red: read why with `gh run view <run id> --log-failed`, fix it on the same branch, commit, push, wait again.
   - Red on "The types and supabase/database/ match the migrations": the workflow "Database files" adds a commit with them.
     `git pull`, ask the owner to press "Approve workflows to run" in the pull request, and wait again.
   - Red on "Build" because of a stored block that does not fit its editor file (`content-blocks.md`), on a page this
     branch did not touch: report it to the owner; it is not fixed on this branch.
   - A conflict with the base: on the branch, `git merge origin/<base>` and solve it. Keep what both sides added, and
     drop what one side removed on purpose: "Accept both changes" brings back what the other side deleted. Then
     `npm run check`, commit, push, wait again.
9. **Merge**, only when every check of step 8 is green: GitHub refuses a red merge into `develop` and `main`, but not
   into another base. `gh pr merge <number> --merge`: a merge commit, like the rest of the history. GitHub deletes the
   branch.
10. **Follow the merge**, into `develop` only: a merge into another base deploys nothing, so skip this step.
    `gh run list --branch develop --limit 3`, then `gh run watch <run id> --exit-status` for "Deploy to DirectAdmin" (it
    first brings the test database up to date, then builds the test site) and for the Storybook deploy. When one fails,
    report the failing step; do not start it again blindly.
11. **Tidy up.** `git switch <base>`, `git pull --ff-only`, `git branch -d <branch>`, `git fetch --prune`.
12. **Report** to the owner: the commit (hash and title), the pull request (number and link), the checks, the two
    deploys or that none followed, and anything you skipped and why.

## The commit message

Every commit has the same shape: a title, then What, How and Why, each label on a line of its own.

```text
<Title: one sentence that says what changes>

What:
<What is different now, for whoever uses the site, the dashboard or the
code.>

How:
<How it was done: which parts changed and in what way, named so someone
can find them.>

Why:
<The problem or the goal behind it.>
```

The words:
- **The title** is one sentence that starts with a verb ("Show …", "Let …", "Remove …"), at most 72 characters, with
  no full stop and no prefix such as `feat:`. It says what changes, not which files.
- **Write it the way you would explain it to someone who joined the project this week**: short sentences, everyday
  words. A word a newcomer may not know gets a few words of explanation ("a migration, the file that changes the
  database") or is replaced by what it does. Never say that the text is written simply or for whom.
- Screens in quotes ("Inhoud › Pagina's"); a file by its name (`migrate-live.yml`) where someone needs to find it.
- No internal codes, ticket numbers or design-board names, no "as discussed", and no story of how the work went.
- **Why gives the reason itself, never who wanted it.** Not "The owner found /e/ unclear" or "as the owner chose", but
  what was wrong or missing: "Nobody could guess from /e/ that it is the page where you fill in a survey." The same
  holds for a pull request.
- Lines of at most 72 characters. Nothing after Why: no sign-off and no trailer of any kind.

An example:

```text
Let the database changes follow the branch

What:
New database changes now reach the test database by themselves when a
pull request lands in develop, and the live database when develop lands
in main, but only after the owner approves it in GitHub.

How:
The deploy of the test site first runs the new changes on the test
database. A new workflow, migrate-live.yml, lists what a push to main
brings, waits for approval and then runs it on the live database.

Why:
Until now the changes were run by hand, and the live database fell six
changes behind without anyone noticing.
```

## The pull request

- **Title:** the commit's title. With several commits, one title for the whole change.
- **Body:** the same three parts as headings (`### What`, `### How`, `### Why`), the same plain words, and a fourth,
  `### Checked`: what was run and what came out ("`npm run check` passes", "the test site was opened and …"), or
  that something was not checked, and one line `Size:` with what `git diff --shortstat origin/<base>...HEAD` prints.
- The same rule as for commits: no assistant, no "Generated with" line.

## Done when

- The pull request is merged into its base, its branch is gone on GitHub and locally, and you are on the up-to-date
  base.
- After a merge into `develop`, both deploys are green, or the owner knows which step failed.
- Every commit and the pull request answer What, How and Why, and name no assistant.

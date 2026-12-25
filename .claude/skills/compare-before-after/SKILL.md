---
name: compare-before-after
description: Proves that a change which must not change the screen really changed nothing a visitor or editor sees — the check, the computed style and the text of every element before and after (open dialogs and the signed-in dashboard included), screenshots side by side, the built site, and that a move changed only paths — and explains every difference that remains. Use when moving, renaming, restyling or restructuring code that must look and work the same, when restructuring a stylesheet, or when the user says refactor, herstructureren, opruimen, vereenvoudigen, hernoemen, "mag niets veranderen", "ziet het er nog hetzelfde uit", bewijzen, vergelijken.
---

# Proving nothing changed

A restructure is done when before and after were compared and every difference is explained. "It should look the
same" is not proof: a rule nested one level deeper wins where it used to lose, without any error message.

## Rules

- **Capture "before" before you touch anything, and "after" on the same day.** The test data hangs on today: a con
  day and "Gisteren" change at midnight, so a baseline from another day shows changes the code did not make.
- **Moving and rewriting are separate steps.** First move or rename (knip and the build then name an import it broke), then change
  the logic in a step of its own, so a bug can always be traced to one step.
- **Every difference gets a reason** in the report: intended (say why) or a mistake (fix it).
- **Your own Storybook**, never a second dev Storybook beside one that runs (it rewrites the cache the first one reads):
  build one, `npx storybook build -o <scratchpad>/sb`, serve it with `serve.mjs`, and stop only that server afterwards.

## The scripts

They run where they are, from the repository folder with Node 26: `node ${CLAUDE_SKILL_DIR}/scripts/<script> …`. They
use the project's own `playwright-core` and the installed Chrome; there is nothing to copy or install. Write what they
make to the scratchpad. Each ends with exit code 0 only when it proved its point, and says why when it did not.

| Script | What it does | Exit 0 |
| --- | --- | --- |
| `serve.mjs <folder> <port>` | serves a built Storybook or `out/` on 127.0.0.1, a folder as its `index.html` | |
| `capture.mjs <out> <url> [<step>…] …` | saves the computed style, box and text of every element, and a screenshot, at 390, 1024 and 1440; each page in a browser context of its own, so nothing an earlier page stored or cached changes it, and the address it was served from as `<origin>` | every page loaded |
| `diff.mjs <before.json> <after.json>` | compares two captures element by element, the earlier one first, also a property only one of them has, and lists the elements past the end of the shorter one | `IDENTICAL`, also "apart from known noise" |
| `side-by-side.mjs <before.png> <after.png> <out.png>` | puts two screenshots in one image | |
| `compareBuilds.mjs <before-out> <after-out> [--all]` | compares two builds of the site | `EQUAL` |
| `onlyPathsChanged.mjs [<base>]` | checks that a move changed only paths | `ONLY PATHS` |

## Stories and pages

1. **Capture before:** `node capture.mjs before <url> …`, with every story or page the change touches. A story is
   `http://localhost:<port>/iframe.html?id=<story-id>&viewMode=story`; the ids are in `http://localhost:<port>/index.json`.
   A page that did not load gets one more try, then the script stops with the reason: a file it is made of (the page,
   a script, a stylesheet, a font) did not come, a request to the local Supabase failed (signed in), Storybook shows
   its error, or not one element.
2. **A dialog or a choice list** opens in a portal beside the story, and is captured with it. A story with `open: true`
   is captured open; anything else gets its steps after its url, run at every width: `--click 'role=combobox' --wait
   'role=listbox' --as select-open` (`--click`, `--press` a key, `--wait` for a selector, `--as` the file name).
3. **Make the change,** then `npm run check` and read the whole output.
4. **Capture after** with the same urls and steps, and compare per name and width: `node diff.mjs
   before/<name>-<width>.json after/<name>-<width>.json`. Look at every page that differs: `node side-by-side.mjs
   before/….png after/….png compare.png`, and read the image.
5. **Report:** what changed (files), the output of each check, what you could not check, and every remaining difference
   with its reason.

**A built Storybook or `out/`** is served from its folder with `node serve.mjs <folder> <port>`, in the background;
stop it by its process id when the captures are done. Not `python3 -m http.server`: it drops requests when two
browsers ask at once.

## A dashboard screen, signed in

Signing in needs the whole local Supabase (auth, API and files), not only the database that `supabase db start` runs
for the pgTAP tests. Never stop that database: start a stack of your own beside it, and stop it again.

1. `DOCKER_HOST` names the socket of the colima profile that runs (`.claude/rules/database.md`, "Tests").
2. A copy of the migrations, and of the config with another project id and every port moved from 543xx to 546xx;
   then the stack starts in half a minute, with every migration. From then on `supabase status`, the route tests and
   `capture.mjs` in that shell use this stack.

   ```bash
   mkdir -p <scratchpad>/stack/supabase && cp -R supabase/migrations <scratchpad>/stack/supabase/
   sed -E -e 's/^project_id = .*/project_id = "compare"/' -e 's/^(port|shadow_port) = 543/\1 = 546/' \
     -e 's/^inspector_port = .*/inspector_port = 8383/' supabase/config.toml > <scratchpad>/stack/supabase/config.toml
   export SUPABASE_WORKDIR=<scratchpad>/stack
   supabase start -x studio,imgproxy,edge-runtime,vector,logflare,supavisor,postgres-meta,mailpit
   ```

3. From the repository: `node capture.mjs <out> --sign-in <rank> [--role <internal role>] /dashboard/<screen>/ …`. It
   works as the route tests do: Home and a member of that rank in the stack, their dev server on port 3200, the login
   form; the next capture signs in as the same member. Nothing else may run on 3200, and no other dev server on the
   same `.next`: where one runs, work in a copy of the working tree as it is at that capture, without what git ignores
   (`rsync -a --exclude .git --filter=':- .gitignore' ./ <copy>/`), then the link to `.env.local` and the packages as in
   "The built site". When 3200 is taken, change the port where it stands twice in that copy's `playwright.config.js`,
   never in the working copy. When the dev server does not build a page, the reason is in `<out>/dev-server.log`.
   Capture every rank and role the screen differs for.
4. `supabase stop --project-id compare --no-backup`, then `unset SUPABASE_WORKDIR`, and `docker ps` shows the other
   database still runs.

From a working copy under `/private/tmp` this stack starts, but its containers see none of the copy's files
(`database.md`, "Tests"): `supabase test db` finds no tests, `npm run db:files` does not work, and `supabase functions
serve` works only with its folder and `TMPDIR` under the home folder. Run the tests as `supabase test db` does:
first `create extension if not exists pgtap with schema extensions` in the stack's database (drop it again afterwards
when it was not there), then its `pg_prove` image with `pg_prove --ext .pg --ext .sql -r <folder>`, in a container on
the stack's network with the tests copied in (`docker cp`) instead of mounted. Leave `supabase/database/` to the
workflow of the pull request, and give `functions serve` a folder under the home folder that you remove afterwards.

## The built site

`npm run build` with `LOCAL_DEV=true`, and copy `out/` to the scratchpad. Build before, after, and before again: the
build reads the content of the test project and the clock, so a difference that is also between the two "before"
builds is content or time, not code. The old code builds again after the change from an export of the last commit,
which touches no git index: `mkdir <scratchpad>/before && git archive HEAD | tar -x -C <scratchpad>/before`, then a
link to `.env.local` and the packages as a clone, `cp -c -R node_modules <scratchpad>/before/` (or `npm ci` there).
Never a link to `node_modules`: the build reads no package outside its own folder and stops ("Could not find the
Next.js package").

`node compareBuilds.mjs <before-out> <after-out>` ends in `EQUAL` or lists the first differences per file (`--all`:
every one), in 2 to 3 seconds. It takes out what every build changes by itself, and only that:

- the build id, a folder in `_next/static/` and a value in every page;
- the build time, `BUILD_TIME` in `next.config.mjs`;
- the hashed names in `_next/static/chunks` and `media`: a name becomes what the file it names holds, so two fonts or
  two stylesheets that swap places are a difference;
- the number of a module, which Turbopack takes from its path, and with it the order of the modules in a chunk;
- the short names a minifier gives (a variable of one or two letters, a private field such as `#t`), numbered in the
  order they appear in each module, because a module in several chunks has other short names in each;
- the order and numbers of the rows of a page's React data, and how it is cut into `<script>` pieces;
- in `sw.js`, the order of its list of files and the short names esbuild gives.

Content and time are not taken out: the next event in the menu ("Wo 30 dec · 20:00"), what the agenda shows as past,
the year in the footer.

## A move: two proofs

1. **Only paths:** `node onlyPathsChanged.mjs` compares the working tree with the last commit. After a commit, give the
   base: `git fetch`, then `node onlyPathsChanged.mjs origin/<base branch>`, which compares with where the branch left
   it. In GitHub that needs a checkout with history (`fetch-depth: 0`). It never touches the git index. `ONLY PATHS` is
   exit 0; nothing renamed, a line that changed more than a path, an old path left behind, or an import that moved
   among the imports whose path stayed the same (`TO LOOK AT`) is exit 1.
2. **The build:** ESLint's import/order puts a moved import in another group, and the build then joins the code of that
   page in another order, so `compareBuilds.mjs` says `DIFFERENT` although nothing changed. So, in this order:
   1. Move, and change each old path on its own line, which sorts nothing; `npx knip` then lists a path the move
      broke, from `./` or from `@/`, under "Unresolved imports". No `eslint --fix` and no save action yet.

      ```bash
      mv <old folder> <new folder>
      git grep -l '<old path>' | xargs sed -i '' 's#<old path>#<new path>#g'
      ```

   2. Build, and compare with the build before: `EQUAL`.
   3. `npx eslint --fix <the files whose imports changed>`, then `node onlyPathsChanged.mjs`: `ONLY PATHS`, with each
      import ESLint moved as `import moved` and its blank line.
   4. Build again. It may differ from the build before only in the chunks of the pages of the files with an `import
      moved`: capture those screens before and after (signed in for the dashboard) and compare them with `diff.mjs`.

## What it cannot see

- Pseudo-elements (`::before`, `::after`) and their `content`.
- Hover: there is no step for it.
- Text that is not on screen: `aria-label`, `alt` and `title`.
- Shadow DOM, and an iframe inside a page.
- Dashboard rows only the hosted test project has: locally there is only what the migrations and the route tests make,
  so such a screen shows its empty state, and Start says "Maak je kaart af".
- A picture or a data request of the page's own server that failed: only what the page is made of counts, because a
  story's mock answers some data with an error on purpose. Signed in, every request to the local Supabase counts.
- An element more or less: `diff.mjs` compares in order, so everything after it differs ("element count differs"), and
  the last rows of the longer capture are listed as "past the end", not always the element that was added or removed.
- What a built page draws after it loads: `compareBuilds.mjs` compares the files, `capture.mjs` the screen.
- In the build: a short variable that only got another name, CSS that a script loads later (it is compared as a file,
  not in the load order of the page), and a number given to a call that happens to be the number of a module.

## Forgot to capture "before"?

Put the changed files back from the last commit (`git show HEAD:<path> > <path>`, never `git checkout` or `git
restore`), capture, then put your version back. Save your version in the scratchpad first.

## Known noise

Before blaming the code for one of these, capture the old version twice and compare those two.
- **Moving parts:** the scripts run with reduced motion and leave the mouse in a corner, also after a step; a hover
  would show up as a change.
- **The clock:** a time that counts on by itself ("over 6 dagen", "nog 29 minuten", "over 2:05", "5 minuten geleden")
  and the greeting on Start, which changes at 12:00 and 18:00. It is noise only when the time went the way the clock
  goes between the earlier and the later capture, by a day at most, and the words around it stayed as they were; then
  also the width and the place across of that text, and of what holds it and grew just as much. `diff.mjs` lists it
  under "known noise" and still ends with exit 0: read it. A clock time or a date that changed ("Wo 30 dec · 20:00") is
  a real difference. Stories have a fixed clock of their own (`.storybook/storyClock.js`), so in a story nothing counts
  on.
- **MemberCard** (on "Over DAC", "Word lid", the card on "Jij") differs by up to ~0.3% in its text and rim between two
  runs of the same build.
- **Lazy pictures:** a picture below the fold may not have loaded yet, so what depends on its size (a logo's
  `--logo-ratio`) can differ. Capture again.
- **Storybook after a branch switch** loses its stories (`404` on the stories module, an empty `#storybook-root`).
  Restart it before you capture.

---
paths:
  - supabase/**
  - .env*
---

# Database

The site is a static export: every read and write happens in the browser, straight to Supabase. So the database itself
decides who may do what, and a mistake there leaks data or loses it. There are two hosted projects, **test** (test data,
try anything) and **live** (the real site). They never share data: each keeps its own pages, members and events.
Writing a migration, a data migration or deploying an Edge Function, step by step: the skill write-migration.

## Critical rules

- **A migration pushed by hand** (CLAUDE.md: they follow the branch) that no branch has makes every later `db push`
  refuse ("Remote migration versions not found").
- **The Supabase CLI is linked to live.** Never rely on the link: pass `--db-url` or `--project-ref`, and read the ref
  in the output before you confirm.
- **`supabase config push` applies changes without asking** in its default output. Preview with
  `--output-format text` and answer `n`. It would also switch Discord sign-in off on test, where it is switched on by
  hand (`config.toml` keeps it off for the local database).
- **RLS is the only real protection.** A check in React (a hidden button) only shapes the screen. The secret key never
  reaches the browser or a `NEXT_PUBLIC_` variable.
- **The repository is public.** Project refs, database addresses, passwords and test accounts stay in `.env.local` and
  the GitHub environments, never in a tracked file.

## What Supabase does, and what we do

| Supabase does it (do not rebuild it) | We do it |
| --- | --- |
| Discord login, sessions, token refresh, the `auth.users` table | Decide which tables exist |
| A REST API for every table: `getSupabase().from('x').select()` | RLS policies on every table |
| A typed client generated from the schema | Nothing: GitHub writes the types (`npm run db:types` if you need them sooner) |
| File storage with policies; scheduled jobs (`pg_cron`); realtime | A pgTAP test for every policy and SQL function |
| The Edge Functions runtime | Edge Functions only for secrets and outside APIs (a Discord bot, Ko-fi) |

- Read with a plain select on a table guarded by RLS.
- Write an SQL function (RPC) only when a write has several steps that must succeed together, or needs a check RLS
  cannot express.
- Check the shape of JSON in a column in one place: the editor file of what a page stores (blocks, menu bar, footer;
  `content-blocks.md`); for a column that only one SQL function writes, that function (`submit_form_message()` for
  `form_messages.fields`); or else the database, with a check that calls a small SQL function
  (`are_post_figures_valid()` on `posts.figures`), so a wrong shape is refused at the save.
- In an Edge Function, check `error` where you call Supabase (`const { data, error } = await …; if (error) throw
  error;`); in `src`, a query ends in `.throwOnError()` (`dashboard-pages.md`, "A data file"). No
  helper layers around the client.
- One migration per change, named after what it does (`20261201000000_create_events.sql`), with a header comment that
  says what it changes and why. The reason for a security rule (who may read, write or call it, why a right is not
  given, why a function runs as its owner) goes on the object itself with `comment on`, so `supabase/database/` shows
  it beside the definition, and a migration that drops and makes the object again writes it again; a rule on the files
  cannot carry one (Supabase owns `storage.objects`), so its reason goes on the column that holds the file's path.
- **How the database is now** stands in `supabase/database/`: a file per table, function and type, `storage.sql` for who may do
  what with the files, `jobs.sql` for what runs by itself. Read there, not in the migrations.
- That folder and `src/types/database.types.ts` follow from the migrations: the workflow "Database files" adds them to the pull
  request. Never edit them by hand.

## Tests

- pgTAP, locally: `colima start`, `supabase db start` (only the database), `supabase test db`. pgTAP cannot run against
  a hosted project: its runner sits in a Docker container that cannot reach the pooler.
- Docker, and the Supabase CLI with it, needs the socket of the colima profile whose `colima status -p <profile>`
  prints a "docker socket" line (`colima list` may show more than one as running): set `DOCKER_HOST` to that value.
- `supabase test db` from a folder the virtual machine cannot see (colima shares the home folder, not `/tmp`) finds 0
  files and still exits 0: read the number of files and tests it prints, not its exit code.
- There is no seed. Every test file is one transaction that rolls back and makes all its own rows, Home included (the
  database refuses Home without its menu bar and footer). A test never assumes rows a migration does not make.
- A test goes in a file of its subject, never in a new file per migration: beside the tests of the same table or
  function, or, for a table or function without tests yet, in `supabase/tests/<subject>.test.sql`, which that test
  starts when there is none. `<subject>` is the subject's folder in `src/modules`, followed by the part it is about when
  the subject's files have one (`events_roster`, `messages_mail`); its other files start with that name and `_`. The
  tests of what removes old data across every subject go in files that start with `data_removal`.
- A test that makes people or signs in reads the shared helper on the line after `begin;`: `\ir test_people.psql`. It
  makes everyone before anyone signs in, as only the database owner may write `auth.users`:
  `select pg_temp.make_member('handle');`, with a rank, an internal role or a name only when a check needs one
  (`make_member('handle', 'yakuza')`, `make_member('handle', internal_role => 'editor')`). Then
  `pg_temp.sign_in('handle')`, `sign_out()`, `as_anon()` and `as_service()` choose who runs what follows, and
  `pg_temp.member_id('handle')` finds a member whoever is signed in.
- A file with several groups of checks builds what they share once, takes `savepoint shared_setup;` and rolls back to
  it after every group but the last, so no group sees another's rows. When one fails, read the list of failed tests:
  pgTAP's own closing line counts only the last group.

## Trying things with data

- `npm run dev` with `LOCAL_DEV=true` works on the test project. The steps are in the README, "Start".
- The route tests (`e2e/`) run on the local Supabase (`supabase start`) and make their own members and pages.
- Test accounts exist only in the test project. Their addresses and password never go into anything that is in git.

## Adding a table, a column or an Edge Function

- **A table**: one migration with the table, `revoke all` and the grants it needs, and its RLS policies; a pgTAP test for
  every policy. A table with one row per row of another (one per post, one per event, one per member) keeps the column
  that names that row out of the update grant, so an upsert that writes over a row is refused. When colleagues share
  that row, its save adds it only when it is missing (`upsert` with `ignoreDuplicates`), then updates the columns a
  member may change with `.select(…).single()`, so a row removed in between fails the save (`saveAddress` in
  `eventDraft.ts`, `savePartnership` in `posts.ts`).
- **A column**: the migration with its pgTAP test, the column in the `select` and in the save of its data file, and the
  field on the screen.
- **An Edge Function**: `supabase/functions/<name>/index.ts`, its `verify_jwt` with the reason in `supabase/config.toml`,
  and, when the browser calls it, the call in a data file. A message from outside (a webhook) is laid beside a JSON
  Schema in its folder, in the words of `scripts/schemaWords.mjs` (`kofiPayment.schema.js`), after the check of who
  calls; it refuses only a form the function cannot read, and its test beside it (`kofiPayment.test.ts`) runs in
  `npm test`. Its name goes in the `FUNCTIONS` list of the workflow of each
  project that runs it (`deploy-directadmin.yml` for test, `migrate-live.yml` for live), and GitHub deploys it after the
  merge (README, "Checks and deploy"). Its secrets are set by hand per project (`reference/projects.md` of the skill
  write-migration).

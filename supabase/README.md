# supabase/

The database of the site and the dashboard, its tests, and the Edge Functions. You change the database in one way
only: a new file in `migrations/`. `database/` shows the database as those files leave it, and is written for you.

| Folder or file | What it is | Who writes it |
| --- | --- | --- |
| `migrations/` | Every change to the database, one file per change. A database runs each file once, in the order of the number at the front of its name. Of this folder, only these files change the tables, functions and rights of the test and live databases. The first file holds every change up to `20261228140000` at once and the second the rows a new database needs; the 185 files they replaced are in git under the tag `migrations-before-squash` (`git show migrations-before-squash:supabase/migrations/<file>`). | You |
| `database/` | How the database is now: one file per table, function and type, to read. | `npm run db:files`, and GitHub on a pull request with a migration |
| `tests/` | The database tests (pgTAP): who may read, add, change or call what, and what a function does. Each file starts with the subject it tests, such as `events.test.sql` and `events_roster.test.sql`; many go on with the name of the change they were first written for, such as `cons_add_convention_colour.test.sql`. `test_people.psql` is the helper that makes test members and signs them in. | You |
| `functions/` | The Edge Functions: small TypeScript programs that run on Supabase, for what needs a secret or an outside service (Discord, Ko-fi, mail, push, starting a deploy). One folder per function; the top of its `index.ts` says what it does and who calls it. `_shared/` holds what several of them use, and `.env.example` names their secrets. These are not the SQL functions: those are in `database/`. | You |
| `config.toml` | How the local Supabase on your computer is set up and, per Edge Function, whether Supabase checks the caller's sign-in before the function runs (`verify_jwt`). | You, rarely |
| `cli-version` | The version of the Supabase CLI that GitHub uses. Install the same one. | You, when it is upgraded |
| `.gitignore` | What git leaves out of this folder, such as `.temp/`, where the CLI keeps its own state on your computer. | You, rarely |

## Reading `database/`

Every file starts with a line that says it is written for you. A change you make in one is undone the next time the
files are written, and the check "database" on the pull request fails on it.

`npm run db:files` (`scripts/writeDatabaseFiles.mjs`) writes the files from the local database. The Supabase CLI writes
the files in `schemas/` and `cluster/`; the script adds `storage.sql` and `jobs.sql`, which the CLI leaves out, puts the
indexes of each table in a fixed order, and writes a right on a list of columns the way the database gives it.

| Where | What is in it |
| --- | --- |
| `schemas/public/tables/` | The tables the site and the Edge Functions read and write through the API. A file shows, from the top: the columns, the indexes, the triggers, the rules for which rows someone may see or change (policies), the comments, row level security switched on, the checks and keys, and last the rights (`GRANT`). |
| `schemas/public/functions/` | The SQL functions in the schema `public`. The site calls them as `.rpc('name')` in a data file, and an Edge Function calls some with the secret key; the `GRANT` at the end says who may call it. |
| `schemas/public/types/` | The types, nearly all lists of fixed values (enums), such as the ranks of a member in `member_rank.sql`. |
| `schemas/private/` | What nobody may call or read through the API: the helpers of the policies, triggers and jobs (`functions/`), and tables only functions of the database read and write (`tables/`). `schema.sql` makes the schema and says who may use it. |
| `schemas/auth/tables/users.sql` | The triggers we put on Supabase's own table of accounts, such as the one that links a new Discord sign-in to its member. |
| `cluster/extensions/` | Extensions of the database, such as `pg_cron`, which runs the jobs. Not every extension stands here: `pg_net`, with which the database calls an Edge Function, does not. |
| `storage.sql` | The folders for files (buckets), and who may read, add, change or remove a file in them. |
| `jobs.sql` | What the database runs by itself at set times. |

The comments (`COMMENT ON …`) say what a table, column, function or policy is for, and why a right is given or not.
Read them before you change one.

What the files leave out:

- **Rows.** The rows the second migration adds, such as who may open which part of the dashboard (`module_access`),
  and everything the team adds in the dashboard. Buckets and jobs are rows too, in schemas of Supabase: the script
  writes them into `storage.sql` and `jobs.sql`.
- **The rights a new table or function gets by itself.** A file names every right a role has: what it does not name,
  that role may not do. But Supabase gives anon, authenticated and service_role some rights on a new table, and
  Postgres lets everyone (`public`) call a new function. The migrations took those away, so the files show nothing of
  them, and a migration that makes a table or a function takes them away itself (the recipes below).
- **The counters behind an identity column** (its sequence) and their rights.
- **Supabase's own schemas** (`auth`, `storage`), apart from the trigger and the file rules above.

## The local database

The tests and the types need the database on your computer. It runs in Docker, here through
[Colima](https://github.com/abiosoft/colima), with the
[Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started) in the version of
`cli-version`. Run every command on this page from the project folder, the one with `package.json`:

```bash
colima start                   # Docker, once after starting the computer
supabase db start              # the database only, built from supabase/migrations when it is not running yet
supabase migration up --local  # runs the files of supabase/migrations that the running database has not run yet
supabase db reset              # builds the database again from every file of supabase/migrations
supabase test db               # every test in supabase/tests
```

- `supabase db start` builds the database only when it is not running. When it runs, it says "Postgres database is
  already running." and adds nothing: a file you added then needs `supabase migration up --local`, and a file it ran
  already and you changed afterwards needs `supabase db reset`.
- `supabase test db` lists every test file with `ok` or the tests that failed (each with what it got, `have`, and
  what it expected, `want`), and ends with how many files and tests ran (`Files=…, Tests=…`) and `Result: PASS` or
  `Result: FAIL`. A file that stops at an error shows the error (`ERROR: …`) above its name. When Docker is not
  found, or it runs 0 files: `.claude/rules/database.md`, "Tests".
- A local database built before the 185 migrations were folded into the first two files still lists those 185 as the
  migrations it ran, so `supabase migration up` refuses a new migration there: rebuild it once with
  `supabase db reset`.
- `npm run db:files` and `npm run db:types` write `database/` and the types (`src/types/database.types.ts`) while the
  database runs. Run `npm run db:types` when code reads what you changed, because `npm run check` reads the types;
  otherwise you need them only to see the result before the pull request has it (below).

## Three recipes

Each has a new file in `migrations/` and a test:

- The file's name is a date and time as 14 digits, later than the newest file in `migrations/`, then what it does, in
  English with `_` between the words: `20270105120000_count_only_open_events.sql`. One change per file.
- It starts with a few lines (`-- …`) that say what it changes and why, in words a newcomer follows.
- Its checks go beside the other tests of the same table or function (`grep -l <name> supabase/tests/*.sql` finds
  them), in the file of its subject: `.claude/rules/database.md`, "Tests", says which file that is, and how a test
  makes its rows and signs someone in. Raise the number in `select plan(…)` near the top of that file by the checks
  you add.

### Change what a function does

1. Find the function in `database/`: its file has its name, in `schemas/public/functions/` or
   `schemas/private/functions/`. It shows the function as it is now, with its comment and who may call it.
2. Make the new file in `migrations/`.
3. Write the whole function in it again: copy its `CREATE FUNCTION` statement from its file (not the first line, the
   comment or the grant), make `CREATE FUNCTION` into `create or replace function`, and change the body. Keep its
   name, its arguments and the type of its answer: then its rights and its comment stay as they are.
4. Does the type of its answer or the name of an argument change? Then `create or replace` is refused. Does the type
   or the number of its arguments change? Then `create or replace` makes a second function beside the old one. In
   both cases the function has to be dropped and made again, which also drops its rights and its comment. Postgres
   refuses the drop while a policy, a check, a default or a trigger uses the function
   (`ERROR: cannot drop function … because other objects depend on it`). `grep -rl '<name>(' supabase/database` finds
   those and the functions that call it; `grep -rln "rpc('<name>'" src supabase/functions` finds the code that calls
   it. Write, in this order: a drop of each policy, check, default or trigger that uses it;
   `drop function <name>(<types of its arguments>);`, `create function …`,
   `revoke all on function <name>(<types>) from public, anon, authenticated, service_role;`, a
   `grant execute on function <name>(<types>) to <role>;` for each role its file names in a `GRANT`, and its
   `comment on function` again; then each policy, check, default or trigger you dropped, made again as its table's
   file shows it. A function or code that calls it with the old arguments changes with it.
5. `supabase migration up --local`, then `supabase test db`. A check that no longer holds fails: change it in its
   file. Not every such check names the function, because a test may try it through another function that calls it.
6. Add a check of what you changed (above), and run `supabase test db` again.
7. The pull request (below).

### Add a table

1. Make the new file in `migrations/`.
2. Write in it, in this order:
   1. `create table public.<name> (…)`, with a line (`-- …`) above each column whose name does not say what it
      holds;
   2. `alter table public.<name> enable row level security;`
   3. `revoke all on table public.<name> from public, anon, authenticated, service_role;`, which takes away the rights
      a new table gets by itself;
   4. a `grant` for each thing a role may do: on the whole table (`grant select on public.<name> to authenticated;`)
      or only on the columns it may write (`grant insert (a, b), update (b) on public.<name> to authenticated;`);
   5. a `create policy` for each rule of who may read, add, change or remove which rows;
   6. an index on each column rows are looked up by: `create index on public.<name> (<column>);`
   7. `comment on table public.<name> is '…';`: what it holds, who may do what, and why.

   A table with one row per row of another table (one per event, one per member) needs more in its grants and its
   save: `.claude/rules/database.md`, "Adding a table, a column or an Edge Function". A function that a policy, a
   check, a default or a trigger of the table calls goes in `private`, followed by
   `revoke all on function private.<name>(<types>) from public, anon, authenticated, service_role;`. One that a
   policy, a check or a default calls then gets `grant execute on function private.<name>(<types>) to <role>;` for
   each role whose reads or writes call it, because those run as whoever reads or writes; a trigger's function needs
   none.
3. A check for every policy (above): that who may, can, and that who may not, cannot.
4. `supabase migration up --local`, then `supabase test db`.
5. The pull request (below). The site reads and writes the table through a data file
   (`.claude/rules/dashboard-pages.md`, "A data file"), with the types `npm run db:types` writes for it.

### Add a column to a table that has rows

On test and live a table may have rows, where on your computer it has none. A migration that works on an empty table
can stop at the first row there.

1. Open the table's file in `database/schemas/public/tables/`: its columns, its checks (`CHECK`), its comment and, at
   the end, its rights.
2. Give the table a row on your computer, so your migration meets one there too. With the database running, and
   before you add your file: `supabase db query --local "select count(*) from public.<table>"` says whether it has
   rows; when it has none,
   `supabase db query --local "insert into public.<table> (<columns>) values (<values>)"`, with every column that
   may not be empty and has no default, and values its checks allow. Leave out a column `GENERATED … AS IDENTITY`:
   it numbers itself. A column with a `FOREIGN KEY` (near the end of the file) needs the `id` of a row in the table it
   `REFERENCES`: give that table a row first, the same way. The row stays in your local database until
   `supabase db reset`.
3. Make the new file in `migrations/`.
4. The column:
   - It may be empty, or every row gets the same value: one line,
     `alter table public.<table> add column <name> <type>;`, with `default <value> not null` at the end when every
     row gets that value.
   - It may not be empty and each row needs its own value: add it empty, fill it, then forbid empty. In one line the
     migration stops at the first row.

     ```sql
     alter table public.<table> add column <name> <type>;
     update public.<table> set <name> = <its value, from the row's other columns>;
     alter table public.<table> alter column <name> set not null;
     ```

   - A check on what it may hold goes with it in `add column`:
     `add column short_name text check (char_length(trim(short_name)) between 1 and 12)`.
5. Who may read and write it. The `GRANT` lines at the end of the table's file say how the table gives its rights:
   - a right on the whole table (`GRANT SELECT ON public.<table> TO authenticated`) holds for the new column at once;
   - a right on a list of columns (`GRANT INSERT (a, b) …`, `GRANT UPDATE (a, b) …`) does not: give it for the new
     column to each role that may write or read it (an Edge Function works as `service_role`), such as
     `grant insert (<name>), update (<name>) on public.<table> to authenticated;`;
   - a role that may read the whole table but must not read the new column needs its right on the table made into a
     list of the other columns: `revoke select on public.<table> from <role>;` and
     `grant select (<every other column>) on public.<table> to <role>;`.

   Then `comment on column public.<table>.<name> is '…';`: what it holds, and who reads and writes it.
6. Its checks (above): that a role that may write it can, and one that may not, cannot.
7. `supabase migration up --local` runs your file on the table with its row, and
   `supabase db query --local "select <name> from public.<table>"` shows what the row got. Then `supabase test db`.
   A column that may not be empty and has no default must now be given by every insert: a test file that adds a row
   to the table without it stops there, with `ERROR: null value in column "<name>" … violates not-null constraint`;
   give it the column.
8. The code. `npm run db:types` writes the column into `src/types/database.types.ts`.
   - `grep -rln "from('<table>')" src supabase/functions` finds the data files and the Edge Functions that read and
     save the table: add the column to the `select` (a `select('*')` has it already) and to the save, and its field
     to the screen.
   - `grep -rl "<table>" supabase/database/schemas/*/functions` finds the SQL functions that name the table: one that
     adds rows to it (`insert into`) and must fill the new column changes in your file, as "Change what a function
     does" says.
   - `npm run check` says where a type in a data file no longer fits, such as an insert that misses a column that may
     not be empty (`Property '<name>' is missing`). It does not check the Edge Functions or the SQL functions: go
     through those yourself.
9. The pull request (below).

### The pull request

- `npm run check`, then the pull request into `develop` (the project README, "How we work").
- On a pull request with a migration, GitHub writes `database/` and the types for you when they do not match yet, in
  a commit of its own: pull it before you push again, and its checks wait for a click (the project README, "Checks
  and deploy"). It also builds a new database from every migration to run every test.
- When `develop` gets a newer migration while yours waits, give yours a later number before the merge: a database
  refuses a migration numbered before the newest one it ran.
- What the merge does to the test and the live database: the project README, "Checks and deploy".

## More

- The rules of the database (RLS, what never to do on the hosted projects, how a test is written):
  `.claude/rules/database.md`.
- An Edge Function: `.claude/rules/database.md`, "Adding a table, a column or an Edge Function". A change to stored
  pages (a data migration) and the two hosted projects: the skill `.claude/skills/write-migration/`.

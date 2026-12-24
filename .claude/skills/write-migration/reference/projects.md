# The two Supabase projects

## Which is which

| | Test | Live |
| --- | --- | --- |
| Name | "DAC website testdata" | the live project |
| Ref | the first part of `TEST_SUPABASE_URL` in `.env.local` | the first part of `LIVE_SUPABASE_URL` |
| Database address | `TEST_DATABASE_URL` in `.env.local` (the session pooler) | `LIVE_DATABASE_URL` |
| Site | https://test.dutchanimecommunity.nl, from `develop` | https://dutchanimecommunity.nl, from `main` |

- Always use the session pooler: the direct address `db.<ref>.supabase.co` is IPv6-only, and this network has no IPv6.
- The GitHub environments that hold each database address for the workflows: README, "Checks and deploy".

## Reading `.env.local`

- `.env.local` cannot be `source`d in zsh (bad substitution). Read one value with
  `grep '^TEST_DATABASE_URL=' .env.local | cut -d= -f2-`.
- GitHub Actions has no `.env` file: the workflows read repository secrets and the two environments.

## Asking a project what it holds (read-only)

- Migrations it has and lacks: `supabase migration list --db-url "$(grep '^TEST_DATABASE_URL=' .env.local | cut -d= -f2-)"`
  (`LIVE_DATABASE_URL` for live).
- Edge Functions deployed, with their version: `supabase functions list --project-ref <ref>`.
- Rows (pages, members): a `select count(*)` in a read-only transaction (`set transaction read only`), for instance with
  the `pg` package from the scratchpad. `psql` is not installed.

## What each project needs to work

These are the parts that are set by hand, outside the migrations. Check them with the commands above, not from memory.

- **Discord sign-in** is switched on by hand in the test project (see the `config push` trap in
  `.claude/rules/database.md`).
- **Edge Functions** with their secrets (the list of secrets is in `.env.example`, "Edge Function secrets"):
  - `trigger-deploy` starts the deploy workflow after something is published: test builds from `develop`, live from
    `main` (`DEPLOY_SITE`). Publishing and the nightly job build the site this way.
  - `send-push` sends the push notifications.
  - `mail-sync` keeps every mailbox in its secrets and "Berichten › Mail" in step every minute, both ways: new mail,
    read, archive (the server's Archive folder) and deleted (the server's Trash); it sends the answers and puts them in
    Sent. It writes to the mailboxes, so the test project's secrets must name a mailbox kept for testing only before
    mail-sync is deployed there; mail-attachment, mail-sync and mail-image are deployed together, after the migration.
  - `mail-attachment` fetches a file of a mail from its mailbox when someone opens it; it reads mail-sync's secrets.
    It also fetches the pictures inside a mail's text (`cid:`), when the mail is shown.
  - `mail-image` fetches a picture from the web that a mail shows, so the member's browser never asks its sender's
    server; it needs no secrets.
  - `discord-sync`, `kofi-webhook` and `amelia-webhook` exist in the repository; check which project runs them.
- **The Vault** of a project holds `supabase_url` and `supabase_secret_key`, so the database can call `trigger-deploy`
  and `send-push`. Without them the scheduled jobs and publishing do nothing there.
- **Live before go-live:** live gets its pages in its own editor, Home first (with its menu bar and footer), then the
  rest. A migration never brings them from test.

## Deploying an Edge Function

GitHub deploys them after the merge (README, "Checks and deploy"); which names, see the recipe "An Edge Function" in
`.claude/rules/database.md`.

- Whether the platform checks a JWT follows `[functions.<name>] verify_jwt` in `supabase/config.toml`. Functions called
  by the database or by an outside service (with the secret key, or Ko-fi's token) have it off and check the caller
  themselves.
- Nothing deletes a function on a project. When one goes from the repository, its name goes from `FUNCTIONS` too; it
  keeps running on the project, the run's summary names it, and it is deleted with
  `supabase functions delete <name> --project-ref <ref>`.
- A deploy GitHub did not do (the README says when) is done by hand:
  `supabase functions deploy <name> --project-ref <ref> --use-api`. `--use-api` bundles on Supabase's side; without it
  the CLI needs Docker (Colima) and fails with "failed to open eszip".
- By hand, deploying or deleting writes to a hosted project, so the owner approves it at that moment (CLAUDE.md,
  "Environment").

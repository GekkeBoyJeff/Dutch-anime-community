---
name: testing-with-data
description: Explains how this project is tried and tested with real data — the test and live Supabase projects, the LOCAL_DEV switch in .env.local, the test accounts per role, Storybook for UI, and the pgTAP database tests — and the traps around them. Use before running the site or dashboard against data, pushing migrations, changing .env files, signing in as a test role, running supabase CLI commands, or when the user says testdata, mock, seed, testproject, live, LOCAL_DEV, Supabase, migratie, "lokaal testen".
paths:
  - .env*
  - supabase/**
---

# Testing with data

The owner wants one simple place to try things: no mock server, no Express, no seed file to keep in sync. There are two
hosted Supabase projects and Storybook, and that is all.

## Critical rules

- **Writing to either hosted project (test or live) needs the owner's approval at that moment.** An approval for one
  action does not cover the next.
- **The Supabase CLI is linked to LIVE.** Never rely on the link for the test project. Always pass `--db-url` or
  `--project-ref` explicitly, and read the ref in the output before confirming.
- **`supabase config push` in its default JSON output applies changes without asking.** To preview, add
  `--output-format text` and answer `n`.
  - It would also switch Discord sign-in **off** on the test project: `config.toml` has Discord off for the local
    database, and the owner switched it on by hand in the test project.
- **Never create `.env.development.local`**: Next.js reads it before `.env.local` and it overrules the switch.

## The switch

`LOCAL_DEV` at the top of `.env.local` picks the project for `npm run dev` and `npm run build`:
- `true` = the test project "DAC website testdata" (ref `xajvolainfgocrvdsyry`, eu-west-1);
- `false` = live (ref `qwzvjgqdamsruyaaqubg`, eu-central-1).

How it works:
- `${…}` expansion in `@next/env` fills `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` from the
  `TEST_…` or `LIVE_…` block. No code is involved.
- The nested `${${PROJECT}_…}` form is not in the Next.js docs. Re-test it after a big Next.js upgrade.
- `.env.local` cannot be `source`d in zsh (bad substitution). To read one value, use
  `grep '^TEST_DATABASE_URL=' .env.local | cut -d= -f2-`.
- The deploy (GitHub Actions) has no `.env` file: it sets the two variables from secrets.

## What to use for what

| To check | Use |
| --- | --- |
| how a component or block looks, with any data | Storybook (`npm run storybook`), args only |
| a page or dashboard screen with real data and roles | the dev server against the test project (`LOCAL_DEV=true`) |
| RLS policies and SQL functions | pgTAP: `colima start`, `supabase db start` (only the database is needed), `supabase test db`. CI runs the same steps |

Notes:
- **Test accounts live only in the test project's database**, one per rank and internal role. Their addresses and
  their password are in `.env.local` (`TEST_ACCOUNT_PASSWORD`), never in code or git: the repository is public.
  - In `next dev` on localhost, the sign-in page has a small e-mail + password form for them.
  - Discord sign-in works on the test project too.
  - Never write a test account's address list or password into code, a story, a skill or a doc that goes into git.
- **pgTAP cannot run against the hosted test project.** The test runner runs in a Docker container, and it cannot
  resolve the pooler host.
- **There is no seed.** Every test file is one transaction that rolls back, and it makes all its own rows, Home
  included. A fresh database holds no rows at all: a test that needs Home makes it, with a menu bar and a footer (the
  database refuses Home without them).
- A new test must never assume rows that a migration does not make.

## Database addresses

- The direct `db.<ref>.supabase.co` address is IPv6-only, and this network has no IPv6.
- Use the session pooler, with user `postgres.<ref>`: test `aws-1-eu-west-1.pooler.supabase.com:5432`, live
  `aws-0-eu-central-1.pooler.supabase.com:5432`. Both are in `.env.local` as `TEST_DATABASE_URL` and
  `LIVE_DATABASE_URL`.
- Push to the test project with
  `supabase db push --db-url "$(grep '^TEST_DATABASE_URL=' .env.local | cut -d= -f2-)"`. Run it with `--dry-run`
  first.

## State on 30 Nov 2026

- **Test:** all 43 migrations, the old seed data (pages, events, test accounts) and the auth settings from
  `config.toml`. Discord is switched on by hand. Since 30 Nov the Edge Functions `trigger-deploy`, `send-push` and
  `mail-sync` run there with their secrets (`DEPLOY_SITE=test`), and the Vault holds `supabase_url` and
  `supabase_secret_key`: publishing builds the test site, and so does the nightly job; mail-sync copies the real mailbox
  contact@ every minute. discord-sync, kofi-webhook and amelia-webhook are not deployed.
- **Live:** all 43 migrations (the last pushed on 30 Nov with the owner's go-ahead), but no rows: no pages, no
  members. No Edge Functions are deployed there yet; only the VAPID secrets of send-push are
  set. The vault holds no deploy secrets yet, so the scheduled jobs (the nightly build and the rest) do nothing there. Stored
  data exists only in the test project, so renames are still cheap.
  - Before go-live, live needs its pages: Home first, with its menu bar and footer, then the rest.

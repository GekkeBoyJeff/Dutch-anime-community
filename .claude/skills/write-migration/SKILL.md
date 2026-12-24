---
name: write-migration
description: Writes a Supabase migration for this project step by step — a table with its RLS policies and pgTAP tests, a data migration that rewrites stored pages when a block or prop changes, the generated types — checks what a hosted project holds, and says how an Edge Function is deployed. Use when creating or changing a table, policy or SQL function, renaming a content block or a stored prop, deploying an Edge Function, or when the user says migratie, tabel, RLS, policy, pgTAP, datamigratie, Edge Function.
---

# Writing a migration

The rules for the database (migrations never pushed by hand, RLS, naming, tests, the CLI traps) are in
`.claude/rules/database.md`; read it first if it is not loaded yet. This skill is the order of work.

## A new table, or a change to one

1. **The migration:** one file in `supabase/migrations/`, dated after the newest file there, named and headed as
   `database.md` says. A table comes with its RLS policies in the same file.
2. **The tests:** a pgTAP test for every policy and SQL function, run locally (`database.md`, "Tests").
3. **The files that follow from it**, while the local database runs: `npm run db:types` and `npm run db:files`, then
   `npm run check`.
4. **Merge it** with `/commit-and-merge`. When step 3 was forgotten, GitHub adds the files itself. The pull request's
   "database" check builds every migration in a fresh database and runs the tests; the merge into `develop` brings it
   to the test project, and the merge into `main` to live after the owner approves. If `develop` got a newer migration
   while yours waited, give yours a later date first: `db push` refuses a migration dated before the newest one a
   database already ran.

## A change to stored pages

A renamed block, or a prop renamed, removed or reshaped (`content-blocks.md`, "Changing what is stored"): the
rules, the template and how to check the result are in `reference/data-migration.md`.

## Before you rely on what a project holds

Ask it, read-only; never assume. The commands (migrations, functions, rows), what each project needs to work, and how
to deploy an Edge Function: `reference/projects.md`.

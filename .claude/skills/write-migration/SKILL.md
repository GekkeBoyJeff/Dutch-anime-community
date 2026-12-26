---
name: write-migration
description: Writes a Supabase migration for this project step by step — a table with its RLS policies and pgTAP tests, a data migration that rewrites stored pages when a block or prop changes, the generated types — checks what a hosted project holds, and says how an Edge Function is deployed. Use when creating or changing a table, policy or SQL function, renaming a content block or a stored prop, deploying an Edge Function, or when the user says migratie, tabel, RLS, policy, pgTAP, datamigratie, Edge Function.
---

# Writing a migration

The rules for the database (migrations never pushed by hand, RLS, tests, the CLI traps) are in
`.claude/rules/database.md`; read it first if it is not loaded yet. This skill is the order of work.

## A new table, or a change to one

Follow `supabase/README.md`, "Three recipes", step by step: the recipe that fits (a function, a table, a column), or
for another change (a policy, a right) the file and its test that every recipe starts with, and "The pull request".
Then merge it with `/commit-and-merge`.

## A change to stored pages

A renamed block, or a prop renamed, removed or reshaped (`content-blocks.md`, "Changing what is stored"): the
rules, the template and how to check the result are in `reference/data-migration.md`.

## Before you rely on what a project holds

Ask it, read-only; never assume. The commands (migrations, functions, rows), what each project needs to work, and how
to deploy an Edge Function: `reference/projects.md`.

---
name: write-stories
description: The rules for writing Storybook stories in a project. They cover which states get a story, the imports, play functions, and mocks for network requests and modules.
---

Prerequisites:

1. Storybook must be installed in the project. Invoke the `/storybook-init` skill to set up Storybook, but only if the user explicitly invoked this skill and approves a Storybook installation.
2. Storybook must be 11.0 or later. An 11.0 prerelease (`11.0.0-alpha.x`, `-beta.x` or `-rc.x`) or a canary build (`0.0.0-pr-*`) also counts. Treat a request to set up or install Storybook as approval to perform any required Storybook upgrade. For other requests, invoke the `/storybook-upgrade` skill only after the user explicitly approves an upgrade.

Run every Storybook CLI command from the package where Storybook is installed (in a monorepo often a leaf package such as `packages/ui`).

Run `npx storybook skills write-stories` in a command of its own, without `head` or `tail`, before you write a component or a story, and follow its output: the rules for the stories of this project, with its imports, `play` functions, and mocks.

In this project a page, and a part that loads as soon as it is drawn, have no story (`.claude/rules/components.md`, "Stories"); what a story's component asks the database, such as a search after typing, is answered by Mock Service Worker. Where that output says to mock with `beforeEach({ msw })` and never `parameters.msw`, this project does the opposite: a story is data, so it lists its handlers in `parameters.msw`, and a story replaces the list it inherits from its meta as a whole. `.storybook/preview.jsx` loads the addon with `mswLoader` from `msw-storybook-addon/csf3`, which reads them. Where that output says to leave `title` out of a new story file, this project keeps it: every story file sets `title` after its folder (`Dashboard/Members/<Name>`), because `storySorts` in `.storybook/main.js` orders by it and its first word says where the story stands (`.claude/rules/components.md`, "Stories"). Where it asks a `play` function for every interactive component, this project writes one only to show a flow the args cannot (a form that saves), never to test what a basic already does, such as a dialog closing on "Annuleren" (CLAUDE.md, "Tests"). The rest is in `.claude/rules/components.md`, "Stories".

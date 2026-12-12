# Sync the mail both ways

**Status:** built (12 December 2026): the migration `sync_mail_both_ways` with its pgTAP tests, mail-sync split into
`folders.ts`, `serverChanges.ts`, `dashboardChanges.ts` and `answers.ts`, mail-attachment reading the mail's own
folder, and "Verwijderen" in "Berichten › Mail". The merge brings only the migration and the dashboard to test: Edge
Functions are deployed by hand. Deploying mail-sync and mail-attachment (together) waits for step 0 (the test mailbox)
and the owner's approval at that moment. Reviewed twice by the architecture-reviewer; the second review's fixes are in
(answers-only conversations stay, folders' starting points stored before anything moves, every folder listed before
anything counts as gone, archive followed by moves into or out of Archive only). Not checked here: a Deno type check of
the functions (no Deno on this machine), so the first deploy is also their first full compile.

**Checked in ImapFlow 2.10.0's types (12 December 2026, `dist/esm/types.d.ts` and `imap-flow.d.ts`):** `fetch` takes
`changedSince` (CONDSTORE); `status()` returns `uidValidity` and `highestModseq`; `append()` returns the new `uid` and
`uidValidity` (with UIDPLUS); `messageMove()` returns a `uidMap`; `capabilities` is a map; `list()` gives `specialUse`
with its source (the server's flag, or a matched localised folder name), which settles finding Archive and Trash;
`getMailboxLock()` takes `readOnly`. `uidValidity` and `highestModseq` are `bigint`: they go to the database as text.
QRESYNC reports vanished mail only as `expunge` events, which is why the plan does not use it.

## Why

mail-sync is a one-way copy today: it fetches new mail from each mailbox's inbox (read-only, by `last_uid`) and sends
the team's answers over SMTP. Answers never reach the mailbox on the server, reading or archiving in the dashboard
changes nothing there, and changes in webmail change nothing in the dashboard. The team wants the dashboard and the
mailbox to show the same mail, and the two-year retention period to hold in both places.

## The shape

### What the database keeps per mail

- **Where it is on the server:** `mail_messages.folder_id` (references `mail_folders`) and `imap_uid`, unique per
  folder (`unique (folder_id, imap_uid)` replaces `unique (mailbox_id, imap_uid)`: UID 5 in the inbox and UID 5 in Sent
  are different mails). A composite key `(mailbox_id, folder_id) → mail_folders (mailbox_id, id)` makes the database
  guarantee that a mail's folder belongs to its own mailbox.
- **What the server had at the last run:** `is_seen_on_server`. Per mail, the server changed when its flag differs from
  that base, the dashboard changed when `read_at is not null` differs from it. The difference is the work list; no
  queue or "changed" flags are needed for read and archive.
- **The folders:** `mail_folders` (mailbox, path, role: inbox, sent, archive, trash; `uid_validity`, `last_uid`,
  `highest_modseq`, message count). The path of each role is found once (by its special-use flag where the server has
  one, else by the name the first test run shows) and stored, not searched for every run. `mailboxes.last_uid` goes
  after the new function runs (a later migration), so the deploy order can never break a run.

### The run, per mailbox

One session per mailbox per run (`withMailServer` in `_shared/mailServer.ts`: connect, work, log out; each caller takes
the lock of the folder it needs). A lease on `mailboxes` (`syncing_until`, claimed with one update) keeps two runs from
working on one mailbox at once, so an answer is never sent twice.

1. **Check each tracked folder** with one `STATUS (UIDVALIDITY UIDNEXT MESSAGES HIGHESTMODSEQ)`. All four as stored:
   nothing changed, skip it (most minutes).
2. **A changed UIDVALIDITY** (the server rebuilt the folder): one database step empties `imap_uid` of every row in that
   folder, stores the new value and resets `last_uid`. Rows without a UID are never moved and their files answer
   "gone"; step 4 finds them again by Message-ID. A made-up Message-ID (`<imap-…>`, for mail without one) carries the
   UIDVALIDITY, so it never matches a different mail after a rebuild.
3. **Pull** what the server changed:
   - flags since the stored modseq (CONDSTORE; required: without it the mailbox answers `error`);
   - vanished mails: `UID SEARCH ALL` per changed folder, compared in one SQL function that deletes the rows not in
     the list (so PostgREST's row limit never cuts the list);
   - archive: a conversation is archived exactly when its inbound mails are in Archive. A mail moved to Archive in
     webmail archives its conversation, and the next push brings its other mails along; moved back, it un-archives.
4. **New and moved mail:** only the inbox brings in new mail. In Archive and Sent, a new UID whose Message-ID is stored
   relocates that row (an update, so no "Nieuwe mail" notification); an unknown one is left alone. Relocations come
   before vanished, so a mail moved in webmail is never dropped and imported again.
5. **Push** what only the dashboard changed: read and unread (`\Seen`), archive and un-archive (move to Archive or back),
   and the removal queue. MOVE and UIDPLUS are required (without MOVE a move would be a copy plus an expunge); with
   UIDPLUS a move returns the new UID at once.
6. **Send** waiting answers, then **append** each to Sent (`\Seen`). The raw message is built before sending (Message-ID
   and Date fixed), so the same bytes are sent and appended, also when a later run appends one a failed run sent
   ("sent, not in Sent yet" is its own step).
7. **Update the base** (`is_seen_on_server`, locations, modseq).

When both sides changed the same mail in one minute: read wins over unread, and the server's folder wins over the
dashboard's archive state (my call; the case is rare and either choice is safe).

### Deleting

- **"Verwijderen" in the dashboard** (decided): a delete policy on `mail_conversations` for whoever may use the mailbox
  (`can_use_mailbox`), `useDeleteConversation` in `src/data/messages/mail.ts`, its item in `MailPage` beside
  `buildChangeItems(…)` (not in the save forms share), its MSW answer in `MailPage.stories.tsx`.
- **The removal queue** `mail_server_removals (mailbox_id, folder_id, uid, uid_validity)`, filled by an `after delete`
  trigger on `mail_messages` (`security definer`, only for a row with a UID). It holds no personal data. The nightly
  clean-up's rule 7 reaches it through the cascade, so retention reaches the server without code of its own. mail-sync
  moves each to Trash only while its UIDVALIDITY still matches, then empties the row. A delete that lands while a move
  is under way finds no row for the new location, so mail-sync queues that location itself.

### mail-attachment

It opens the row's folder read-only and compares `uid_validity` with the stored one; a mismatch answers `gone`, so it
can never hand over a part of a different mail. `mail_folders` gets the same select policy as `mailboxes`
(`can_use_mailbox`), so one embedded select gives the path and UIDVALIDITY.

### Grants

`service_role` has only named columns today. The migration grants it: update of `read_at`, `folder_id`, `imap_uid`,
`is_seen_on_server` on `mail_messages` (it deletes mail only through `remove_vanished_mail`); update of `archived_at` on `mail_conversations`; what it needs on
`mail_folders`; select and delete on the queue. Values that may be BigInt in ImapFlow (`uidValidity`,
`highestModseq`) go to the database as text.

### The first run on live

- **Deploy order:** mail-attachment and mail-sync together, right after the migration reaches the project. The old
  mail-attachment reads every file from the inbox, so once the new mail-sync moves a mail to Archive it would hand over
  a part of a different mail; the new one answers "gone" until mail-sync's first run stored each folder's version. Mail
  the old mail-sync fetches between the migration and the new deploy is found again by its Message-ID at the first run.
- **What the first run removes:** each folder is matched whole by Message-ID once, so a mail moved to Archive in webmail
  before this change is found there (and its conversation archived). A mail the dashboard keeps that is in none of the
  inbox, Archive or Sent on the server any more (deleted in webmail, or moved to a folder of its own) leaves the
  dashboard at the first run, with a conversation that lost its last mail that came in.
- Answers sent before this change are not appended to Sent (the migration marks them).
- Conversations already archived move their mails to Archive in the first minutes, 25 a run.
- The first run takes the server's flags as the base; read on either side counts as read, and the same run marks on
  the server what only the dashboard had read.
- "Verwijderen" between the migration and the first run is moved to Trash all the same: the Trash list accepts a UID
  stored before mail-sync first read the folder's version (a rebuild empties the list).

## Files

- New migration: `mail_folders`, the columns on `mail_messages` and `mailboxes`, the queue and its trigger, the delete
  policy on `mail_conversations`, the grants, the SQL functions (UIDVALIDITY reset, delete vanished), the backfill
  (existing inbound rows get their mailbox's inbox folder; answers get none).
- `supabase/functions/_shared/mailServer.ts` (`withMailServer`), `mail-sync/index.ts`, `mail-attachment/index.ts`, with
  their headers rewritten (they promise "nothing on the server changes" today).
- `src/data/messages/mail.ts`, `src/materials/dashboard/messages/MailPage/MailPage.tsx` and its story,
  `src/types/database.types.ts`.
- pgTAP: a test file for the queue, the policies, the uniqueness and every new SQL function.

## Tests and trying it

- **pgTAP:**
  - deleting a conversation as its holder queues every message with a location, with its UIDVALIDITY;
  - the clean-up queues the mails of an old conversation;
  - nobody else can delete a conversation or touch the queue;
  - `mail_folders` reads only for who may use the mailbox;
  - the same UID may sit in two folders, never twice in one;
  - the UIDVALIDITY reset and the delete-vanished function.
- **On the test project, with a dedicated test mailbox only** (question 4), with the owner's approval at that moment:
  1. deploy; a missing MOVE, UIDPLUS or CONDSTORE shows in the run's answer (status error, with the names), and the
     folders it found or made are in `mail_folders`;
  2. go through each case once and check the database and webmail after the next run:
     - read and unread on each side, and on both at once;
     - archive and un-archive on each side;
     - a new mail in an archived conversation;
     - "Verwijderen";
     - webmail moves a mail to Archive, to Trash and to another folder;
     - an answer, and an answer whose append fails;
     - opening a file of an archived mail;
     - one night of the clean-up with a back-dated conversation;
  3. only then live.

## Decided by the owner (12 December 2026)

1. **Deleting in the dashboard:** "Verwijderen" comes on a conversation; it removes it from the dashboard and moves its
   mails to the server's Trash.
2. **Archiving:** archiving moves the mails to the server's Archive folder (made and subscribed when it is missing);
   un-archiving moves them back; moving a mail to Archive in webmail archives it in the dashboard.
3. **The server's Trash:** 30 days, set by the owner on the mail server (DirectAdmin, or Hosteiland); nothing to build.
4. **The test mailbox:** the test project reads the real mailboxes today. Step 0, before anything that writes is
   deployed to test: the owner makes a mailbox only for testing and sets only that one in the test project's
   `MAIL_ADDRESS_n`; the real mailboxes stay on live. Afterwards the copies of real mail in the test database are
   removed (asked at that moment: test should hold test data only).
5. **Mail the database does not know** (mail from before mail-sync first saw a mailbox, mail sent from webmail, other
   folders): mail-sync moves mail older than two years to Trash every night, with a date search per folder, so the
   period holds for the whole mailbox.
6. **Sent:** answers stay in Sent when their conversation is archived (as in any mail client); archiving moves only the
   incoming mails. Mail sent from webmail is not imported: the dashboard shows conversations that came in. Sent is
   read like the other folders (its new UIDs, by Message-ID) so an answer put there by a run that stopped before it
   stored the UID is found instead of put there twice; only mail the dashboard knows is matched.
7. **A conversation whose incoming mails are all gone** (deleted in webmail) is deleted at the next run, its answers
   included (they stay in Sent on the server).

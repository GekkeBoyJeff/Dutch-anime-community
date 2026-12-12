# Remove old personal data after its retention period

**Status:** approved by the owner (12 December 2026). Moderation changed the same day (migration
keep_moderation_while_in_server, decision 9): rules 11–15 below are replaced by "kept while the member is in the server
or banned, and five years after they left". Branch 1 built and reviewed: the functions, the Edge Function
remove-expired-files, the screens that handle a missing member or receipt, and the notifications that go once read
(the list shows only unread ones, without the "Voor jou"/"Alles" switch: the owner's choice). Next: the Edge Function
deployed to test, then the dry run on live and branch 2 (the schedule).

## Why

The privacy statement will name how long each kind of personal data is kept (AVG art. 5(1)(e) and 13(2)(a)). Today
nothing deletes personal data on a schedule; only a push subscription whose app is gone disappears. What the page
promises must actually happen, so a nightly job removes what is past its period. The owner chose the periods and the
way a member is forgotten on 12 December 2026.

## What the database holds, and what that means

- `members` holds **everyone in the DAC Discord server** (Amelia's member file, matched on the Discord ID), not only
  the people who signed in to the site. Most rows never had a site account.
- Supabase Auth does **not** update `auth.users.last_sign_in_at` when a session is refreshed (checked on test: a sign-in
  on 10 December, a refresh on 12 December). A member signed in through the installed app can stay signed in for
  years. "Last active" is therefore the newest of `last_sign_in_at` and that user's last `auth.sessions.refreshed_at` /
  `updated_at`; an empty date never counts as old.
- When `members.auth_user_id` becomes empty, two triggers already run: `cancel_signups_of_deleted_account` (the sign-ups
  go and every spot passes to the waiting list) and `clear_bank_details_of_deleted_account`. The new functions use
  them instead of doing the same again.
- Foreign keys with no delete action refuse a delete: `discord_actions.warn_id` / `ban_id`, `member_links.ticket_id`,
  `mail_messages.conversation_id`. In one transaction a single refusal stops every rule, every night, so the
  migration fixes the keys themselves (below).
- `expense_claims.receipt_path` and `expense_claims.member_id` are `not null`, and the claim screens assume both.
- The audit log refuses every change (`refuse_audit_log_change`). Only the table owner can delete from it at all.
- Deleting a note or a member link writes an audit step with the signed-in member as actor (`log_note_removed`,
  `log_moderation_step`); deleting warns or bans writes nothing. The nightly job has no signed-in member.
- The audit log copies a warn's or ban's reason into its details, so a ban lives on there until its step is 2 years
  old (rule 18). The privacy page says so.
- Files: receipts are in the private bucket `receipts`; card banners in the public bucket `card-banners` (removed by
  the dashboard before `delete_my_account()` today). SQL cannot delete storage objects; the Storage API can.
- Mail: mail-sync is a one-way copy today. The owner chose a real two-way sync, in a plan of its own after this one.

## Two ways a member leaves

- **Removing a site account** (`private.remove_site_account(member)`): internal roles first (while the row is still
  linked, so the audit log keeps who did it), then notifications, notification settings, push subscriptions, the
  profile, card and banner path, then `auth_user_id` to empty (the two triggers above run), then the Auth user. The
  person stays a member of the Discord server, with their Discord name. Used by rule 1.
- **Forgetting a member** (`private.forget_member(member)`): removing the site account, plus what the owner chose:
  - **kept, with the Discord ID, while their own rule allows:** warns, bans, notes, member links (keeping a banned
    person out is a compelling reason, AVG art. 17(3) and 21(1), also after a deletion request);
  - **made anonymous** (the link to the member cleared, the row stays): scans and the sign-ups of events that ended
    (the counts stay), survey answers (`survey_responses.member_id`, so the results stay);
  - **kept for the money records:** claims, until rule 10 clears their link;
  - **deleted:** staff and roster rows, survey participation, Ko-fi name links;
  - the Discord name wiped and `deleted_at` set, as `delete_my_account()` does today.
  Used by `delete_my_account()` (which keeps its "only yourself" check and calls it) and by rule 2.

`cancel_signups_of_deleted_account` then cancels only the sign-ups of events that have not ended (the waiting list
moves up); those of ended events stay, anonymised.

## The rules

"Over" means what the database already uses in five places: `not event.is_weekly and coalesce(event.ends_at,
event.starts_at) < now() - <period>`. A weekly event keeps its sign-ups as long as it exists (decision 7). Dates use
`(now() at time zone 'Europe/Amsterdam')::date`, as `end_expired_posts` does. An empty date never counts as old.

| # | What | Old when | What happens |
| --- | --- | --- | --- |
| 1 | A site account | last active (above) more than 2 years ago | `remove_site_account` |
| 2 | A member | `in_server` false and `last_seen_at` more than 2 years ago (an empty `last_seen_at` never matches) | `forget_member` |
| 3 | Badge scans | `scanned_at` more than 2 years ago | the member link cleared (the counts per event stay) |
| 4 | Sign-ups and the waiting list | the event over more than 1 year | a sign-up keeps its row without the member (the count stays); a place on the waiting list is deleted |
| 5 | Staff, staff days, roster entries, withdrawals, the packing list | the event over more than 1 year | `staff` rows deleted; the rest cascades (an event's packing list belongs to its staff, so it goes) |
| 6 | Survey answers | `closes_on` more than 1 year ago | the member link and a given Discord name cleared, `survey_participants` deleted; the anonymous answers and `response_count` stay |
| 7 | Contact form and mail | `form_messages.created_at` / `mail_conversations.last_message_at` more than 2 years ago | deleted (mails and attachment rows cascade); the two-way sync carries it to the server later |
| 8a | A Ko-fi supporter's name on an income | `incomes.received_on` more than 2 years ago | the name replaced by a fixed text; amount and date stay (the supporter tier that reads this name goes with it) |
| 8b | A Ko-fi name's link to a member | `kofi_names.linked_at` more than 2 years ago | deleted |
| 9 | A claim's bank details | the claim is paid or rejected | `iban` and `account_holder` cleared |
| 10 | Receipts, and a claim's member | 2 years after the end of its money year (`costs.spent_on`, `expense_claims.receipt_date`), only paid or rejected claims | the file removed (Storage API), `receipt_path` cleared; the claim keeps amount and description, its member link is cleared |
| 11 | Warns | `counts_until` more than 1 year ago | deleted (their Discord actions cascade) |
| 12 | Bans | lifted | deleted (their Discord actions cascade) |
| 13 | Notes | `created_at` more than 2 years ago | deleted, without a new audit step |
| 14 | Tickets | `closed_at` more than 2 years ago | deleted (participants cascade; a member link loses the ticket) |
| 15 | Member links | `created_at` more than 2 years ago | deleted, without a new audit step |
| 16 | Notifications | read (`read_at` set) | deleted; an unread one stays until it is read, or until the account goes |
| 17 | The hourly IP counters (`private.form_submissions_by_ip`, `private.survey_answers_by_ip`) | more than an hour old | deleted, so "an hour" is true without a new submission |
| 18 | The audit log | `created_at` more than 2 years ago | deleted (last, so the steps of this run's deletes are young) |
| 19 | A forgotten member's row | `deleted_at` set, `in_server` false, and nothing refers to it any more | deleted, Discord ID and all; the foreign keys decide (`exception when foreign_key_violation`), so no second list of the columns that point at it. While someone is in the server, Amelia would make the row again, so it stays |

## How

**Branch 1: the functions, without a schedule.** One migration:
- the keys: `discord_actions.warn_id` / `ban_id` `on delete cascade`, `member_links.ticket_id` `on delete set null`,
  `mail_messages.conversation_id` `on delete cascade` (constraint names checked in `pg_constraint`);
- `null` allowed, with `on delete set null` where it points at `members`: `scans.member_id`, `signups.member_id`,
  `expense_claims.member_id`, `expense_claims.receipt_path` (the submit policy still refuses a new claim without a
  receipt, because `null like …` is not true);
- `cancel_signups_of_deleted_account` only for events that have not ended;
- `private.remove_site_account()`, `private.forget_member()`, and `delete_my_account()` calling `forget_member()`;
- `refuse_audit_log_change` allows a delete of a row older than two years (`if tg_op = 'DELETE' then if
  old.created_at < now() - interval '2 years' then return old; …`; nested, because OLD is empty for TRUNCATE). No
  hidden setting: only the table owner can delete there at all;
- `log_note_removed` and the link branch of `log_moderation_step` return early when nobody is signed in (today a note
  or link is only removed by someone signed in; the comment says that is the assumption);
- `private.remove_expired_data()` (security definer, `search_path = ''`, no grants): one statement per rule, all or
  nothing, returning how many rows each rule removed (`get diagnostics`) as `jsonb`;
- two RPCs for the service role only: one lists the files past their date, read from `storage.objects` (receipts of
  rule 10; banners in the folders of members with `deleted_at` set), so a night that fails halfway simply tries again;
  one clears `receipt_path` / `card_banner_path` only where the file is really gone.

Code in the same branch:
- the Edge Function `remove-expired-files` (`withSupabase({ auth: 'secret' })`, like mail-sync): it lists, removes
  through the Storage API, and clears;
- `[functions.remove-expired-files] verify_jwt = false` in `config.toml`;
- `npm run db:types`;
- the claim screens (ClaimPage, ClaimPanel, ClaimsPage, ClaimsPrint) show a fixed line when the receipt is gone, and
  "Verwijderd lid" when the member is;
- the notifications (decided by the owner: "weg zodra gelezen"): `loadNotifications` loads only unread ones, so a
  read one leaves the bell and the "Meldingen" page at once; one without a link (`href` empty) is marked read once
  the bell or the page has shown it; rule 16 deletes the read ones at night.

The function is deployed by hand to test and to live, with the owner's approval at that moment
(write-migration, `reference/projects.md`): a merge does not deploy functions.

**Done on test (12 December 2026, with the owner's approval):** the Edge Function deployed; a dry run inside a block
that ends in an error (so everything rolls back) would have removed 1 lifted ban, 2 IBANs of finished claims, 3 read
notifications and 1 old counter, and nothing stayed changed.

**On live:** live gets both branches together, when `develop` is merged into `main`, so the dry run on live happens
right after that merge, during the day, before the first run at 03:00 UTC, with the owner's approval at that moment.
Until then this holds as written for one project:

**Before the first run on live, with the owner's approval at that moment:** a backup once live holds real data (decision
8), then `begin; select private.remove_expired_data(); rollback;`: the counts per rule, and for rules 1, 2 and 14 the
rows themselves. Migrations started on 20 November 2026, so on the first night only dates from outside can match
(Amelia's `last_seen_at`, Ticket Tool's `closed_at`). A rolled-back run should send no pg_net request (unverified;
checked on test first).

**Branch 2: the schedule.** pg_cron at 01:30 UTC (02:30 Dutch time in winter, 03:30 in summer, so always before the
site is built again at 04:00) runs `remove_expired_data()`, then queues the call to `remove-expired-files` through
Vault and pg_net (`private.request_expired_files_removal()`, as `request_mail_sync` does), in one command.

**Tests (pgTAP)**, run the way cron runs (no signed-in member):
- per rule: a row just inside its period stays, one just past it goes (or loses its member, for rules 3, 4, 6 and 10); a second run removes nothing more and does not
  fail;
- one row in every table the job touches, among them:
  - a warn and a ban with their Discord actions;
  - a ticket a link points at;
  - a conversation with mails and attachments;
  - a merged yellow warn with its red, and one on its own;
- events: no `ends_at`, a weekly event, a day just inside;
- rule 1:
  - a fresh session with an old `last_sign_in_at` stays;
  - an empty date stays;
  - a moderator who gave warns loses the site account without a key error;
  - an upcoming sign-up passes to the waiting list;
  - the person keeps their Discord name;
- rule 2: an empty `last_seen_at` stays, and so does someone in the server;
- forgetting keeps warns and bans with the Discord ID, anonymises scans, past sign-ups and survey answers, deletes the
  rest; `delete_my_account.test.sql` passes unchanged;
- the audit log:
  - a step 2 years minus a minute old refuses deletion;
  - update and truncate still refuse;
  - the job writes no `note_removed` / `link_removed`, while a member removing a note still does;
- files:
  - the list holds only paid or rejected claims and costs past their money year whose file exists, and the banners of
    forgotten members;
  - the clear RPC refuses a path whose file still exists;
  - a claim without a receipt is still refused;
- rows under other rules stay: a standing ban, an open claim's receipt, the bank details of a claim approved but not
  yet paid;
- permissions: nobody but the owner can run the job; only the service role can call the two RPCs; the cron job exists
  with its schedule and command (branch 2);
- a fixed list of the foreign keys that point into the tables the job deletes from (read from `pg_constraint`), so a
  later migration that adds one fails in CI instead of every night;
- the counts the function returns.

**The privacy page** names exactly these rules.

## Decided by the owner (12 December 2026)

1. A member who never signed in is forgotten once they left the server and Amelia has not seen them for 2 years.
2. Forgetting keeps what has a purpose (moderation, money), anonymises what is only a count (scans, sign-ups, survey
   answers), and deletes the rest.
3. Survey answers stay, anonymous.
4. Mail becomes a real two-way sync, in a plan of its own after this one.
5. A claim keeps its amount for the year overview; its bank details go once paid or rejected, its receipt and member
   link 2 years after its money year.
6. A notification goes once it is read: clicked in the bell, or, without a link, shown in the opened bell.
7. A weekly event keeps its sign-ups as long as the event exists; they go with it.
8. Live holds only mock data for now, so the backup before the first live run is not needed yet. Once live holds real
   data, an export comes before the first run and before any later change to these rules.
9. Moderation (warns, also once they no longer count, notes, tickets, account links, lifted bans) stays while its member
   is in the server or has a ban that holds, and five years after they left; a ban that holds always stays. One
   function says it (`private.moderation_is_kept()`); a ticket goes five years after it closed when nobody in it is
   kept. This replaces rules 11–15.

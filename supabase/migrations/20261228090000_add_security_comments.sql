-- Puts the reason behind each security rule on the object it guards, as a comment in the database itself: who may
-- read, write or call a table, column, policy, function or trigger, why a right was never given, and why a function
-- runs with its owner's rights and what it checks in its place. Until now that reason stood only in the comments of the
-- migrations that built the object, spread over many files; a comment on the object stays with it and shows in
-- supabase/database/ beside its definition. Nothing else changes: no table, row, right or function body. Run a second
-- time, it sets the same words again. A rule on storage.objects cannot carry a comment, because only Supabase's own
-- role owns that table: the reason behind the rules of a bucket stands on the column that holds the paths of its files.

-- Access: who may open which module of the dashboard, and the log of what changed.

comment on schema private is
	'The helpers of the policies and triggers, and the tables no client may reach. It is not one of the schemas the Data API exposes, so nobody calls a function here over HTTP; authenticated and service_role have USAGE only so their policies and functions can call the helpers from inside the database, and anon has none.';

comment on function private.current_member_id() is
	'The id of the signed-in member, or null, which most policies ask. Security definer so the lookup never depends on the policies on members, which ask it themselves through access_level(); its search_path is empty, so no look-alike table can stand in for members. Policies run as the signed-in member, so authenticated may execute it.';

comment on table public.module_access is
	'The access per module for every rank and every internal role: the RLS policies that go by module access (through access_level()), the menu and the buttons all read it, so a change here works at once. Only Beheer reads the table itself and the browser has no write grant, so from the browser a cell changes only through save_module_access(); everyone else reads their own access through my_access() and what their internal roles open through my_role_access(). Berichten has no cells (module_access_has_no_messages): may_open_messages() is its access.';

comment on table public.member_internal_roles is
	'The internal roles a member holds on top of their rank. The policies let Beheer with edit access give and take them, always under its own name (granted_by is not in the insert grant), and let only the oyabun give or take web_developer, because a web developer adds and removes the pages of the site and approves what goes live. Removing a site account (remove_site_account(), through delete_my_account() or the nightly clean-up) takes away all of that member''s roles past these policies, web_developer included.';

comment on table public.audit_log is
	'The changes of module access and internal roles, the moderation steps (warns, bans, notes and links), and from money, events, content and surveys only a claim paid, an event or post published, a page version approved and a survey sent; for the Logboek of Beheer and Leden. Rows come only from the log triggers of this database, which run as their owner: no role has an insert, update or delete grant, and refuse_audit_log_change() refuses every change and every removal of a step younger than two years, so the log proves what happened. No foreign keys on purpose, so a step outlives the members it names.';

comment on function private.access_level(public.dashboard_module) is
	'The access the signed-in member has to one module, none when nobody is signed in. The RLS policies that go by module access ask this, so a change in module_access works at once, and authenticated may execute it because policies run as the signed-in member; rules that go by a role or a mailbox ask their own helper instead, such as is_web_developer() or can_use_mailbox(). Security definer so it may call member_access_level(), which no role may execute itself.';

comment on function private.member_access_level(bigint, public.dashboard_module) is
	'The access any member has to one module: for Berichten the rule of may_open_messages(), for every other module the highest cell of their rank and their internal roles. Security definer so it reads the rank and roles of any member, past the policies that show a member only their own rows. Only other functions call it, as their owner, so no role may execute it.';

comment on function private.fixed_access(public.member_rank, public.internal_role, public.dashboard_module) is
	'The cells of the access table that nobody may change, or null for a cell Beheer sets: Start and Jij are edit for every rank and none for every internal role, and the oyabun keeps edit on Beheer. Nobody may take away their own Beheer, so nobody may take the oyabun''s either: otherwise someone else with edit on Beheer could lock the oyabun out of the one place only they can act in.';

comment on function private.protect_fixed_access_cells() is
	'Trigger on module_access that keeps the fixed cells (fixed_access) as they are and every cell in its place, whoever inserts, updates or deletes a row: save_module_access() for Beheer or a migration, since no role has a write grant on the table. A cell may change its access, never its rank, internal role or module, and a fixed cell can be neither changed nor deleted row by row; a TRUNCATE fires no row trigger, so this one does not stop it.';

comment on function private.keep_own_manage_access() is
	'Trigger on member_internal_roles that refuses taking away a member''s own role when that role is what gives them edit access to Beheer. It is security invoker on purpose: current_user is then the role of the request, so only a removal by the signed-in member through the browser is checked, and the functions of this database that remove roles for a good reason (deleting an account) run as their owner and pass.';

comment on function private.refuse_audit_log_change() is
	'Trigger that keeps the audit log append-only, also for the database owner: every update and truncate is refused, and a delete only passes for a step older than two years, which the nightly clean-up removes. No role has a delete grant on audit_log, so only the owner can delete at all and the age is the only check needed.';

comment on function private.log_internal_role_change() is
	'Trigger that writes a step in the audit log when an internal role is given or taken away. Security definer because nobody may insert into audit_log directly; the log triggers are the only way in.';

comment on function private.log_module_access_change() is
	'Trigger that writes a step in the audit log for every changed cell of the access table, whoever changes it. Security definer because nobody may insert into audit_log directly; the log triggers are the only way in.';

comment on function private.notify_internal_role_given() is
	'Trigger that tells a member about an internal role they were given and the modules it opens for them. Security definer because nobody may insert notifications directly.';

comment on function public.save_module_access(jsonb) is
	'Changes cells of the access table for Beheer with edit access, all together or none, and lets only the oyabun change what web_developer opens. A function and not an update policy, because one check needs what RLS cannot express: after all the changes the caller must still have edit access to Beheer. Security definer because the browser has no update grant on module_access.';

comment on function public.my_access() is
	'The signed-in member''s access to every module, for the menu and the buttons, which only shape the screen: the policies still decide what is allowed. Security invoker, because access_level() does the lookup and this needs no other rights.';

comment on function public.my_role_access() is
	'The modules each internal role of the signed-in member opens, with when the role was given. Security definer because only Beheer reads the access table; it returns only the cells of the caller''s own roles, never what another member or role has.';

comment on function private.is_web_developer() is
	'Whether the signed-in member holds the internal role web_developer, which only the oyabun gives. The policies and functions that let only a web developer add or remove pages, approve a page, give mailboxes or change DAC''s closing ask this; policies run as the signed-in member, so authenticated may execute it.';

-- Cons: the conventions, their people, documents, mail and Informatie.

comment on table public.convention_contacts is
	'The people around a convention: someone at the con, with their organisation, e-mail, phone and note, or a member of DAC with what they do there. The people at the con are contact data, so in this table only Cons with edit access reads them; list_mail_organisations() gives who may answer mail only the organisation and e-mail of contacts that have both, with one name and role per pair, and the notice of a new mail from a contact names their organisation. Read access to Cons reads only the rows of members of DAC, which hold no organisation, e-mail, phone or note (convention_contacts_member_check), because a member is reached through DAC itself.';

comment on table public.convention_agreements is
	'What was agreed with a convention, for Cons alone. A line is written once, under the name of whoever writes it: written_by comes from its default and is not in the insert grant, and there is no update or delete grant, so together the lines are the history of what was agreed.';

comment on table public.convention_mail_addresses is
	'The addresses and whole domains whose mail belongs to a convention, for Cons with edit access alone, because who wrote to DAC is contact data. A table of its own and not a column of conventions: everyone who reads a convention would read such a column, and RLS cannot hide a column.';

comment on table public.convention_documents is
	'A file of one edition of a convention, in the private bucket convention-documents, which the dashboard opens through a signed link that works for a short while: a contract or an invoice is not for everyone. Cons reads every document; the event team and the staff of its edition read only one marked is_for_staff.';

comment on column public.conventions.logo_path is
	'The logo in the public bucket convention-logos, which only Cons with edit access fills and empties. An SVG is allowed there because the dashboard shows a logo only as a picture, in which a script never runs.';

comment on policy "The event team and Cons add to an edition's Informatie" on public.edition_practical_parts is
	'A row that changes a part of the convention must name a part of this edition''s own convention, so an edition never changes the Informatie of another convention.';

comment on function private.is_convention_staff(bigint) is
	'Whether the signed-in member is on the staff of one of the convention''s editions. Security definer, like is_con_staff(), so it reads the editions and their staff whatever the caller may see of them; the policies on conventions and their Informatie ask it as the signed-in member.';

comment on function private.touch_practical_part() is
	'Trigger on the parts of a convention''s Informatie: who changed a part last and when come from the database, whatever the browser sends.';

comment on function private.limit_convention_mail_addresses() is
	'Trigger that caps the mail addresses of a convention, which a check constraint cannot count. Security definer so it counts every row whoever inserts, and it locks the convention first, so two saves at the same moment cannot pass the cap together.';

comment on function private.remove_convention_documents() is
	'Trigger that removes the documents of every edition of a convention that is removed. Security definer because the caller may not see every edition (a draft con is hidden from Cons without edit access to Evenementen), and its documents must go as well; only who may remove the convention reaches it.';

comment on function public.list_cons_editors() is
	'The members who may change Cons and can sign in, for the choice of who keeps the contact with a convention, and only for Cons with edit access. Security definer because Cons may not read the members table; member_access_level() gives each member''s access the way every policy of Cons works it out.';

comment on function public.cons_people(bigint[]) is
	'The name and photo of the members a page of Cons names, because only Leden and Beheer read every row of the members table. Cons gets any member it asks for; the event team and the staff of an edition get only who keeps the contact with a convention they may read, or who last changed a part of its Informatie or of an edition''s Informatie they may see. Being among the contacts of a con does not give the event team or the staff a member of DAC this way.';

comment on function public.convention_edition_numbers(bigint) is
	'The staff, the scans and the costs of each edition of a convention, as two counts and a sum, for whoever may open Cons and only for editions whose event they may see. Security definer because a member with Cons may not read the staff, the scans or the costs themselves; it never hands out a row or a name.';

comment on function public.convention_mail(bigint) is
	'The newest 50 mail conversations of a convention that hold a received mail, found by its addresses, its domains and the e-mail of its contacts, for Cons with edit access; anyone else gets nothing. Security definer so that the caller also sees the conversations of a mailbox they may not use: the start of the newest mail comes only with a conversation whose mailbox the caller may use, the others show only who it is with, its subject, its mailbox and when.';

comment on function public.set_convention_mail_addresses(bigint, text[]) is
	'Makes the mail addresses of a convention exactly these, in one go. Security invoker: the policies on convention_mail_addresses decide, so only Cons with edit access changes them.';

comment on function public.set_convention_practical(bigint, text, jsonb) is
	'Saves the address of a convention and the parts of its Informatie at once. Security invoker, so the policies and column grants decide as for a plain update: only Cons with edit access, and it refuses (insufficient_privilege) before anything is written when the convention does not exist or the caller may not change it.';

comment on function public.set_edition_practical(bigint, jsonb) is
	'Saves what the Informatie of an edition changes from its convention, all at once. Security invoker, so the policies on edition_practical_parts decide who may, and refuse a part of another convention.';

-- Content: the pages, posts and media of the site.

comment on table public.pages is
	'The pages of the site. Only a web developer adds or removes one, because that changes the menu and the addresses, and Home is never removed. anon, which the build of the site reads with, sees only pages that are live, and no role may update a page: only approve_page_version() sets its live version and the settings that go live, so a page never goes live without a web developer.';

comment on table public.page_versions is
	'Every version of a page: the open one being edited or waiting, the live one and the ones before it. Inhoud with edit access writes a version while it is open, but its status is in no insert or update grant, so sending, approving and sending back go only through their functions; anon reads only the live version of a page, never a draft.';

comment on table public.media is
	'The photos and files the site uses, uploaded under Inhoud › Media. Only Inhoud reads and edits the rows and anon has no grant on them: the files are served from the public bucket media, and a page or a post holds the address of each photo it shows.';

comment on column public.media.path is
	'The path of the file in the public bucket media, under a random name, so a photo nobody used yet cannot be found without its path; or a file of the site itself, starting with /. It never starts with a scheme such as javascript: (media_path_check), because the site puts it in a picture.';

comment on table public.posts is
	'The posts of the site. anon reads only published posts, never a draft or an ended partnership, and the status, the address and who published are in no insert or update grant, so only publish_post() sets them and only the nightly end_expired_posts() ends a partnership. A photo never starts with a scheme such as javascript: and a partner''s link always starts with https:// (the checks on photo_path, photo_paths and partner_url), because the site shows them as a picture and a link.';

comment on table public.post_partnerships is
	'A paid partnership of a post: the partner pays DAC to place it. A table of its own, so the column grant keeps the amount from anon while the site still reads that a published post is one and its last day.';

comment on function private.check_page_version_change() is
	'Trigger on page_versions that guards what a version holds, whoever writes it, because the site shows it to every visitor. No block, menu bar or footer holds the key dangerouslySetInnerHTML, every text under a key that ends in url, href or src (in any case) or is logo, mascot, picture, poster or image is empty or starts with https://, http://, /, # or mailto: (in any case), and Home stays at / and on the site with its menu bar and footer. It also sets who changed the version last and when, whatever the browser sends.';

comment on function private.has_unsafe_link(jsonb, text) is
	'Whether a stored value holds, under a key that ends in url, href or src (in any case) or is logo, mascot, picture, poster or image, a text that is not empty and does not start with https://, http://, /, # or mailto: (in any case). A javascript: link would run code on the site, so check_page_version_change() refuses a version in which this finds such a text.';

comment on function private.is_page_address(text) is
	'Whether an address can be a page: / or lower-case words and numbers with a hyphen between them, in parts split by a slash, at most 80 characters, never /dashboard, /login, /voorbeeld, /e, /enquete, /account-verwijderd, /media, /downloads or /404 or anything under them, and nothing under /events/ or /nieuws/. The site keeps all of those but /e for its own pages and files: the dashboard, sign-in, the editor''s preview, the survey at /enquete, the page after deleting an account, the media and downloads folders, the 404 page and the pages of events and posts; /e has no page on the site and is refused as well. The checks on pages and page_versions call it while a web developer adds a page or an editor changes a version, so it runs as them and authenticated may execute it.';

comment on function public.approve_page_version(bigint, timestamp with time zone) is
	'Puts a version of a page live with its settings, for a web developer only: a waiting version, or an open one the web developer changed last themselves. When seen_at is given (when the web developer last saw the version), a version that changed after that is refused (PT409). Security definer because no role may write the status of a version or update a page.';

comment on function public.publish_post(bigint, text) is
	'Publishes a post or its changes, for Inhoud with edit access. No role may write the status, the address or who published directly, so publishing sets them here; end_expired_posts() also sets the status, to ended, when a paid partnership is over. A paid partnership becomes one sponsor income in Geld, kept up to date on every publish: edit access to Inhoud gives no right to write incomes, so this function writes it as its owner.';

comment on function public.content_people(bigint[]) is
	'The name, the photo and whether they hold the editor role, of the members Inhoud shows (who edited a page, who wrote a post, the web developer), for whoever may open Inhoud. Security definer because access to Inhoud gives no read on those rows: only Leden and Beheer read every member, only Beheer reads every role, and anyone else reads only their own. So Inhoud gets exactly the members it asks for through here.';

comment on function public.post_authors() is
	'Who published each published post, by the name the dashboard shows, for the build of the site. Security definer because anon may not read the members table; it gives only that name, and only for published posts.';

comment on function public.search_thanks_members(text) is
	'Finds members in the server by name or username, for the names under a thank-you post, for Inhoud with edit access only. Security definer because access to Inhoud gives no read on the members table. It gives only what the choice needs: the member id, the name and the username, of at most eight members.';

comment on function public.media_uses(bigint) is
	'The pages and posts that show one photo of the media library, for its removal in Inhoud › Media. It runs as the caller, so only who may open Inhoud reads the photo''s row and gets an answer; anyone else gets none.';

comment on function private.find_media_uses(text) is
	'The pages and posts that show a photo, by its path; a version a page replaced does not count. refuse_removing_used_media(), the rule on the files of the bucket media and media_uses() call it as the signed-in member, so authenticated may execute it, and its callers may open Inhoud, so they read every page, version and post through RLS.';

comment on function private.log_page_version_approved() is
	'Trigger that writes a step in the audit log when a version of a page goes live. Security definer because nobody may insert into audit_log directly; the log triggers are the only way in.';

comment on function private.log_post_published() is
	'Trigger that writes a step in the audit log when a post is published. Security definer because nobody may insert into audit_log directly; the log triggers are the only way in.';

comment on function private.request_deploy() is
	'Asks the Edge Function trigger-deploy to build and deploy the site, through pg_net after the commit. It reads the address and the secret key from Vault itself, so the key is in no file; without those entries (a local database) it does nothing.';

-- Data removal: what the nightly clean-up removes once its period is over.

comment on function private.remove_expired_data() is
	'Removes what is past its retention period, in numbered steps, all or nothing: a night that fails keeps the data one more day, and the next night tries again. pg_cron runs it as the database owner, and no role may execute it.';

comment on function private.request_expired_files_removal() is
	'Asks the Edge Function remove-expired-files to remove the files SQL cannot remove, after the nightly clean-up. It reads the address and the secret key from Vault itself, so the key is in no file; without those entries (a local database) it does nothing.';

comment on function public.list_expired_files() is
	'The files the nightly clean-up must remove that still exist: receipts past their period, every file left in card-banners and pictionary-pictures, files in convention-documents older than a day that no convention document points at, and files in mail-answer-files older than a day that no mail attachment points at. It is for the Edge Function remove-expired-files alone (service_role), which removes them through the Storage API because SQL cannot. It reads storage.objects, so a night that failed halfway finds the rest again.';

comment on function public.clear_removed_receipts() is
	'For the Edge Function remove-expired-files alone (service_role), after it removed files: a paid or rejected claim, or a cost, loses its receipt path when its file no longer exists and two whole money years have passed after the money year of its receipt (receipts_kept_from()).';

-- Events: events, sign-ups, the cons with their roster, and scanning at the stand.

comment on table public.events is
	'The events of DAC: meetups, cons and online events. A published event is for everyone signed in, and for anon (which the build of the site reads with) without who made it: the host comes through event_hosts(); a concept only for the event team. There is no delete grant, because removing goes through delete_event(), which first tells everyone on its list, and kind and slug are not in the update grant, so they stay as they were made.';

comment on column public.events.photo_path is
	'The photo in the public bucket event-photos, under a random name: anyone with its path can open it, so the photo of a concept stays hidden only because its path is in the concept''s row, which RLS keeps from everyone outside the event team. Only the event team uploads, replaces and removes these files.';

comment on table public.event_addresses is
	'The exact address of an event, in a table of its own so RLS can hide it: only a member with a spot (not on the waiting list) and the event team read it, and anon never does. An event without a row here has no address beyond its place.';

comment on table public.programme_items is
	'The parts of an event''s programme. anon reads the parts for visitors without host_member_id: the site shows the time and what happens, not who runs it; a part only for the staff is read by the event team and the con''s own staff alone.';

comment on table public.signups is
	'Who signed up for which event: with a spot, with an offer, or on the waiting list. Whoever is signed in and sees the event reads who comes, as on its page, so a row never holds the event''s exact address. There is no write grant: sign_up(), cancel_signup() and the functions that move the list write here, with the event locked while they count the spots so the last spot can only go to one member, and forgetting a member or the clean-up a year after the event is over takes rows away or takes their member out.';

comment on table public.con_editions is
	'The settings of one con: its roster, its stand and its ticket. A row is made and removed only with its event (the trigger create_con_edition), so there is no insert or delete grant; the event team changes the settings.';

comment on policy "The site reads the ticket of the cons it shows" on public.con_editions is
	'The build of the site reads as anon, so anon reads the two ticket settings of a con it may see and the event_id that ties them to its event (the column grant), and nothing else of it, such as the staff entrance.';

comment on table public.blocks is
	'One block of the roster of a con on one day. There is no write grant, so only generate_blocks(), for the event team, writes blocks.';

comment on table public.staff is
	'Who helps at a con: a member, or someone without an account as just a name. The event team and the con''s own staff read it (can_see_con()), and of the users only the event team adds and removes people. A row also goes when its member deletes their account or is forgotten, and a year after the con is over.';

comment on table public.staff_days is
	'Whether someone on the staff can come on a day of a con, read by the event team and the con''s own staff. There is no write grant, so only the functions of the roster write it.';

comment on table public.roster_entries is
	'Who stands in which block. While the event team deals out the roster (is_roster_hidden()), the staff does not read it, and only then does the event team take someone out by hand. There is no insert or update grant, so only the functions of the roster put someone in, each with the con locked and the block kept within the most per block, and choose_blocks() also follows the phase (roster_phase()), so that once the roster is fixed the staff only fills a block up to the fewest.';

comment on table public.roster_withdrawals is
	'A request from someone on the staff to leave blocks once the roster is fixed, read by who asked and by the event team, who decides. Only request_withdrawal() and decide_withdrawal() write it; who asked may remove their own request.';

comment on table public.staff_availability is
	'That someone on the staff passed on when they can come, the moment they did and their line for the event team, read only by them and the event team; the days and hours themselves stand in staff_days, which the con''s own staff also reads. Only pass_availability() adds or changes a row, and a row goes with its staff row.';

comment on table public.shift_asks is
	'An ask from the event team to fill one block. It says who stands where, so someone on the staff who was asked reads it only while the event team is not dealing out the roster; only ask_staff() and the trigger that closes a filled ask write it.';

comment on policy "Who brings a thing ticks it" on public.packing_list is
	'Only the member on the staff who brings a thing ticks it as packed or taken home: the event team does not tick a thing someone else brings. The column grant lets an update reach nothing but those two ticks.';

comment on table public.late_arrivals is
	'That someone on the staff arrives later at their shift, read by the event team and the con''s own staff, but not by the staff while the event team deals out the roster. Only report_late() writes it, and the line that comes with it is not kept here: it goes only into the notification to whoever made the event, so nobody else reads it.';

comment on table public.scans is
	'A member card scanned at a stand, or a visitor counted at a meetup: one visit. The event team and the con''s own staff read the scans of their con and a member reads their own; there is no write grant, so only the functions of the scanner count a visit or take one back.';

comment on function private.is_con_staff(bigint) is
	'Whether the signed-in member is on the staff of a con. Security definer so the policies on staff can ask it without running into their own policy, which would loop; policies run as the signed-in member, so authenticated may execute it.';

comment on function private.can_see_con(bigint) is
	'Whether the signed-in member may see the staff, roster and packing list of a con: the event team (edit access to Evenementen), or the con''s own staff. The policies of the roster ask it as the signed-in member.';

comment on function private.is_roster_hidden(bigint) is
	'Whether the event team is still dealing out the roster of a con: until the roster is sent, the policies hide roster_entries and late_arrivals from the staff.';

comment on function public.roster_phase(bigint) is
	'The phase of a con''s roster, which decides what the staff may change in it and when the event team may remind them; the dashboard asks it too, so the screen agrees with what those functions allow. Security invoker: it reads the con''s days and settings, which every signed-in member who sees the event may read.';

comment on function private.can_scan(bigint) is
	'Whether the signed-in member may scan at an event now: at a published con on one of its days, for whoever may change Apps or is on the con''s staff; at a published meetup from its first to its last day, for whoever may change Apps or the event team. The functions of the scanner ask it, and count, show or take back nothing for anyone else.';

comment on function private.count_visit(bigint, public.members, boolean) is
	'The one function that adds scans: it counts a visitor once per event, and says when they were counted. Only a scanned card shows the visitor''s favourite anime and whether they are banned: its code is secret, so the visitor is there; a banned member''s scan still counts.';

comment on function public.scan_member_card(bigint, uuid) is
	'Counts a visitor by the secret code behind their card''s QR (card_token), for whoever may scan at the event now (can_scan()). A banned member''s scan counts as well; the answer only says that they are banned.';

comment on function public.scans_per_hour(bigint) is
	'The visits counted per hour on each day of a con. Security invoker: the policy on scans decides which scans it counts, all of them for the event team and the con''s own staff, only their own for any other member.';

comment on function public.stand_visits(bigint[]) is
	'The number of stand visits of each con that is over, for someone signed in and only for cons they may see. Security definer because a member reads only their own scans unless they are on the con''s staff or the event team; it hands out only a number per con, never a row or a name.';

comment on function public.sign_up(bigint) is
	'Signs the signed-in member up for a published event: with a spot, or on the waiting list when it is full and has one. Anyone signed in may sign up, whatever their standing, so there is no check on bans. Security definer because nobody may insert signups directly; the event row is locked while the spots are counted.';

comment on function public.delete_event(bigint, text) is
	'Deletes an event for the event team, after telling everyone on its list that it does not go ahead. A function because there is no delete grant on events: the telling must come first.';

comment on function public.event_people(bigint) is
	'The names and photos of the people of one event: who signed up or waits, the hosts of its programme (of a part for the staff only to who may read that part) and who made it, only for someone signed in and only for an event the caller may see. Security definer because a member reads only their own row of the members table and only Leden and Beheer read everyone; who comes and who hosts is part of the event''s page, so this gives exactly those.';

comment on function public.search_hosts(text) is
	'Finds members by name or Discord handle, to pick the host of a programme part, for the event team only. Security definer because the event team may not read the members table.';

comment on function public.event_hosts() is
	'The member who made each published event, as the site shows them: their name, their rank and their card photo; a deleted account is left out. Security definer because anon may not read members; it returns these things only.';

comment on function public.who_goes(text[]) is
	'Who goes to the events the site shows: how many have a spot, how many spots are left, how many wait and whether there is a waiting list, the signed-in member''s own place (it only ever tells someone about themselves), and the first name and card photo of the first five members with a spot who have an account and turned that on (shows_in_who_goes). Security definer because anon may not read signups, members or whether an event has a waiting list; it returns these things only.';

comment on function public.con_staff(bigint) is
	'The names and photos of a con''s staff, for its Staff tab and roster, only for a con the caller may see as the event team or as its staff. Security definer because only Leden and Beheer read every row of the members table (any other member reads only their own), so this gives exactly that staff.';

comment on function public.save_con(bigint, public.event_status, jsonb) is
	'Saves a con and its parts all at once. It runs as whoever calls it, so the policies and grants of each table it writes decide who may. The blocks are the exception: generate_blocks() remakes them as its owner and itself refuses anyone without edit access to Evenementen.';

-- Me: the member's own card, their badges, and removing their account.

comment on column public.members.card_token is
	'The random code behind the QR on the member card, scanned at the stand: random, so nobody can guess another''s. It is in no grant, not even for Leden, because whoever knows it can present that card; a member reads their own through my_card_token(), and a removed site account gets a new one, which makes the old QR worthless.';

comment on column public.members.about is
	'The member''s own words on their card, which the public site shows for team members (team_members()), so only they change them: the column grant lets a signed-in user change this column, and the update policy allows it only on their own row. Removing their site account wipes them.';

comment on column public.members.shows_in_who_goes is
	'Whether who_goes() shows the member''s first name and card photo at the events they signed up for, on the public site. Off until the member turns it on, on their own row.';

comment on function public.my_card_token() is
	'The signed-in member''s own card token, for the QR on their card. Security definer because card_token is in no grant; it returns only the caller''s own token.';

comment on function public.my_badges() is
	'One row per con where the signed-in member''s card was scanned, for their badges. Security definer because a member may not read conventions; it gives only what a badge shows, and only about the caller.';

comment on function public.my_next_con() is
	'The first published con that has not ended and where the signed-in member was not scanned yet, for the badge they can get next. Security definer because a member reads conventions only with access to Cons, with edit access to Evenementen or on the staff of one of its editions; it gives only what a badge shows of that one published con, and reads the caller''s own scans only to skip the cons where they were scanned.';

comment on function public.delete_my_account() is
	'Account verwijderen under Jij: the signed-in member is forgotten (forget_member()). It takes no argument on purpose, so it can only ever delete the account of whoever calls it; security definer because a member may not do these steps themselves. An access token already handed out stays valid until it expires but belongs to no member any more, so every rule that asks for the member gives it nothing; it still reads what anyone signed in reads, such as published events.';

comment on function private.remove_site_account(bigint) is
	'Removes the site account of a member, with what belongs only to that account and the profile fields they wrote; the person stays a member of the Discord server, with their history. The internal roles go first, while the row is still linked, so the audit log names who did it, and a new card token makes the old QR worthless.';

comment on function private.forget_member(bigint) is
	'Forgets a member: their site account goes (remove_site_account(), which also gives up their spots at weekly and coming events and clears the bank details of their claims), their places on a waiting list and as staff go, and their scans, their signed-up spots at past events and their survey answers lose their name, so the counts and results stay. Warns, bans, notes, member links and claims stay under their own rules (keeping a banned person out needs the Discord ID); only functions of this database call it, as its owner.';

-- Members: who someone is, and moderation.

comment on table public.members is
	'One row per person from the DAC Discord server that the dashboard knows; the Discord ID is their identity, so warns, notes and bans stay on it when someone deletes their account. A member reads their own row and changes only their own profile fields (the update policy and the column grants). The secret key itself reads only id, discord_id and auth_user_id and changes only the rank and the Discord fields, which it brings from Discord; new rows come only from save_member_file(), which only the secret key may call, and from the sign-in trigger link_member_to_auth_user(), both running as their owner.';

comment on policy "Beheer reads every member" on public.members is
	'Beheer gives roles, so it sees who members are. Policies on one table add up, so this stands beside the policy that lets Leden read everyone; the column grants still keep card_token out of reach.';

comment on function private.link_member_to_auth_user() is
	'Trigger on auth.users that links a new Discord sign-in to the members row with that Discord ID, or makes one with rank member. The Discord ID is read from raw_user_meta_data, which a user can edit later, so it is trusted only here, at creation, and only when raw_app_meta_data (which only the Auth server writes) says the provider is Discord; an e-mail sign-up with a made-up provider_id is ignored.';

comment on function public.save_member_file(jsonb) is
	'For amelia-webhook alone (service_role): the people in the Discord server, matched on their Discord ID. It adds who is new and updates only the Discord fields of who is known; the rank, the member''s own profile fields and the wiped name of a deleted account stay. A function, so service_role needs no insert or update grant on the Discord ID itself, as an upsert through the Data API would.';

comment on function public.team_members() is
	'The team as their member cards show them on the public site: everyone with a rank above member or a role that builds the site, who has an account and is in the server. Never the supporter tier, which is public only on the Thank you wall by the member''s own choice, and never the treasurer role, which is not on the site. Security definer because anon may not read members, internal roles or scans; it returns only the card.';

comment on function private.is_in_team(bigint) is
	'Whether a member is in the team: a rank above member, or a role that builds the site (site_roles()); team_members() gives a card on the public team page only to those of them who also have an account and are in the server. Security definer so it answers for any member, past the policies of members and member_internal_roles: without Leden or Beheer access a signed-in member reads only their own member row, and without Beheer access only their own roles. Only team_members() calls it, as its owner, so no role may execute it.';

comment on function private.site_roles(bigint) is
	'The roles a member holds that build the site, editor and web developer, never another role such as treasurer. Only is_in_team() and team_members() call it, as the owner of the tables, so no role may execute it.';

comment on table public.discord_rank_roles is
	'Which Discord role gives which rank. No policy and no grant for the browser: only discord-sync and amelia-webhook read it, with the secret key.';

comment on table public.discord_actions is
	'The queue of DMs and bans that Amelia does in Discord, with the secret key: she reads it and marks an action done or failed, and nothing more. Nobody reads or writes it from the browser; only give_warn() and ban_member() add to it.';

comment on table public.warns is
	'The warns of members, read by whoever may open Leden. There is no write grant: give_warn() and revoke_warn() write them, because a warn takes several steps that must happen together, and a member reads their own through my_warns().';

comment on table public.bans is
	'The bans of members, read by whoever may open Leden. Only ban_member() adds one, amelia-webhook (the secret key) only fills in lifted_at when Amelia reports an unban, and remove_expired_data(), every night, deletes a lifted ban once its member''s moderation is no longer kept (moderation_is_kept()). A member reads their own standing ban through my_ban().';

comment on table public.member_notes is
	'Notes about a member, by a moderator, read by whoever may open Leden; an archived note only by those who delete notes for good (can_delete_notes()). Leden with edit access adds one, always under their own name: written_by comes from its default and is not in the insert grant. There is no update or delete grant, so from the browser a note is removed only through remove_member_note(); remove_expired_data(), every night, deletes notes once their member''s moderation is no longer kept (moderation_is_kept()).';

comment on table public.member_links is
	'Context between two members, shown at both. Leden reads them; with edit access a member adds one, always under their own name (added_by comes from its default and is not in the insert grant), and removes one.';

comment on function public.give_warn(bigint, public.warn_colour, text, text) is
	'Gives a member a warn from their dossier: the warn, a push for the member when they have an account, and a DM in Amelia''s queue, together. Security definer because the browser may not write warns, notifications or the Discord queue itself; the checks it does in their place are edit access to Leden, and never yourself.';

comment on function public.revoke_warn(bigint, text) is
	'Revokes a warn that was wrong, for Leden with edit access, always with a reason and never a warn of your own. Security definer for the same reason as give_warn().';

comment on function public.ban_member(bigint, text, boolean) is
	'Bans a member from their dossier, for Leden with edit access and never yourself; with also_in_discord Amelia bans them in Discord too. Security definer because the browser may not write bans or the Discord queue itself.';

comment on function public.my_warns() is
	'The signed-in member''s own warns, without who gave them: the member sees what happened, not which moderator gave it; a revoked warn was a mistake and is left out. Security definer because a member who may not open Leden may not read the warns table, which holds everyone''s.';

comment on function public.my_ban() is
	'The signed-in member''s own standing ban, if any: from when and why. Security definer because a member who may not open Leden may not read the bans table; it answers only about the caller.';

comment on function private.can_delete_notes() is
	'Whether the signed-in member deletes notes for good instead of archiving them: a head yakuza, the oyabun or a web developer, except a note about themselves, which they only archive (remove_member_note()). They alone also read archived notes, as long as they may open Leden (the select policy on member_notes).';

comment on function public.remove_member_note(bigint) is
	'Removes a note, for Leden with edit access. A head yakuza, the oyabun or a web developer deletes a note for good, except a note about themselves, which is only archived so nobody erases what was written about them; anyone else archives only a note they wrote, and cannot reach an archived one. Security definer because the browser has no update or delete grant on member_notes.';

comment on function private.log_moderation_step() is
	'Trigger that writes a step in the audit log for every warn, ban, note and member link, whoever writes it. Security definer because nobody may insert into audit_log directly. The nightly clean-up (nobody signed in) removes an old member link without a step, because a new step would keep its trace two more years.';

comment on function private.log_note_removed() is
	'Trigger that writes a step in the audit log when a note is archived, or when it is deleted before it was archived; deleting a note that is already archived writes no second step. Security definer because nobody may insert into audit_log directly. The nightly clean-up (nobody signed in) removes an old note without a step, because a new step would keep its trace two more years.';

-- Messages: the forms of the site, DAC's mailboxes and their mail.

comment on table public.form_messages is
	'The forms sent from the site. There is no insert grant, so the site writes one only through submit_form_message(), and only who may use the forms (can_use_forms(), the oyabun alone) reads, marks and removes them.';

comment on table private.rate_limit_key is
	'The random key for the hashes of internet addresses, made once; the limits per internet address on forms (submit_form_message()) and on survey answers without an account (limit_survey_answers_by_ip()) use it. In private, so the API cannot reach it, and with no grants.';

comment on table private.form_submissions_by_ip is
	'One row per form taken in with a known internet address, by a keyed hash of that address (HMAC with rate_limit_key), for the limit of forms per internet address: the address itself is never stored. A row counts for an hour; once older, it goes at the next such form or at the nightly clean-up. In private, so the API cannot reach it.';

comment on function public.submit_form_message(public.message_topic, text, text, text, text, text, jsonb, text, text, text) is
	'Stores a form from the site; anyone may call it, also without an account. Security definer because nobody has an insert grant on form_messages, so every form passes these checks: a form that fills the hidden field `website`, which a person never sees, returns first with the same answer, so a bot neither learns it was caught nor uses up anyone''s limit, and past its limits (per e-mail address, per internet address and in all, each per hour) it refuses with PT429, so nobody floods Berichten.';

comment on table public.mailboxes is
	'DAC''s mailboxes that mail-sync keeps in step with the mail server. Who may use a mailbox (can_use_mailbox()) reads it; only a web developer gives it to someone, through set_mailbox_holders(). mail-sync (the secret key) changes only old_mail_swept_on directly; it adds the mailboxes of its own secrets and records each run only through start_mail_sync() and finish_mail_sync().';

comment on column public.mailboxes.address is
	'The address mail-sync signs in with: only DAC''s own domain, in lower case (mailboxes_address_check), so no mailbox outside DAC can be added.';

comment on table public.mailbox_holders is
	'Who holds which mailbox. Only the web developers read it and change it only through set_mailbox_holders(); mail-sync never reads or changes it, and a holder sees who shares their mailbox only through list_own_mailboxes().';

comment on table public.mail_conversations is
	'The conversations of a mailbox, read by whoever may use it; there is no insert grant, so only the database makes them: for a mail that comes in outside a known conversation, for the first answer to a form (reply_to_message()) and for a new mail (send_new_mail()). The conversation of a form belongs to its form: who may use the forms reads it with the form, and whoever may use the mailbox reads it but can neither archive nor delete it.';

comment on table public.mail_messages is
	'The mail of DAC''s mailboxes, read by whoever may use the mailbox, who only marks what came in read or unread (the column grant). There is no insert grant for the browser: mail-sync (the secret key) stores what the mail server holds, and reply_to_message() and send_new_mail() write an answer only for whoever may answer it.';

comment on policy "The Oyabun reads the mail of a form's conversation" on public.mail_messages is
	'This policy lets who may use the forms read the answers to a form and the replies to it by mail, and no other mail of the mailbox; other mail they read only when they may use that mailbox. The policy looks at the conversation, never at mail_messages itself, which would make the policy call itself.';

comment on table public.mail_folders is
	'The folders of a mailbox on the mail server, read by whoever may use the mailbox; only mail-sync (the secret key) writes them.';

comment on table public.mail_attachments is
	'The files of a mail: a part of a mail on the mail server, or a file of an answer in the private bucket mail-answer-files until it is sent. Whoever may read the mail reads its files, so the policies on mail_messages decide in one place.';

comment on column public.mail_attachments.storage_path is
	'A file of an answer, in the private bucket mail-answer-files until the answer has its copy in the mailbox''s Sent folder; then the file becomes a part of that mail and this is emptied. It is in the folder of the member who uploaded it while they may answer mail (can_answer_mail()), and whoever may read the answer reads the file. No browser replaces or removes a file in that bucket.';

comment on table public.mail_closings is
	'DAC''s closing for every answer, and a member''s own. Whoever may open Berichten reads DAC''s and writes their own, a member reads only their own, and only a web developer changes DAC''s; member_id is in no update grant, so a closing never changes hands.';

comment on function private.may_hold_mailbox(bigint) is
	'Whether a member may hold a mailbox: they can sign in and their rank is yakuza or higher. A holder who drops below that or deletes their account loses the mailbox at once. Security definer, so the check reads the member''s rank whoever asks.';

comment on function private.can_use_mailbox(bigint) is
	'Whether the signed-in member may read, answer and archive the mail of a mailbox: a holder while they may hold a mailbox, and every web developer. The policies on mailboxes, their folders, conversations and mail ask it as the signed-in member; the conversations of forms and their mail are also open to who may use the forms (can_use_forms()). A conversation of a form belongs to its form: through the mailbox it is read, but not answered, archived or deleted, because it is answered as the form and is removed with it.';

comment on function private.may_use_forms(bigint) is
	'Whether a member may read, answer, mark and remove the forms of the site: the oyabun alone. Written for any member, so a notification can find them, and can_use_forms() asks it for the signed-in one, so the rule is written once; security definer, so it reads the rank whoever asks.';

comment on function private.can_use_forms() is
	'Whether the signed-in member may use the forms of the site (may_use_forms()): the oyabun alone. The policies on forms and their conversations ask it as the signed-in member.';

comment on function private.may_open_messages(bigint) is
	'Whether a member may open Berichten: whoever may hold a mailbox, also before a web developer gives them one, and every web developer, who uses every mailbox. member_access_level() gives it as the access to Berichten, which has no cells in module_access.';

comment on function private.can_answer_mail() is
	'Whether the signed-in member answers mail or forms: who may use the forms, every web developer, and whoever holds a mailbox while they may hold one. It decides who uploads the files of an answer into their own folder of mail-answer-files, and who reads the contacts of the cons through list_mail_organisations().';

comment on function public.reply_to_message(bigint, bigint, text, text, text, jsonb, text, text[], text[]) is
	'Answers a form or a mail conversation in one go: the answer waits for mail-sync, from the conversation''s own mailbox and in its thread, both taken from the database and never from the browser. Only who may use the forms answers a form, and a conversation only who may use its mailbox, never the conversation of a form. Security definer because nobody writes mail directly.';

comment on function public.send_new_mail(bigint, text, text, text, text[], text[], text, text, jsonb) is
	'Writes a new mail from a mailbox, in a new conversation, only for whoever may use that mailbox (can_use_mailbox()). Security definer because nobody writes mail directly.';

comment on function public.resend_answer(bigint) is
	'Sends an answer the mail server refused again, for who may use its mailbox and, for an answer to a form, also for who may use the forms. A function and not a policy, because the browser may not change an answer: on mail it may only change whether incoming mail is read, and this function clears only the refusal, so mail-sync sends the answer again.';

comment on function private.add_answer_files(bigint, jsonb) is
	'Adds the files of a new answer: each one the signed-in member uploaded into their own folder of mail-answer-files, with the size the bucket keeps for the upload and the type the file was uploaded with, never a size or type given in the call. It runs with the rights of its caller: only reply_to_message() and send_new_mail() call it, as their owner, and no role may execute it.';

comment on function private.read_form_replies() is
	'Trigger that marks the replies to a form read when the form is read, so mail-sync marks them read on the server too. A trigger running as its owner, because who may use the forms changes a form, not the mail of the mailbox.';

comment on function public.list_mailbox_holders() is
	'The members who may hold a mailbox, with only their id, name, Discord photo and rank, for a web developer or the oyabun. A function and not a policy on members: a web developer may have no access to Leden or Beheer, and a policy would show them every column the browser may read of those members, such as their Discord id and when they were last seen.';

comment on function public.set_mailbox_holders(bigint, bigint[]) is
	'Sets who holds a mailbox, all at once, for a web developer only and only with members who may hold a mailbox. Security definer because the browser has no write grant on mailbox_holders.';

comment on function public.list_own_mailboxes() is
	'The mailboxes the signed-in member holds, while their rank lets them hold one, with the names of the other holders who may still hold it, for the choice of which mailbox a new mail goes out from. It gives only what that choice needs, about the caller''s own mailboxes; only the web developers read the table of holders itself.';

comment on function public.list_answer_writers(bigint[]) is
	'The name of each given member who wrote an answer the caller may read: one in a mailbox they may use, or an answer to a form for who may use the forms. Nobody else, so it names no member the caller has no answer of; of the members table only Leden and Beheer read every row.';

comment on function public.list_own_mail_closing_members() is
	'The members whose answers get their own closing, for the web developers only: who they are, never their closing, because nobody reads another member''s closing.';

comment on function public.list_mail_organisations() is
	'The organisations of the cons with their addresses, for whoever answers mail or forms (can_answer_mail()): of each contact at a con only the organisation, the address, the name and the role, what they need to find someone to write to. Their phone and the note on them stay with Cons.';

comment on function public.find_message_senders(text[]) is
	'The member behind each address that wrote to a form, for who may use the forms, or that is the other side of a conversation in a mailbox the caller may use, also one the mailbox began with a new mail; any other address gives no row, so the caller learns nothing about it. Only a confirmed sign-in address of a member in the server counts, and the sender of a mail can be forged, so it is a hint and not proof. Security definer because nobody may read auth.users and not every holder may read the members table or the scans; it checks the access to each address itself.';

comment on function public.report_mail_delivery(bigint, text, text, public.mail_delivery_problem, text) is
	'For mail-sync alone (service_role): marks the answer a delivery report is about and tells the holders who may still hold its mailbox, for a form''s conversation also who may use the forms, and for any other conversation the web developers when none of its holders may still hold it. Anyone can send a mail that looks like a report, so it must name an answer of that mailbox and an address the answer went to, and the notification names only that address and the answer''s subject, never words from the report.';

comment on function public.find_mail_sync_work(bigint) is
	'Everything that waits in one mailbox for mail-sync, for mail-sync alone (service_role): it hands out the answers of any mailbox, whoever holds it.';

comment on function public.start_mail_sync(text[]) is
	'For mail-sync alone (service_role): claims the mailboxes for one run, for at most ten minutes, and hands that run their work. A run that starts while the claim holds skips those mailboxes, so two runs do not work on one mailbox at the same time and do not both send the same answer.';

comment on function public.finish_mail_sync(jsonb) is
	'Lets go of the mailboxes a run of mail-sync claimed and stores how it went, for mail-sync alone (service_role). Security definer because mail-sync may update only old_mail_swept_on of mailboxes, so this function and start_mail_sync, which sets the claim, are the only ways it writes the other columns.';

comment on function public.reset_mail_folder(bigint, text) is
	'For mail-sync alone (service_role): a folder the mail server rebuilt starts over, and its waiting removals go, because their UIDs could now point at a different mail.';

comment on function public.remove_vanished_mail(bigint, bigint[], bigint) is
	'For mail-sync alone (service_role): removes from the dashboard the mail that is gone from a folder on the server. Security definer because mail-sync has no delete grant on mail_messages or mail_conversations; it removes the mail of that folder the server no longer lists, and a conversation, with the answers left in it but not their copies on the server, only when no mail that came in is left in it and it is not a form''s.';

comment on function private.request_mail_sync() is
	'Asks mail-sync to send the waiting answers and fetch new mail. It reads the address and the secret key from Vault itself, so the scheduled job needs nothing else and the key is in no file; without those entries (a local database) it does nothing.';

-- Money: claims, costs, incomes and the supporters.

comment on table public.expense_claims is
	'Money a member paid for DAC and gets back. A member reads their own claims and Geld reads all; approving, rejecting and paying go only through their functions, because the status and who decided are in no insert or update grant, so a new claim is always open.';

comment on policy "Staff submit their own claims" on public.expense_claims is
	'Everyone from stand-staff up submits a claim, always in their own name and with a receipt path in their own folder (<member id>/...), so a claim cannot point at someone else''s file. The policy checks that path, not that the file is in the bucket receipts.';

comment on column public.expense_claims.receipt_path is
	'The receipt in the private bucket receipts, at <member id>/<file name>: a receipt can show an address or a bank card. No member replaces the receipt of a claim or removes it while the claim points at it, so what was approved stays what was submitted. Only the nightly removal of expired files takes it away, from a paid or rejected claim past its keeping period, and then clears this path.';

comment on table public.costs is
	'Everything DAC paid, per event or in general. Geld reads and edits them, and the event team reads and adds the costs of events. A paid claim''s cost keeps its link to the claim (expense_claim_id is in no insert or update grant), and only a cost DAC paid itself can be removed: a paid claim is money that went to someone, so it stays.';

comment on column public.costs.receipt_path is
	'The invoice of a cost in the private bucket receipts, under costs/: Geld reads every one and, with edit access, uploads and removes them; the event team uploads them too but reads back only the invoices it uploaded itself (owner_id). No rule lets anyone replace a file in that bucket.';

comment on table public.incomes is
	'What DAC received. Geld reads them and adds, changes and removes any income but a Ko-fi donation: those come only from the Edge Function kofi-webhook, with the secret key, which may add a row and read kofi_transaction_id, so a donation Ko-fi sends twice is stored once.';

comment on table public.kofi_names is
	'Which member a Ko-fi name belongs to, for their supporter tier and the Thank you wall; only Geld reads and links them.';

comment on column public.members.show_on_thank_you_wall is
	'Off until the member turns it on: a name is on the public Thank you wall only by their own choice, and only for who gave on Ko-fi (refuse_thank_you_wall_without_support()).';

comment on function public.approve_expense_claim(bigint) is
	'Approves an open claim, for Geld with edit access; nobody decides on their own claim, so someone else with Geld does. Security definer because nobody may update a claim directly; the checks here are the rules.';

comment on function public.reject_expense_claim(bigint, text, text) is
	'Rejects an open or approved claim with a reason, for Geld with edit access, and never your own claim. Security definer because nobody may update a claim directly.';

comment on function public.mark_expense_claims_paid(bigint[]) is
	'Marks approved claims as paid, for Geld with edit access, all or nothing; each becomes a cost at that moment, never earlier. Paying your own approved claim is allowed: someone else approved it. Security definer because nobody may update a claim or write that cost directly.';

comment on function public.year_overview(integer) is
	'The money of one year for Geld. Security invoker: it reads through the policies, and the costs count only for whoever may open Geld, because the event team reads the costs of events too and would otherwise see them added up as paid.';

comment on function public.money_people(bigint[]) is
	'The names, photos, handles and supporter tiers of the members asked for: whoever may open Geld gets any member, and anyone else only who decided on or paid their own expense claims. Security definer because the members table lets only Leden and Beheer read every member and anyone else only their own row, and no member may execute private.supporter_tier.';

comment on function public.search_money_members(text) is
	'Finds members by name or Discord handle, to link a Ko-fi name, for Geld with edit access only. Security definer because Geld may not read the members table.';

comment on function public.event_claims(bigint) is
	'The claims for one event that are not rejected, with who claimed them, for the event team and Geld; anyone else gets no rows. Security definer because the event team may not read expense_claims or members, and it never gives the account number, which RLS cannot hide from one group only.';

comment on function private.is_receipt_used(text) is
	'Whether a claim or a cost points at a receipt file, for the rule on the bucket receipts that lets a member remove their own upload only while nothing points at it. Security definer because a member reads only their own claims and no costs, while the answer must count every row.';

comment on function private.clear_bank_details_of_deleted_account() is
	'Trigger that empties the account number and its holder on every claim of a member whose site account goes: an account number is personal. The claims themselves stay for the books, and a claim still to pay is then settled in cash.';

comment on function private.log_expense_claim_paid() is
	'Trigger that writes a step in the audit log when a claim is marked paid. Security definer because nobody may insert into audit_log directly; the log triggers are the only way in.';

comment on function public.thank_you_wall() is
	'The public Thank you wall: one row per member with an account who may be on it, with the name and tier of who turned their name on and neither for who did not, so they are only counted. Never an amount or a Ko-fi name. Security definer because anon may not read members or the money tables; it returns these two things only.';

comment on function private.may_be_on_thank_you_wall(bigint) is
	'Whether a member may have their name on the Thank you wall: only who gave, so who has a Ko-fi donation under a Ko-fi name linked to them, whatever the amount. Only functions of this database call it, as their owner.';

comment on function private.refuse_thank_you_wall_without_support() is
	'Trigger on members that refuses switching a name on for the Thank you wall without a donation. Security definer, because the member who saves may not execute the rule, and without access to Geld may not read the Ko-fi names and incomes it looks at.';

comment on function public.my_support() is
	'What the dashboard knows about the signed-in member''s own support: their tier, their first donation, their total and whether they may be on the Thank you wall. Security definer because a member without access to Geld may not read incomes or Ko-fi names, and no member may execute private.supporter_tier or private.may_be_on_thank_you_wall, which it uses. It only ever answers about the caller.';

-- Notifications: what a member is told, and the push to their devices.

comment on table public.notifications is
	'Messages for one member, under the bell. Only functions and triggers of this database write them, as their owner: there is no insert grant. A member reads only their own and only marks one read (the column grant on read_at), and send-push (the secret key) only reads what it pushes.';

comment on table public.notification_preferences is
	'Which kinds of notification a member wants as a push. A member reads, adds and changes only their own, and send-push (the secret key) only reads them.';

comment on table public.push_subscriptions is
	'A member''s Web Push subscriptions: one per browser or phone that gets their pushes. A member reads, adds and removes only their own; send-push (the secret key) reads them to send a push and removes one the push service reports as gone, and nothing more.';

comment on function private.send_push_for_notification() is
	'Trigger that asks the Edge Function send-push to push a new notification, through pg_net after the commit. Security definer: whoever adds a notification needs no access to Vault or pg_net, because this function reads the two Vault entries itself; without them (a local database) it sends nothing.';

-- Pictionary: the hints of the anime the game deals.

comment on table public.pictionary_anime is
	'The hints of each anime for Anime Pictionary. Whoever may open Apps reads them and whoever may change Apps adds and changes them; there is no delete grant and hints_from is in neither grant, so no row goes and which anime a sequel shares its hints with stays as it was made. mal_id is in the update grant because the game saves with an upsert, and an upsert through the API sets every column it sends, the key included.';

comment on function private.are_pictionary_hints_valid(jsonb) is
	'Whether hints have the shape the game reads, for the check on pictionary_anime.hints. That check runs while someone at the stand saves hints, so it runs as that member and authenticated may execute it.';

comment on function private.are_pictionary_hint_texts_short(jsonb) is
	'Whether every text of the hints is short enough to read at a glance, for the check on pictionary_anime.hints. That check runs while someone at the stand saves hints, so it runs as that member and authenticated may execute it.';

-- Surveys: what the redactie asks the members, and their answers.

comment on table public.surveys is
	'The surveys of Inhoud. A sent survey is read by every member, and anon reads every sent survey, but only what the fill-in page shows (the column grant for anon): not who made or sent it, nor who it went to. Its title, pages, ways to fill in and closing day change only while it is a draft, so members answer exactly what it asked, and the status and who it went to are in no insert or update grant: only send_survey() and close_survey() set them.';

comment on table public.survey_participants is
	'Who took part in a survey, one row per member, for "once per member", and deliberately nothing else. A member reads only their own rows; nobody reads who else took part, because that list beside the anonymous answers is exactly what must stay apart.';

comment on table public.survey_responses is
	'One filled-in survey. No time on purpose, because a time could be matched with when someone was seen online, and a random id (version 4) that says nothing about when or in which order. A response says how it was filled in and in whose name, so it is read only by Inhoud with edit access and by the member who answered with their account; read access to Inhoud gets the answers only through survey_results() and survey_open_answers(), without names, and there is no write grant: only functions write them, those of the survey and forget_member() and remove_expired_data(), which make a response anonymous when its member is forgotten or a year after the survey''s closing day.';

comment on column public.survey_responses.discord_handle is
	'The Discord name the person typed, for a survey filled in with a Discord name. Only its length is checked (1 to 100 characters), not whose name it is, so it is a name, not proof of who answered.';

comment on table private.survey_answers_by_ip is
	'One row per stored answer without an account that carried an X-Forwarded-For header, holding a keyed hash of the first address in it: what the limit per survey counts. A row older than an hour no longer counts and is removed when the next such answer is stored or by the nightly clean-up. In private, so the API cannot reach it; it holds no response id, and a response holds no time, so a row here cannot be matched to the answers.';

comment on function private.limit_survey_answers_by_ip(bigint) is
	'Refuses an answer without an account (PT429) when its internet address already gave too many answers to the survey in the last hour; otherwise counts this one, keeping only a keyed hash of the address. The address is the first one in X-Forwarded-For; without that header there is no address, so nothing is counted or refused. That header can be forged, so this slows a flood down rather than stopping a determined one.';

comment on function public.submit_survey_response(bigint, public.survey_fill_mode, jsonb, text) is
	'Stores a filled-in survey, from a signed-in member or a visitor without an account, while the survey is open and in a way it allows. A signed-in member has one response per survey: in account mode the same call changes their earlier answers given with the account, and after a response given anonymously or with a Discord name any further one is refused; without an account, account mode is refused and the limit per internet address applies. Security definer because nobody writes responses directly, and the one link between a member and an anonymous response exists only inside this function while it runs.';

comment on function public.delete_my_survey_response(bigint) is
	'Removes the signed-in member''s own answers given with their account, so they can answer again; always possible, also after closing. Anonymous answers cannot be found, so they stay.';

comment on function public.survey_results(bigint, jsonb) is
	'The numbers of a sent survey, for anyone with access to Inhoud. Only edit access also gets, per response that carries a name, its id and that name, because the redactie may not read the members table itself; those people chose to answer with a name, so linking the name to the answers is what they asked for. Read access gets the numbers without names.';

comment on function public.survey_open_answers(bigint, text, jsonb, integer, text, integer, integer) is
	'The answers to one open question, for anyone with access to Inhoud; only edit access gets the name an answer carries. They come in the order of the responses'' random ids: the same every time, and saying nothing about who answered when.';

comment on function public.count_staff(bigint) is
	'How many members a survey would reach among the staff, for Inhoud with edit access, who alone send a survey. The staff of a con is read only by the event team and that staff, so this runs as its owner, past RLS, checks the access itself and gives only the number.';

comment on function public.send_survey(bigint, public.survey_audience) is
	'Sends a draft to its audience, for Inhoud with edit access, after checking its pages (find_survey_problem()). Security definer because no role may write the status, who it went to or the notifications.';

comment on function public.close_survey(bigint) is
	'Closes an open survey by hand, for Inhoud with edit access; the answers stay. Security definer because no role may write the status.';

comment on function private.log_survey_sent() is
	'Trigger that writes a step in the audit log when a survey is sent. Security definer because nobody may insert into audit_log directly; the log triggers are the only way in.';

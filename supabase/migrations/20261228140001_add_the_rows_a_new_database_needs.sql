-- The rows a new database needs to work, which the file before this one leaves out (it holds only the structure),
-- read from a database built from every migration up to 20261228140000. Only a new database runs this file. Run as a
-- migration on a database that already has these rows, it stops at its first row and changes nothing. On test and live
-- it is listed as applied without running: the rows are there already, module_access as it was set in the dashboard.

-- Who may open which part of the dashboard, per rank and per internal role.
insert into public.module_access (id, rank, internal_role, module, access) overriding system value values
	(1, 'member', null, 'start', 'edit'),
	(2, 'member', null, 'events', 'read'),
	(3, 'member', null, 'members', 'none'),
	(4, 'member', null, 'money', 'none'),
	(5, 'member', null, 'content', 'none'),
	(7, 'member', null, 'manage', 'none'),
	(8, 'member', null, 'me', 'edit'),
	(9, 'stand_staff', null, 'start', 'edit'),
	(10, 'stand_staff', null, 'events', 'read'),
	(11, 'stand_staff', null, 'members', 'none'),
	(12, 'stand_staff', null, 'money', 'none'),
	(13, 'stand_staff', null, 'content', 'none'),
	(15, 'stand_staff', null, 'manage', 'none'),
	(16, 'stand_staff', null, 'me', 'edit'),
	(17, 'event_manager', null, 'start', 'edit'),
	(18, 'event_manager', null, 'events', 'edit'),
	(19, 'event_manager', null, 'members', 'none'),
	(20, 'event_manager', null, 'money', 'none'),
	(21, 'event_manager', null, 'content', 'none'),
	(23, 'event_manager', null, 'manage', 'none'),
	(24, 'event_manager', null, 'me', 'edit'),
	(25, 'trial_yakuza', null, 'start', 'edit'),
	(26, 'trial_yakuza', null, 'events', 'edit'),
	(27, 'trial_yakuza', null, 'members', 'edit'),
	(28, 'trial_yakuza', null, 'money', 'none'),
	(29, 'trial_yakuza', null, 'content', 'read'),
	(31, 'trial_yakuza', null, 'manage', 'none'),
	(32, 'trial_yakuza', null, 'me', 'edit'),
	(33, 'yakuza', null, 'start', 'edit'),
	(34, 'yakuza', null, 'events', 'edit'),
	(35, 'yakuza', null, 'members', 'edit'),
	(36, 'yakuza', null, 'money', 'none'),
	(37, 'yakuza', null, 'content', 'read'),
	(39, 'yakuza', null, 'manage', 'none'),
	(40, 'yakuza', null, 'me', 'edit'),
	(41, 'head_yakuza', null, 'start', 'edit'),
	(42, 'head_yakuza', null, 'events', 'edit'),
	(43, 'head_yakuza', null, 'members', 'edit'),
	(44, 'head_yakuza', null, 'money', 'edit'),
	(45, 'head_yakuza', null, 'content', 'edit'),
	(47, 'head_yakuza', null, 'manage', 'edit'),
	(48, 'head_yakuza', null, 'me', 'edit'),
	(49, 'oyabun', null, 'start', 'edit'),
	(50, 'oyabun', null, 'events', 'edit'),
	(51, 'oyabun', null, 'members', 'edit'),
	(52, 'oyabun', null, 'money', 'edit'),
	(53, 'oyabun', null, 'content', 'edit'),
	(55, 'oyabun', null, 'manage', 'edit'),
	(56, 'oyabun', null, 'me', 'edit'),
	(57, null, 'editor', 'start', 'none'),
	(58, null, 'editor', 'events', 'edit'),
	(59, null, 'editor', 'members', 'none'),
	(60, null, 'editor', 'money', 'none'),
	(61, null, 'editor', 'content', 'edit'),
	(63, null, 'editor', 'manage', 'none'),
	(64, null, 'editor', 'me', 'none'),
	(65, null, 'treasurer', 'start', 'none'),
	(66, null, 'treasurer', 'events', 'none'),
	(67, null, 'treasurer', 'members', 'none'),
	(68, null, 'treasurer', 'money', 'edit'),
	(69, null, 'treasurer', 'content', 'none'),
	(71, null, 'treasurer', 'manage', 'none'),
	(72, null, 'treasurer', 'me', 'none'),
	(73, null, 'web_developer', 'start', 'none'),
	(74, null, 'web_developer', 'events', 'none'),
	(75, null, 'web_developer', 'members', 'none'),
	(76, null, 'web_developer', 'money', 'none'),
	(77, null, 'web_developer', 'content', 'edit'),
	(79, null, 'web_developer', 'manage', 'none'),
	(80, null, 'web_developer', 'me', 'none'),
	(81, 'member', null, 'apps', 'none'),
	(82, 'stand_staff', null, 'apps', 'edit'),
	(83, 'event_manager', null, 'apps', 'edit'),
	(84, 'trial_yakuza', null, 'apps', 'edit'),
	(85, 'yakuza', null, 'apps', 'edit'),
	(86, 'head_yakuza', null, 'apps', 'edit'),
	(87, 'oyabun', null, 'apps', 'edit'),
	(88, null, 'editor', 'apps', 'none'),
	(89, null, 'treasurer', 'apps', 'none'),
	(90, null, 'web_developer', 'apps', 'none'),
	(91, 'member', null, 'cons', 'none'),
	(92, 'stand_staff', null, 'cons', 'none'),
	(93, 'event_manager', null, 'cons', 'edit'),
	(94, 'trial_yakuza', null, 'cons', 'none'),
	(95, 'yakuza', null, 'cons', 'none'),
	(96, 'head_yakuza', null, 'cons', 'edit'),
	(97, 'oyabun', null, 'cons', 'edit'),
	(98, null, 'editor', 'cons', 'edit'),
	(99, null, 'treasurer', 'cons', 'none'),
	(100, null, 'web_developer', 'cons', 'none');
select setval('public.module_access_id_seq', 100, true);

-- The folders that hold files, with their size limit and the kinds of file they take.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
	('card-banners', 'card-banners', true, 5242880, '{image/jpeg,image/png,image/webp}'::text[]),
	('convention-documents', 'convention-documents', false, 10485760, '{application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/jpeg,image/png,image/webp,image/heic}'::text[]),
	('convention-logos', 'convention-logos', true, 5242880, '{image/jpeg,image/png,image/webp,image/svg+xml}'::text[]),
	('event-photos', 'event-photos', true, 5242880, '{image/jpeg,image/png,image/webp}'::text[]),
	('mail', 'mail', false, 10485760, null),
	('mail-answer-files', 'mail-answer-files', false, 10485760, null),
	('media', 'media', true, 10485760, '{image/jpeg,image/png,image/webp,image/svg+xml}'::text[]),
	('pictionary-pictures', 'pictionary-pictures', true, 1048576, '{image/jpeg,image/png,image/webp}'::text[]),
	('receipts', 'receipts', false, 10485760, '{image/jpeg,image/png,image/webp,image/heic,application/pdf}'::text[]);

-- What the database does by itself, in the order the migrations scheduled it.
select cron.schedule('event-reminders', '0 17 * * *', 'select private.send_event_reminders()');
select cron.schedule('end-expired-posts', '5 23 * * *', 'select private.end_expired_posts()');
select cron.schedule('mail-sync', '* * * * *', 'select private.request_mail_sync()');
select cron.schedule('shift-reminders', '*/5 * * * *', 'select private.send_shift_reminders()');
select cron.schedule('pass-expired-offers', '*/5 * * * *', 'select private.pass_expired_offers()');
select cron.schedule('build-every-night', '0 * * * *', 'select private.build_at_night()');
select cron.schedule('remove-old-personal-data', '30 1 * * *', 'select private.remove_expired_data(); select private.request_expired_files_removal();');
select cron.schedule('remove-old-cron-runs', '30 2 * * *', 'delete from cron.job_run_details where end_time < now() - interval ''7 days''');

-- The one key the limit per internet address hashes with; random per database.
insert into private.rate_limit_key default values;

-- The mailbox contact@ and its inbox: reply_to_message answers a form from the mailbox with this address.
insert into public.mailboxes (id, address) overriding system value values
	(1, 'contact@dutchanimecommunity.nl');
select setval('public.mailboxes_id_seq', 1, true);
insert into public.mail_folders (id, mailbox_id, role, path) overriding system value values
	(1, 1, 'inbox', 'INBOX');
select setval('public.mail_folders_id_seq', 1, true);

-- The closing every mail gets when its writer has none of their own.
insert into public.mail_closings (id, member_id, body, is_used) overriding system value values
	(1, null, '<p>Groetjes,<br>{name}<br>Dutch Anime Community<br><a href="https://dutchanimecommunity.nl">dutchanimecommunity.nl</a></p>', true);
select setval('public.mail_closings_id_seq', 1, true);

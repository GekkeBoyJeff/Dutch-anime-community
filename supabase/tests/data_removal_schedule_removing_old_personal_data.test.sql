-- pgTAP tests for the nightly clean-up's schedule (migration schedule_removing_old_personal_data): the job runs at 01:30
-- UTC with both steps, only the database runs the call to remove-expired-files, and that call goes to the Edge Function
-- only when the Vault has the project's address and key. Everything runs in one transaction that is rolled back at the
-- end.

begin;

select plan(5);

select ok(
	exists (
		select 1 from cron.job
		where jobname = 'remove-old-personal-data'
			and schedule = '30 1 * * *'
			and command = 'select private.remove_expired_data(); select private.request_expired_files_removal();'
	),
	'the clean-up runs every night at 01:30 UTC, then asks for the files to be removed'
);
select ok(
	not has_function_privilege('authenticated', 'private.request_expired_files_removal()', 'execute'),
	'a member may not ask for the files to be removed'
);
select ok(
	not has_function_privilege('service_role', 'private.request_expired_files_removal()', 'execute'),
	'the service role may not ask for the files to be removed'
);

create temporary table queued_before as select coalesce(max(id), 0) as id from net.http_request_queue;

-- The local database has no Vault entries: nothing is sent.
select private.request_expired_files_removal();
select is(
	(select count(*)::integer from net.http_request_queue where id > (select id from queued_before)),
	0,
	'without the project''s address and key nothing is sent'
);

-- With the Vault entries the hosted project has: one request to remove-expired-files.
select vault.create_secret('https://project-ref.supabase.co', 'supabase_url');
select vault.create_secret('sb_secret_pgtap', 'supabase_secret_key');
select private.request_expired_files_removal();
select is(
	(select url from net.http_request_queue where id > (select id from queued_before)),
	'https://project-ref.supabase.co/functions/v1/remove-expired-files',
	'with them one request goes to remove-expired-files'
);

select * from finish();

rollback;

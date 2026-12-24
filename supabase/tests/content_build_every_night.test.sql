-- pgTAP tests for the nightly build (migration build_every_night): the job runs every hour, the function starts a build
-- only when it is 04:00 in Amsterdam, in winter time and in summer time, and only the database runs it. Everything runs
-- in one transaction that is rolled back at the end.

begin;

select plan(9);

-- ---------------------------------------------------------------------------------------------------
-- The job and who may run it
-- ---------------------------------------------------------------------------------------------------

select ok(
	exists (select 1 from cron.job where jobname = 'build-every-night' and schedule = '0 * * * *' and command = 'select private.build_at_night()'),
	'the job runs every hour on the hour'
);
select ok(
	not has_function_privilege('authenticated', 'private.build_at_night(timestamptz)', 'execute'),
	'a member may not start the nightly build'
);
select ok(
	not has_function_privilege('anon', 'private.build_at_night(timestamptz)', 'execute'),
	'someone signed out may not start the nightly build'
);


-- ---------------------------------------------------------------------------------------------------
-- Only 04:00 in Amsterdam, winter and summer
-- ---------------------------------------------------------------------------------------------------

select is(private.build_at_night('2026-01-15 03:00:00+00'), true, 'winter: 03:00 UTC is 04:00 in Amsterdam, a build starts');
select is(private.build_at_night('2026-01-15 04:00:00+00'), false, 'winter: 04:00 UTC is 05:00 in Amsterdam, no build');
select is(private.build_at_night('2026-07-15 02:00:00+00'), true, 'summer: 02:00 UTC is 04:00 in Amsterdam, a build starts');
select is(private.build_at_night('2026-07-15 03:00:00+00'), false, 'summer: 03:00 UTC is 05:00 in Amsterdam, no build');


-- ---------------------------------------------------------------------------------------------------
-- The build itself: one request to trigger-deploy at 04:00, none at another hour (with the Vault entries the hosted
-- project has; the local database has none)
-- ---------------------------------------------------------------------------------------------------

select vault.create_secret('https://project-ref.supabase.co', 'supabase_url');
select vault.create_secret('sb_secret_pgtap', 'supabase_secret_key');

create temporary table queued_before as select coalesce(max(id), 0) as id from net.http_request_queue;

select private.build_at_night('2026-01-15 12:00:00+00');
select is(
	(select count(*)::int from net.http_request_queue where id > (select id from queued_before)),
	0,
	'at noon nothing is sent'
);

select private.build_at_night('2026-01-15 03:00:00+00');
select is(
	(select url from net.http_request_queue where id > (select id from queued_before)),
	'https://project-ref.supabase.co/functions/v1/trigger-deploy',
	'at 04:00 one request goes to trigger-deploy'
);

select * from finish();

rollback;

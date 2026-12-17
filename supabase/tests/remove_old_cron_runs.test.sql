-- pgTAP tests for the nightly removal of old cron runs (migration remove_old_cron_runs): the job runs at 02:30 UTC, and
-- its command removes the runs that ended more than a week ago and keeps the newer ones. Everything runs in one
-- transaction that is rolled back at the end.

begin;

select plan(3);

select ok(
	exists (
		select 1 from cron.job
		where jobname = 'remove-old-cron-runs'
			and schedule = '30 2 * * *'
			and command = $$delete from cron.job_run_details where end_time < now() - interval '7 days'$$
	),
	'the old cron runs are removed every night at 02:30 UTC'
);

-- Two runs of a job: one that ended eight days ago, one that ended yesterday. They get their own run numbers, as the
-- database owner may not draw from pg_cron's sequence.
insert into cron.job_run_details (runid, jobid, job_pid, database, username, command, status, return_message, start_time, end_time)
values
	(-1, 0, 0, 'postgres', 'postgres', 'select 1', 'succeeded', '1 row', now() - interval '8 days 1 minute', now() - interval '8 days'),
	(-2, 0, 0, 'postgres', 'postgres', 'select 1', 'succeeded', '1 row', now() - interval '1 day 1 minute', now() - interval '1 day');

do $$
begin
	execute (select command from cron.job where jobname = 'remove-old-cron-runs');
end;
$$;

select is(
	(select count(*)::integer from cron.job_run_details where runid = -1),
	0,
	'a run that ended more than a week ago is removed'
);
select is(
	(select count(*)::integer from cron.job_run_details where runid = -2),
	1,
	'a run of the last week stays'
);

select * from finish();

rollback;

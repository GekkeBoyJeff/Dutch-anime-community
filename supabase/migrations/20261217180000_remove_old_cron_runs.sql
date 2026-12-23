-- pg_cron writes every run of every scheduled job to cron.job_run_details and never removes a row. mail-sync alone adds
-- one a minute, about 1,440 a day, so the table grows by more than 100 MB a year while nobody reads a run after a few
-- days. Every night at 02:30 UTC the runs that ended more than a week ago go, so a job that failed can still be looked
-- up for a week.

select cron.schedule(
	'remove-old-cron-runs',
	'30 2 * * *',
	$$delete from cron.job_run_details where end_time < now() - interval '7 days'$$
);

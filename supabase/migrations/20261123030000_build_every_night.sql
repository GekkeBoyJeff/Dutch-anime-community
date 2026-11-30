-- Every night at 04:00 Dutch time the site is built again, so events that are over leave the agenda without anyone
-- publishing. pg_cron counts in UTC, and the Netherlands is UTC+1 in winter and UTC+2 in summer, so a fixed UTC hour
-- would be 04:00 for only half the year. The job therefore runs every hour, and the function lets only the hour that is
-- 04:00 in Amsterdam through.


-- ---------------------------------------------------------------------------------------------------
-- 1. The function
-- ---------------------------------------------------------------------------------------------------

-- Starts a build of the site (private.request_deploy()) when it is 04:00 to 04:59 in the Netherlands, and does nothing at
-- any other hour. moment is the time to judge: now() when pg_cron calls it, any time in the tests. Answers whether it
-- started a build, which cron.job_run_details shows for every run.
create function private.build_at_night(moment timestamptz default now())
returns boolean
language plpgsql
set search_path = ''
as $$
begin
	if extract(hour from moment at time zone 'Europe/Amsterdam') <> 4 then
		return false;
	end if;

	perform private.request_deploy();

	return true;
end;
$$;

revoke all on function private.build_at_night(timestamptz) from public, anon, authenticated, service_role;


-- ---------------------------------------------------------------------------------------------------
-- 2. The job
-- ---------------------------------------------------------------------------------------------------

-- Every hour on the hour (UTC). In winter 03:00 UTC and in summer 02:00 UTC are 04:00 in Amsterdam.
select cron.schedule('build-every-night', '0 * * * *', 'select private.build_at_night()');

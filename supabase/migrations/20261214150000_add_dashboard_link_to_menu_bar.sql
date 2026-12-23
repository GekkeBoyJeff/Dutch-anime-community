-- The menu bar gets a link for whoever is already signed in: it stands in the place of "Inloggen" and leads to the
-- dashboard. Every stored menu bar (Home's, and a page's own) gets it as "Dashboard" to /dashboard/, in every version
-- of every page, history included, so it lands on live too; an editor changes or empties it under "Knoppen", "Als je
-- bent ingelogd". A version that follows Home's menu bar (no menu bar of its own) stays as it is, and so does
-- everything an editor wrote.

-- The check on a changed version would record this as an edit (its edited_at would become now), and the dashboard would
-- then show every page as changed today. Nobody edited anything, so the check is off meanwhile.
alter table public.page_versions disable trigger check_page_version_change;

update public.page_versions
set navigation = navigation || '{"dashboard": {"value": "Dashboard", "url": "/dashboard/"}}'::jsonb
where navigation is not null
	and not navigation ? 'dashboard';

alter table public.page_versions enable trigger check_page_version_change;

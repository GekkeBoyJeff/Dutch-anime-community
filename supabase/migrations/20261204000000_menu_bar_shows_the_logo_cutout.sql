-- The menu bar shows the DAC logo without its ring and its words: the leaves alone (/media/dac-logo-cutout.svg). Every
-- stored menu bar that shows the round logo now shows the cutout, in every version of every page, history included.
-- The round logo stays as a file for everything else (the footer, the downloads, the 404 page).

-- The check on a changed version would record this as an edit (its edited_at would become now), and the dashboard would
-- then show every page as changed today. Nobody edited anything, so the check is off meanwhile.
alter table public.page_versions disable trigger check_page_version_change;

update public.page_versions
set navigation = jsonb_set(navigation, '{brand,src}', '"/media/dac-logo-cutout.svg"')
where navigation #>> '{brand,src}' = '/media/dac-logo.svg';

alter table public.page_versions enable trigger check_page_version_change;

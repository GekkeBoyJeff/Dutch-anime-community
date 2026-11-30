-- The menu bar and the footer of the site become editable under Inhoud, with the page editor: drafts, approval by the web
-- developer, versions and the preview, as for a page. They are one record of the pages table with a kind of its own,
-- site, holding two blocks: Navigation (the logo, Inloggen, the buttons and the featured cards of the menus) and Footer.
-- It is never a page of the site, never in the list of pages and never in the menu; the build reads it for the frame of
-- every page. The links to the pages in the menu bar still come from the pages' places in the menu.


-- ---------------------------------------------------------------------------------------------------
-- 1. The kind of a record
-- ---------------------------------------------------------------------------------------------------

-- page: a page of the site. site: the menu bar and the footer. The insert grant has no kind, so a page that is added is
-- always a page.
alter table public.pages
	add column kind text not null default 'page' check (kind in ('page', 'site'));

-- There is one menu bar and one footer.
create unique index pages_one_site_idx on public.pages (kind) where kind = 'site';

-- The build reads the kind, to keep the menu and footer apart from the pages.
grant select (kind) on public.pages to anon;


-- ---------------------------------------------------------------------------------------------------
-- 2. Nobody removes it
-- ---------------------------------------------------------------------------------------------------

drop policy "The web developer removes pages, except Home" on public.pages;

create policy "The web developer removes pages, not Home or the site parts"
on public.pages for delete
to authenticated
using ((select private.is_web_developer()) and path <> '/' and kind = 'page');


-- ---------------------------------------------------------------------------------------------------
-- 3. The menu bar and footer as the site has them now, live
-- ---------------------------------------------------------------------------------------------------

-- Made here and not in the seed: the web developer adds pages in the dashboard, but nobody can add this record there,
-- and every build needs it.
insert into public.pages (path, title, icon, kind)
values ('/navigatie-en-footer', 'Navigatie en footer', 'menu', 'site');

insert into public.page_versions (page_id, blocks, status, decided_at)
select id, $blocks$[{"id":"navigation","block":"Navigation","props":{"brand":{"title":"Dutch Anime Community","src":"/media/dac-logo.svg"},"login":{"label":"Inloggen","url":"/login"},"support":{"label":"Steun DAC","url":"/steun-dac"},"cta":{"label":"Word lid","url":"/word-lid"},"featured":{"community":{"image":"/media/amelia-knuffel.png","caption":"Elke vrijdag · 20:00","title":"Watchparty in #cinema","text":"Drie afleveringen, samen kijken en kletsen in de chat.","link":{"label":"Naar de agenda","url":"/agenda"}},"about":{"faces":[{"initials":"NS"},{"initials":"NS"},{"initials":"NS"},{"initials":"NS"},{"initials":"NS"}],"caption":"Het team","title":"Iedereen met een rol","text":"Leiding, yakuza, standcrew en events. Allemaal vrijwilligers.","link":{"label":"Bekijk het team","url":"/team"}}}}},{"id":"footer","block":"Footer","props":{"brand":{"title":"Dutch Anime Community","src":"/media/dac-logo.svg"},"actions":[{"value":"Steun DAC","url":"/steun-dac","variant":"outline"}],"about":"De grootste anime community van Nederland. Gemaakt door vrijwilligers, sinds 2019.","socials":[{"label":"Discord","url":"https://discord.gg/dutchanimecommunity","icon":"discord"},{"label":"Instagram","url":"https://www.instagram.com/dutchanimecommunity/","icon":"instagram"},{"label":"TikTok","url":"https://www.tiktok.com/@dutchanimecommunity","icon":"tiktok"}],"navColumns":[{"title":"Meedoen","links":[{"value":"Word lid","url":"/word-lid"},{"value":"Agenda","url":"/agenda"},{"value":"Op de con","url":"/op-de-con"},{"value":"Help mee","url":"/help-mee"}]},{"title":"DAC","links":[{"value":"Over DAC","url":"/over-dac"},{"value":"Het team","url":"/team"},{"value":"Nieuws","url":"/nieuws"},{"value":"Amelia","url":"/amelia"},{"value":"Steun DAC","url":"/steun-dac"}]},{"title":"Samenwerken","links":[{"value":"Partners","url":"/partners"},{"value":"Logo en foto’s","url":"/contact#logo-en-fotos"}]},{"title":"Afspraken","links":[{"value":"Regels en veiligheid","url":"/regels"},{"value":"Privacy","url":"/privacy"},{"value":"Contact","url":"/contact"}]}],"legalLinks":[{"value":"Regels en veiligheid","url":"/regels"},{"value":"Privacy","url":"/privacy"},{"value":"Cookies","url":"/privacy#cookies"}]}}]$blocks$::jsonb, 'live', now()
from public.pages
where kind = 'site';

update public.pages as page
set live_version_id = version.id
from public.page_versions as version
where version.page_id = page.id and page.kind = 'site' and version.status = 'live';

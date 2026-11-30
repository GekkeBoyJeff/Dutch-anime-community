-- Inhoud in the dashboard: the pages of the public site with their blocks, the news posts and thank-you posts, and the
-- media library (photos the pages and posts use). The site is a static export, so nothing here is read while someone
-- visits the site: publishing starts a new build (decision V2), and that build reads the published rows with the
-- public (anon) key. So anon may read exactly what is live, and nothing else.
--
-- Pages (decisions V3, V33): a page is a list of blocks, each block a content block of the site with its props. A
-- change is a new version of the page; the editors (redactie) change fields and send it for approval, and only the
-- web developer (an internal role) approves it, adds or removes blocks, and adds or removes pages. Until a version is
-- approved the live version stays as it was. Team, stories, the roles of Help mee and the cons are fields of a page,
-- not tables of their own (V34).
--
-- Posts: Nieuws (from DAC, or with a partner) and Bedankpost (after an event). The editors write and publish posts
-- themselves (V33). A paid partnership has an amount, which lands once in Geld › Inkomsten as a sponsor income, and a
-- last day, after which a daily job takes the post offline. The amount is never readable by anon.
--
-- Who may do what follows the access per module from the first migration: Inhoud (module 'content') with read access
-- reads everything here, with edit access writes it. Only the web developer approves pages and adds or removes them.


-- ---------------------------------------------------------------------------------------------------
-- 1. Types
-- ---------------------------------------------------------------------------------------------------

-- The steps of a page version: being edited (draft), sent for approval (waiting), sent back by the web developer with
-- a word (returned), the version on the site (live), or a former live version (replaced, kept as history).
create type public.page_version_status as enum ('draft', 'waiting', 'returned', 'live', 'replaced');

-- The two kinds of post: news (Nieuws) and a thank-you post after an event (Bedankpost).
create type public.post_kind as enum ('news', 'thank_you');

-- A post is a concept (draft), on the site (published), or ended: a paid partnership after its last day.
create type public.post_status as enum ('draft', 'published', 'ended');

-- Notifications about pages: "Over DAC wacht op je", "Over DAC staat live", "Over DAC is teruggestuurd". Jij ›
-- Meldingen shows no switch for them: they answer something you sent or must decide. The new value is only used inside
-- plpgsql bodies below, which read it when they run, after this migration has committed.
alter type public.notification_kind add value 'content';


-- ---------------------------------------------------------------------------------------------------
-- 2. Tables
-- ---------------------------------------------------------------------------------------------------

-- The pages of the site. Only the web developer adds one (a title and an address, no templates) or removes one.
create table public.pages (
	id bigint generated always as identity primary key,
	-- The address on the site: '/' for Home, '/over-dac' for Over DAC.
	path text not null unique check (path ~ '^/([a-z0-9]+(-[a-z0-9]+)*)?$' and char_length(path) <= 80),
	title text not null check (char_length(title) between 1 and 100),
	-- The icon in the list of pages (an icon name of the dashboard, such as 'home').
	icon text not null default 'file' check (char_length(icon) between 1 and 40),
	-- The version that is on the site; null until the first approval. Set only by approve_page_version() (no column
	-- grant), so a page never goes live without the web developer.
	live_version_id bigint,
	created_by bigint default private.current_member_id() references public.members (id) on delete set null,
	created_at timestamptz not null default now()
);

create index pages_created_by_idx on public.pages (created_by);

alter table public.pages enable row level security;

-- Every version of a page: the open one being edited or waiting, the live one and the ones before it.
create table public.page_versions (
	id bigint generated always as identity primary key,
	page_id bigint not null references public.pages (id) on delete cascade,
	-- The blocks in order: [{ "id": "<random>", "block": "AboutHeader", "props": { … } }]. "block" is the name of a
	-- content block of the site, "props" its props; the id keeps a block recognisable between versions.
	blocks jsonb not null default '[]' check (jsonb_typeof(blocks) = 'array'),
	status public.page_version_status not null default 'draft',
	-- The word to the web developer when sending it ("Nieuwe teamfoto en Lotte erbij."). Optional.
	message text check (char_length(message) between 1 and 1000),
	-- The web developer's word when sending it back.
	return_message text check (char_length(return_message) between 1 and 1000),
	-- Who changed it last, and when ("Opgeslagen 14:02"). A trigger keeps both up to date.
	edited_by bigint default private.current_member_id() references public.members (id) on delete set null,
	edited_at timestamptz not null default now(),
	-- Who sent it for approval, and when: they hear whether it went live or came back.
	sent_by bigint references public.members (id) on delete set null,
	sent_at timestamptz,
	-- Who approved or sent it back, and when.
	decided_by bigint references public.members (id) on delete set null,
	decided_at timestamptz
);

create index page_versions_page_id_idx on public.page_versions (page_id);
create index page_versions_edited_by_idx on public.page_versions (edited_by);
create index page_versions_sent_by_idx on public.page_versions (sent_by);
create index page_versions_decided_by_idx on public.page_versions (decided_by);
-- One open version per page: everyone edits the same draft.
create unique index page_versions_one_open_idx on public.page_versions (page_id)
where status in ('draft', 'waiting', 'returned');

alter table public.page_versions enable row level security;

alter table public.pages
add constraint pages_live_version_id_fkey foreign key (live_version_id) references public.page_versions (id);

create index pages_live_version_id_idx on public.pages (live_version_id);

-- The photos and files the site uses, uploaded under Inhoud › Media. A file can belong to an event, so a thank-you
-- post finds the photos of its con.
create table public.media (
	id bigint generated always as identity primary key,
	-- The file's path in the public Storage bucket media: a random name, so an unused file cannot be guessed. A path
	-- that starts with "/" is a file of the site itself (public/media/), such as the photos the site was built with. Never
	-- an address with a scheme ("javascript:…"): the site puts it in an <img>, so only paths get in.
	path text not null unique check (char_length(path) between 1 and 300 and path !~* '^[a-z][a-z0-9+.-]*:'),
	-- The name the file had on the uploader's computer ("meetup-denhaag.jpg").
	file_name text not null check (char_length(file_name) between 1 and 200),
	-- What is on it, for screen readers. Optional.
	alt text check (char_length(alt) between 1 and 300),
	event_id bigint references public.events (id) on delete set null,
	uploaded_by bigint default private.current_member_id() references public.members (id) on delete set null,
	created_at timestamptz not null default now()
);

create index media_event_id_idx on public.media (event_id);
create index media_uploaded_by_idx on public.media (uploaded_by);
create index media_created_at_idx on public.media (created_at desc);

alter table public.media enable row level security;

-- Posts, written in the order and type of the site: the photo, the tag, the title, the short description, the text.
-- A concept may still be empty; publish_post() checks that what the site needs is there.
create table public.posts (
	id bigint generated always as identity primary key,
	kind public.post_kind not null,
	status public.post_status not null default 'draft',
	-- The last part of the address, /nieuws/<slug>. Set once by publish_post(), so a shared link keeps working.
	slug text unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 80),
	title text not null default '' check (char_length(title) <= 150),
	-- The short description under the title and on its card: at most 160 characters (the counter in the editor).
	intro text not null default '' check (char_length(intro) <= 160),
	-- The text as simple HTML: headings, paragraphs, lists, quotes, bold, italic and links; no pictures. The site cleans
	-- it again when it shows it (the Content component).
	body text not null default '' check (char_length(body) <= 20000),
	-- The photo on top: a path in the bucket media, or a file of the site itself ("/media/…"); never a scheme, as for media.
	photo_path text check (char_length(photo_path) between 1 and 300 and photo_path !~* '^[a-z][a-z0-9+.-]*:'),
	-- Nieuws: the event it is about (optional). Bedankpost: the event it thanks.
	event_id bigint references public.events (id) on delete set null,
	-- Nieuws "Met een partner": the partner's name, one line about them, the button and its link, and a logo.
	is_with_partner boolean not null default false,
	partner_name text check (char_length(partner_name) between 1 and 100),
	partner_line text check (char_length(partner_line) between 1 and 200),
	partner_button text check (char_length(partner_button) between 1 and 60),
	-- Only https: the partner's button leads off the site, and nothing else (a javascript: link) may get in.
	partner_url text check (partner_url ~ '^https://' and char_length(partner_url) <= 300),
	partner_logo_path text check (char_length(partner_logo_path) between 1 and 300 and partner_logo_path !~* '^[a-z][a-z0-9+.-]*:'),
	-- Bedankpost: which parts of the event go on the post (each can be switched off), and what they are. The figures
	-- and photos are copied in when the event is chosen, because the site may not read scans or the media library.
	show_figures boolean not null default true,
	show_photos boolean not null default true,
	show_thanks boolean not null default true,
	-- [{ "value": "412", "label": "kaarten gescand" }]
	figures jsonb not null default '[]' check (jsonb_typeof(figures) = 'array'),
	photo_paths text[] not null default '{}' check (cardinality(photo_paths) <= 3 and array_to_string(photo_paths, ' ') !~* '(^| )[a-z][a-z0-9+.-]*:'),
	-- The first names under "Met dank aan": the event's staff who want to be on the site, and whoever was added.
	thanks_names text[] not null default '{}' check (cardinality(thanks_names) <= 60),
	created_by bigint default private.current_member_id() references public.members (id) on delete set null,
	updated_at timestamptz not null default now(),
	-- Who published it first and when: "Geschreven door" and the date on its card come from publishing.
	published_by bigint references public.members (id) on delete set null,
	published_at timestamptz,
	check (kind = 'news' or not is_with_partner),
	check (status = 'draft' or (slug is not null and published_at is not null))
);

create index posts_status_published_at_idx on public.posts (status, published_at desc);
create index posts_event_id_idx on public.posts (event_id);
create index posts_created_by_idx on public.posts (created_by);
create index posts_published_by_idx on public.posts (published_by);

alter table public.posts enable row level security;

-- A paid partnership ("Betaalde samenwerking"): the partner pays DAC to place the post. Its own table, so the amount can
-- be kept from anon with a column grant while the site still reads that there is one and its last day. The site then
-- shows once, above the title, "In samenwerking met …"; the word "betaald" is never on the site.
create table public.post_partnerships (
	post_id bigint primary key references public.posts (id) on delete cascade,
	amount_cents integer not null check (amount_cents between 1 and 10000000),
	-- "Live tot en met": the last day on the site (Dutch date). The day after, end_expired_posts() takes it offline.
	live_until date not null,
	-- The income in Geld that publish_post() made for it. Unique: one income per partnership.
	income_id bigint unique references public.incomes (id) on delete set null
);

alter table public.post_partnerships enable row level security;


-- ---------------------------------------------------------------------------------------------------
-- 3. Helpers
-- ---------------------------------------------------------------------------------------------------

-- Whether the signed-in member is a web developer (the internal role that only the oyabun gives). Only they add and
-- remove pages and blocks and approve a page.
create function private.is_web_developer()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
	select exists (
		select 1
		from public.member_internal_roles as held
		where held.member_id = private.current_member_id() and held.internal_role = 'web_developer'
	);
$$;

-- The block ids of a list of blocks, in order, to compare two versions.
create function private.block_ids(blocks jsonb)
returns jsonb
language sql
immutable
set search_path = ''
as $$
	select coalesce(jsonb_agg(block -> 'id' order by position), '[]'::jsonb)
	from jsonb_array_elements(blocks) with ordinality as listed (block, position);
$$;

-- The fields an editor may change per kind of block, as dotted paths into the block's props: plain text fields,
-- photo fields, and lists whose items may be added, removed and changed in the listed item fields. This is the same
-- map as the editor's (src/app/dashboard/inhoud/pagina/pageBlocks.ts); a field added there must be added here too, or
-- the database refuses the change. Anything else in a block is for the web developer (V33).
create function private.editable_block_fields(block_name text)
returns jsonb
language sql
immutable
set search_path = ''
as $$
	select (case block_name
		when 'Hero' then '{"fields": ["title", "intro"], "images": ["photo.src"], "lists": {"figures": ["value", "label"]}}'
		when 'AboutHeader' then '{"fields": ["title", "intro"], "images": ["photos.0.src"], "lists": {}}'
		when 'AmeliaHeader' then '{"fields": ["title", "intro"], "images": [], "lists": {}}'
		when 'PageHeader' then '{"fields": ["title", "intro"], "images": [], "lists": {"rules": ["title", "text"]}}'
		when 'Agenda' then '{"fields": ["heading.title", "heading.intro"], "images": [], "lists": {}}'
		when 'WhatWeDo' then '{"fields": ["heading.title", "heading.intro"], "images": [], "lists": {"items": ["title"]}}'
		when 'Stories' then '{"fields": ["heading.title", "heading.intro"], "images": [], "lists": {"items": ["quote"]}}'
		when 'TheStand' then '{"fields": ["heading.title", "heading.intro"], "images": [], "lists": {"items": ["title", "line"]}}'
		when 'CardReady' then '{"fields": ["title", "intro"], "images": [], "lists": {}}'
		when 'News' then '{"fields": ["heading.title", "heading.intro"], "images": [], "lists": {}}'
		when 'WhatWeStandFor' then '{"fields": ["heading.title", "heading.intro"], "images": [], "lists": {"items": ["title", "text"]}}'
		when 'History' then '{"fields": ["heading.title", "heading.intro"], "images": [], "lists": {"moments": ["year", "text"]}}'
		when 'Team' then '{"fields": ["title", "intro"], "images": [], "lists": {"members": ["card.name", "card.rankLabel", "card.favoriteAnime"]}}'
		when 'Questions' then '{"fields": ["title", "intro"], "images": [], "lists": {"items": ["title", "value"]}}'
		when 'EveryWeek' then '{"fields": ["heading.title", "heading.intro"], "images": [], "lists": {}}'
		when 'PastMeetups' then '{"fields": ["heading.title", "heading.intro"], "images": [], "lists": {"items": ["title", "line"]}}'
		when 'ClosingCall' then '{"fields": ["title", "intro"], "images": [], "lists": {}}'
		when 'WhereYouFindUs' then '{"fields": ["heading.title", "heading.intro"], "images": [], "lists": {"groups": ["title", "intro"]}}'
		when 'Support' then '{"fields": ["title", "intro"], "images": [], "lists": {}}'
		when 'WhereDonationGoes' then '{"fields": ["heading.title", "heading.intro"], "images": [], "lists": {"goals": ["title", "text"]}}'
		when 'SupporterThanks' then '{"fields": ["title", "note"], "images": [], "lists": {}}'
		when 'Report' then '{"fields": ["title", "intro"], "images": [], "lists": {"steps": ["title", "text"]}}'
		when 'WhoAmeliaIs' then '{"fields": ["title", "intro", "lead", "text"], "images": [], "lists": {"facts": ["label", "value"]}}'
		when 'Commands' then '{"fields": ["title", "intro"], "images": [], "lists": {"commands": ["command", "title", "text"]}}'
		when 'Gallery' then '{"fields": ["title", "intro"], "images": [], "lists": {"items": ["caption"]}}'
		else '{"fields": [], "images": [], "lists": {}}'
	end)::jsonb;
$$;

-- A value with these dotted paths taken out ("heading.title" removes value -> heading -> title). A path that is not
-- there changes nothing.
create function private.without_paths(value jsonb, paths jsonb)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
declare
	path text;
begin
	for path in select jsonb_array_elements_text(paths) loop
		value := value #- string_to_array(path, '.');
	end loop;

	return value;
end;
$$;

-- Whether a value holds a link that is not a web page, a place on this site, or an e-mail address: a string under a
-- key that holds an address (url, href, src, a logo or a picture). A javascript: link would run code on the site.
-- Empty is allowed: a photo field that was cleared.
create function private.has_unsafe_link(target jsonb, key text default null)
returns boolean
language sql
immutable
set search_path = ''
as $$
	select case jsonb_typeof(target)
		when 'object' then coalesce(
			(select bool_or(private.has_unsafe_link(child.value, child.key)) from jsonb_each(target) as child),
			false
		)
		when 'array' then coalesce(
			(select bool_or(private.has_unsafe_link(item.value, key)) from jsonb_array_elements(target) as item),
			false
		)
		when 'string' then (key ~* '(url|href|src)$' or key in ('logo', 'mascot', 'picture', 'poster'))
			and target #>> '{}' <> ''
			and target #>> '{}' !~* '^(https?://|/|#|mailto:)'
		else false
	end;
$$;

-- Whether every editable path of a value holds text (or nothing): a field of the editor is never an object or a list.
create function private.paths_hold_text(target jsonb, paths jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
	select coalesce(bool_and(coalesce(jsonb_typeof(target #> string_to_array(path.value, '.')), 'null') in ('string', 'null')), true)
	from jsonb_array_elements_text(paths) as path;
$$;

-- Whether the editor kept to the fields of one block: everything outside the editable paths is as it was, the fields
-- hold text, and every item of a list is an item that was there (or a copy of one) with only its item fields and its
-- id changed. Safe addresses in photo fields are checked for the whole version by has_unsafe_link().
create function private.is_field_change(old_block jsonb, new_block jsonb)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
	spec jsonb := private.editable_block_fields(new_block ->> 'block');
	list_key text;
	item_paths jsonb;
	new_item jsonb;
	old_items jsonb;
	new_items jsonb;
begin
	if (old_block - 'props') is distinct from (new_block - 'props') then
		return false;
	end if;

	if private.without_paths(old_block -> 'props', (spec -> 'fields') || (spec -> 'images')) - array(select jsonb_object_keys(spec -> 'lists'))
		is distinct from
		private.without_paths(new_block -> 'props', (spec -> 'fields') || (spec -> 'images')) - array(select jsonb_object_keys(spec -> 'lists')) then
		return false;
	end if;

	if not private.paths_hold_text(new_block -> 'props', (spec -> 'fields') || (spec -> 'images')) then
		return false;
	end if;

	for list_key, item_paths in select * from jsonb_each(spec -> 'lists') loop
		old_items := coalesce(old_block -> 'props' -> list_key, '[]'::jsonb);
		new_items := coalesce(new_block -> 'props' -> list_key, '[]'::jsonb);

		if jsonb_typeof(new_items) <> 'array' then
			return false;
		end if;

		for new_item in select jsonb_array_elements(new_items) loop
			-- An item is a (copy of an) item that was there, or a new item that holds nothing but its item fields.
			if not private.paths_hold_text(new_item, item_paths) or (
				private.without_paths(new_item, item_paths || '["id"]') <> '{}'::jsonb
				and not exists (
					select 1
					from jsonb_array_elements(case when jsonb_typeof(old_items) = 'array' then old_items else '[]'::jsonb end) as old_item
					where private.without_paths(old_item.value, item_paths || '["id"]') = private.without_paths(new_item, item_paths || '["id"]')
				)
			) then
				return false;
			end if;
		end loop;
	end loop;

	return true;
end;
$$;

-- Trigger on page_versions: keeps who changed it and when, and guards what may change. For everyone: no link in any
-- block may be anything but a web page, a place on the site or an e-mail address. For everyone but the web developer
-- (V33): the blocks stay the same blocks in the same order (a new draft starts from the live version), and within a
-- block only the fields of the editor change (private.editable_block_fields). So the web developer approves exactly
-- what the list of changes shows. RLS cannot compare a row with another row, so this is a trigger.
create function private.check_page_version_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
	base_blocks jsonb;
	position integer;
begin
	if private.has_unsafe_link(new.blocks) then
		raise exception 'A link in a block must start with https://, http://, /, # or mailto:'
			using errcode = 'check_violation';
	end if;

	if tg_op = 'UPDATE' then
		base_blocks := old.blocks;
	else
		select version.blocks into base_blocks
		from public.pages as page
		join public.page_versions as version on version.id = page.live_version_id
		where page.id = new.page_id;
	end if;

	base_blocks := coalesce(base_blocks, '[]'::jsonb);

	if private.current_member_id() is not null and not private.is_web_developer() then
		if private.block_ids(new.blocks) is distinct from private.block_ids(base_blocks) then
			raise exception 'Only the web developer adds, removes or moves blocks'
				using errcode = 'insufficient_privilege';
		end if;

		for position in 0 .. jsonb_array_length(new.blocks) - 1 loop
			if not private.is_field_change(base_blocks -> position, new.blocks -> position) then
				raise exception 'An editor changes only the fields of a block'
					using errcode = 'insufficient_privilege';
			end if;
		end loop;
	end if;

	new.edited_by := coalesce(private.current_member_id(), new.edited_by);
	new.edited_at := now();

	return new;
end;
$$;

create trigger check_page_version_change
before insert or update of blocks on public.page_versions
for each row execute function private.check_page_version_change();

-- Trigger on posts: the time of the last change, for "Concept · opgeslagen 10:42".
create function private.touch_post()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
	new.updated_at := now();

	return new;
end;
$$;

create trigger touch_post
before update on public.posts
for each row execute function private.touch_post();

-- Asks the Edge Function trigger-deploy to build and deploy the site (V2), the same way send_push reaches send-push:
-- pg_net in the background after the commit, with the secret key from Vault. Without those Vault entries (the local
-- database) it does nothing.
create function private.request_deploy()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
	project_url text;
	secret_key text;
begin
	select decrypted_secret into project_url from vault.decrypted_secrets where name = 'supabase_url';
	select decrypted_secret into secret_key from vault.decrypted_secrets where name = 'supabase_secret_key';

	if project_url is null or secret_key is null then
		return;
	end if;

	perform net.http_post(
		url := project_url || '/functions/v1/trigger-deploy',
		headers := jsonb_build_object('Content-Type', 'application/json', 'apikey', secret_key),
		body := '{}'::jsonb
	);
end;
$$;

-- Trigger on pages: a removed page leaves the site with the next build.
create function private.deploy_after_page_delete()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
	perform private.request_deploy();

	return null;
end;
$$;

create trigger deploy_after_page_delete
after delete on public.pages
for each statement execute function private.deploy_after_page_delete();


-- ---------------------------------------------------------------------------------------------------
-- 4. Policies and grants
-- ---------------------------------------------------------------------------------------------------

revoke all on table public.pages, public.page_versions, public.media, public.posts, public.post_partnerships
from public, anon, authenticated, service_role;

-- pages: the site (anon) reads the pages that are live; Inhoud reads them all.
create policy "The site reads live pages"
on public.pages for select
to anon
using (live_version_id is not null);

create policy "Inhoud reads pages"
on public.pages for select
to authenticated
using (live_version_id is not null or (select private.access_level('content')) <> 'none');

-- Adding and removing a page touches the menu and the addresses, so only the web developer does it. Home stays.
create policy "The web developer adds pages"
on public.pages for insert
to authenticated
with check ((select private.is_web_developer()));

create policy "The web developer removes pages, except Home"
on public.pages for delete
to authenticated
using ((select private.is_web_developer()) and path <> '/');

grant select (id, path, title, icon, live_version_id) on public.pages to anon;
grant select, delete on public.pages to authenticated;
grant insert (path, title, icon) on public.pages to authenticated;

-- page_versions: the site reads only a page's live version, never a concept; Inhoud reads every version.
create policy "The site reads live versions"
on public.page_versions for select
to anon
using (exists (select 1 from public.pages as page where page.live_version_id = page_versions.id));

create policy "Inhoud reads versions"
on public.page_versions for select
to authenticated
using (
	exists (select 1 from public.pages as page where page.live_version_id = page_versions.id)
	or (select private.access_level('content')) <> 'none'
);

-- Inhoud (edit) starts a draft and changes it while it is a draft or sent back. The status is not in the column grant:
-- sending, approving and sending back go through the functions below.
create policy "Inhoud starts a draft"
on public.page_versions for insert
to authenticated
with check ((select private.access_level('content')) = 'edit');

create policy "Inhoud changes a draft"
on public.page_versions for update
to authenticated
using ((select private.access_level('content')) = 'edit' and status in ('draft', 'returned'))
with check ((select private.access_level('content')) = 'edit' and status in ('draft', 'returned'));

grant select (id, page_id, blocks, status) on public.page_versions to anon;
grant select on public.page_versions to authenticated;
grant insert (page_id, blocks), update (blocks) on public.page_versions to authenticated;

-- media: Inhoud reads the library and edits it. The files are served from a public bucket; the rows are not for anon.
create policy "Inhoud reads media"
on public.media for select
to authenticated
using ((select private.access_level('content')) <> 'none');

create policy "Inhoud adds media"
on public.media for insert
to authenticated
with check ((select private.access_level('content')) = 'edit');

create policy "Inhoud changes media"
on public.media for update
to authenticated
using ((select private.access_level('content')) = 'edit')
with check ((select private.access_level('content')) = 'edit');

create policy "Inhoud removes media"
on public.media for delete
to authenticated
using ((select private.access_level('content')) = 'edit');

grant select, delete on public.media to authenticated;
grant insert (path, file_name, alt, event_id), update (alt, event_id) on public.media to authenticated;

-- posts: the site reads published posts, never a concept or an ended partnership; Inhoud reads every post.
create policy "The site reads published posts"
on public.posts for select
to anon
using (status = 'published');

create policy "Inhoud reads posts"
on public.posts for select
to authenticated
using (status = 'published' or (select private.access_level('content')) <> 'none');

-- The editors write posts. The status, slug and who published are not in the column grant: publish_post() sets them.
create policy "Inhoud writes posts"
on public.posts for insert
to authenticated
with check ((select private.access_level('content')) = 'edit');

create policy "Inhoud changes posts"
on public.posts for update
to authenticated
using ((select private.access_level('content')) = 'edit')
with check ((select private.access_level('content')) = 'edit');

grant select on public.posts to anon, authenticated;
grant insert (
	kind, title, intro, body, photo_path, event_id, is_with_partner, partner_name, partner_line, partner_button,
	partner_url, partner_logo_path, show_figures, show_photos, show_thanks, figures, photo_paths, thanks_names
), update (
	title, intro, body, photo_path, event_id, is_with_partner, partner_name, partner_line, partner_button,
	partner_url, partner_logo_path, show_figures, show_photos, show_thanks, figures, photo_paths, thanks_names
) on public.posts to authenticated;

-- post_partnerships: the site reads that a published post is a partnership and its last day, never the amount (the
-- anon grant leaves amount_cents and income_id out). In the dashboard only Inhoud reads them, amount included.
create policy "The site reads partnerships of published posts"
on public.post_partnerships for select
to anon
using (exists (select 1 from public.posts as post where post.id = post_partnerships.post_id and post.status = 'published'));

create policy "Inhoud reads partnerships"
on public.post_partnerships for select
to authenticated
using ((select private.access_level('content')) <> 'none');

create policy "Inhoud adds partnerships"
on public.post_partnerships for insert
to authenticated
with check ((select private.access_level('content')) = 'edit');

create policy "Inhoud changes partnerships"
on public.post_partnerships for update
to authenticated
using ((select private.access_level('content')) = 'edit')
with check ((select private.access_level('content')) = 'edit');

-- Switching the partnership off removes the row. An income it already made stays in Geld: money that came in.
create policy "Inhoud removes partnerships"
on public.post_partnerships for delete
to authenticated
using ((select private.access_level('content')) = 'edit');

grant select (post_id, live_until) on public.post_partnerships to anon;
grant select, delete on public.post_partnerships to authenticated;
grant insert (post_id, amount_cents, live_until), update (amount_cents, live_until)
on public.post_partnerships to authenticated;


-- ---------------------------------------------------------------------------------------------------
-- 5. Functions the dashboard calls
-- ---------------------------------------------------------------------------------------------------

-- The address of a page in the dashboard's editor, for the link in a notification.
create function private.page_editor_url(target_page bigint)
returns text
language sql
immutable
set search_path = ''
as $$
	select '/dashboard/inhoud/pagina/?id=' || target_page;
$$;

-- RPC: sends the open version of a page to the web developer ("Ter goedkeuring"), with an optional word. Every web
-- developer gets a notification. The page stays as it was until it is approved.
create function public.send_page_for_approval(target_version bigint, message text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
	version public.page_versions;
	page_title text;
	clean_message text := nullif(trim(message), '');
begin
	if private.access_level('content') <> 'edit' then
		raise exception 'send_page_for_approval: no edit access to Inhoud' using errcode = 'insufficient_privilege';
	end if;

	select * into version from public.page_versions where id = target_version for update;

	if version.id is null or version.status not in ('draft', 'returned') then
		raise exception 'send_page_for_approval: not a draft' using errcode = 'check_violation';
	end if;

	update public.page_versions
	set status = 'waiting', message = clean_message, return_message = null, sent_by = private.current_member_id(),
		sent_at = now()
	where id = target_version;

	select title into page_title from public.pages where id = version.page_id;

	insert into public.notifications (member_id, kind, title, body, href)
	select held.member_id, 'content', page_title || ' wacht op je',
		private.first_name(private.current_member_id()) || ' stuurde een wijziging ter goedkeuring.',
		private.page_editor_url(version.page_id)
	from public.member_internal_roles as held
	where held.internal_role = 'web_developer' and held.member_id <> private.current_member_id();
end;
$$;

-- RPC for the web developer: approves the open version of a page and puts it live ("Goedkeuren en publiceren"). The
-- version before it is kept as replaced. Who sent it gets a notification, and the site is built again. A draft the web
-- developer made themselves can go live without sending it first.
create function public.approve_page_version(target_version bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
	version public.page_versions;
	page_title text;
begin
	if not private.is_web_developer() then
		raise exception 'approve_page_version: only the web developer approves a page' using errcode = 'insufficient_privilege';
	end if;

	select * into version from public.page_versions where id = target_version for update;

	if version.id is null
		or not (version.status = 'waiting' or (version.status in ('draft', 'returned') and version.edited_by = private.current_member_id())) then
		raise exception 'approve_page_version: nothing waits for approval' using errcode = 'check_violation';
	end if;

	update public.page_versions
	set status = 'replaced'
	where page_id = version.page_id and status = 'live';

	update public.page_versions
	set status = 'live', return_message = null, decided_by = private.current_member_id(), decided_at = now()
	where id = target_version;

	update public.pages set live_version_id = target_version where id = version.page_id
	returning title into page_title;

	if version.sent_by is not null and version.sent_by <> private.current_member_id() then
		insert into public.notifications (member_id, kind, title, body, href)
		values (version.sent_by, 'content', page_title || ' staat live',
			private.first_name(private.current_member_id()) || ' keurde je wijziging goed.',
			private.page_editor_url(version.page_id));
	end if;

	perform private.request_deploy();
end;
$$;

-- RPC for the web developer: sends a waiting version back with a word ("Terugsturen"). The page stays as it was; who
-- sent it gets a notification with the word and can change it and send it again.
create function public.return_page_version(target_version bigint, message text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
	version public.page_versions;
	page_title text;
	clean_message text := nullif(trim(message), '');
begin
	if not private.is_web_developer() then
		raise exception 'return_page_version: only the web developer sends a page back' using errcode = 'insufficient_privilege';
	end if;

	if clean_message is null then
		raise exception 'return_page_version: a word is needed' using errcode = 'check_violation';
	end if;

	select * into version from public.page_versions where id = target_version for update;

	if version.id is null or version.status <> 'waiting' then
		raise exception 'return_page_version: nothing waits for approval' using errcode = 'check_violation';
	end if;

	update public.page_versions
	set status = 'returned', return_message = clean_message, decided_by = private.current_member_id(), decided_at = now()
	where id = target_version;

	select title into page_title from public.pages where id = version.page_id;

	if version.sent_by is not null then
		insert into public.notifications (member_id, kind, title, body, href)
		values (version.sent_by, 'content', page_title || ' is teruggestuurd',
			private.first_name(private.current_member_id()) || ': “' || clean_message || '”',
			private.page_editor_url(version.page_id));
	end if;
end;
$$;

-- RPC: publishes a post, or publishes its changes again. The editors do this themselves (V33). The first time it gets
-- its address and "Geschreven door" (who publishes). A paid partnership becomes one sponsor income in Geld, kept up to
-- date when the post is published again; the editors have no access to Geld, so this function writes it.
create function public.publish_post(target_post bigint, new_slug text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
	post public.posts;
	partnership public.post_partnerships;
	new_income_id bigint;
begin
	if private.access_level('content') <> 'edit' then
		raise exception 'publish_post: no edit access to Inhoud' using errcode = 'insufficient_privilege';
	end if;

	select * into post from public.posts where id = target_post for update;

	if post.id is null then
		raise exception 'publish_post: no such post' using errcode = 'no_data_found';
	end if;

	if trim(post.title) = '' or trim(post.intro) = '' or post.photo_path is null then
		raise exception 'publish_post: a post needs a photo, a title and a short description' using errcode = 'check_violation';
	end if;

	if post.is_with_partner and (post.partner_name is null or post.partner_url is null) then
		raise exception 'publish_post: a partner needs a name and a link' using errcode = 'check_violation';
	end if;

	select * into partnership from public.post_partnerships where post_id = target_post for update;

	if partnership.post_id is not null and not post.is_with_partner then
		raise exception 'publish_post: a paid partnership is with a partner' using errcode = 'check_violation';
	end if;

	if partnership.post_id is not null and partnership.live_until < (now() at time zone 'Europe/Amsterdam')::date then
		raise exception 'publish_post: the last day has passed' using errcode = 'check_violation';
	end if;

	update public.posts
	set
		status = 'published',
		slug = coalesce(post.slug, new_slug),
		published_by = coalesce(post.published_by, private.current_member_id()),
		published_at = coalesce(post.published_at, now())
	where id = target_post;

	if partnership.post_id is not null and partnership.income_id is null then
		insert into public.incomes (kind, source, description, amount_cents, received_on)
		values ('sponsor', post.partner_name, left(post.title, 200), partnership.amount_cents,
			(now() at time zone 'Europe/Amsterdam')::date)
		returning id into new_income_id;

		update public.post_partnerships set income_id = new_income_id where post_id = target_post;
	elsif partnership.post_id is not null then
		update public.incomes
		set source = post.partner_name, description = left(post.title, 200), amount_cents = partnership.amount_cents
		where id = partnership.income_id;
	end if;

	perform private.request_deploy();
end;
$$;

-- RPC: names and photos of the people Inhoud shows (who edited a page, who wrote a post, the web developer). Only Leden
-- may read the members table, so Inhoud gets exactly these through here.
create function public.content_people(member_ids bigint[])
returns table (member_id bigint, name text, avatar_url text, is_editor boolean)
language sql
stable
security definer
set search_path = ''
as $$
	select member.id, coalesce(member.display_name, member.discord_name), member.discord_avatar_url,
		exists (
			select 1 from public.member_internal_roles as held
			where held.member_id = member.id and held.internal_role = 'editor'
		)
	from public.members as member
	where member.id = any (member_ids) and private.access_level('content') <> 'none';
$$;

-- RPC: the first name of the web developer, for "Thijs, de web-developer, krijgt een melding", or null when nobody
-- holds the role. With several, the one who has it longest.
create function public.web_developer_name()
returns text
language sql
stable
security definer
set search_path = ''
as $$
	select private.first_name(held.member_id)
	from public.member_internal_roles as held
	where held.internal_role = 'web_developer' and private.access_level('content') <> 'none'
	order by held.granted_at
	limit 1;
$$;

-- RPC for the site's build: who wrote each published post ("Geschreven door Name Surname"). The site may not read the
-- members table; a deleted account shows "Verwijderd lid" (V31), because delete_my_account() empties the name.
create function public.post_authors()
returns table (post_id bigint, name text)
language sql
stable
security definer
set search_path = ''
as $$
	select post.id, coalesce(member.display_name, member.discord_name)
	from public.posts as post
	join public.members as member on member.id = post.published_by
	where post.status = 'published';
$$;


-- ---------------------------------------------------------------------------------------------------
-- 6. Ending paid partnerships
-- ---------------------------------------------------------------------------------------------------

-- Takes a paid partnership offline the day after its last day ("Na de laatste dag gaat hij vanzelf offline"), and builds
-- the site again when one ended.
create function private.end_expired_posts()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
	ended_count integer;
begin
	update public.posts as post
	set status = 'ended'
	from public.post_partnerships as partnership
	where partnership.post_id = post.id
		and post.status = 'published'
		and partnership.live_until < (now() at time zone 'Europe/Amsterdam')::date;

	get diagnostics ended_count = row_count;

	if ended_count > 0 then
		perform private.request_deploy();
	end if;
end;
$$;

-- Every day at 23:05 UTC: just after midnight in the Netherlands in winter, 01:05 in summer.
select cron.schedule('end-expired-posts', '5 23 * * *', 'select private.end_expired_posts()');


-- ---------------------------------------------------------------------------------------------------
-- 7. Function grants
-- ---------------------------------------------------------------------------------------------------

revoke all on function
	private.is_web_developer(),
	private.block_ids(jsonb),
	private.editable_block_fields(text),
	private.without_paths(jsonb, jsonb),
	private.has_unsafe_link(jsonb, text),
	private.paths_hold_text(jsonb, jsonb),
	private.is_field_change(jsonb, jsonb),
	private.check_page_version_change(),
	private.touch_post(),
	private.request_deploy(),
	private.deploy_after_page_delete(),
	private.page_editor_url(bigint),
	private.end_expired_posts(),
	public.send_page_for_approval(bigint, text),
	public.approve_page_version(bigint),
	public.return_page_version(bigint, text),
	public.publish_post(bigint, text),
	public.content_people(bigint[]),
	public.web_developer_name(),
	public.post_authors()
from public, anon, authenticated, service_role;

-- Policies run as the signed-in user, so the helper they call must be executable by authenticated.
grant execute on function private.is_web_developer() to authenticated;

grant execute on function
	public.send_page_for_approval(bigint, text),
	public.approve_page_version(bigint),
	public.return_page_version(bigint, text),
	public.publish_post(bigint, text),
	public.content_people(bigint[]),
	public.web_developer_name()
to authenticated;

grant execute on function public.post_authors() to anon, authenticated;


-- ---------------------------------------------------------------------------------------------------
-- 8. Media files
-- ---------------------------------------------------------------------------------------------------

-- The media bucket is public, because the site serves its photos straight from Storage. Each file gets a random name,
-- so a photo nobody used yet cannot be found without its path. Only Inhoud (edit) uploads, replaces and removes files.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml']);

-- Replacing a file needs select as well as insert and update.
create policy "Inhoud reads media files"
on storage.objects for select
to authenticated
using (bucket_id = 'media' and (select private.access_level('content')) = 'edit');

create policy "Inhoud uploads media files"
on storage.objects for insert
to authenticated
with check (bucket_id = 'media' and (select private.access_level('content')) = 'edit');

create policy "Inhoud replaces media files"
on storage.objects for update
to authenticated
using (bucket_id = 'media' and (select private.access_level('content')) = 'edit')
with check (bucket_id = 'media' and (select private.access_level('content')) = 'edit');

create policy "Inhoud removes media files"
on storage.objects for delete
to authenticated
using (bucket_id = 'media' and (select private.access_level('content')) = 'edit');

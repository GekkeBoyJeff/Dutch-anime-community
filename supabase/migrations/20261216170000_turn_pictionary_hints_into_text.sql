-- Anime Pictionary's hints become text: each hint is a kind, the sort of thing to draw, and a few words, and every
-- picture goes. Until now a hint showed a picture to draw from (from Danbooru, from the anime's Fandom wiki, uploaded in
-- the library, or a character's portrait), found with English search words. Now the drawer reads the words, and the
-- kind's icon says what sort of thing it is, so the game loads nothing from Danbooru or Fandom any more.
--
-- Changed:
-- - every stored hint becomes { "kind", "text" }. kind is character, object, place, moment, creature or power (a
--   technique or power); a hint that had a character's portrait becomes a character, every other one an object, and
--   its Dutch text stays as it was. search, picture, pictures and portrait go;
-- - the check on hints becomes private.are_pictionary_hints_valid(), the shape alone: one to three hints (the game deals
--   an anime once it has three, the library holds one with fewer while it is being made), only kind and text, a known
--   kind, and a text with something in it;
-- - a new check, private.are_pictionary_hint_texts_short(): every text has at most 60 characters after trimming and
--   at most six words, so the drawer reads it at a glance. It holds for every save from now on (NOT VALID), not for the
--   rows as they are: a longer text written before stays until someone changes that anime's hints, and that save must
--   shorten it, so a long text stored anywhere cannot stop this migration. The library finds them with the same rules
--   (src/lib/pictionary/hintShape.ts); in SQL, select mal_id from public.pictionary_anime where not
--   private.are_pictionary_hint_texts_short(hints). A NOT VALID check runs on every row an update touches, so a later
--   migration that rewrites every anime's hints fails while such a text remains; once none is left, alter table
--   public.pictionary_anime validate constraint pictionary_anime_hint_texts_short makes it hold for every row;
-- - list_expired_files() also names every file still in the bucket pictionary-pictures, so the Edge Function
--   remove-expired-files empties it the next night;
-- - the privacy statement on /privacy no longer names Fandom and Danbooru, and names the day's drawings among what
--   Anime Pictionary keeps on the device.
--
-- Dropped:
-- - the column wiki, the host of an anime's Fandom wiki where the game searched pictures. Its values are kept in
--   scripts/pictionary-wikis.json, taken from the rows migration create_pictionary_anime made, which are the same as the
--   test project held on 14 December 2026. A row that held only a wiki (no hints, no anime it shares hints with) goes
--   with it;
-- - the three policies on storage.objects for the bucket pictionary-pictures, so nobody uploads, lists or removes a
--   picture through the Storage API any more, and private.is_pictionary_picture_used(), which only the removing one
--   called.
--
-- The bucket pictionary-pictures itself stays, as card-banners did (migration remove_card_banners): Supabase refuses a
-- direct delete from storage.buckets in SQL, and its files must go through the Storage API first. Once it holds no file,
-- it is deleted in the Supabase dashboard (Storage).
--
-- The privacy statement on /privacy (its "Tekst met inhoudsopgave" block, from migration change_legal_pages) must name
-- the services the dashboard loads from and what the app keeps on the device, and two of its sentences no longer do:
-- - "Voor Anime Pictionary laadt het dashboard plaatjes van AniList, Fandom en Danbooru." The game now loads only the
--   covers, from AniList, so it becomes "Voor Anime Pictionary laadt het dashboard plaatjes van AniList.";
-- - "in het dashboard: instellingen en hints van Anime Pictionary." (a line of "Cookies en opslag"). The game also keeps
--   the drawings of the day on the device, until the next day, so it becomes "in het dashboard: instellingen en hints
--   van Anime Pictionary, en de tekeningen van vandaag."
-- Every other word stays, as does whatever else an editor wrote, and a version without those exact sentences is left
-- alone. As in remove_card_banners, the words go straight onto the site, because a statement that is wrong about the
-- data must not wait for an approval: a page whose live version holds a sentence gets a new live version, the one that
-- was live becomes history (replaced), and an open draft gets the same words in place, with the check that records an
-- edit off meanwhile. Nothing asks for a build here: the test site is built right after the migrations reach the test
-- database (deploy-directadmin.yml), and the live site is built by hand once migrate-live.yml has run.


-- ---------------------------------------------------------------------------------------------------
-- 1. The hints, as text
-- ---------------------------------------------------------------------------------------------------

-- The check on three hints of any shape goes first: the hints below change shape.
alter table public.pictionary_anime drop constraint pictionary_anime_hints_check;

update public.pictionary_anime
set hints = (
	select jsonb_agg(
		jsonb_build_object(
			'kind', case when hint.value ? 'portrait' then 'character' else 'object' end,
			'text', hint.value ->> 'text'
		)
		order by hint.position
	)
	from jsonb_array_elements(hints) with ordinality as hint (value, position)
)
where hints is not null;

-- Whether these are an anime's hints in the shape the game reads: a list of one to three, each with only a kind and a
-- text, the kind one of the six, the text with something in it. The kinds are the same as in
-- src/lib/pictionary/hintShape.ts. A check constraint cannot hold a query, so this small function looks at the list;
-- each case looks at a part only once the one before has made sure it can.
create function private.are_pictionary_hints_valid(hints jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
	select case
		when jsonb_typeof(hints) <> 'array' then false
		when jsonb_array_length(hints) not between 1 and 3 then false
		else not exists (
			select 1
			from jsonb_array_elements(hints) as hint (value)
			where case
				when jsonb_typeof(hint.value) <> 'object' then true
				when hint.value - 'kind' - 'text' <> '{}'::jsonb then true
				when jsonb_typeof(hint.value -> 'kind') is distinct from 'string' then true
				when jsonb_typeof(hint.value -> 'text') is distinct from 'string' then true
				else hint.value ->> 'kind' not in ('character', 'object', 'place', 'moment', 'creature', 'power')
					or hint.value ->> 'text' !~ '\S'
			end
		)
	end;
$$;

-- Whether every text of these hints is short enough: at most 60 characters after trimming, and at most six words, the
-- pieces between spaces, tabs and line breaks. The same rules as isHintSavable in src/lib/pictionary/hintShape.ts.
-- Hints that are not a list are left to are_pictionary_hints_valid(), so a wrong shape gets that check's error.
create function private.are_pictionary_hint_texts_short(hints jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
	select case
		when jsonb_typeof(hints) <> 'array' then true
		else not exists (
			select 1
			from jsonb_array_elements(hints) as hint (value)
			where char_length(btrim(hint.value ->> 'text')) > 60
				or (
					select count(*)
					from regexp_split_to_table(hint.value ->> 'text', '\s+') as word
					where word <> ''
				) > 6
		)
	end;
$$;

revoke all on function
	private.are_pictionary_hints_valid(jsonb),
	private.are_pictionary_hint_texts_short(jsonb)
from public, anon, authenticated, service_role;

-- The checks on pictionary_anime.hints call these while someone at the stand saves an anime's hints, so they run as
-- that member.
grant execute on function
	private.are_pictionary_hints_valid(jsonb),
	private.are_pictionary_hint_texts_short(jsonb)
to authenticated;

alter table public.pictionary_anime
	add constraint pictionary_anime_hints_check check (private.are_pictionary_hints_valid(hints));

-- NOT VALID: checked on every insert and update from now on, not on the rows as they are (see the top of this file).
alter table public.pictionary_anime
	add constraint pictionary_anime_hint_texts_short check (private.are_pictionary_hint_texts_short(hints)) not valid;


-- ---------------------------------------------------------------------------------------------------
-- 2. The wiki goes
-- ---------------------------------------------------------------------------------------------------

-- A row with no hints and no anime to share them with held only its wiki. No row shares the hints of such a row: its
-- hints_from would find none.
delete from public.pictionary_anime as anime
where anime.hints is null
	and anime.hints_from is null
	and not exists (select 1 from public.pictionary_anime as sequel where sequel.hints_from = anime.mal_id);

-- Its check and its place in the insert and update grants go with it.
alter table public.pictionary_anime drop column wiki;


-- ---------------------------------------------------------------------------------------------------
-- 3. The bucket pictionary-pictures, without its policies
-- ---------------------------------------------------------------------------------------------------

drop policy "Apps editors upload Pictionary pictures" on storage.objects;
drop policy "Apps editors read Pictionary pictures" on storage.objects;
drop policy "Apps editors remove Pictionary pictures no hint shows" on storage.objects;

drop function private.is_pictionary_picture_used(text);


-- ---------------------------------------------------------------------------------------------------
-- 4. The files left in pictionary-pictures
-- ---------------------------------------------------------------------------------------------------

-- RPC for remove-expired-files only (service role): the files past their period that still exist, read from
-- storage.objects so a night that failed halfway simply finds the rest again. Receipts of paid or rejected claims and of
-- costs two years after their money year (a claim's money year is its receipt date, a cost's the day it was spent), as
-- long as no row still inside its period points at the same file; every file still in card-banners and in
-- pictionary-pictures, which nothing uses any more; every file of a convention's documents older than a day that no
-- document points at; and every upload for an answer older than a day that no file of an answer points at. The same as
-- migration remove_card_banners has it, with the files of pictionary-pictures beside those of card-banners; create or
-- replace keeps its grants.
create or replace function public.list_expired_files()
returns table (bucket text, path text)
language sql
stable
security definer
set search_path = ''
as $$
	select object.bucket_id, object.name
	from storage.objects as object
	where object.bucket_id = 'receipts'
		and object.name in (
			select claim.receipt_path
			from public.expense_claims as claim
			where claim.status in ('paid', 'rejected') and claim.receipt_date < private.receipts_kept_from()
			union
			select cost.receipt_path
			from public.costs as cost
			where cost.spent_on < private.receipts_kept_from()
		)
		-- A cost made from a claim shares its receipt: the file stays while any row that still keeps it points at it.
		and not exists (
			select 1
			from public.expense_claims as claim
			where claim.receipt_path = object.name
				and (claim.status not in ('paid', 'rejected') or claim.receipt_date >= private.receipts_kept_from())
		)
		and not exists (
			select 1
			from public.costs as cost
			where cost.receipt_path = object.name and cost.spent_on >= private.receipts_kept_from()
		)
	union all
	select object.bucket_id, object.name
	from storage.objects as object
	where object.bucket_id in ('card-banners', 'pictionary-pictures')
	union all
	select object.bucket_id, object.name
	from storage.objects as object
	where object.bucket_id = 'convention-documents'
		and object.created_at < now() - interval '1 day'
		and not exists (
			select 1
			from public.convention_documents as document
			where document.storage_path = object.name
		)
	union all
	select object.bucket_id, object.name
	from storage.objects as object
	where object.bucket_id = 'mail-answer-files'
		and object.created_at < now() - interval '1 day'
		and not exists (
			select 1
			from public.mail_attachments as attachment
			where attachment.storage_path = object.name
		);
$$;


-- ---------------------------------------------------------------------------------------------------
-- 5. The privacy statement
-- ---------------------------------------------------------------------------------------------------

-- Returns the blocks of a version with the two sentences of the privacy statement about Anime Pictionary rewritten (see
-- the top of this file). The texts of a block are strings in its JSON, so each sentence is replaced in that text. Only
-- this migration uses it; it is dropped below.
create function private.rewrite_pictionary_in_privacy(blocks jsonb)
returns jsonb
language sql
immutable
set search_path = ''
as $$
	select replace(
		replace(
			blocks::text,
			'Voor Anime Pictionary laadt het dashboard plaatjes van AniList, Fandom en Danbooru.',
			'Voor Anime Pictionary laadt het dashboard plaatjes van AniList.'
		),
		'in het dashboard: instellingen en hints van Anime Pictionary.',
		'in het dashboard: instellingen en hints van Anime Pictionary, en de tekeningen van vandaag.'
	)::jsonb;
$$;

-- Puts these blocks live on the page, as approving a version does: its live version becomes history (replaced), and a
-- new live version takes its settings, menu bar and footer with the new blocks. The same as in remove_card_banners,
-- which dropped its own. Only this migration uses it; it is dropped below.
create function private.put_blocks_live(target_page bigint, new_blocks jsonb)
returns void
language plpgsql
set search_path = ''
as $$
declare
	live public.page_versions;
	new_version bigint;
begin
	select version.* into live
	from public.pages as page
	join public.page_versions as version on version.id = page.live_version_id
	where page.id = target_page;

	update public.page_versions set status = 'replaced' where id = live.id;

	insert into public.page_versions (
		page_id,
		blocks,
		status,
		title,
		path,
		description,
		share_image_path,
		is_visible,
		navigation,
		footer,
		active_menu_url,
		decided_at
	)
	values (
		target_page,
		new_blocks,
		'live',
		live.title,
		live.path,
		live.description,
		live.share_image_path,
		live.is_visible,
		live.navigation,
		live.footer,
		live.active_menu_url,
		now()
	)
	returning id into new_version;

	update public.pages set live_version_id = new_version where id = target_page;
end;
$$;

select private.put_blocks_live(page.id, private.rewrite_pictionary_in_privacy(version.blocks))
from public.pages as page
join public.page_versions as version on version.id = page.live_version_id
where private.rewrite_pictionary_in_privacy(version.blocks) <> version.blocks;

-- The check on a changed version would record this as an edit (its edited_at would become now), and the dashboard would
-- then show the draft as changed today. Nobody edited it, so the check is off meanwhile.
alter table public.page_versions disable trigger check_page_version_change;

update public.page_versions
set blocks = private.rewrite_pictionary_in_privacy(blocks)
where status in ('draft', 'waiting', 'returned') and private.rewrite_pictionary_in_privacy(blocks) <> blocks;

alter table public.page_versions enable trigger check_page_version_change;

drop function private.rewrite_pictionary_in_privacy(jsonb);
drop function private.put_blocks_live(bigint, jsonb);

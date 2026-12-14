-- The banner on a team card goes, with everything that existed only for it. Someone in the team could upload a
-- banner under "Jij › Gegevens" for the top of their card on Het team; Het team no longer shows such a card, so
-- nothing shows a banner any more.
--
-- Dropped:
-- - members.card_banner_path and members.shows_card_banner, with their check and their grants;
-- - the column banner_path of team_members(). A function's columns cannot change in place, so team_members() is dropped
--   and made anew, and its grants are given again;
-- - the three policies on storage.objects for the bucket card-banners, so nobody uploads, lists or removes a banner
--   through the Storage API any more;
-- - the execute grant of private.is_in_team() to authenticated, which only the upload policy needed. is_in_team() and
--   site_roles() stay: team_members() uses both.
--
-- Changed:
-- - private.remove_site_account() no longer empties the two columns;
-- - list_expired_files() names every file still in card-banners, in whatever folder, so the Edge Function
--   remove-expired-files empties the bucket the next night.
--
-- The bucket card-banners itself stays. Supabase refuses every direct delete from storage.buckets in SQL, also of an
-- empty bucket and also when the delete matches no row, and this migration never switches that protection off: the
-- files must go through the Storage API first, or they would stay in storage without a row pointing at them. Once the
-- bucket holds no file, it is deleted in the Supabase dashboard (Storage).
--
-- The privacy statement on /privacy (its "Tekst met inhoudsopgave" block, from migration change_legal_pages) counts the
-- banner among what a member fills in: "Wat je zelf invult: je weergavenaam, favoriete anime, iets over jezelf, je
-- kaartfoto en banner." DAC no longer keeps a banner, so the statement must stop naming it: the sentence becomes "Wat
-- je zelf invult: je weergavenaam, favoriete anime, iets over jezelf en je kaartfoto." Every other word stays, as does
-- whatever else an editor wrote, and a version without that exact sentence is left alone. These words go straight
-- onto the site, without an approval in the page editor, because a statement that names data DAC does not keep is
-- wrong: a page whose live version holds the sentence gets a new live version with the new words, and the version that
-- was live becomes history (replaced), so "Versies" shows the change and can put the old words back. An open draft
-- gets the same words in place, so approving it later does not bring the old ones back; nobody edited it, so the check
-- that records an edit is off meanwhile. Nothing asks for a build here: the test site is built right after the
-- migrations reach the test database (deploy-directadmin.yml), and the live site is built by hand once migrate-live.yml
-- has run.


-- ---------------------------------------------------------------------------------------------------
-- 1. The team for the site, without the banner
-- ---------------------------------------------------------------------------------------------------

-- As in add_team_card_banner, without the banner's path.
drop function public.team_members();

alter table public.members
	drop column card_banner_path,
	drop column shows_card_banner;

create function public.team_members()
returns table (
	name text,
	handle text,
	photo_url text,
	rank public.member_rank,
	site_roles public.internal_role[],
	favourite_anime text,
	visits integer,
	about text
)
language sql
stable
security definer
set search_path = ''
as $$
	select coalesce(member.display_name, member.discord_name),
		member.discord_handle,
		member.card_photo_url,
		member.rank,
		private.site_roles(member.id),
		member.favourite_anime,
		(select count(*) from public.scans as scan where scan.member_id = member.id)::integer,
		member.about
	from public.members as member
	where member.auth_user_id is not null
		and member.in_server
		and private.is_in_team(member.id)
	order by member.rank desc, coalesce(member.display_name, member.discord_name);
$$;

revoke all on function public.team_members() from public, anon, authenticated, service_role;
grant execute on function public.team_members() to anon, authenticated;


-- ---------------------------------------------------------------------------------------------------
-- 2. The bucket card-banners, without its policies
-- ---------------------------------------------------------------------------------------------------

drop policy "Members read their own banners" on storage.objects;
drop policy "Team members upload a banner into their own folder" on storage.objects;
drop policy "Members remove their own banners" on storage.objects;

-- Only team_members() calls it now, as the owner of the tables.
revoke execute on function private.is_in_team(bigint) from authenticated;


-- ---------------------------------------------------------------------------------------------------
-- 3. A removed site account, without the banner
-- ---------------------------------------------------------------------------------------------------

-- As in add_mail_closings, without emptying the banner's path and switch. forget_member() and delete_my_account() go
-- through this function. Replacing it keeps its grants.
create or replace function private.remove_site_account(target_member bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
	account uuid;
begin
	select auth_user_id into account from public.members where id = target_member;

	delete from public.member_internal_roles where member_id = target_member;
	delete from public.notifications where member_id = target_member;
	delete from public.notification_preferences where member_id = target_member;
	delete from public.push_subscriptions where member_id = target_member;
	delete from public.mail_closings where member_id = target_member;

	update public.members
	set
		auth_user_id = null,
		display_name = null,
		favourite_anime = null,
		about = null,
		card_photo = 'discord',
		show_on_thank_you_wall = false,
		shows_in_who_goes = false,
		card_token = gen_random_uuid()
	where id = target_member;

	-- Its sessions and refresh tokens cascade.
	if account is not null then
		delete from auth.users where id = account;
	end if;
end;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 4. The files left in card-banners
-- ---------------------------------------------------------------------------------------------------

-- RPC for remove-expired-files only (service role): the files past their period that still exist, read from
-- storage.objects so a night that failed halfway simply finds the rest again. Receipts of paid or rejected claims and of
-- costs two years after their money year (a claim's money year is its receipt date, a cost's the day it was spent), as
-- long as no row still inside its period points at the same file; every file still in card-banners, which nothing
-- uses any more; every file of a convention's documents older than a day that no document points at; and every upload
-- for an answer older than a day that no file of an answer points at. The same as migration add_answer_files has it,
-- with every file of card-banners in place of those of members without a site account; create or replace keeps its
-- grants.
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
	where object.bucket_id = 'card-banners'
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

-- Returns the blocks of a version with the sentence of the privacy statement that names the banner, without it. The
-- texts of a block are strings in its JSON, so the sentence is replaced in that text. Only this migration uses it; it
-- is dropped below.
create function private.remove_banner_from_privacy(blocks jsonb)
returns jsonb
language sql
immutable
set search_path = ''
as $$
	select replace(
		blocks::text,
		'Wat je zelf invult: je weergavenaam, favoriete anime, iets over jezelf, je kaartfoto en banner.',
		'Wat je zelf invult: je weergavenaam, favoriete anime, iets over jezelf en je kaartfoto.'
	)::jsonb;
$$;

-- Puts these blocks live on the page, as approving a version does: its live version becomes history (replaced), and a
-- new live version takes its settings, menu bar and footer with the new blocks. The same as in remove_tickets, which
-- dropped its own. Only this migration uses it; it is dropped below.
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

select private.put_blocks_live(page.id, private.remove_banner_from_privacy(version.blocks))
from public.pages as page
join public.page_versions as version on version.id = page.live_version_id
where private.remove_banner_from_privacy(version.blocks) <> version.blocks;

-- The check on a changed version would record this as an edit (its edited_at would become now), and the dashboard would
-- then show the draft as changed today. Nobody edited it, so the check is off meanwhile.
alter table public.page_versions disable trigger check_page_version_change;

update public.page_versions
set blocks = private.remove_banner_from_privacy(blocks)
where status in ('draft', 'waiting', 'returned') and private.remove_banner_from_privacy(blocks) <> blocks;

alter table public.page_versions enable trigger check_page_version_change;

drop function private.remove_banner_from_privacy(jsonb);
drop function private.put_blocks_live(bigint, jsonb);

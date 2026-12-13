-- Only who gave to DAC can have their name on the Thank you wall: whoever has a Ko-fi donation under a Ko-fi name
-- linked to them, whatever the amount. Until now any member could switch "Je naam op de Thank you-muur" on, and the
-- wall named only who reached a supporter tier (from € 5 in total) and who stood in a con's roster
-- (helpers_on_thank_you_wall). A helper who never gave now leaves the wall, by name and in the count of who stays
-- anonymous; who gave less than € 5 joins it, without a tier.
--
-- 1. The rule lives in one place, private.may_be_on_thank_you_wall(); thank_you_wall() and a trigger on members use it.
--    The trigger refuses switching the name on without a donation. Switching it off, and saving other fields while it
--    is on, always works, also after a Ko-fi name was linked to someone else: the wall then simply leaves them out.
-- 2. The same switch decided whether who_goes() shows a member's first name and photo at an event on the public site.
--    That choice gets a column of its own, shows_in_who_goes, filled with everyone's choice of today, so nothing
--    changes there for anyone. Forgetting a member empties it too.
-- 3. Whoever has their name switched on without any donation has it switched off. Their name was never on the wall (or,
--    for a helper, is no longer), and a name should not appear later, once they give, because of a choice made under
--    the old rule: they switch it on again themselves. Who gave less than € 5 keeps theirs, and now shows.
-- 4. my_support() gives the dashboard the signed-in member's tier, since when they give, their total and whether they
--    may be on the wall, in place of my_supporter_tier().
-- 5. The block SupporterList ("Lijst van supporters") loses its legend line for helpers ("Helpt mee") in every version
--    of every page, history included. The legend is a locked list, so an editor cannot remove it. The note under it is
--    the editor's text and stays as it is.


-- ---------------------------------------------------------------------------------------------------
-- 1. Who may be on the Thank you wall
-- ---------------------------------------------------------------------------------------------------

-- Whether a member may have their name on the Thank you wall: only who gave, so who has at least one Ko-fi donation
-- under a Ko-fi name linked to them, whatever the amount. Only the functions below call it, as their owner.
create function private.may_be_on_thank_you_wall(target_member bigint)
returns boolean
language sql
stable
set search_path = ''
as $$
	select exists (
		select 1
		from public.incomes as income
		join public.kofi_names as kofi_name on kofi_name.name = income.source
		where income.kind = 'kofi' and kofi_name.member_id = target_member
	);
$$;

revoke all on function private.may_be_on_thank_you_wall(bigint) from public, anon, authenticated, service_role;

-- As in helpers_on_thank_you_wall, but only for who may be on the wall: one row per donor, with the name and tier of
-- who switched their name on (no tier below € 5 in total, after the tiers), and a row with neither for who did not,
-- only to be counted. Never an amount or a Ko-fi name. A deleted account is left out.
create or replace function public.thank_you_wall()
returns table (name text, tier public.supporter_tier)
language sql
stable
security definer
set search_path = ''
as $$
	select
		case when person.is_shown then person.name end,
		case when person.is_shown then person.tier end
	from (
		select
			member.show_on_thank_you_wall as is_shown,
			coalesce(member.display_name, member.discord_name) as name,
			private.supporter_tier(member.id) as tier
		from public.members as member
		where member.auth_user_id is not null and private.may_be_on_thank_you_wall(member.id)
	) as person
	order by person.is_shown desc, person.tier desc nulls last, person.name;
$$;

-- Trigger on members: switching your name on for the Thank you wall is refused without a donation. Security definer,
-- because the member who saves may not read the Ko-fi names and incomes the rule looks at.
create function private.refuse_thank_you_wall_without_support()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
	if not private.may_be_on_thank_you_wall(new.id) then
		raise exception 'members: only who gave on Ko-fi can put their name on the Thank you wall' using errcode = 'check_violation';
	end if;

	return new;
end;
$$;

revoke all on function private.refuse_thank_you_wall_without_support() from public, anon, authenticated, service_role;

-- Only when the switch goes from off to on, so switching it off and saving other fields while it is on always work.
-- On update only: a new member starts with it off (the column's default).
create trigger refuse_thank_you_wall_without_support
before update of show_on_thank_you_wall on public.members
for each row
when (new.show_on_thank_you_wall and not old.show_on_thank_you_wall)
execute function private.refuse_thank_you_wall_without_support();


-- ---------------------------------------------------------------------------------------------------
-- 2. Showing that you go to an event
-- ---------------------------------------------------------------------------------------------------

-- Whether who_goes() shows the member's first name and card photo at the events they signed up for, on the public site.
alter table public.members add column shows_in_who_goes boolean not null default false;

update public.members set shows_in_who_goes = show_on_thank_you_wall;

-- A member reads and changes it on their own row, beside their other choices (RLS: only their own row).
grant select (shows_in_who_goes), update (shows_in_who_goes) on public.members to authenticated;

-- As in one_rule_for_member_photos, with the member's own choice for who goes.
create or replace function public.who_goes(target_slugs text[])
returns table (
	slug text,
	starts_at timestamptz,
	going integer,
	places_left integer,
	face_names text[],
	face_photos text[]
)
language sql
stable
security definer
set search_path = ''
as $$
	select
		event.slug,
		event.starts_at,
		(select count(*)::integer from public.signups as signup where signup.event_id = event.id and signup.status = 'signed_up'),
		case
			when event.signup_limit is null then null
			else greatest(
				event.signup_limit - (
					select count(*)::integer
					from public.signups as signup
					where signup.event_id = event.id and signup.status in ('signed_up', 'offered')
				),
				0
			)
		end,
		coalesce(faces.names, '{}'),
		coalesce(faces.photos, '{}')
	from public.events as event
	left join lateral (
		select
			array_agg(face.name order by face.signed_up_at) as names,
			array_agg(face.photo order by face.signed_up_at) as photos
		from (
			select
				split_part(coalesce(member.display_name, member.discord_name), ' ', 1) as name,
				member.card_photo_url as photo,
				signup.created_at as signed_up_at
			from public.signups as signup
			join public.members as member on member.id = signup.member_id
			where signup.event_id = event.id
				and signup.status = 'signed_up'
				and member.shows_in_who_goes
				and member.auth_user_id is not null
			order by signup.created_at
			limit 5
		) as face
	) as faces on true
	where event.slug = any (target_slugs) and event.status = 'published';
$$;

-- As in remove_old_personal_data, also emptying the choice for who goes.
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

	update public.members
	set
		auth_user_id = null,
		display_name = null,
		favourite_anime = null,
		about = null,
		card_photo = 'discord',
		show_on_thank_you_wall = false,
		shows_in_who_goes = false,
		card_token = gen_random_uuid(),
		card_banner_path = null,
		shows_card_banner = false
	where id = target_member;

	-- Its sessions and refresh tokens cascade.
	if account is not null then
		delete from auth.users where id = account;
	end if;
end;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 3. Names switched on without a donation
-- ---------------------------------------------------------------------------------------------------

-- After section 2, so who_goes keeps the choice these members made.
update public.members
set show_on_thank_you_wall = false
where show_on_thank_you_wall and not private.may_be_on_thank_you_wall(id);


-- ---------------------------------------------------------------------------------------------------
-- 4. What the dashboard knows about your support
-- ---------------------------------------------------------------------------------------------------

-- RPC for "Jij", Start and the card: one row about the signed-in member. Their supporter tier (or null), the day of
-- their first Ko-fi donation (or null), the total they ever gave in cents (0 without), and whether they may have their
-- name on the Thank you wall. Security definer because a member may not read incomes or Ko-fi names; it only ever
-- answers about the caller.
create function public.my_support()
returns table (
	tier public.supporter_tier,
	since date,
	total_cents bigint,
	may_be_on_thank_you_wall boolean
)
language sql
stable
security definer
set search_path = ''
as $$
	select
		private.supporter_tier(private.current_member_id()),
		min(income.received_on),
		coalesce(sum(income.amount_cents), 0),
		private.may_be_on_thank_you_wall(private.current_member_id())
	from public.incomes as income
	join public.kofi_names as kofi_name on kofi_name.name = income.source
	where income.kind = 'kofi' and kofi_name.member_id = private.current_member_id();
$$;

revoke all on function public.my_support() from public, anon, authenticated, service_role;
grant execute on function public.my_support() to authenticated;

drop function public.my_supporter_tier();


-- ---------------------------------------------------------------------------------------------------
-- 5. No helpers in the legend of SupporterList
-- ---------------------------------------------------------------------------------------------------

-- Returns one stored block without the legend line for helpers when it is a SupporterList; every other block comes
-- back as it is. Only this migration uses it; it is dropped below.
create function private.drop_helper_from_legend(block jsonb)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
declare
	props jsonb := block -> 'props';
begin
	-- "is distinct from" and not "<>": a missing key gives null, and null <> 'array' is null, not true.
	if block ->> 'block' is distinct from 'SupporterList' or jsonb_typeof(props -> 'legend') is distinct from 'array' then
		return block;
	end if;

	return block || jsonb_build_object('props', jsonb_set(props, '{legend}', (
		select coalesce(jsonb_agg(item.value order by item.position), '[]'::jsonb)
		from jsonb_array_elements(props -> 'legend') with ordinality as item (value, position)
		where item.value ->> 'kind' is distinct from 'helper'
	)));
end;
$$;

-- The check on a changed version would record this as an edit (its edited_at would become now), and the dashboard would
-- then show every page as changed today. Nobody edited anything, so the check is off meanwhile.
alter table public.page_versions disable trigger check_page_version_change;

update public.page_versions as version
set blocks = (
	select jsonb_agg(private.drop_helper_from_legend(listed.block) order by listed.position)
	from jsonb_array_elements(version.blocks) with ordinality as listed (block, position)
)
where jsonb_path_exists(version.blocks, '$[*] ? (@.block == "SupporterList").props.legend[*] ? (@.kind == "helper")');

alter table public.page_versions enable trigger check_page_version_change;

drop function private.drop_helper_from_legend(jsonb);

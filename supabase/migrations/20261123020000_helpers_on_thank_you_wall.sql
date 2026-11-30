-- The Thank you wall on Steun DAC thanks who helps as well as who gives (decision "Bedankt-muur", 22 November): a
-- member who stood in the roster of a con is a helper. The rules stay those of the supporters: only who turned their
-- own name on under Jij is shown by name; everyone else is only counted ("En 7 mensen die liever anoniem blijven").
-- Someone who gave and helped is on the wall once, with their supporter tier.
--
-- The function now also returns the anonymous ones, as rows without a name or a tier, so the site can count them. It
-- is dropped and made again because its result gets that meaning: create or replace cannot change a result type.


drop function public.thank_you_wall();

-- RPC for the public Thank you wall: one row per supporter (a tier from Ko-fi) or helper (stood in the roster of a con,
-- in a block that has begun). A row has the name and tier of who turned their name on; a helper without a tier has no
-- tier. Who did not turn it on gets a row with neither, only to be counted. Never an amount, a Ko-fi name or which
-- con someone helped at. A deleted account is left out.
--
-- SECURITY DEFINER because anon may not read members, the money tables or the rosters; it returns these two things only.
create function public.thank_you_wall()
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
			private.supporter_tier(member.id) as tier,
			exists (
				select 1
				from public.staff as staff
				join public.roster_entries as entry on entry.staff_id = staff.id
				join public.blocks as block on block.id = entry.block_id
				where staff.member_id = member.id and block.starts_at <= now()
			) as has_helped
		from public.members as member
		where member.auth_user_id is not null
	) as person
	where person.tier is not null or person.has_helped
	order by person.is_shown desc, person.tier desc nulls last, person.name;
$$;

revoke all on function public.thank_you_wall() from public, anon, authenticated, service_role;

-- The Thank you wall is public: the site shows it to everyone.
grant execute on function public.thank_you_wall() to anon, authenticated;

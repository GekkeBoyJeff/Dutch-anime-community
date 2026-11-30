-- The site shows who goes to an event and how many places are left (decision V2): it is built ahead of time, so these
-- change live and the page loads them in the browser. Anyone may see how many go; a member is shown by first name and
-- photo only when they turned their own name on under Jij, the same rule as the Thank you wall.

-- RPC for the agenda and an event's page: one row per published event among the given slugs, with how many go (signed
-- up), how many places are left (the limit minus who is signed up or was offered a freed place; none without a limit),
-- when it starts (for "over 7 dagen", which the page works out itself), and the first five who go and turned their
-- name on, in the order they signed up. Never a member id, a Discord name or who is on the waiting list.
--
-- SECURITY DEFINER because anon may not read signups or members; it returns these things only.
create function public.who_goes(target_slugs text[])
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
				member.discord_avatar_url as photo,
				signup.created_at as signed_up_at
			from public.signups as signup
			join public.members as member on member.id = signup.member_id
			where signup.event_id = event.id
				and signup.status = 'signed_up'
				and member.show_on_thank_you_wall
				and member.auth_user_id is not null
			order by signup.created_at
			limit 5
		) as face
	) as faces on true
	where event.slug = any (target_slugs) and event.status = 'published';
$$;

revoke all on function public.who_goes(text[]) from public, anon, authenticated, service_role;

-- The agenda and the event pages are public: the site asks this of everyone.
grant execute on function public.who_goes(text[]) to anon, authenticated;

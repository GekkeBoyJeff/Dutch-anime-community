-- An event's page on the site tells more than who goes: how many wait on its waiting list once it is full ("Vol · 3 op
-- de wachtlijst"), and, to a member who is signed in, where they stand themselves ("Je gaat", "Op de wachtlijst").
--
-- who_goes() gets three columns for that. waiting counts the waiting list; it names nobody. has_waitlist says whether a
-- full event takes a waiting list at all; the site may not read that column of events itself. own_status is the
-- signed-in member's own place on the list (signed_up, waitlist or offered), and empty for anyone else and for whoever
-- is not signed in: it only ever tells someone about themselves. A new column changes what the function returns, so it
-- is made again, with the same grants.

drop function public.who_goes(text[]);

-- SECURITY DEFINER because anon may not read signups or members; it returns these things only.
create function public.who_goes(target_slugs text[])
returns table (
	slug text,
	starts_at timestamp with time zone,
	going integer,
	places_left integer,
	waiting integer,
	has_waitlist boolean,
	own_status public.signup_status,
	face_names text[],
	face_photos text[]
)
language sql
stable
security definer
set search_path to ''
as $function$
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
		(select count(*)::integer from public.signups as signup where signup.event_id = event.id and signup.status = 'waitlist'),
		event.has_waitlist,
		(
			select signup.status
			from public.signups as signup
			where signup.event_id = event.id and signup.member_id = (select private.current_member_id())
		),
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
$function$;

revoke all on function public.who_goes(text[]) from public, anon, authenticated, service_role;
grant execute on function public.who_goes(text[]) to anon, authenticated;

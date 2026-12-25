CREATE FUNCTION public.who_goes (
  target_slugs text[]
)
  RETURNS TABLE (
    slug         text,
    starts_at    timestamp with time zone,
    going        integer,
    places_left  integer,
    waiting      integer,
    has_waitlist boolean,
    own_status   public.signup_status,
    face_names   text[],
    face_photos  text[]
  )
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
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

COMMENT ON FUNCTION public.who_goes(text[]) IS 'Who goes to the events the site shows: how many have a spot, how many spots are left, how many wait and whether there is a waiting list, the signed-in member''s own place (it only ever tells someone about themselves), and the first name and card photo of the first five members with a spot who have an account and turned that on (shows_in_who_goes). Security definer because anon may not read signups, members or whether an event has a waiting list; it returns these things only.';

GRANT ALL ON FUNCTION public.who_goes(text[]) TO anon;

GRANT ALL ON FUNCTION public.who_goes(text[]) TO authenticated;
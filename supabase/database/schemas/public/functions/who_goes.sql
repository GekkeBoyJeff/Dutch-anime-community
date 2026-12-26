-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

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
		coalesce(
			(
				select array_agg(face.photo order by face.signed_up_at)
				from (
					select
						member.card_photo_url as photo,
						signup.created_at as signed_up_at
					from public.signups as signup
					join public.members as member on member.id = signup.member_id
					where exists (
							select 1
							from public.members as caller
							where caller.id = (select private.current_member_id()) and caller.in_server
						)
						and signup.event_id = event.id
						and signup.status = 'signed_up'
						and member.auth_user_id is not null
					order by signup.created_at
					limit 5
				) as face
			),
			'{}'
		)
	from public.events as event
	where event.slug = any (target_slugs) and event.status = 'published';
$function$;

COMMENT ON FUNCTION public.who_goes(text[]) IS 'Who goes to the events the site shows: how many have a spot, how many spots are left, how many wait and whether there is a waiting list, the signed-in member''s own place (it only ever tells someone about themselves), and only to a signed-in member who is in the Discord server (members.in_server) the card photos of the first five members with a spot who have an account, in the order they signed up; to anyone else no photo, because anyone with a Discord account can sign in and a Discord photo''s address holds the member''s Discord ID; never a name. Security definer because anon may not read signups, members or whether an event has a waiting list; it returns these things only.';

GRANT ALL ON FUNCTION public.who_goes(text[]) TO anon;

GRANT ALL ON FUNCTION public.who_goes(text[]) TO authenticated;
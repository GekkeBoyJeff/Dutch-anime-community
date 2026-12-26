-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.thank_you_wall()
  RETURNS TABLE (
    name text,
    tier public.supporter_tier
  )
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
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
$function$;

COMMENT ON FUNCTION public.thank_you_wall() IS 'The public Thank you wall: one row per member with an account who may be on it, with the name and tier of who turned their name on and neither for who did not, so they are only counted. Never an amount or a Ko-fi name. Security definer because anon may not read members or the money tables; it returns these two things only.';

GRANT ALL ON FUNCTION public.thank_you_wall() TO anon;

GRANT ALL ON FUNCTION public.thank_you_wall() TO authenticated;
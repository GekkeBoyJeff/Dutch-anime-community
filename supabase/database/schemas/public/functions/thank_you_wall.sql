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

GRANT ALL ON FUNCTION public.thank_you_wall() TO anon;

GRANT ALL ON FUNCTION public.thank_you_wall() TO authenticated;
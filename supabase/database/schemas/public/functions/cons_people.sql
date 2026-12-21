CREATE FUNCTION public.cons_people (
  member_ids bigint[]
)
  RETURNS TABLE (
    member_id  bigint,
    name       text,
    avatar_url text
  )
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select member.id, coalesce(member.display_name, member.discord_name), member.discord_avatar_url
	from public.members as member
	where member.id = any (member_ids)
		and (
			(select private.access_level('cons')) <> 'none'
			or exists (
				select 1
				from public.conventions as convention
				where ((select private.access_level('events')) = 'edit' or private.is_convention_staff(convention.id))
					and (
						convention.contact_member_id = member.id
						or exists (
							select 1
							from public.convention_practical_parts as part
							where part.convention_id = convention.id
								and part.updated_by = member.id
						)
					)
			)
			or exists (
				select 1
				from public.edition_practical_parts as part
				where part.updated_by = member.id
					and private.can_see_con(part.event_id)
			)
		);
$function$;

GRANT ALL ON FUNCTION public.cons_people(bigint[]) TO authenticated;
-- The staff of a con and the event team get the names of the members that "Praktisch" of the con's edition names, also
-- without Cons.
--
-- An edition under Evenementen that belongs to a convention shows the convention's Praktisch: the line "bijgewerkt door
-- … op …" names who changed it last, and the card "Vragen over de con" names who at DAC keeps the contact with the con.
-- Only Leden may read the members table, so those names come through cons_people(), which until now answered only
-- Cons. It now also answers a caller without Cons for a member who keeps the contact with a convention, or changed a
-- part of its Praktisch that the staff reads, when the caller may read that convention as the event team (edit access
-- to Evenementen) or as staff of one of its editions, as the policies on conventions and convention_practical_parts
-- let them. Nobody else gets a name this way: not who changed a part only Cons reads, and not a member of DAC among the
-- con's contacts, which stay for Cons alone.
--
-- The same function rather than a second one, because it is one question: the members the pages about a con name.


create or replace function public.cons_people(member_ids bigint[])
returns table (member_id bigint, name text, avatar_url text)
language sql
stable
security definer
set search_path = ''
as $$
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
								and part.is_for_staff
								and part.updated_by = member.id
						)
					)
			)
		);
$$;

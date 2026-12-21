-- "Praktisch" of a convention becomes "Informatie": one list for the staff of every edition. The staff of an edition and
-- the event team read every part of their convention, so the choice per part ("Staff ziet dit", is_for_staff) goes.
-- What was agreed with the con stays under Contacten (convention_agreements), which the staff do not read; a document
-- keeps its own choice. The policies that name Praktisch are named after Informatie.

drop policy "Cons reads Praktisch; the event team and the staff read the par" on public.convention_practical_parts;

create policy "Cons, the event team and the staff read Informatie" on public.convention_practical_parts
	for select
	to authenticated
	using (
		(select private.access_level('cons')) <> 'none'
		or (select private.access_level('events')) = 'edit'
		or private.is_convention_staff(convention_id)
	);

alter policy "Cons adds parts to Praktisch" on public.convention_practical_parts rename to "Cons adds parts to Informatie";
alter policy "Cons changes parts of Praktisch" on public.convention_practical_parts rename to "Cons changes parts of Informatie";
alter policy "Cons removes parts of Praktisch" on public.convention_practical_parts rename to "Cons removes parts of Informatie";

create or replace function public.set_convention_practical (
	target_convention bigint,
	convention_address text,
	parts jsonb
)
	returns void
	language plpgsql
	set search_path to ''
	as $function$
begin
	update public.conventions
	set address = nullif(trim(convention_address), '')
	where id = target_convention;

	-- Under RLS an update the caller may not make changes no row, without an error of its own.
	if not found then
		raise exception 'set_convention_practical: no such convention, or no edit access to Cons'
			using errcode = 'insufficient_privilege';
	end if;

	delete from public.convention_practical_parts as stored
	where stored.convention_id = target_convention
		and not exists (
			select 1
			from jsonb_array_elements(parts) as listed (part)
			where (listed.part ->> 'id')::bigint = stored.id
		);

	update public.convention_practical_parts as stored
	set
		position = listed.position,
		title = listed.part ->> 'title',
		icon = coalesce((listed.part ->> 'icon')::public.practical_part_icon, stored.icon),
		facts = listed.part -> 'facts'
	from jsonb_array_elements(parts) with ordinality as listed (part, position)
	where stored.id = (listed.part ->> 'id')::bigint
		and stored.convention_id = target_convention
		and (stored.position, stored.title, stored.icon, stored.facts) is distinct from (
			listed.position::integer,
			listed.part ->> 'title',
			coalesce((listed.part ->> 'icon')::public.practical_part_icon, stored.icon),
			listed.part -> 'facts'
		);

	insert into public.convention_practical_parts (convention_id, position, title, icon, facts)
	select
		target_convention,
		listed.position,
		listed.part ->> 'title',
		coalesce((listed.part ->> 'icon')::public.practical_part_icon, 'info'),
		listed.part -> 'facts'
	from jsonb_array_elements(parts) with ordinality as listed (part, position)
	where listed.part ->> 'id' is null;
end;
$function$;

-- The staff and the event team read who keeps the contact with the con and who changed Informatie last, now of every
-- part.
create or replace function public.cons_people (
	member_ids bigint[]
)
	returns table (
		member_id bigint,
		name text,
		avatar_url text
	)
	language sql
	stable
	security definer
	set search_path to ''
	as $function$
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
		);
$function$;

alter table public.convention_practical_parts drop column is_for_staff;

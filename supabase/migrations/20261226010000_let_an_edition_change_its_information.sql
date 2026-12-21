-- An edition of a con can differ from its convention's Informatie: a part of the convention hidden for this edition, a
-- part changed for this edition only (its name, icon or lines), and parts of its own. The convention's parts stay as
-- they are for every other edition. A row here holds only what differs:
--   a part of the convention, hidden:  convention_part_id with is_hidden;
--   a part of the convention, changed: convention_part_id with its own title, icon and facts;
--   a part of its own:                 no convention_part_id, with its title, icon and facts.
-- Whoever reads the edition's Informatie reads these rows; the event team and Cons with edit access change them, all at
-- once through set_edition_practical(). cons_people() also names who changed them last, for "bijgewerkt door …".

create table public.edition_practical_parts (
	id bigint generated always as identity primary key,
	event_id bigint not null references public.events (id) on delete cascade,
	convention_part_id bigint references public.convention_practical_parts (id) on delete cascade,
	is_hidden boolean not null default false,
	position integer not null default 0,
	title text check (char_length(trim(title)) between 1 and 60),
	icon public.practical_part_icon,
	facts jsonb check (jsonb_typeof(facts) = 'array' and jsonb_array_length(facts) <= 30),
	updated_by bigint default private.current_member_id() references public.members (id) on delete set null,
	updated_at timestamptz not null default now(),
	unique (event_id, convention_part_id),
	-- A part of its own has a name, an icon and lines, and is never hidden: it would simply not be there.
	check (convention_part_id is not null or (title is not null and icon is not null and facts is not null and not is_hidden)),
	-- A changed part of the convention has them too; a hidden one needs none.
	check (convention_part_id is null or is_hidden or (title is not null and icon is not null and facts is not null))
);

create index edition_practical_parts_event_id_idx on public.edition_practical_parts (event_id, position);
create index edition_practical_parts_convention_part_id_idx on public.edition_practical_parts (convention_part_id);
create index edition_practical_parts_updated_by_idx on public.edition_practical_parts (updated_by);

alter table public.edition_practical_parts enable row level security;

create policy "Cons, the event team and the staff read an edition's Informatie" on public.edition_practical_parts
	for select
	to authenticated
	using ((select private.access_level('cons')) <> 'none' or private.can_see_con(event_id));

-- A part of the convention it stands for must be one of this edition's convention.
create policy "The event team and Cons add to an edition's Informatie" on public.edition_practical_parts
	for insert
	to authenticated
	with check (
		((select private.access_level('events')) = 'edit' or (select private.access_level('cons')) = 'edit')
		and (
			convention_part_id is null
			or exists (
				select 1
				from public.convention_practical_parts as convention_part
				join public.con_editions as edition on edition.convention_id = convention_part.convention_id
				where convention_part.id = edition_practical_parts.convention_part_id
					and edition.event_id = edition_practical_parts.event_id
			)
		)
	);

create policy "The event team and Cons remove from an edition's Informatie" on public.edition_practical_parts
	for delete
	to authenticated
	using ((select private.access_level('events')) = 'edit' or (select private.access_level('cons')) = 'edit');

revoke all on table public.edition_practical_parts from public, anon, authenticated, service_role;
grant select, delete on public.edition_practical_parts to authenticated;
grant insert (event_id, convention_part_id, is_hidden, position, title, icon, facts) on public.edition_practical_parts to authenticated;

-- "Opslaan" on an edition's Informatie: what differs from the convention, all at once. The rows of the edition are
-- replaced by the ones sent, so who saved is who changed them last. It runs as the caller, so the policies decide who
-- may and refuse a part of another convention.
create function public.set_edition_practical (
	target_event bigint,
	parts jsonb
)
	returns void
	language plpgsql
	set search_path to ''
	as $function$
begin
	-- Under RLS a delete the caller may not make removes nothing without an error, and an empty list inserts nothing,
	-- so without this a save by someone without access would seem to succeed.
	if not ((select private.access_level('events')) = 'edit' or (select private.access_level('cons')) = 'edit') then
		raise exception 'set_edition_practical: needs edit access to Evenementen or Cons'
			using errcode = 'insufficient_privilege';
	end if;

	delete from public.edition_practical_parts where event_id = target_event;

	insert into public.edition_practical_parts (event_id, convention_part_id, is_hidden, position, title, icon, facts)
	select
		target_event,
		(listed.part ->> 'convention_part_id')::bigint,
		coalesce((listed.part ->> 'is_hidden')::boolean, false),
		listed.position,
		listed.part ->> 'title',
		(listed.part ->> 'icon')::public.practical_part_icon,
		listed.part -> 'facts'
	from jsonb_array_elements(parts) with ordinality as listed (part, position);
end;
$function$;

revoke all on function public.set_edition_practical(bigint, jsonb) from public, anon, authenticated, service_role;
grant execute on function public.set_edition_practical(bigint, jsonb) to authenticated;

-- The staff and the event team read who keeps the contact with the con and who changed Informatie last: now also who
-- changed an edition they may see.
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
			or exists (
				select 1
				from public.edition_practical_parts as part
				where part.updated_by = member.id
					and private.can_see_con(part.event_id)
			)
		);
$function$;

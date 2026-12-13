-- Each part of a convention's "Praktisch" gets an icon of its own, chosen under "Aanpassen" from a fixed set: an info
-- sign (the default), a door (the way in, the wristbands), a car (parking and travel), a clock (setting up and breaking
-- down), a plug (the stand), a gem (what was agreed) and a warning sign (the con's rules). The icon shows before the
-- part's title on the convention's tab and on the tab of each of its editions, so whoever changes Praktisch decides it.
--
-- The set is an enum, so the dashboard's choice of icon and its types come from the database. set_convention_practical()
-- saves the icon with the rest of a part; a part whose icon changes counts as changed. A part sent without an icon (a
-- screen opened before this change) keeps its icon, and a new one gets the info sign.
--
-- The parts that exist get their icon once, from the words in their title, so they look as they did before: their
-- icon was picked from the title until now. touch_practical_part is off while that happens, so every part keeps who
-- changed it last and when.


-- ---------------------------------------------------------------------------------------------------
-- 1. The icon of a part
-- ---------------------------------------------------------------------------------------------------

create type public.practical_part_icon as enum ('info', 'door', 'car', 'clock', 'plug', 'gem', 'warning');

alter table public.convention_practical_parts
	add column icon public.practical_part_icon not null default 'info';

alter table public.convention_practical_parts disable trigger touch_practical_part;

-- The first group whose word is in the title gives the icon, so "Regels voor de staff" is about rules.
update public.convention_practical_parts
set icon = case
	when lower(title) ~ '(regel|verbod)' then 'warning'
	when lower(title) ~ '(ingang|polsband|bandje|staff|toegang)' then 'door'
	when lower(title) ~ '(park|trein|reis|vervoer)' then 'car'
	when lower(title) ~ '(opbouw|afbouw|tijden)' then 'clock'
	when lower(title) ~ '(stand|stroom)' then 'plug'
	when lower(title) ~ 'afspra' then 'gem'
	else 'info'
end::public.practical_part_icon;

alter table public.convention_practical_parts enable trigger touch_practical_part;

grant insert (icon), update (icon) on public.convention_practical_parts to authenticated;


-- ---------------------------------------------------------------------------------------------------
-- 2. Saving it with the rest of Praktisch
-- ---------------------------------------------------------------------------------------------------

-- RPC: sets the address of the convention and its parts. `parts` is the whole list in screen order, each
-- { "id": 12, "title": "Parkeren en ov", "icon": "car", "facts": [{ "label": "Auto", "value": "P1 Jaarbeurs" }],
-- "is_for_staff": true }; a part without id is new, and a part without icon keeps its own (a new one: "info"). The
-- convention's parts that are not in the list are removed; a listed id of a part of another convention is left alone.
-- A blank address is none. Refuses (insufficient_privilege) when the convention does not exist or the caller may not
-- change it, before anything is written. The same signature as before, so its grants stay.
create or replace function public.set_convention_practical(target_convention bigint, convention_address text, parts jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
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
		facts = listed.part -> 'facts',
		is_for_staff = (listed.part ->> 'is_for_staff')::boolean
	from jsonb_array_elements(parts) with ordinality as listed (part, position)
	where stored.id = (listed.part ->> 'id')::bigint
		and stored.convention_id = target_convention
		and (stored.position, stored.title, stored.icon, stored.facts, stored.is_for_staff) is distinct from (
			listed.position::integer,
			listed.part ->> 'title',
			coalesce((listed.part ->> 'icon')::public.practical_part_icon, stored.icon),
			listed.part -> 'facts',
			(listed.part ->> 'is_for_staff')::boolean
		);

	insert into public.convention_practical_parts (convention_id, position, title, icon, facts, is_for_staff)
	select
		target_convention,
		listed.position,
		listed.part ->> 'title',
		coalesce((listed.part ->> 'icon')::public.practical_part_icon, 'info'),
		listed.part -> 'facts',
		(listed.part ->> 'is_for_staff')::boolean
	from jsonb_array_elements(parts) with ordinality as listed (part, position)
	where listed.part ->> 'id' is null;
end;
$$;

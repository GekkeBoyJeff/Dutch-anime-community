-- The module Cons: who may open it, and what it holds. A convention is the con that comes back every year or twice a
-- year (Dutch Comic Con); its editions are the cons under Evenementen, each an event of kind 'con' with its row in
-- con_editions. What stays the same from one edition to the next lives once, at the convention:
--
--   conventions                  the con itself: its name, kind, place, how often it comes back, its website, who at
--                                DAC keeps the contact, and the addresses whose mail belongs to it
--   con_editions.convention_id   which convention an edition is of; null for a one-off con, or one not linked yet
--   convention_contacts          the people at the con, and the members of DAC with what they do for this con
--   convention_agreements        what was agreed, by whom and when
--   convention_practical_parts   "Praktisch": parts (the way in, parking, set-up) with their lines, the same for every
--                                edition; a part marked for the staff is read by the staff of the editions
--   convention_documents         the files of each edition, in the private Storage bucket convention-documents
--
-- An edition shows only what the database already counts (its stand, its staff, the members scanned at the stand, its
-- costs), so nothing about an edition is stored here beyond its link.
--
-- Who may do what:
--   Cons                    with read access reads everything here; with edit access adds, changes and removes it.
--                           Edit for the event manager, the head yakuza, the oyabun and the editor role; the rest has
--                           none until Beheer gives it.
--   the event team          (edit access to Evenementen, with or without Cons) reads the conventions, to pick the one
--                           a new con is an edition of, and links an edition to its convention; it reads the parts
--                           and documents marked for the staff, as the staff does.
--   the staff of an edition reads its convention, the parts marked for the staff, and the documents of their own
--                           edition marked for the staff.
-- Contacts and agreements are for Cons alone. Nothing here is for anon.
--
-- Removing a convention removes its contacts, agreements and parts; its editions stay under Evenementen without a
-- convention, each with its documents.


-- ---------------------------------------------------------------------------------------------------
-- 1. Who may open Cons
-- ---------------------------------------------------------------------------------------------------

-- Every rank and every internal role has a cell per module in module_access, so Beheer can change these like any
-- other. A yakuza plans events but has no Cons until Beheer gives it; a trial yakuza has the same access as a yakuza.
insert into public.module_access (rank, module, access)
values
	('member', 'cons', 'none'),
	('stand_staff', 'cons', 'none'),
	('event_manager', 'cons', 'edit'),
	('trial_yakuza', 'cons', 'none'),
	('yakuza', 'cons', 'none'),
	('head_yakuza', 'cons', 'edit'),
	('oyabun', 'cons', 'edit');

insert into public.module_access (internal_role, module, access)
values
	('editor', 'cons', 'edit'),
	('treasurer', 'cons', 'none'),
	('web_developer', 'cons', 'none');

-- The notification for a new internal role names the modules it opens ("Je ziet nu Cons en Inhoud"), so it learns the
-- name of Cons; without it the editor role would read "Jij". Otherwise the same as in manage_access_and_roles.
create or replace function private.notify_internal_role_given()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
	role_label text := case new.internal_role
		when 'editor' then 'Redacteur'
		when 'treasurer' then 'Penningmeester'
		else 'Web-developer'
	end;
	giver text := private.first_name(new.granted_by);
	new_modules text[];
	module_count integer;
	module_list text;
begin
	if new.granted_by is null then
		return new;
	end if;

	select array_agg(
		case gained.module
			when 'start' then 'Start'
			when 'events' then 'Evenementen'
			when 'cons' then 'Cons'
			when 'members' then 'Leden'
			when 'money' then 'Geld'
			when 'content' then 'Inhoud'
			when 'messages' then 'Berichten'
			when 'manage' then 'Beheer'
			else 'Jij'
		end
		order by gained.module
	)
	into new_modules
	from public.module_access as gained
	join public.members as member on member.id = new.member_id
	where gained.internal_role = new.internal_role
		and gained.access > (
			select coalesce(max(had.access), 'none')
			from public.module_access as had
			where had.module = gained.module
				and (
					had.rank = member.rank
					or had.internal_role in (
						select held.internal_role
						from public.member_internal_roles as held
						where held.member_id = member.id and held.internal_role <> new.internal_role
					)
				)
		);

	module_count := coalesce(array_length(new_modules, 1), 0);

	-- "Inhoud", "Inhoud en Evenementen", "Geld, Inhoud en Evenementen".
	if module_count = 1 then
		module_list := new_modules[1];
	elsif module_count > 1 then
		module_list := array_to_string(new_modules[1:module_count - 1], ', ') || ' en ' || new_modules[module_count];
	end if;

	insert into public.notifications (member_id, kind, title, body, href)
	values (
		new.member_id,
		'internal_roles',
		'Je bent nu ' || lower(role_label),
		coalesce(giver, 'Beheer') || ' gaf je de rol ' || role_label || '.' || coalesce(' Je ziet nu ' || module_list || '.', ''),
		'/dashboard/'
	);
	return new;
end;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 2. Types and tables
-- ---------------------------------------------------------------------------------------------------

-- What kind of con a convention is, which says what DAC does there: sales ("Verkoop": the stand is the point), events
-- (no stand; DAC runs events in the con's rooms) or cosplay (a place to meet up, and the photo booth).
create type public.convention_kind as enum ('sales', 'events', 'cosplay');

-- Whether every entry is an e-mail address ("pers@dutchcomiccon.com") or a whole domain ("@jaarbeurs.nl"), in lower
-- case. A check constraint cannot hold a query, so this small function looks at the array.
create function private.are_mail_addresses_valid(addresses text[])
returns boolean
language sql
immutable
set search_path = ''
as $$
	select coalesce(bool_and(char_length(address) <= 200 and address ~ '^[a-z0-9._%+-]*@[a-z0-9-]+(\.[a-z0-9-]+)+$'), true)
	from unnest(addresses) as address;
$$;

-- The con itself. Its editions are the rows of con_editions that point at it.
create table public.conventions (
	id bigint generated always as identity primary key,
	-- "Dutch Comic Con". Unique whatever its capitals (the index below), so a search and the name typed to confirm
	-- removing it always mean one convention.
	name text not null check (char_length(trim(name)) between 1 and 100),
	kind public.convention_kind not null,
	-- Where it is, as the list shows it ("Jaarbeurs Utrecht"), and the address on top of "Praktisch" ("Jaarbeursplein
	-- 6, Utrecht"), which may stay empty.
	place text not null check (char_length(trim(place)) between 1 and 200),
	address text check (char_length(trim(address)) between 1 and 200),
	-- How often it comes back: 1 is "Elk jaar", 2 is "2 keer per jaar".
	editions_per_year integer not null default 1 check (editions_per_year between 1 and 4),
	-- Its site as it was typed ("dutchcomiccon.com"); may stay empty.
	website text check (char_length(trim(website)) between 1 and 300),
	-- Who at DAC keeps the contact with the con ("Bij DAC"): whoever makes the convention, through the default.
	contact_member_id bigint default private.current_member_id() references public.members (id) on delete set null,
	-- The addresses and whole domains whose mail belongs to this con, for its tab "Mail"; the e-mail of its contacts
	-- counts as well.
	mail_addresses text[] not null default '{}'
		check (cardinality(mail_addresses) <= 20 and private.are_mail_addresses_valid(mail_addresses)),
	created_at timestamptz not null default now()
);

create unique index conventions_name_idx on public.conventions (lower(name));
create index conventions_contact_member_id_idx on public.conventions (contact_member_id);

alter table public.conventions enable row level security;

-- Which convention an edition is of. Null for a one-off con, and for a con made before its convention until someone
-- links it ("Bestaande con koppelen"). When the convention is removed, its editions stay under Evenementen without one.
alter table public.con_editions
	add column convention_id bigint references public.conventions (id) on delete set null;

create index con_editions_convention_id_idx on public.con_editions (convention_id);

-- The people around a convention: someone at the con (a name, with their role, organisation, e-mail and phone), or a
-- member of DAC with what they do for this con, as with the staff of a con. Mail from a contact's e-mail belongs to the
-- con's tab "Mail".
create table public.convention_contacts (
	id bigint generated always as identity primary key,
	convention_id bigint not null references public.conventions (id) on delete cascade,
	member_id bigint references public.members (id) on delete cascade,
	name text check (char_length(trim(name)) between 1 and 100),
	-- Their role at the con ("Standhouders"), or for a member what they do for DAC there ("Panels en facturen").
	role text not null check (char_length(trim(role)) between 1 and 100),
	organisation text check (char_length(trim(organisation)) between 1 and 100),
	email text check (char_length(email) <= 200 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
	phone text check (char_length(trim(phone)) between 1 and 40),
	-- "Belt liever dan dat ze mailt".
	note text check (char_length(trim(note)) between 1 and 500),
	-- Who added them and when, for "Toegevoegd" on a contact.
	added_by bigint default private.current_member_id() references public.members (id) on delete set null,
	created_at timestamptz not null default now(),
	check (num_nonnulls(member_id, name) = 1),
	-- A member is reached through DAC itself, so only someone at the con has an organisation, e-mail or phone here.
	check (member_id is null or num_nonnulls(organisation, email, phone) = 0),
	unique (convention_id, member_id)
);

create index convention_contacts_member_id_idx on public.convention_contacts (member_id);
create index convention_contacts_added_by_idx on public.convention_contacts (added_by);

alter table public.convention_contacts enable row level security;

-- What was agreed with the con ("Stand F12 aangemeld; halve prijs blijft"), with who wrote it down and when. A line is
-- written once: together they are the history of what was agreed.
create table public.convention_agreements (
	id bigint generated always as identity primary key,
	convention_id bigint not null references public.conventions (id) on delete cascade,
	text text not null check (char_length(trim(text)) between 1 and 1000),
	written_by bigint default private.current_member_id() references public.members (id) on delete set null,
	created_at timestamptz not null default now()
);

create index convention_agreements_convention_id_idx on public.convention_agreements (convention_id, created_at desc);
create index convention_agreements_written_by_idx on public.convention_agreements (written_by);

alter table public.convention_agreements enable row level security;

-- One part of "Praktisch" ("Parkeren en ov"), the same for every edition of the convention, with its lines: each a
-- label and what it says, [{ "label": "Auto", "value": "P1 Jaarbeurs; parkeerkaart nodig" }]. The lines are one field,
-- because they are only ever read and saved with their part and have no access of their own; the part is a row,
-- because whether the staff reads it ("Staff ziet dit") is decided per part.
create table public.convention_practical_parts (
	id bigint generated always as identity primary key,
	convention_id bigint not null references public.conventions (id) on delete cascade,
	-- The order on the page: lowest first.
	position integer not null default 0,
	title text not null check (char_length(trim(title)) between 1 and 60),
	facts jsonb not null default '[]' check (jsonb_typeof(facts) = 'array' and jsonb_array_length(facts) <= 30),
	-- Whether the staff of the convention's editions, and the event team, read this part.
	is_for_staff boolean not null default false,
	-- Who changed it last and when, for "bijgewerkt door … op …"; touch_practical_part keeps them up to date.
	updated_by bigint default private.current_member_id() references public.members (id) on delete set null,
	updated_at timestamptz not null default now()
);

create index convention_practical_parts_convention_id_idx on public.convention_practical_parts (convention_id, position);
create index convention_practical_parts_updated_by_idx on public.convention_practical_parts (updated_by);

alter table public.convention_practical_parts enable row level security;

-- A file of one edition of a convention (a manual for exhibitors, a floor plan, a contract), in the private Storage
-- bucket convention-documents at <event id>/<random name>, the edition it was uploaded to; moving it to another
-- edition leaves the file where it is. Its convention is that of its edition. The staff of its edition reads it when
-- it is marked for them, and finds it under "Praktisch".
create table public.convention_documents (
	id bigint generated always as identity primary key,
	-- The edition it belongs to. Its row goes with that edition; a cascade cannot reach Storage, so the screen that
	-- removes an edition removes the files of its documents through the Storage API.
	event_id bigint not null references public.con_editions (event_id) on delete cascade,
	-- The name the list shows ("Plattegrond hal 7.pdf"); renaming changes this, never the file.
	name text not null check (char_length(trim(name)) between 1 and 200),
	storage_path text not null unique check (char_length(storage_path) between 1 and 300),
	-- The file's size, for "880 kB". A file is never replaced, so its size cannot change.
	size_bytes integer not null check (size_bytes between 1 and 10485760),
	is_for_staff boolean not null default false,
	uploaded_by bigint default private.current_member_id() references public.members (id) on delete set null,
	created_at timestamptz not null default now()
);

create index convention_documents_event_id_idx on public.convention_documents (event_id);
create index convention_documents_uploaded_by_idx on public.convention_documents (uploaded_by);

alter table public.convention_documents enable row level security;


-- ---------------------------------------------------------------------------------------------------
-- 3. Helpers and a trigger
-- ---------------------------------------------------------------------------------------------------

-- Whether the signed-in member is on the staff of one of the convention's editions. SECURITY DEFINER, like
-- is_con_staff, so it reads the editions and their staff whatever the caller may see of them.
create function private.is_convention_staff(target_convention bigint)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
	select exists (
		select 1
		from public.con_editions as edition
		join public.staff on staff.event_id = edition.event_id
		where edition.convention_id = target_convention
			and staff.member_id = (select private.current_member_id())
	);
$$;

-- Trigger on the parts of "Praktisch": who changed a part last and when, whatever the browser sends. A new part gets
-- both from the column defaults.
create function private.touch_practical_part()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
	new.updated_by := private.current_member_id();
	new.updated_at := now();

	return new;
end;
$$;

create trigger touch_practical_part
before update on public.convention_practical_parts
for each row execute function private.touch_practical_part();


-- ---------------------------------------------------------------------------------------------------
-- 4. Policies and grants
-- ---------------------------------------------------------------------------------------------------

revoke all on table public.conventions, public.convention_contacts, public.convention_agreements,
	public.convention_practical_parts, public.convention_documents
from public, anon, authenticated, service_role;

-- conventions: Cons reads them; the event team reads them to pick one for a new con; the staff of an edition reads its
-- convention, for "Van Dutch Comic Con" above "Praktisch". Only Cons with edit access makes, changes and removes one.
create policy "Cons, the event team and an edition's staff read conventions"
on public.conventions for select
to authenticated
using (
	(select private.access_level('cons')) <> 'none'
	or (select private.access_level('events')) = 'edit'
	or private.is_convention_staff(id)
);

create policy "Cons makes conventions"
on public.conventions for insert
to authenticated
with check ((select private.access_level('cons')) = 'edit');

create policy "Cons changes conventions"
on public.conventions for update
to authenticated
using ((select private.access_level('cons')) = 'edit')
with check ((select private.access_level('cons')) = 'edit');

create policy "Cons removes conventions"
on public.conventions for delete
to authenticated
using ((select private.access_level('cons')) = 'edit');

grant select, delete on public.conventions to authenticated;
grant
	insert (name, kind, place, address, editions_per_year, website, contact_member_id, mail_addresses),
	update (name, kind, place, address, editions_per_year, website, contact_member_id, mail_addresses)
on public.conventions to authenticated;

-- con_editions: the event team links an edition to its convention, when it makes a con or afterwards, through the
-- policy "The event team changes a con's settings" that already lets it change the rest of the row.
grant update (convention_id) on public.con_editions to authenticated;

-- convention_contacts: for Cons alone; the staff never sees them.
create policy "Cons reads the contacts"
on public.convention_contacts for select
to authenticated
using ((select private.access_level('cons')) <> 'none');

create policy "Cons adds contacts"
on public.convention_contacts for insert
to authenticated
with check ((select private.access_level('cons')) = 'edit');

create policy "Cons changes contacts"
on public.convention_contacts for update
to authenticated
using ((select private.access_level('cons')) = 'edit')
with check ((select private.access_level('cons')) = 'edit');

create policy "Cons removes contacts"
on public.convention_contacts for delete
to authenticated
using ((select private.access_level('cons')) = 'edit');

grant select, delete on public.convention_contacts to authenticated;
grant
	insert (convention_id, member_id, name, role, organisation, email, phone, note),
	update (name, role, organisation, email, phone, note)
on public.convention_contacts to authenticated;

-- convention_agreements: for Cons alone. Written once, under the name of whoever writes it (the default of written_by,
-- which is not in the column grant).
create policy "Cons reads what was agreed"
on public.convention_agreements for select
to authenticated
using ((select private.access_level('cons')) <> 'none');

create policy "Cons writes down what was agreed"
on public.convention_agreements for insert
to authenticated
with check ((select private.access_level('cons')) = 'edit');

grant select on public.convention_agreements to authenticated;
grant insert (convention_id, text) on public.convention_agreements to authenticated;

-- convention_practical_parts: Cons reads every part; the event team and the staff of the convention's editions read
-- the parts marked for the staff. Only Cons with edit access changes them.
create policy "Cons reads Praktisch; the event team and the staff read the parts for the staff"
on public.convention_practical_parts for select
to authenticated
using (
	(select private.access_level('cons')) <> 'none'
	or (
		is_for_staff
		and ((select private.access_level('events')) = 'edit' or private.is_convention_staff(convention_id))
	)
);

create policy "Cons adds parts to Praktisch"
on public.convention_practical_parts for insert
to authenticated
with check ((select private.access_level('cons')) = 'edit');

create policy "Cons changes parts of Praktisch"
on public.convention_practical_parts for update
to authenticated
using ((select private.access_level('cons')) = 'edit')
with check ((select private.access_level('cons')) = 'edit');

create policy "Cons removes parts of Praktisch"
on public.convention_practical_parts for delete
to authenticated
using ((select private.access_level('cons')) = 'edit');

grant select, delete on public.convention_practical_parts to authenticated;
grant
	insert (convention_id, position, title, facts, is_for_staff),
	update (position, title, facts, is_for_staff)
on public.convention_practical_parts to authenticated;

-- convention_documents: Cons reads every document; the event team reads the ones marked for the staff, and the staff
-- of an edition the ones of their own edition marked for them. Only Cons with edit access changes them.
create policy "Cons reads documents; the event team and an edition's staff read the ones for the staff"
on public.convention_documents for select
to authenticated
using (
	(select private.access_level('cons')) <> 'none'
	or (
		is_for_staff
		and ((select private.access_level('events')) = 'edit' or private.is_con_staff(event_id))
	)
);

create policy "Cons adds documents"
on public.convention_documents for insert
to authenticated
with check ((select private.access_level('cons')) = 'edit');

create policy "Cons changes documents"
on public.convention_documents for update
to authenticated
using ((select private.access_level('cons')) = 'edit')
with check ((select private.access_level('cons')) = 'edit');

create policy "Cons removes documents"
on public.convention_documents for delete
to authenticated
using ((select private.access_level('cons')) = 'edit');

grant select, delete on public.convention_documents to authenticated;
grant
	insert (event_id, name, storage_path, size_bytes, is_for_staff),
	update (event_id, name, is_for_staff)
on public.convention_documents to authenticated;


-- ---------------------------------------------------------------------------------------------------
-- 5. The files of the documents
-- ---------------------------------------------------------------------------------------------------

-- Private: a contract or an invoice is not for everyone, so the dashboard opens a file through a signed link that works
-- for a short while. A PDF, a Word file or a photo, up to 10 MB.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
	'convention-documents',
	'convention-documents',
	false,
	10485760,
	array[
		'application/pdf',
		'application/msword',
		'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
		'image/jpeg',
		'image/png',
		'image/webp',
		'image/heic'
	]
);

-- A file is readable when its document is: the subquery reads convention_documents under the caller's own policies
-- above. Cons reads every file, also one it has just uploaded and whose document row does not exist yet: an upload reads
-- its own row back.
create policy "Members read the files of the documents they may read"
on storage.objects for select
to authenticated
using (
	bucket_id = 'convention-documents'
	and (
		(select private.access_level('cons')) <> 'none'
		or exists (
			select 1
			from public.convention_documents as document
			where document.storage_path = objects.name
		)
	)
);

create policy "Cons uploads the files of documents"
on storage.objects for insert
to authenticated
with check (
	bucket_id = 'convention-documents'
	and (select private.access_level('cons')) = 'edit'
);

create policy "Cons removes the files of documents"
on storage.objects for delete
to authenticated
using (
	bucket_id = 'convention-documents'
	and (select private.access_level('cons')) = 'edit'
);


-- ---------------------------------------------------------------------------------------------------
-- 6. Function grants
-- ---------------------------------------------------------------------------------------------------

revoke all on function
	private.are_mail_addresses_valid(text[]),
	private.is_convention_staff(bigint),
	private.touch_practical_part()
from public, anon, authenticated, service_role;

-- The check on conventions and the policies run as the signed-in user, so the helpers they call must be executable by
-- authenticated.
grant execute on function
	private.are_mail_addresses_valid(text[]),
	private.is_convention_staff(bigint)
to authenticated;

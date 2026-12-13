-- The people at a con, with their organisation, e-mail, phone and note, are read only by whoever may change Cons. Read
-- access to Cons (a stand holder or a yakuza whom Beheer gives it) is for looking at a convention, and the details of
-- the organisation and its contact persons are not for everyone who looks.
--
-- A row of convention_contacts is someone at the con (a name), or a member of DAC with what they do for this con
-- (member_id; the table keeps those without organisation, e-mail, phone or a note). Read access to Cons still reads the
-- members of DAC, for "Bij DAC" under "Contacten"; only the people at the con need edit access.

drop policy "Cons reads the contacts" on public.convention_contacts;

create policy "Cons reads the members of DAC; with edit access the people too"
on public.convention_contacts for select
to authenticated
using (
	(select private.access_level('cons')) = 'edit'
	or (member_id is not null and (select private.access_level('cons')) <> 'none')
);

-- A member of DAC is reached through DAC itself, so their row holds no note either, which read access would otherwise
-- read. No screen writes one or shows one, so a note a member's row may hold is cleared before the check.
update public.convention_contacts set note = null where member_id is not null and note is not null;

alter table public.convention_contacts
	drop constraint convention_contacts_check1,
	add constraint convention_contacts_member_check check (member_id is null or num_nonnulls(organisation, email, phone, note) = 0);

-- A note about a member ("Leden › <lid> › Notities") can be removed. Whoever adds notes (Leden with edit access)
-- removes a note they wrote themselves by archiving it: it leaves the dashboard for everyone but stays in the database,
-- with who archived it and when. A head yakuza, the oyabun or a web developer removes any note for real: the row is
-- deleted. Both go through one function, remove_member_note(), which picks the way by who calls it; the browser cannot
-- update or delete a note itself. An archived note is read only by those three. The moderation log records both ways as
-- the same step, "note_removed", so it does not show that a note was only archived.

alter table public.member_notes
	add column archived_at timestamptz,
	add column archived_by bigint references public.members (id),
	add constraint member_notes_archived_together check ((archived_at is null) = (archived_by is null));

create index member_notes_archived_by_idx on public.member_notes (archived_by);

-- Whether the signed-in member removes notes for real instead of archiving them: a head yakuza, the oyabun, or a web
-- developer. They also read the archived notes, as long as they have access to Leden (the select policy below).
create function private.can_delete_notes()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
	select coalesce(private.current_rank() in ('head_yakuza', 'oyabun'), false) or private.is_web_developer();
$$;

-- An archived note is read only by those who delete notes; everyone else with access to Leden reads the active ones.
drop policy "Leden reads notes" on public.member_notes;

create policy "Leden reads notes"
on public.member_notes for select
to authenticated
using (
	(select private.access_level('members')) <> 'none'
	and (archived_at is null or (select private.can_delete_notes()))
);

-- Removes a note: a head yakuza, the oyabun or a web developer deletes any note, active or archived; anyone else with
-- edit access to Leden archives a note they wrote themselves. SECURITY DEFINER because the browser has no update or
-- delete grant on member_notes. Someone who archives cannot reach an archived note: to them it is gone.
create function public.remove_member_note(target_note bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
	note public.member_notes;
begin
	if private.access_level('members') <> 'edit' then
		raise exception 'remove_member_note: only Leden with edit access removes notes' using errcode = 'insufficient_privilege';
	end if;

	select * into note from public.member_notes where id = target_note for update;

	if private.can_delete_notes() then
		if note.id is null then
			raise exception 'remove_member_note: no such note' using errcode = 'no_data_found';
		end if;

		delete from public.member_notes where id = note.id;
		return;
	end if;

	if note.id is null or note.archived_at is not null then
		raise exception 'remove_member_note: no such note' using errcode = 'no_data_found';
	end if;

	if note.written_by is distinct from private.current_member_id() then
		raise exception 'remove_member_note: you remove only your own notes' using errcode = 'insufficient_privilege';
	end if;

	update public.member_notes
	set archived_at = now(), archived_by = private.current_member_id()
	where id = note.id;
end;
$$;

-- Trigger function that logs a removed note: archiving an active note and deleting an active note are both
-- "note_removed", by whoever did it. Deleting a note that was already archived writes nothing more: its removal is in
-- the log already, and a second step would show that the first one only archived it. SECURITY DEFINER because nobody
-- may insert into audit_log directly.
create function private.log_note_removed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
	if tg_op = 'UPDATE' then
		if old.archived_at is null and new.archived_at is not null then
			insert into public.audit_log (actor_member_id, action, subject_member_id, details)
			values (new.archived_by, 'note_removed', new.member_id, '{}');
		end if;
		return new;
	end if;

	if old.archived_at is null then
		insert into public.audit_log (actor_member_id, action, subject_member_id, details)
		values (private.current_member_id(), 'note_removed', old.member_id, '{}');
	end if;
	return old;
end;
$$;

create trigger log_note_removed
after update or delete on public.member_notes
for each row execute function private.log_note_removed();

-- Leden reads the moderation steps, removing a note included.
drop policy "Leden reads the moderation steps" on public.audit_log;

create policy "Leden reads the moderation steps"
on public.audit_log for select
to authenticated
using (
	(select private.access_level('members')) <> 'none'
	and action in (
		'warn_given', 'warn_revoked', 'ban_given', 'ban_lifted', 'note_added', 'note_removed', 'link_added', 'link_removed'
	)
);

revoke all on function
	private.can_delete_notes(),
	private.log_note_removed(),
	public.remove_member_note(bigint)
from public, anon, authenticated, service_role;

grant execute on function private.can_delete_notes() to authenticated;
grant execute on function public.remove_member_note(bigint) to authenticated;

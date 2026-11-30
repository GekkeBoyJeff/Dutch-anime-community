-- "Als het vol is" (DS6-21 1.1): per event with a limit, the event team chooses what happens once every spot is
-- taken: a waiting list (as before, and the default), or signing up is closed. Without a limit the choice means
-- nothing, because such an event is never full.


-- Whether a full event takes new signups on its waiting list. False: once full, sign_up() turns new signups away.
-- Who already waits keeps their place and still gets a spot that comes free.
alter table public.events
	add column has_waitlist boolean not null default true;

-- The event team writes it like the other columns of an event (the policies on events decide who that is).
grant insert (has_waitlist), update (has_waitlist) on public.events to authenticated;


-- RPC: signs the signed-in member up for a published event. With a limit and no spot left, they go on the waiting
-- list, or, when the event has no waiting list, they are turned away. Returns their status. Signing up twice changes
-- nothing. Anyone signed in may sign up, whatever their standing (decided on 20 November).
--
-- SECURITY DEFINER because nobody may insert signups directly. The event row is locked (FOR UPDATE) while the
-- spots are counted: a second sign-up for the same event waits until this one is done, so the last spot can only
-- go to one of them. CREATE OR REPLACE keeps the grants of the first version.
create or replace function public.sign_up(target_event bigint)
returns public.signup_status
language plpgsql
security definer
set search_path = ''
as $$
declare
	own_member_id bigint := private.current_member_id();
	event public.events;
	existing public.signup_status;
	taken integer;
	new_status public.signup_status;
begin
	if own_member_id is null then
		raise exception 'sign_up: no signed-in member' using errcode = 'insufficient_privilege';
	end if;

	select * into event from public.events where id = target_event and status = 'published' for update;

	if event.id is null then
		raise exception 'sign_up: no such event' using errcode = 'no_data_found';
	end if;

	-- A weekly event never ends; any other event closes once it is over.
	if not event.is_weekly and coalesce(event.ends_at, event.starts_at) < now() then
		raise exception 'sign_up: the event is over' using errcode = 'check_violation';
	end if;

	select status into existing from public.signups where event_id = target_event and member_id = own_member_id;

	if existing is not null then
		return existing;
	end if;

	select count(*) into taken from public.signups where event_id = target_event and status = 'signed_up';

	new_status := 'signed_up';
	if event.signup_limit is not null and taken >= event.signup_limit then
		if not event.has_waitlist then
			raise exception 'sign_up: the event is full' using errcode = 'check_violation';
		end if;

		new_status := 'waitlist';
	end if;

	insert into public.signups (event_id, member_id, status) values (target_event, own_member_id, new_status);
	return new_status;
end;
$$;

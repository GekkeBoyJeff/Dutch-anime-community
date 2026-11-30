-- The waiting list with 24 hours to take a spot (DS6-20 2.6, 2.10; DS6-21 1.7; chosen on 22 November over V26, where a
-- free spot went to the first on the list at once). When a spot comes free, the first on the waiting list gets a
-- notification and 24 hours to take it; the spot is held for them meanwhile. If they let the 24 hours pass, they leave
-- the list, get a notification that the spot went on, and the next on the list gets the offer.
--
-- A signup now has a spot (signed_up), an offer (offered) or a place on the waiting list (waitlist). An offered signup
-- counts as a taken spot, so nobody else can sign up into it while the offer runs.


-- ---------------------------------------------------------------------------------------------------
-- 1. The status and the deadline
-- ---------------------------------------------------------------------------------------------------

alter type public.signup_status add value 'offered' after 'signed_up';

-- Until when the offer runs; only an offered signup has one. The check compares the status as text, because Postgres
-- does not allow the new enum value to be used in the same transaction that adds it.
alter table public.signups
	add column offer_expires_at timestamptz,
	add constraint signups_offer_has_deadline check ((status::text = 'offered') = (offer_expires_at is not null));

-- The job below looks for offers that ran out; this keeps that cheap.
create index signups_offer_expires_at_idx on public.signups (offer_expires_at) where offer_expires_at is not null;


-- ---------------------------------------------------------------------------------------------------
-- 2. Offering free spots
-- ---------------------------------------------------------------------------------------------------

-- Offers free spots to the waiting list: as long as the event has room, the one who waits longest gets 24 hours to
-- take a spot, with a notification. A spot that is offered counts as taken. Returns the name of the first who got an
-- offer, or null. Nothing is offered once the event is over. The caller must hold the event's row lock, so no sign-up
-- slips in between.
create or replace function private.fill_open_spots(target_event bigint)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
	event public.events;
	taken integer;
	next_signup public.signups;
	first_name text;
begin
	select * into event from public.events where id = target_event;

	if not event.is_weekly and coalesce(event.ends_at, event.starts_at) < now() then
		return null;
	end if;

	loop
		select count(*) into taken
		from public.signups
		where event_id = target_event and status in ('signed_up', 'offered');

		exit when event.signup_limit is not null and taken >= event.signup_limit;

		select * into next_signup
		from public.signups
		where event_id = target_event and status = 'waitlist'
		order by created_at, id
		limit 1;

		exit when next_signup.id is null;

		update public.signups
		set status = 'offered', offer_expires_at = now() + interval '24 hours'
		where id = next_signup.id;

		insert into public.notifications (member_id, kind, title, body, href)
		values (
			next_signup.member_id,
			'waitlist',
			'Er is een plek voor je bij ' || event.name,
			'Je hebt 24 uur om hem te nemen. Daarna gaat hij naar de volgende op de wachtlijst.',
			private.event_page_url(target_event)
		);

		if first_name is null then
			select coalesce(member.display_name, member.discord_name) into first_name
			from public.members as member
			where member.id = next_signup.member_id;
		end if;

		next_signup := null;
	end loop;

	return first_name;
end;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 3. What the dashboard calls
-- ---------------------------------------------------------------------------------------------------

-- RPC: signs the signed-in member up for a published event, as before, except that a spot held for someone with an
-- offer counts as taken. Anyone signed in may sign up, whatever their standing (decided on 20 November).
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

	select count(*) into taken
	from public.signups
	where event_id = target_event and status in ('signed_up', 'offered');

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

-- RPC: the signed-in member takes the spot they were offered, within its 24 hours. Returns 'signed_up'. Once the 24
-- hours have passed it refuses, and the job below passes the spot on.
create function public.take_offered_spot(target_event bigint)
returns public.signup_status
language plpgsql
security definer
set search_path = ''
as $$
declare
	own_member_id bigint := private.current_member_id();
	offer public.signups;
begin
	if own_member_id is null then
		raise exception 'take_offered_spot: no signed-in member' using errcode = 'insufficient_privilege';
	end if;

	perform 1 from public.events where id = target_event for update;

	select * into offer
	from public.signups
	where event_id = target_event and member_id = own_member_id and status = 'offered';

	if offer.id is null then
		raise exception 'take_offered_spot: no offer for you' using errcode = 'no_data_found';
	end if;

	if offer.offer_expires_at <= now() then
		raise exception 'take_offered_spot: the 24 hours have passed' using errcode = 'check_violation';
	end if;

	update public.signups set status = 'signed_up', offer_expires_at = null where id = offer.id;
	return 'signed_up';
end;
$$;

-- RPC: takes the signed-in member off an event: from a spot, from an offer they do not want, or from the waiting
-- list. A spot or an offer they leave goes, as an offer, to whoever waits longest; the one who left is on no list.
-- Returns the name of who got the offer, or null.
create or replace function public.cancel_signup(target_event bigint)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
	own_member_id bigint := private.current_member_id();
	left_status public.signup_status;
begin
	if own_member_id is null then
		raise exception 'cancel_signup: no signed-in member' using errcode = 'insufficient_privilege';
	end if;

	perform 1 from public.events where id = target_event for update;

	delete from public.signups
	where event_id = target_event and member_id = own_member_id
	returning status into left_status;

	if left_status is null or left_status = 'waitlist' then
		return null;
	end if;

	return private.fill_open_spots(target_event);
end;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 4. Passing on an offer that ran out
-- ---------------------------------------------------------------------------------------------------

-- Every offer whose 24 hours have passed: the member leaves the list and is told the spot went on ("Je plek ging naar
-- Name Surname"), and the next on the waiting list gets the offer. Called every 5 minutes by pg_cron (below), so an
-- offer runs at most a few minutes past its 24 hours.
create function private.pass_expired_offers()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
	expired public.signups;
	event_name text;
	next_name text;
begin
	for expired in
		select * from public.signups
		where status = 'offered' and offer_expires_at <= now()
		order by event_id, offer_expires_at
	loop
		select name into event_name from public.events where id = expired.event_id for update;

		delete from public.signups where id = expired.id;

		next_name := private.fill_open_spots(expired.event_id);

		insert into public.notifications (member_id, kind, title, body, href)
		values (
			expired.member_id,
			'waitlist',
			'Je 24 uur voor ' || event_name || ' zijn om',
			case
				when next_name is null then 'Je nam de plek niet op tijd. Hij is weer vrij; meld je gerust opnieuw aan.'
				else 'Je nam de plek niet op tijd. Je plek ging naar ' || next_name || '.'
			end,
			private.event_page_url(expired.event_id)
		);
	end loop;
end;
$$;

select cron.schedule('pass-expired-offers', '*/5 * * * *', 'select private.pass_expired_offers()');


-- ---------------------------------------------------------------------------------------------------
-- 5. Function grants
-- ---------------------------------------------------------------------------------------------------

revoke all on function public.take_offered_spot(bigint), private.pass_expired_offers()
from public, anon, authenticated, service_role;

grant execute on function public.take_offered_spot(bigint) to authenticated;

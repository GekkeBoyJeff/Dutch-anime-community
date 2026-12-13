-- A notification knows the event whose page it opens: notifications.event_id. A member has no list of notifications;
-- a red dot on "Evenementen" counts their unread notifications about an event, and opening that event marks them read.
-- Both go by this column instead of by the text of the link, and the dot counts only notifications whose event the
-- member may still see, so a deleted or unpublished event never leaves a dot behind. A notification goes with its
-- event (on delete cascade): its link would lead nowhere.
--
-- Every function that links a notification to an event's page (private.event_page_url()) now fills it as well, and
-- the notifications already there get it from their link. The "is vol" notice of an event's maker looks for an earlier
-- one by it too. Links to a part of an event ("Rooster", for the event team) and to a con's blocks ("Mijn blokken",
-- for its staff) keep only their link; so does "… gaat niet door", which has no link and outlives its event.


-- ---------------------------------------------------------------------------------------------------
-- 1. The column, and the notifications already there
-- ---------------------------------------------------------------------------------------------------

alter table public.notifications
	add column event_id bigint references public.events (id) on delete cascade;

-- Deleting an event finds its notifications, and opening one finds the member's notifications about it.
create index notifications_event_id_idx on public.notifications (event_id);

update public.notifications as notification
set event_id = event.id
from public.events as event
where notification.href = private.event_page_url(event.id);


-- ---------------------------------------------------------------------------------------------------
-- 2. The functions that link a notification to an event's page
-- ---------------------------------------------------------------------------------------------------

-- Adds one notification for everyone on an event's list (with a spot and on the waiting list). The Edge Function
-- send-push turns each into a push (migration send_push).
create or replace function private.notify_signups(target_event bigint, title text, body text)
returns void
language sql
security definer
set search_path = ''
as $$
	insert into public.notifications (member_id, kind, title, body, href, event_id)
	select signup.member_id, 'events', title, body, private.event_page_url(target_event), target_event
	from public.signups as signup
	where signup.event_id = target_event;
$$;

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

		insert into public.notifications (member_id, kind, title, body, href, event_id)
		values (
			next_signup.member_id,
			'waitlist',
			'Er is een plek voor je bij ' || event.name,
			'Je hebt 24 uur om hem te nemen. Daarna gaat hij naar de volgende op de wachtlijst.',
			private.event_page_url(target_event),
			target_event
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

-- When an event is published, everyone gets a notification, except who published it and who switched event
-- notifications off under Jij › Meldingen. Nothing is posted in Discord.
create or replace function private.notify_published_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
	if new.status <> 'published' or (tg_op = 'UPDATE' and old.status = 'published') then
		return new;
	end if;

	insert into public.notifications (member_id, kind, title, body, href, event_id)
	select member.id, 'events', 'Nieuw: ' || new.name, new.short_description, private.event_page_url(new.id), new.id
	from public.members as member
	where member.auth_user_id is not null
		and member.id is distinct from private.current_member_id()
		and not exists (
			select 1
			from public.notification_preferences as preference
			where preference.member_id = member.id and preference.kind = 'events' and not preference.push
		);
	return new;
end;
$$;

-- Tells everyone with a spot that their event is tomorrow (Dutch time). A weekly event reminds on the day before
-- each week. Called once a day by pg_cron.
create or replace function private.send_event_reminders()
returns void
language sql
security definer
set search_path = ''
as $$
	insert into public.notifications (member_id, kind, title, body, href, event_id)
	select
		signup.member_id,
		'reminders',
		'Morgen: ' || event.name,
		'Om ' || to_char(event.starts_at at time zone 'Europe/Amsterdam', 'HH24:MI') || coalesce(' · ' || event.place, ''),
		private.event_page_url(event.id),
		event.id
	from public.events as event
	join public.signups as signup on signup.event_id = event.id and signup.status = 'signed_up'
	cross join lateral (select ((now() at time zone 'Europe/Amsterdam')::date + 1) as day) as tomorrow
	where event.status = 'published'
		and (
			(event.starts_at at time zone 'Europe/Amsterdam')::date = tomorrow.day
			or (
				event.is_weekly
				and (event.starts_at at time zone 'Europe/Amsterdam')::date < tomorrow.day
				and extract(isodow from event.starts_at at time zone 'Europe/Amsterdam') = extract(isodow from tomorrow.day)
			)
		);
$$;

-- Every offer whose 24 hours have passed: the member leaves the list and is told the spot went on ("Je plek ging naar
-- Name Surname"), and the next on the waiting list gets the offer. Called every 5 minutes by pg_cron, so an offer runs
-- at most a few minutes past its 24 hours.
create or replace function private.pass_expired_offers()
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

		insert into public.notifications (member_id, kind, title, body, href, event_id)
		values (
			expired.member_id,
			'waitlist',
			'Je 24 uur voor ' || event_name || ' zijn om',
			case
				when next_name is null then 'Je nam de plek niet op tijd. Hij is weer vrij; meld je gerust opnieuw aan.'
				else 'Je nam de plek niet op tijd. Je plek ging naar ' || next_name || '.'
			end,
			private.event_page_url(expired.event_id),
			expired.event_id
		);
	end loop;
end;
$$;

-- When the last spot of a published event with a limit is taken, whoever made the event gets one notification,
-- "Spelletjesmiddag is vol". Only a confirmed spot counts, and only once per event: someone cancelling and the spot
-- being taken again does not notify a second time.
create or replace function private.notify_event_full()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
	event public.events;
	taken integer;
	full_title text;
begin
	if new.status <> 'signed_up' then
		return new;
	end if;

	select * into event from public.events where id = new.event_id;

	if event.status <> 'published' or event.signup_limit is null or event.created_by is null then
		return new;
	end if;

	select count(*) into taken from public.signups where event_id = event.id and status = 'signed_up';

	if taken < event.signup_limit then
		return new;
	end if;

	full_title := event.name || ' is vol';

	if exists (
		select 1
		from public.notifications as notification
		where notification.member_id = event.created_by
			and notification.kind = 'events'
			and notification.event_id = event.id
			and notification.title = full_title
	) then
		return new;
	end if;

	insert into public.notifications (member_id, kind, title, body, href, event_id)
	values (
		event.created_by,
		'events',
		full_title,
		case
			when event.has_waitlist then 'Alle ' || event.signup_limit || ' plekken zijn bezet. Wie zich nu aanmeldt, komt op de wachtlijst.'
			else 'Alle ' || event.signup_limit || ' plekken zijn bezet. Aanmelden is gesloten.'
		end,
		private.event_page_url(event.id),
		event.id
	);

	return new;
end;
$$;

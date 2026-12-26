-- In the dashboard, "Wie komt" on an event's page showed every signed-in account, also one outside the Discord server,
-- the name and Discord photo of everyone who signed up, waits or was offered a place: event_people() gave them to any
-- signed-in caller, and the table signups gave every such caller the member id of every sign-up, which named who goes
-- as soon as that member hosted a part or made an event anywhere. Anyone with a Discord account can sign in. Now only
-- the event team (edit access to Evenementen), whose "Aanmeldingen" shows the list, is told who is on it; a member
-- sees the photos the site shows them (who_goes(), which gives the card photos only to a member in the server), and
-- the hosts of the programme and the maker of the event keep their names for everyone who may see the event.
--
-- 1. signups: a member reads their own sign-ups (their place, their offer), the event team every sign-up, as before.
--    Nothing else needs the table: every function that writes or counts the list runs as its owner, and the address of
--    an event looks only at the reader's own sign-up.
-- 2. list_signups(), new: every sign-up of the events the caller may see, so the dashboard counts the list and finds
--    the reader's own place on the waiting list as it did from the table, but with the member and the end of an offer
--    only on the reader's own rows, and on every row for the event team.
-- 3. event_people(): everyone on the list only for the event team; the hosts and the maker for everyone signed in who
--    may see the event, as before, with their photo and rank only for the event team, whose list draws them: nobody
--    else's screen does, and a Discord photo's address holds the member's Discord ID, which would tie a host to their
--    face among who goes. Its columns stay, so it is replaced in place and keeps its grant.
-- 4. Cancelling: cancel_signup() answered every signed-in account, also one outside the server, the name of the member
--    who got the spot it freed, and the toast showed it; a member whose offer ran out was told the name of the next
--    one in a notification. Now fill_open_spots() and cancel_signup() answer only whether the spot went to the next on
--    the waiting list, and that notification says "de volgende op de wachtlijst". Who got it stays in Aanmeldingen.
--    A function cannot change its answer's type in place, so the two are dropped and made again, with the owner,
--    settings and grants they had; pass_expired_offers() keeps its answer and is replaced in place.
-- The privacy statement needs no change: it says what the site shows to whom, which stays as it was, and that the team
-- sees in the dashboard only what belongs to its role.


-- ---------------------------------------------------------------------------------------------------
-- 1. Who reads signups
-- ---------------------------------------------------------------------------------------------------

drop policy "Members read the signups of the events they see" on public.signups;

create policy "Members read their own signups; the event team reads every one" on public.signups
for select
to authenticated
using (
	(select private.access_level('events')) = 'edit'
	or (
		member_id = (select private.current_member_id())
		and exists (select 1 from public.events as event where event.id = signups.event_id)
	)
);

comment on policy "Members read their own signups; the event team reads every one" on public.signups is
	'Who goes is for the event team, whose Aanmeldingen lists it: anyone with a Discord account can sign in, and a member id on another member''s sign-up names them wherever that member hosts or made an event. A member reads only their own sign-ups, of an event they see; everyone counts the list through list_signups().';

comment on table public.signups is
	'Who signed up for which event: with a spot, with an offer, or on the waiting list. A member reads their own sign-ups and the event team every one (the select policy); anyone else who sees the event counts the list through list_signups(), which leaves out whose sign-up it is. A row never holds the event''s exact address. There is no write grant: sign_up(), cancel_signup() and the functions that move the list write here, with the event locked while they count the spots so the last spot can only go to one member, and forgetting a member or the clean-up a year after the event is over takes rows away or takes their member out.';


-- ---------------------------------------------------------------------------------------------------
-- 2. The list to count
-- ---------------------------------------------------------------------------------------------------

create function public.list_signups()
returns table (
	id bigint,
	event_id bigint,
	member_id bigint,
	status public.signup_status,
	created_at timestamp with time zone,
	offer_expires_at timestamp with time zone
)
language sql
stable
security definer
set search_path to ''
as $function$
	with caller as (
		select private.current_member_id() as member_id, private.access_level('events') = 'edit' as is_event_team
	)
	select
		signup.id,
		signup.event_id,
		case when caller.is_event_team or signup.member_id = caller.member_id then signup.member_id end,
		signup.status,
		signup.created_at,
		case when caller.is_event_team or signup.member_id = caller.member_id then signup.offer_expires_at end
	from public.signups as signup
	join public.events as event on event.id = signup.event_id
	cross join caller
	where event.status = 'published' or caller.is_event_team;
$function$;

revoke all on function public.list_signups() from public, anon, authenticated, service_role;
grant execute on function public.list_signups() to authenticated;

comment on function public.list_signups() is
	'Every sign-up of the events the caller may see (published, or every event for the event team), so the dashboard counts who comes, waits or was offered a place and finds the reader''s own place on the waiting list. The member and the end of an offer only on the reader''s own sign-ups, and on every one for the event team; anyone else gets no member id, because a member id names who goes wherever that member hosts or made an event. Security definer because a member reads only their own rows of signups.';


-- ---------------------------------------------------------------------------------------------------
-- 3. The people of an event
-- ---------------------------------------------------------------------------------------------------

create or replace function public.event_people(target_event bigint)
returns table (
	member_id bigint,
	name text,
	avatar_url text,
	rank public.member_rank
)
language sql
stable
security definer
set search_path to ''
as $function$
	with caller as (
		select private.access_level('events') = 'edit' as is_event_team
	)
	select
		member.id,
		coalesce(member.display_name, member.discord_name),
		case when caller.is_event_team then member.discord_avatar_url end,
		case when caller.is_event_team then member.rank end
	from public.members as member
	cross join caller
	where private.current_member_id() is not null
		and exists (
			select 1
			from public.events as event
			where event.id = target_event
				and (event.status = 'published' or caller.is_event_team)
		)
		and (
			(
				caller.is_event_team
				and member.id in (select signup.member_id from public.signups as signup where signup.event_id = target_event)
			)
			or member.id in (
				select item.host_member_id
				from public.programme_items as item
				where item.event_id = target_event and (not item.is_staff_only or private.can_see_con(target_event))
			)
			or member.id = (select event.created_by from public.events as event where event.id = target_event)
		);
$function$;

comment on function public.event_people(bigint) is
	'The people of one event by name, only for someone signed in and only for an event the caller may see: the hosts of its programme (of a part for the staff only to who may read that part) and who made it, for everyone; who signed up, waits or was offered a place only for the event team, whose Aanmeldingen lists them, because anyone with a Discord account can sign in. Their Discord photo and rank only for the event team too: no other screen draws them, and a Discord photo''s address holds the member''s Discord ID, which would tie a host to their face among who goes. Security definer because a member reads only their own row of the members table and only Leden and Beheer read everyone.';


-- ---------------------------------------------------------------------------------------------------
-- 4. Who gets a spot that frees up
-- ---------------------------------------------------------------------------------------------------

drop function public.cancel_signup(bigint);
drop function private.fill_open_spots(bigint);

create function private.fill_open_spots(target_event bigint)
returns boolean
language plpgsql
security definer
set search_path to ''
as $function$
declare
	event public.events;
	taken integer;
	next_signup public.signups;
	has_offered_spot boolean := false;
begin
	select * into event from public.events where id = target_event;

	if not event.is_weekly and coalesce(event.ends_at, event.starts_at) < now() then
		return false;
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

		has_offered_spot := true;
		next_signup := null;
	end loop;

	return has_offered_spot;
end;
$function$;

comment on function private.fill_open_spots(bigint) is
	'Offers the free spots of an event to its waiting list: as long as it has room, the one who waits longest gets 24 hours to take a spot, with a notification; a spot that is offered counts as taken, and nothing is offered once the event is over. The caller holds the event''s row lock, so no sign-up slips in between. Answers only whether it offered a spot, never to whom: cancel_signup() hands the answer to whoever cancels, and who goes is for the event team, whose Aanmeldingen shows who got it. Security definer because nobody writes signups or notifications directly.';

create function public.cancel_signup(target_event bigint)
returns boolean
language plpgsql
security definer
set search_path to ''
as $function$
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
		return false;
	end if;

	return private.fill_open_spots(target_event);
end;
$function$;

revoke all on function public.cancel_signup(bigint), private.fill_open_spots(bigint) from public, anon, authenticated, service_role;
grant execute on function public.cancel_signup(bigint) to authenticated;

comment on function public.cancel_signup(bigint) is
	'Takes the signed-in member off the list of an event (a spot, an offer or the waiting list) and offers a spot that frees up to the waiting list. Answers only whether the spot went to the next on the waiting list, so the toast can say so, never to whom: anyone with a Discord account can sign in, and who goes is for the event team. Security definer because nobody writes signups directly; it locks the event while the list moves.';

create or replace function private.pass_expired_offers()
returns void
language plpgsql
security definer
set search_path to ''
as $function$
declare
	expired public.signups;
	event_name text;
	is_passed_on boolean;
begin
	for expired in
		select * from public.signups
		where status = 'offered' and offer_expires_at <= now()
		order by event_id, offer_expires_at
	loop
		select name into event_name from public.events where id = expired.event_id for update;

		delete from public.signups where id = expired.id;

		is_passed_on := private.fill_open_spots(expired.event_id);

		insert into public.notifications (member_id, kind, title, body, href, event_id)
		values (
			expired.member_id,
			'waitlist',
			'Je 24 uur voor ' || event_name || ' zijn om',
			case
				when is_passed_on then 'Je nam de plek niet op tijd. Je plek ging naar de volgende op de wachtlijst.'
				else 'Je nam de plek niet op tijd. Hij is weer vrij; meld je gerust opnieuw aan.'
			end,
			private.event_page_url(expired.event_id),
			expired.event_id
		);
	end loop;
end;
$function$;

comment on function private.pass_expired_offers() is
	'Every offer whose 24 hours have passed: the member leaves the list and the next on the waiting list gets the offer. The member is told the spot went to the next on the waiting list, never to whom: who goes is for the event team. Run every 5 minutes by pg_cron; nobody else may call it.';

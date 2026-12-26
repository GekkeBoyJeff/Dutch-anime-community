-- The site shows who goes to an event by their photos only, and only to members of the Discord server who are signed
-- in. Until now a member chose on "Jij › Gegevens" whether the site showed their first name and card photo at the
-- events they signed up for (members.shows_in_who_goes, off until they turned it on), and anyone could ask for them,
-- also a visitor who is not signed in. That choice goes, and with it every name that left the database this way. The
-- photos go to members in the server alone: a card photo is by default the member's Discord photo, and the address of
-- a Discord photo holds the member's Discord ID, so without the choice anyone could see which Discord account goes to
-- which event. Being signed in is not enough: anyone with a Discord account can sign in, which makes a members row
-- with rank member, and the Discord check at signing in (discord-sync) then only sets in_server to false. Everyone
-- still sees how many go.
--
-- who_goes() returns no names any more: face_names goes. face_photos holds, for a signed-in member whose row says they
-- are in the server (members.in_server, which discord-sync and Amelia's member file keep), the card photo of the
-- first five members with a spot who have signed in once, in the order they signed up, whatever they chose before;
-- for anyone else it is empty. A removed site account has no sign-in any more, so it gets what a visitor gets. A ban
-- counts as it does for signing up, where a ban by itself stops nothing (sign_up()): only through in_server, which
-- becomes false once a ban that is also made in Discord has taken the member out of the server.
-- Everything else it returns, and who may call it, stays as it was. Removing a column changes what the function
-- returns, so it is dropped and made again, with the same grants and its comment. remove_site_account() stops
-- clearing the column, and then the column goes, with its comment and its column grants.
--
-- The privacy statement on /privacy (its "Tekst met inhoudsopgave" block, from migration change_legal_pages) says two
-- things that are no longer true, and they are rewritten:
-- - in "Waarom", the line "Pushmeldingen, de supporterslijst, je voornaam en foto bij events en een enquête met je
--   naam: je toestemming, die je altijd weer kunt intrekken." becomes "Pushmeldingen, de supporterslijst en een enquête
--   met je naam: je toestemming, die je altijd weer kunt intrekken.";
-- - in "Wie het ziet", the sentence "Op de site staan je voornaam en foto bij events waar je heen gaat, en je naam op de
--   supporterslijst, alleen als je dat zelf aanzet." becomes "Op de site zien leden die zijn ingelogd bij een event
--   waarvoor je je aanmeldt je kaartfoto, zonder je naam; wie niet is ingelogd ziet alleen hoeveel mensen er gaan. Is
--   je kaartfoto je Discord-foto, dan kunnen leden je daaraan herkennen; onder Jij kies je een andere. Je naam staat
--   op de supporterslijst alleen als je dat zelf aanzet."
-- Every other word stays, as does whatever else an editor wrote, and a version without those exact texts is left alone.
-- It is in this migration so the statement changes in the same step as what it describes. As in
-- turn_pictionary_hints_into_text, the words go straight onto the site, because a statement that is wrong about the
-- data must not wait for an approval: a page whose live version holds one of the texts gets a new live version, the
-- one that was live becomes history (replaced), so "Versies" shows the change and can put the old words back, and an
-- open draft gets the same words in place, with the check that records an edit off meanwhile. Nothing asks for a build
-- here: the test site is built right after the migrations reach the test database (deploy-directadmin.yml), and the
-- live site is built by hand once migrate-live.yml has run.


-- ---------------------------------------------------------------------------------------------------
-- 1. Who goes
-- ---------------------------------------------------------------------------------------------------

drop function public.who_goes(text[]);

create function public.who_goes(target_slugs text[])
returns table (
	slug text,
	starts_at timestamp with time zone,
	going integer,
	places_left integer,
	waiting integer,
	has_waitlist boolean,
	own_status public.signup_status,
	face_photos text[]
)
language sql
stable
security definer
set search_path to ''
as $function$
	select
		event.slug,
		event.starts_at,
		(select count(*)::integer from public.signups as signup where signup.event_id = event.id and signup.status = 'signed_up'),
		case
			when event.signup_limit is null then null
			else greatest(
				event.signup_limit - (
					select count(*)::integer
					from public.signups as signup
					where signup.event_id = event.id and signup.status in ('signed_up', 'offered')
				),
				0
			)
		end,
		(select count(*)::integer from public.signups as signup where signup.event_id = event.id and signup.status = 'waitlist'),
		event.has_waitlist,
		(
			select signup.status
			from public.signups as signup
			where signup.event_id = event.id and signup.member_id = (select private.current_member_id())
		),
		coalesce(
			(
				select array_agg(face.photo order by face.signed_up_at)
				from (
					select
						member.card_photo_url as photo,
						signup.created_at as signed_up_at
					from public.signups as signup
					join public.members as member on member.id = signup.member_id
					where exists (
							select 1
							from public.members as caller
							where caller.id = (select private.current_member_id()) and caller.in_server
						)
						and signup.event_id = event.id
						and signup.status = 'signed_up'
						and member.auth_user_id is not null
					order by signup.created_at
					limit 5
				) as face
			),
			'{}'
		)
	from public.events as event
	where event.slug = any (target_slugs) and event.status = 'published';
$function$;

revoke all on function public.who_goes(text[]) from public, anon, authenticated, service_role;
grant execute on function public.who_goes(text[]) to anon, authenticated;

comment on function public.who_goes(text[]) is
	'Who goes to the events the site shows: how many have a spot, how many spots are left, how many wait and whether there is a waiting list, the signed-in member''s own place (it only ever tells someone about themselves), and only to a signed-in member who is in the Discord server (members.in_server) the card photos of the first five members with a spot who have an account, in the order they signed up; to anyone else no photo, because anyone with a Discord account can sign in and a Discord photo''s address holds the member''s Discord ID; never a name. Security definer because anon may not read signups, members or whether an event has a waiting list; it returns these things only.';

create or replace function private.remove_site_account(target_member bigint) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
	account uuid;
begin
	select auth_user_id into account from public.members where id = target_member;

	delete from public.member_internal_roles where member_id = target_member;
	delete from public.notifications where member_id = target_member;
	delete from public.notification_preferences where member_id = target_member;
	delete from public.push_subscriptions where member_id = target_member;
	delete from public.mail_closings where member_id = target_member;

	update public.members
	set
		auth_user_id = null,
		display_name = null,
		favourite_anime = null,
		about = null,
		card_photo = 'discord',
		show_on_thank_you_wall = false,
		answered_card_steps = '{}',
		card_token = gen_random_uuid()
	where id = target_member;

	-- Its sessions and refresh tokens cascade.
	if account is not null then
		delete from auth.users where id = account;
	end if;
end;
$$;

alter table public.members drop column shows_in_who_goes;


-- ---------------------------------------------------------------------------------------------------
-- 2. The privacy statement
-- ---------------------------------------------------------------------------------------------------

-- Returns the blocks of a version with the two texts of the privacy statement about who goes rewritten (see the top of
-- this file). The texts of a block are strings in its JSON, so each text is replaced in that text. Only this migration
-- uses it; it is dropped below.
create function private.rewrite_who_goes_in_privacy(blocks jsonb)
returns jsonb
language sql
immutable
set search_path = ''
as $$
	select replace(
		replace(
			blocks::text,
			'Pushmeldingen, de supporterslijst, je voornaam en foto bij events en een enquête met je naam: je toestemming, die je altijd weer kunt intrekken.',
			'Pushmeldingen, de supporterslijst en een enquête met je naam: je toestemming, die je altijd weer kunt intrekken.'
		),
		'Op de site staan je voornaam en foto bij events waar je heen gaat, en je naam op de supporterslijst, alleen als je dat zelf aanzet.',
		'Op de site zien leden die zijn ingelogd bij een event waarvoor je je aanmeldt je kaartfoto, zonder je naam; wie niet is ingelogd ziet alleen hoeveel mensen er gaan. Is je kaartfoto je Discord-foto, dan kunnen leden je daaraan herkennen; onder Jij kies je een andere. Je naam staat op de supporterslijst alleen als je dat zelf aanzet.'
	)::jsonb;
$$;

-- Puts these blocks live on the page, as approving a version does: its live version becomes history (replaced), and a
-- new live version takes its settings, menu bar and footer with the new blocks. The same as in
-- turn_pictionary_hints_into_text, which dropped its own. Only this migration uses it; it is dropped below.
create function private.put_blocks_live(target_page bigint, new_blocks jsonb)
returns void
language plpgsql
set search_path = ''
as $$
declare
	live public.page_versions;
	new_version bigint;
begin
	select version.* into live
	from public.pages as page
	join public.page_versions as version on version.id = page.live_version_id
	where page.id = target_page;

	update public.page_versions set status = 'replaced' where id = live.id;

	insert into public.page_versions (
		page_id,
		blocks,
		status,
		title,
		path,
		description,
		share_image_path,
		is_visible,
		navigation,
		footer,
		active_menu_url,
		decided_at
	)
	values (
		target_page,
		new_blocks,
		'live',
		live.title,
		live.path,
		live.description,
		live.share_image_path,
		live.is_visible,
		live.navigation,
		live.footer,
		live.active_menu_url,
		now()
	)
	returning id into new_version;

	update public.pages set live_version_id = new_version where id = target_page;
end;
$$;

select private.put_blocks_live(page.id, private.rewrite_who_goes_in_privacy(version.blocks))
from public.pages as page
join public.page_versions as version on version.id = page.live_version_id
where private.rewrite_who_goes_in_privacy(version.blocks) <> version.blocks;

-- The check on a changed version would record this as an edit (its edited_at would become now), and the dashboard would
-- then show the draft as changed today. Nobody edited it, so the check is off meanwhile.
alter table public.page_versions disable trigger check_page_version_change;

update public.page_versions
set blocks = private.rewrite_who_goes_in_privacy(blocks)
where status in ('draft', 'waiting', 'returned') and private.rewrite_who_goes_in_privacy(blocks) <> blocks;

alter table public.page_versions enable trigger check_page_version_change;

drop function private.rewrite_who_goes_in_privacy(jsonb);
drop function private.put_blocks_live(bigint, jsonb);

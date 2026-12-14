-- "Berichten" shows who a form or a mail came from by its mail address, and the privacy statement says so. A click on
-- the name at the top of a conversation shows who it is. Until then that was only for a form, by the Discord name the
-- form gave, and a mail had no lookup at all.
--
-- 1. find_message_senders(addresses): for each address, the member whose site account (auth.users) has it, confirmed,
--    whatever its capitals and the spaces around it, and who is in the Discord server: the name the dashboard shows,
--    their Discord handle and face, since when they are a member, and how often their card was scanned. Each address
--    comes back as it was asked, so the dashboard finds it under the address it holds. An address without such a member
--    gives no row.
--
--    It answers only for an address that wrote to a form or a mailbox the caller may read, with the helpers the
--    policies on these tables use: a form's address for who may use "Formulieren" (private.can_use_forms), a mail's
--    address for who may use the mailbox it came in at (private.can_use_mailbox: its holders and the web developers).
--    Any other address gives no row, so the caller learns nothing about an address that never wrote to them. Whoever
--    writes picks that address, though: a form takes any address, and the sender of a mail can be forged. So the
--    answer says who has the address, not who wrote; an answer still goes to the address, and so to that member.
--
--    The account's address must be confirmed (email_confirmed_at). Supabase confirms the address of a Discord sign-in
--    when Discord says it is verified, and always while the project's "Confirm email" is off; otherwise an unverified
--    Discord address is refused at sign-in, or leaves the account unconfirmed, and then it proves nothing.
--
-- 2. The privacy statement on /privacy (its "Tekst met inhoudsopgave" block, from migration change_legal_pages) did not
--    say that DAC keeps the mail address of a member's account, and said that the Discord name in a form shows whether
--    someone is a member. Berichten now recognises a member by their account's address instead, so the statement must
--    say that DAC keeps it and uses it:
--      "Van Discord: je Discord-ID, naam, gebruikersnaam, avatar en rol," becomes "Van Discord: je Discord-ID, naam,
--      gebruikersnaam, e-mailadres, avatar en rol,";
--      "Wat je stuurt via het contactformulier of per mail, en je Discord-naam als je die invult: zo zien we of je lid
--      bent." becomes "Wat je stuurt via het contactformulier of per mail, en je Discord-naam als je die invult. Mail je
--      ons vanaf het adres van je account, dan zien we in Berichten dat je lid bent."
--    Every other word stays, as does whatever else an editor wrote, and a version without these exact words is left
--    alone. These words go straight onto the site, without an approval in the page editor, because a statement that
--    leaves out what DAC keeps is wrong: a page whose live version holds them gets a new live version with the new
--    words, and the version that was live becomes history (replaced), so "Versies" shows the change and can put the old
--    words back. An open draft gets the same words in place, so approving it later does not bring the old ones back;
--    nobody edited it, so the check that records an edit is off meanwhile. Nothing asks for a build here: the test site
--    is built right after the migrations reach the test database (deploy-directadmin.yml), and the live site is built
--    by hand once migrate-live.yml has run.


-- ---------------------------------------------------------------------------------------------------
-- 1. Who a form or a mail came from
-- ---------------------------------------------------------------------------------------------------

-- RPC: the members behind the mail addresses that wrote to the signed-in member, one row per address asked that has
-- one. Security definer, because nobody may read auth.users, and a holder or web developer may not read the members
-- table or the scans; it checks the access to each address itself.
create function public.find_message_senders(addresses text[])
returns table (
	address text,
	member_id bigint,
	name text,
	handle text,
	avatar_url text,
	member_since timestamptz,
	stand_visits integer
)
language sql
stable
security definer
set search_path = ''
as $$
	with asked as (
		select distinct asked_address.entry, lower(btrim(asked_address.entry)) as address
		from unnest(find_message_senders.addresses) as asked_address (entry)
	),
	readable as (
		select asked.entry, asked.address
		from asked
		where (
			(select private.can_use_forms())
			and exists (
				select 1 from public.form_messages as form where lower(btrim(form.email)) = asked.address
			)
		)
		or exists (
			select 1
			from public.mail_conversations as conversation
			where lower(btrim(conversation.contact_address)) = asked.address
				and private.can_use_mailbox(conversation.mailbox_id)
		)
	)
	select
		readable.entry,
		member.id,
		coalesce(member.display_name, member.discord_name),
		member.discord_handle,
		member.discord_avatar_url,
		-- When they joined the server, or else when the dashboard first knew them, as Leden says.
		coalesce(member.joined_at, member.created_at),
		-- Every scan is one visit, to the stand of a con or to a meetup, as on their card and Het team.
		(select count(*) from public.scans as scan where scan.member_id = member.id)::integer
	from readable
	join auth.users as account
		on lower(btrim(account.email)) = readable.address
		and account.email_confirmed_at is not null
	join public.members as member on member.auth_user_id = account.id
	where member.in_server;
$$;

revoke all on function public.find_message_senders(text[]) from public, anon, authenticated, service_role;
-- The function itself checks which addresses the caller may ask about.
grant execute on function public.find_message_senders(text[]) to authenticated;


-- ---------------------------------------------------------------------------------------------------
-- 2. The privacy statement
-- ---------------------------------------------------------------------------------------------------

-- Returns the blocks of a version with the two passages of the privacy statement about the account's mail address in
-- their new words. The texts of a block are strings in its JSON, so each passage is replaced in that text. Only this
-- migration uses it; it is dropped below.
create function private.add_mail_address_to_privacy(blocks jsonb)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
declare
	blocks_text text := blocks::text;
	wording text[];
begin
	foreach wording slice 1 in array array[
		[
			'Van Discord: je Discord-ID, naam, gebruikersnaam, avatar en rol,',
			'Van Discord: je Discord-ID, naam, gebruikersnaam, e-mailadres, avatar en rol,'
		],
		[
			'Wat je stuurt via het contactformulier of per mail, en je Discord-naam als je die invult: zo zien we of je lid bent.',
			'Wat je stuurt via het contactformulier of per mail, en je Discord-naam als je die invult. Mail je ons vanaf het adres van je account, dan zien we in Berichten dat je lid bent.'
		]
	] loop
		blocks_text := replace(blocks_text, wording[1], wording[2]);
	end loop;

	return blocks_text::jsonb;
end;
$$;

-- Puts these blocks live on the page, as approving a version does: its live version becomes history (replaced), and a
-- new live version takes its settings, menu bar and footer with the new blocks. The same as in remove_card_banners,
-- which dropped its own. Only this migration uses it; it is dropped below.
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

select private.put_blocks_live(page.id, private.add_mail_address_to_privacy(version.blocks))
from public.pages as page
join public.page_versions as version on version.id = page.live_version_id
where private.add_mail_address_to_privacy(version.blocks) <> version.blocks;

-- The check on a changed version would record this as an edit (its edited_at would become now), and the dashboard would
-- then show the draft as changed today. Nobody edited it, so the check is off meanwhile.
alter table public.page_versions disable trigger check_page_version_change;

update public.page_versions
set blocks = private.add_mail_address_to_privacy(blocks)
where status in ('draft', 'waiting', 'returned') and private.add_mail_address_to_privacy(blocks) <> blocks;

alter table public.page_versions enable trigger check_page_version_change;

drop function private.add_mail_address_to_privacy(jsonb);
drop function private.put_blocks_live(bigint, jsonb);

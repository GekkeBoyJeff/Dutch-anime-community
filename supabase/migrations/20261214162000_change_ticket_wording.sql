-- A ticket to the team is made in the channel #contact-staff on Discord (the button "Create ticket"); there is no /help
-- command, and #help is not the way to the team. The stored pages still sent visitors there, so every sentence that did
-- gets the words for #contact-staff:
--
-- - the two sentences of /regels that send a ticket to /help: "Of stuur een ticket met /help." under reporting, and
--   "Over een warn open je een ticket met /help." among the questions;
-- - wherever a block still holds the start text it got in the page editor, which named /help or #help: "Vragen"
--   (FaqList: its intro and its link), "Vragen als chat" (QuestionChat: its note and its button), "Genummerde lijst"
--   (NumberedList: the house rule "Twijfel? Vraag het"), "Contactformulier" (ContactForm: the way to reach DAC about
--   Discord or your account) and "Tekst met inhoudsopgave" (TextWithContents: the part about contact). Those start
--   texts change in the code with this migration.
--
-- Only these exact sentences change; whatever else an editor wrote stays. Like the legal texts before it, these words
-- go straight onto the site because the owner asked for it: a page whose live version holds one of them gets a new
-- live version with the new words, and the version that was live becomes history, so "Versies" shows the change and
-- can put the old words back. An open draft gets the same words in place, so approving it later does not bring the old
-- ones back; nobody edited it, so the check that records an edit is off meanwhile. Nothing asks for a build here: the
-- test site is built right after the migrations reach the test database (deploy-directadmin.yml), and the live site is
-- built by hand once migrate-live.yml has run.


-- ---------------------------------------------------------------------------------------------------
-- 1. Helpers
-- ---------------------------------------------------------------------------------------------------

-- Returns the blocks of a version with every sentence that sends visitors to /help or #help in the words for
-- #contact-staff. The texts of a block are strings in its JSON, so each sentence is replaced in that text; a button's
-- whole text is matched with its quotes, so "Naar #help" changes only where it is all of a button's text. Only this
-- migration uses it; it is dropped below.
create function private.with_ticket_wording(blocks jsonb)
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
		['Of stuur een ticket met /help.', 'Of maak een ticket in #contact-staff.'],
		['Over een warn open je een ticket met /help.', 'Over een warn maak je een ticket in #contact-staff.'],
		['Stel hem in #help op Discord, dan antwoordt', 'Maak een ticket in #contact-staff op Discord, dan antwoordt'],
		['"Naar #help op Discord"', '"Naar #contact-staff op Discord"'],
		['Stel hem in #help op Discord. Iemand', 'Maak een ticket in #contact-staff op Discord. Iemand'],
		['"Naar #help"', '"Naar #contact-staff"'],
		['In #help, of meld het in #melden.', 'Maak een ticket in #contact-staff, of meld het in #melden.'],
		['Open een ticket in #help', 'Maak een ticket in #contact-staff'],
		['Open een ticket met /help op Discord', 'Maak een ticket in #contact-staff op Discord']
	] loop
		blocks_text := replace(blocks_text, wording[1], wording[2]);
	end loop;

	return blocks_text::jsonb;
end;
$$;

-- Puts these blocks live on the page, as approving a version does: its live version becomes history (replaced), and a
-- new live version takes its settings, menu bar and footer with the new blocks. The same as in change_legal_pages,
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


-- ---------------------------------------------------------------------------------------------------
-- 2. The live pages and the open drafts
-- ---------------------------------------------------------------------------------------------------

select private.put_blocks_live(page.id, private.with_ticket_wording(version.blocks))
from public.pages as page
join public.page_versions as version on version.id = page.live_version_id
where private.with_ticket_wording(version.blocks) <> version.blocks;

-- The check on a changed version would record this as an edit (its edited_at would become now), and the dashboard would
-- then show the draft as changed today. Nobody edited it, so the check is off meanwhile.
alter table public.page_versions disable trigger check_page_version_change;

update public.page_versions
set blocks = private.with_ticket_wording(blocks)
where status in ('draft', 'waiting', 'returned') and private.with_ticket_wording(blocks) <> blocks;

alter table public.page_versions enable trigger check_page_version_change;

drop function private.with_ticket_wording(jsonb);
drop function private.put_blocks_live(bigint, jsonb);

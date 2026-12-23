-- Makes the stored pages say what is true on the Discord server: its house rules in #regels, Amelia's commands in #bots,
-- and the cons and events DAC announced there. Like change_ticket_wording, the new words go live without an approval:
-- a changed page gets a new live version, so "Versies" can put the old one back, and an open draft changes in place.
-- A block is found by the id it was stored with; a page without it is left as it is. The events that /agenda's
-- "Geweest" links to come with add_the_cons_and_events_from_discord.


-- ---------------------------------------------------------------------------------------------------
-- 1. Helpers
-- ---------------------------------------------------------------------------------------------------

-- Sentences that stand in several blocks or in a page's description, each replaced whole. Only this migration uses it;
-- it is dropped below.
create function private.with_discord_words(words text)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
	wording text[];
begin
	foreach wording slice 1 in array array[
		-- There is no weekly anime night now; the gamenights and Weerwolven do happen.
		['Watchparty’s en gamenights op Discord', 'Gamenights en Weerwolven op Discord'],
		['Watchparty’s, meetups en samen naar de cons.', 'Gamenights, meetups en samen naar de cons.'],
		['Ja. Watchparty’s en gamenights zijn op Discord.', 'Ja. Gamenights en Weerwolven zijn op Discord.'],
		-- #regels has thirteen house rules.
		['acht huisregels, voor iedereen.', 'dertien huisregels, voor iedereen.'],
		['Acht huisregels, voor iedereen, ook voor het team.', 'Dertien huisregels, voor iedereen, ook voor het team.'],
		['Acht huisregels voor Discord', 'Dertien huisregels voor Discord'],
		-- The channel is #introducties.
		['Stel je voor in #introductie op Discord.', 'Stel je voor in #introducties op Discord.'],
		['"Naar #introductie"', '"Naar #introducties"'],
		-- There is no #melden: a report is a ticket in #contact-staff (the contact form).
		['Via #melden op Discord', 'Met een ticket in #contact-staff op Discord'],
		-- DAC is not at the cosplay festivals, and runs events at IsekaiCon (the head and description of /op-de-con).
		['Op Abunai! en AnimeCon doen we events in de zaal, en op de cosplayfestivals spreken we af.', 'Op Abunai!, AnimeCon en IsekaiCon doen we events in de zaal.'],
		-- Amelia has no command that shows your card (/amelia), and drawings are shared in #art.
		['Ze heet nieuwe leden welkom, laat je kaart zien en voert de eigen commands van supporters uit.', 'Ze heet nieuwe leden welkom, stuurt de huisregels en voert de eigen commands van supporters uit.'],
		['Deel het in #fanart.', 'Deel het in #art.']
	] loop
		words := replace(words, wording[1], wording[2]);
	end loop;

	return words;
end;
$$;

-- Returns the blocks of a version with the blocks below rewritten by their id, and the sentences above replaced. Only
-- this migration uses it; it is dropped below.
create function private.with_discord_facts(blocks jsonb)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
declare
	block jsonb;
	result jsonb := '[]'::jsonb;
	-- The cons DAC goes to: no festivals, and IsekaiCon joins.
	cons jsonb := $json$[
		{"name": "Dutch Comic Con"},
		{"name": "Heroes Made in Asia"},
		{"name": "Abunai!"},
		{"name": "AnimeCon"},
		{"name": "IsekaiCon"}
	]$json$;
begin
	for block in select value from jsonb_array_elements(blocks) loop
		case block->>'id'
			-- /community and /agenda: "Elke week, op Discord" goes, as there is no weekly evening now.
			when 'community-2', 'agenda-2' then
				continue;

			-- /regels: the thirteen house rules of #regels.
			when 'regels-1' then
				block := jsonb_set(block, '{props,heading,intro}', to_jsonb('Dertien huisregels voor Discord, meetups en de stand. Ze gelden voor iedereen, ook voor het team. We praten Nederlands met elkaar, en wie de rol yakuza heeft, is moderator.'::text));
				block := jsonb_set(block, '{props,items}', $json$[
					{"title": "Wees respectvol", "text": "Behandel iedereen gelijk en met respect: in de tekstkanalen, in voice en op de meets."},
					{"title": "Luister naar het team", "text": "Het team is er om iedereen te helpen. Blijf respectvol, ook als je het ergens niet mee eens bent."},
					{"title": "Geen discriminatie", "text": "Niet om iemands afkomst, nationaliteit, seksualiteit of geloof, en ook niet om iets anders."},
					{"title": "Geen intimidatie", "text": "Geen seksuele intimidatie en geen pesten, en moedig het ook niet aan."},
					{"title": "Geen ongepaste content", "text": "Geen naakt, porno, (zelf)moord, gore, horror of screamers, ook niet in je naam, profielfoto of status. Volwassen onderwerpen, zoals drugs en seks, alleen in #general21﹢, en netjes."},
					{"title": "Alles in het goede kanaal", "text": "Memes in #memes, selfies in #selfies, enzovoort. Een spoiler zet je achter een spoilertag."},
					{"title": "Geen spam", "text": "Geen harde of vervelende geluiden in voice en geen vc-hoppen. Ook geen spam met mentions, tekens, stickers, plaatjes of berichten."},
					{"title": "Geen heksenjacht", "text": "Iemand achtervolgen of met een groep tegen iemand keren is streng verboden."},
					{"title": "Let op je taal", "text": "Houd schelden tot een minimum. Kanker als krachtterm en het N-woord zijn in elke vorm verboden."},
					{"title": "Respecteer elkaars DM", "text": "Kijk naar iemands DM-rol (open, closed of ask) en houd je eraan. Ongewenst gedrag in een DM tolereren we niet."},
					{"title": "Geen catfishing", "text": "Doe je niet voor als iemand anders. Een foto van een ander plaats je alleen met toestemming."},
					{"title": "Geen reclame", "text": "Geen reclame voor andere Discord-servers, winkels of donaties. Een eigen advertentie mag in #zelf-promotie."},
					{"title": "Eén account per persoon", "text": "Je hebt maar één Discord-account in de server. Een tweede account is meteen een ban."}
				]$json$::jsonb);

			-- /regels: the first way to report, which named #melden.
			when 'regels-2' then
				block := jsonb_set(block, '{props,items,0}', $json${
					"title": "Maak een ticket in #contact-staff",
					"text": "Met de knop Create ticket; alleen het team ziet het. Zet erbij waar het over gaat: een ticket zonder reden is een warn. Op de stand mag je het ook tegen het team zeggen.",
					"action": {"url": "https://discord.gg/dutchanimecommunity", "icon": "arrow-up-right", "value": "Naar #contact-staff", "target": "_blank"}
				}$json$::jsonb);

			-- /regels: the questions, with the mutes and bans of #regels and what you need to get in.
			when 'regels-3' then
				block := jsonb_set(block, '{props,items}', $json$[
					{"id": "melding", "title": "Wie ziet mijn melding?", "text": "Alleen het moderatieteam: de yakuza, het hoofd yakuza en de leiding."},
					{"id": "warn", "title": "Wat gebeurt er na een warn?", "text": "Amelia stuurt je een bericht met de reden. Bij een kleine overtreding krijg je een gele warn: een uur mute. Twee gele worden samen één rode. Bij een ernstige overtreding krijg je meteen een rode: de eerste is een dag mute, de tweede een week, en de derde een ban van minstens twee weken. De yakuza bepaalt hoe ernstig iets is."},
					{"id": "hoe-lang", "title": "Hoe lang telt een warn?", "text": "Een gele warn telt een jaar, een rode twee jaar. Daarna telt hij niet meer mee. Iets heel ernstigs kan wel meteen een ban zijn."},
					{"id": "bezwaar", "title": "Kan ik bezwaar maken?", "text": "Ja. Vraag de yakuza die de warn gaf om uitleg, of maak een ticket in #contact-staff, maar niet in een openbaar kanaal. Bezwaar tegen een ban gaat via de aparte unban-server."},
					{"id": "binnenkomen", "title": "Wat heb ik nodig om binnen te komen?", "text": "Een Discord-account dat minstens een dag oud is, en een leeftijdsrol: je moet 16 of ouder zijn. Kies die in #manage-rollen en stuur een bericht in #lobby. Een supporter laat je dan binnen."},
					{"id": "jonger-dan-18", "title": "Ik ben jonger dan 18. Kan ik meedoen?", "text": "Ja, vanaf 16 jaar. Jonger kan niet: dat zijn de voorwaarden van Discord. De regels zijn voor iedereen hetzelfde, en het team let erop dat iedereen zich veilig voelt."}
				]$json$::jsonb);

			-- /word-lid: getting in takes a day-old account and a supporter who lets you in, not ten minutes; the roles in
			-- the picture of step 2 are the real notification roles.
			when 'word-lid-2' then
				block := jsonb_set(block, '{props,heading,intro}', to_jsonb('Het kost niets en je zit nergens aan vast. Je moet wel 16 of ouder zijn, met een Discord-account van minstens een dag oud.'::text));
				block := jsonb_set(block, '{props,items,1,text}', to_jsonb('Kies in #manage-rollen je leeftijdsrol en stuur een bericht in #lobby. Een supporter laat je binnen. Met de andere rollen kies je waar je meldingen van krijgt, zoals Con News en IRL Events.'::text));
				block := jsonb_set(block, '{props,items,1,picture,roles}', $json$[
					{"name": "Con News", "isPicked": true},
					{"name": "IRL Events", "isPicked": true},
					{"name": "Online Events", "isPicked": true},
					{"name": "Game avond"}
				]$json$::jsonb);
				block := jsonb_set(block, '{props,items,1,picture,rules}', '["Wees respectvol.", "Alles in het goede kanaal."]'::jsonb);

			-- Home and /over-dac: the cons DAC goes to.
			when 'home-cons', 'over-dac-cons' then
				block := jsonb_set(block, '{props,items}', cons);
				block := jsonb_set(block, '{props,heading,intro}', to_jsonb('Op de beurscons met een stand en op de anime-cons met events in de zaal.'::text));

			-- /partners: the same cons.
			when 'partners-3' then
				block := jsonb_set(block, '{props,items}', cons);
				block := jsonb_set(block, '{props,heading,intro}', to_jsonb('Een stand of events in de zaal. Elke con op zijn eigen manier.'::text));

			-- /partners: the fourth thing DAC brings, a meetup on festival grounds, goes.
			when 'partners-2' then
				block := jsonb_set(block, '{props,items}', (block->'props'->'items') - 3);
				block := jsonb_set(block, '{props,heading,intro}', to_jsonb('Voor cons en partners. We doen het als vrijwilligers, dus de afspraken zijn simpel.'::text));

			-- /op-de-con: Dutch Comic Con (first with a stand) and Heroes Made in Asia (second) get the next dates on
			-- their own sites; IsekaiCon joins the cons with events; the third group, the festivals, goes.
			when 'op-de-con-3' then
				block := jsonb_set(block, '{props,heading,intro}', to_jsonb('Elke con op zijn eigen manier: met een stand of met events in de zaal. Staat een datum vast, dan staat hij in de agenda.'::text));
				block := jsonb_set(block, '{props,items,0,cons,0,nextDate}', to_jsonb('Volgende: 19 en 20 juni'::text));
				block := jsonb_set(block, '{props,items,0,cons,1,nextDate}', to_jsonb('Volgende: 20 en 21 maart'::text));
				block := jsonb_set(block, '{props,items,1,cons}', (block->'props'->'items'->1->'cons') || $json$[
					{"name": "IsekaiCon", "line": "Guess the Anime, origami en Tetris", "poster": {"tag": "Quiz · Origami", "tint": "green", "pictureUrl": "/media/amelia-schildert.webp"}}
				]$json$::jsonb);
				block := jsonb_set(block, '{props,items}', (block->'props'->'items') - 2);

			-- /help-mee: the standcrew is open, no longer for a con that is over.
			when 'help-mee-2' then
				block := jsonb_set(block, '{props,items,0,status}', to_jsonb('Open'::text));

			-- /community (and Home in a draft): the first card, weekly watchparties, becomes the gamenights.
			when 'community-3', 'home-3' then
				block := jsonb_set(block, '{props,items,0}', $json${"url": "/agenda", "line": "Spelletjes en Weerwolven op Discord.", "title": "Gamenights", "placeholder": "online"}$json$::jsonb);

			-- /amelia: what she does, without a card or a weekly agenda.
			when 'amelia-1' then
				block := jsonb_set(block, '{props,heading,intro}', to_jsonb('De mascotte van DAC, en de bot op onze Discord. Ik heet je welkom, stuur je de huisregels en zet je ideeën door naar het team.'::text));

			-- /amelia: her commands for everyone, from her list in #bots.
			when 'amelia-3' then
				block := jsonb_set(block, '{props,items}', $json$[
					{"code": "!regels", "title": "De huisregels", "text": "Amelia zet alle regels in de chat. Met !regel en een getal krijg je er één."},
					{"code": "!suggestie", "title": "Een idee voor DAC", "text": "Typ je idee achter het command, dan zet Amelia het in #suggesties."},
					{"code": "!minimeet", "title": "Zelf een minimeet", "text": "Je krijgt een formulier in je DM. Daarvoor heb je de rol Mini-Meet nodig."},
					{"code": "!aanvraag", "title": "Een unban aanvragen", "text": "Je krijgt een formulier om een unban aan te vragen."}
				]$json$::jsonb);

			-- /amelia: the closing line named /knuffel.
			when 'amelia-5' then
				block := jsonb_set(block, '{props,heading,intro}', to_jsonb('Amelia zit in elk kanaal. Typ !regels en ze stuurt je de huisregels.'::text));

			-- /agenda: "Geweest" shows four events that took place instead of invented ones.
			when 'agenda-3' then
				block := jsonb_set(block, '{props,items}', $json$[
					{"url": "/events/efteling-meet-2026/", "line": "Zo 6 december · Kaatsheuvel", "title": "Efteling-meet", "placeholder": "sage"},
					{"url": "/events/heroes-dutch-comic-con-winter-2026/", "line": "Za 21 en zo 22 november · Utrecht", "title": "Heroes Dutch Comic Con", "media": {"alt": "", "src": "/media/dac-stand.webp"}},
					{"url": "/events/isekaicon-2026/", "line": "Za 24 oktober · Rotterdam", "title": "IsekaiCon", "placeholder": "creative"},
					{"url": "/events/zomerse-picknick-2026/", "line": "Zo 16 augustus · Rotterdam", "title": "Zomerse picknick", "media": {"alt": "", "src": "/media/amelia-picknick.webp"}}
				]$json$::jsonb);

			else
				null;
		end case;

		result := result || jsonb_build_array(block);
	end loop;

	return private.with_discord_words(result::text)::jsonb;
end;
$$;

-- Puts a version live on the page, as approving one does: its live version becomes history (replaced), and a new live
-- version takes its settings, menu bar and footer with these blocks and this description. The page takes the
-- description too, as approve_page_version() does. Only this migration uses it; it is dropped below.
create function private.put_page_live(target_page bigint, new_blocks jsonb, new_description text)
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
		new_description,
		live.share_image_path,
		live.is_visible,
		live.navigation,
		live.footer,
		live.active_menu_url,
		now()
	)
	returning id into new_version;

	update public.pages set live_version_id = new_version, description = new_description where id = target_page;
end;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 2. The live pages and the open drafts
-- ---------------------------------------------------------------------------------------------------

select private.put_page_live(page.id, private.with_discord_facts(version.blocks), private.with_discord_words(version.description))
from public.pages as page
join public.page_versions as version on version.id = page.live_version_id
where private.with_discord_facts(version.blocks) <> version.blocks
	or private.with_discord_words(version.description) is distinct from version.description;

-- The check on a changed version would record this as an edit (its edited_at would become now), and the dashboard would
-- then show the draft as changed today. Nobody edited it, so the check is off meanwhile.
alter table public.page_versions disable trigger check_page_version_change;

update public.page_versions
set blocks = private.with_discord_facts(blocks),
	description = private.with_discord_words(description)
where status in ('draft', 'waiting', 'returned')
	and (
		private.with_discord_facts(blocks) <> blocks
		or private.with_discord_words(description) is distinct from description
	);

alter table public.page_versions enable trigger check_page_version_change;

drop function private.put_page_live(bigint, jsonb, text);
drop function private.with_discord_facts(jsonb);
drop function private.with_discord_words(text);

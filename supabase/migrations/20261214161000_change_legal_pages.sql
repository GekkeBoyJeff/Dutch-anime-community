-- DAC's legal texts go on the site, as pages of the page editor: the privacy statement is written anew, the terms for
-- events and a colophon become pages of their own, the house rules get a part about what members share, and the footer
-- links to the colophon. Until now /privacy was a short text that sent tickets to /help and did not say how long
-- anything is kept, and there were no terms and no colophon. The texts follow what the database keeps and the nightly
-- clean-up removes (private.remove_expired_data()).
--
-- 1. /privacy: its "Tekst met inhoudsopgave" block (TextWithContents) gets the new statement: who we are, what we keep,
--    why, how long, deleting your account, who sees it, cookies and storage, photos, your rights, and security. The part
--    "Cookies en opslag" keeps the anchor cookies, which the footer links to (/privacy#cookies). The block keeps its
--    colour.
-- 2. /voorwaarden ("Voorwaarden voor events", new): signing up, cancelling, paying, the staff, photos, rules and bans,
--    and liability, in a TextWithContents block. The sign-up button on an event's page links to it, on the site and in
--    the dashboard.
-- 3. /colofon ("Over deze site", new): who DAC is and who made the site, and the disclaimer, in a TextWithContents block.
-- 4. /regels: after its first block (the house rules), a "Tekst met beeld" block (MediaText) without a picture, "Wat je
--    deelt.": what members share in the server's open channels DAC may show with their name, and the appeal server for
--    a ban.
-- 5. Every stored footer with small links at the bottom (Home's, and a page's own copy) gets the small link "Colofon"
--    (/colofon) after them, in its live version and in an open draft: where it shows now, and where it must stay once
--    the draft is approved. The versions that were live before stay as they were.
--
-- Unlike a migration that only reshapes stored pages, this one writes words, and it puts them live without an approval
-- in the page editor, because the owner asked for the legal texts to go straight onto the site. So each page with new
-- text gets a new version that goes live, as approving one does: the version that was live becomes history, so
-- "Versies" shows the change and can put the old text back. An open draft gets the same change, so approving it later
-- does not bring the old text back. Nobody edited those drafts or the footers, so the check that records an edit is off
-- while they change. Nothing asks for a build here: the test site is built right after the migrations reach the test
-- database (deploy-directadmin.yml), and the live site is built by hand once migrate-live.yml has run.
--
-- On test and on live alike, but only in a database whose Home is live: a page there follows Home's menu bar and
-- footer, and without them the site cannot be built. A fresh database and live before its pages are made in its own
-- editor get nothing; those pages, these included, are then made in the editor.


-- ---------------------------------------------------------------------------------------------------
-- 1. Helpers
-- ---------------------------------------------------------------------------------------------------

-- Puts these blocks live on the page at this address, as approving a version does: its live version, if it has one,
-- becomes history (replaced), and a new live version takes its settings, menu bar and footer with the new blocks; the
-- check on a new version fills in the page's own settings where there was no live version yet. Only this migration
-- uses it; it is dropped below.
create function private.put_blocks_live(page_path text, new_blocks jsonb)
returns void
language plpgsql
set search_path = ''
as $$
declare
	page public.pages;
	live public.page_versions;
	new_version bigint;
begin
	select * into page from public.pages where path = page_path;
	select * into live from public.page_versions where id = page.live_version_id;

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
		page.id,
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

	update public.pages set live_version_id = new_version where id = page.id;
end;
$$;

-- Returns the blocks of a version of /privacy with the new statement in its TextWithContents block, the block's colour
-- kept; blocks without one (a page that is new) get the statement as their first block. Only this migration uses it;
-- it is dropped below.
create function private.with_privacy_statement(blocks jsonb, statement jsonb)
returns jsonb
language sql
set search_path = ''
as $$
	select case
		when jsonb_path_exists(blocks, '$[*] ? (@.block == "TextWithContents")') then (
			select jsonb_agg(
				case
					when listed.block ->> 'block' = 'TextWithContents' then jsonb_set(
						listed.block,
						'{props}',
						statement || jsonb_strip_nulls(jsonb_build_object('colorset', listed.block #> '{props,colorset}'))
					)
					else listed.block
				end
				order by listed.position
			)
			from jsonb_array_elements(blocks) with ordinality as listed (block, position)
		)
		else jsonb_build_array(jsonb_build_object('id', gen_random_uuid()::text, 'block', 'TextWithContents', 'props', statement)) || blocks
	end;
$$;

-- Returns the blocks of a version of /regels with the part "Wat je deelt." after the first block, the house rules.
-- Only this migration uses it; it is dropped below.
create function private.with_sharing_part(blocks jsonb, part jsonb)
returns jsonb
language sql
immutable
set search_path = ''
as $$
	select case
		when jsonb_array_length(blocks) = 0 then jsonb_build_array(part)
		else jsonb_build_array(blocks -> 0, part) || (blocks - 0)
	end;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 2. The pages and the footer
-- ---------------------------------------------------------------------------------------------------

do $pages$
declare
	-- The props of the privacy statement's TextWithContents block, its colour aside.
	privacy_statement jsonb := $text${
		"heading": {
			"label": "Privacy",
			"title": "Wat we van je bewaren.",
			"intro": "Zo weinig mogelijk, en alleen zolang het nodig is. Hier lees je wat we bewaren, waarom, hoe lang, wie het ziet en wat jij kunt doen."
		},
		"contentsLabel": "Op deze pagina",
		"updated": "Bijgewerkt op 13 december 2026",
		"items": [
			{
				"id": "wie",
				"title": "Wie we zijn",
				"text": "<p>Dutch Anime Community (DAC) is een community van vrijwilligers op Discord: geen bedrijf, vereniging of stichting. Verantwoordelijk voor je gegevens zijn de eigenaren van DAC. De website en het dashboard zijn gemaakt en worden beheerd door de web-developer van DAC; wie dat is, staat onderaan elke pagina.</p><p>Vragen over je gegevens? Mail <a href=\"mailto:contact@dutchanimecommunity.nl\">contact@dutchanimecommunity.nl</a> of maak een ticket in #contact-staff op Discord. Je krijgt antwoord van iemand van het team.</p><p>DAC is voor iedereen van 16 jaar en ouder, net als Discord in Nederland.</p>"
			},
			{
				"id": "wat",
				"title": "Wat we bewaren",
				"text": "<ul><li>Van Discord: je Discord-ID, naam, gebruikersnaam, avatar en rol, sinds wanneer je in de server zit en wanneer Amelia je daar laatst zag.</li><li>Wat je zelf invult: je weergavenaam, favoriete anime, iets over jezelf, je kaartfoto en banner.</li><li>Je kaart: wanneer hij gescand is op een con of een meetup, en je badges van cons.</li><li>Je aanmeldingen voor events en je plek op de wachtlijst; in de staff ook je rooster en je taak bij een con.</li><li>Je antwoorden op enquêtes, met je account of Discord-naam als je daarvoor kiest.</li><li>Wat je stuurt via het contactformulier of per mail, en je Discord-naam als je die invult: zo zien we of je lid bent.</li><li>Beantwoord je mail voor DAC: je naam en je afsluiting onder je antwoord.</li><li>Ben je contactpersoon bij een con: je naam, rol, organisatie, e-mail, telefoon en een notitie.</li><li>Als supporter: je Ko-fi-naam, het bedrag en je niveau. De betaling zelf regelt Ko-fi.</li><li>Bij een declaratie: je IBAN, de naam op de rekening, de bon en het bedrag.</li><li>Moderatie: warns, bans, notities, tickets en koppelingen tussen accounts.</li><li>Je meldingen, en als je ze aanzet, je pushmeldingen.</li></ul>"
			},
			{
				"id": "waarom",
				"title": "Waarom",
				"text": "<p>Alleen voor DAC zelf: je account en kaart, events en de stand, enquêtes, je vragen beantwoorden, declaraties terugbetalen en de community veilig houden. We verkopen je gegevens niet en tonen geen advertenties.</p><ul><li>Je account, kaart, aanmeldingen en declaraties: omdat je erom vraagt.</li><li>Scans, moderatie, berichten, contactpersonen bij cons en het logboek: ons belang bij een veilige, goed georganiseerde community. Daar mag je bezwaar tegen maken.</li><li>Pushmeldingen, de supporterslijst, je voornaam en foto bij events en een enquête met je naam: je toestemming, die je altijd weer kunt intrekken.</li></ul><p>Een computer neemt nooit in zijn eentje een besluit over je.</p>"
			},
			{
				"id": "hoe-lang",
				"title": "Hoe lang",
				"text": "<ul><li>Je account: zolang je lid bent. Log je twee jaar niet in, dan gaat je account eraf. Ben je twee jaar uit de server en niet meer gezien, dan vergeten we je naam en wat alleen jij nodig had.</li><li>Scans: twee jaar, daarna zonder je naam; de badge die je ermee haalde gaat dan weg.</li><li>Aanmeldingen, roosters en enquête-antwoorden: een jaar na het event of de enquête, daarna zonder je naam. Een wekelijks event houdt zijn aanmeldingen zolang het bestaat.</li><li>Contactberichten en mail: twee jaar.</li><li>Contactpersonen van een con (naam, rol, organisatie, e-mail, telefoon en notitie): tot iemand ze of de con weghaalt.</li><li>Ko-fi: je naam twee jaar, het bedrag blijft.</li><li>Declaraties: je IBAN tot er betaald of afgewezen is, de bon tot twee jaar na zijn jaar.</li><li>Moderatie (warns, ook als ze niet meer meetellen, opgeheven bans, notities, tickets en koppelingen): zolang je in de server zit of een ban hebt, en tot vijf jaar nadat je de server verliet. Een ban die geldt blijft altijd.</li><li>Meldingen: tot je ze gelezen hebt, en hoogstens 30 dagen.</li><li>Het logboek: twee jaar.</li></ul>"
			},
			{
				"id": "verwijderen",
				"title": "Je account verwijderen",
				"text": "<p>Je account verwijder je zelf, onder Jij. Je naam, je kaart, je instellingen en wat alleen jij nodig hebt gaan dan meteen weg.</p><p>Scans, aanmeldingen en enquête-antwoorden blijven, maar zonder je naam: zo kloppen de aantallen nog. Declaraties blijven voor de boekhouding tot hun termijn om is, en een mail die je voor DAC beantwoordde houdt je naam eronder zolang de mail bewaard wordt.</p><p>Moderatie blijft op je Discord-ID: warns, notities en bans, zolang je in de server zit of een ban hebt, en tot vijf jaar nadat je de server verliet. Zo kan niemand een ban ontlopen door zijn account te verwijderen.</p>"
			},
			{
				"id": "wie-ziet",
				"title": "Wie het ziet",
				"text": "<p>Je kaart zie jij, en wie je hem laat zien. Het team ziet in het dashboard alleen wat bij zijn rol hoort: de database zelf bepaalt wie wat mag zien. Contactpersonen van een con en hun gegevens ziet alleen wie Cons mag bewerken.</p><p>Op de site staan je voornaam en foto bij events waar je heen gaat, en je naam op de supporterslijst, alleen als je dat zelf aanzet. Zit je in het team, dan staan je naam, foto en rol op de site, en je naam bij een post die je schreef. Stond je in de staff van een con, dan kan de bedankpost je voornaam en foto tonen.</p><ul><li>Supabase (database, inloggen en bestanden) bewaart je gegevens in de EU, in Frankfurt. Voor beheer en ondersteuning kan Supabase erbij vanuit de VS en Singapore, met de standaardcontracten van de Europese Commissie.</li><li>Hosteiland host de website en de mail, in Nederland.</li><li>Discord (inloggen en Amelia) en Ko-fi (doneren) bepalen zelf wat ze met je gegevens doen.</li><li>Pushmeldingen gaan via de dienst van je browser.</li><li>Voor Anime Pictionary laadt het dashboard plaatjes van AniList, Fandom en Danbooru.</li></ul>"
			},
			{
				"id": "cookies",
				"title": "Cookies en opslag",
				"text": "<p>Geen cookies die je volgen, geen analytics en geen advertenties. Wat de site op je apparaat bewaart, is nodig om te werken:</p><ul><li>je inlogsessie, zodat je ingelogd blijft;</li><li>waar je heen wilde na het inloggen, tot je het tabblad sluit;</li><li>de site zelf, zodat ze snel laadt en als app werkt;</li><li>als je pushmeldingen aanzet: het abonnement van je browser;</li><li>in het dashboard: wat het je de vorige keer liet zien, zodat het meteen opent, hoogstens een dag en tot je uitlogt;</li><li>in het dashboard: instellingen en hints van Anime Pictionary.</li></ul><p>Daar is geen toestemming voor nodig, maar je mag het weten. Weghalen kan door uit te loggen, de sitegegevens in je browser te wissen of de app te verwijderen.</p>"
			},
			{
				"id": "fotos",
				"title": "Foto’s en wat je deelt",
				"text": "<p>Op events maken we foto’s voor de site en Discord. Wil je er niet op, zeg het tegen het team. Staat er een foto van je online die weg moet, mail ons en we halen hem weg.</p><p>Wat je deelt in de openbare kanalen van de server, zoals kunst en foto’s, mag DAC met jouw naam op de site en socials laten zien. Vraag het en we halen het weg. Staan er herkenbare mensen op, dan alleen als zij het goed vinden.</p>"
			},
			{
				"id": "rechten",
				"title": "Je rechten",
				"text": "<p>Je mag weten wat we van je bewaren, het laten aanpassen of weghalen en er een kopie van krijgen. Downloaden en verwijderen doe je zelf onder Jij; de rest vraag je via <a href=\"mailto:contact@dutchanimecommunity.nl\">contact@dutchanimecommunity.nl</a> of een ticket in #contact-staff. We antwoorden binnen een maand.</p><p>Tegen wat we op grond van ons belang doen, zoals scans en moderatie, mag je bezwaar maken. We stoppen dan, tenzij de veiligheid van anderen zwaarder weegt. Bezwaar tegen een ban doe je via de <a href=\"https://discord.com/invite/UerGcn55ca\">appeal-server</a> op Discord.</p><p>Toestemming intrekken kan altijd. Ben je het niet met ons eens, dan kun je klagen bij de Autoriteit Persoonsgegevens.</p>"
			},
			{
				"id": "beveiliging",
				"title": "Beveiliging en een lek melden",
				"text": "<p>Alles gaat over een beveiligde verbinding. De database bepaalt per tabel wie wat mag zien; een IBAN en bonnen ziet alleen wie declaraties afhandelt. Je logt in via Discord, dus wij bewaren geen wachtwoord.</p><p>Gaat er toch iets mis met je gegevens, dan melden we dat binnen 72 uur bij de Autoriteit Persoonsgegevens, en bij jou als het jou raakt.</p><p>Een lek gevonden? Meld het aan <a href=\"mailto:contact@dutchanimecommunity.nl\">contact@dutchanimecommunity.nl</a>, niet openbaar, en geef ons tijd om het op te lossen. Kijk niet in gegevens van anderen en verander niets.</p>"
			}
		]
	}$text$;
	-- The props of the terms' TextWithContents block.
	terms jsonb := $text${
		"heading": {
			"label": "Voorwaarden",
			"title": "Voorwaarden voor events.",
			"intro": "Wat er geldt als je je aanmeldt voor een event van DAC: aanmelden, afmelden, betalen en de regels."
		},
		"contentsLabel": "Op deze pagina",
		"updated": "Bijgewerkt op 13 december 2026",
		"items": [
			{
				"id": "aanmelden",
				"title": "Aanmelden",
				"text": "<p>Aanmelden voor een event kan als je 16 of ouder bent en ingelogd. Staat bij een event een hogere leeftijd, zoals 18+, dan geldt die. Een aanmelding is een plek, geen kaartje: voor een con koop je je eigen kaartje, tenzij bij het event iets anders staat.</p><p>Is een event vol, dan kom je op de wachtlijst, als het event er een heeft. Komt er een plek vrij, dan krijg je hem aangeboden en heb je 24 uur om hem te nemen; anders gaat hij naar de volgende.</p>"
			},
			{
				"id": "afmelden",
				"title": "Afmelden en niet komen",
				"text": "<p>Kun je niet, meld je dan af bij het event in het dashboard, onder Evenementen; dat kan altijd. Je plek gaat dan naar de wachtlijst, of komt weer vrij. DAC kan een event verzetten of afzeggen; je hoort het dan zo snel mogelijk.</p>"
			},
			{
				"id": "betalen",
				"title": "Betalen",
				"text": "<p>Soms kost een event geld, zoals entree voor een spelletjesmiddag, kaartjes of gedeelde kosten. Bij het event staat dan wat je betaalt en wanneer. Meld je je af of zegt DAC het event af, dan krijg je je geld zo snel mogelijk terug.</p>"
			},
			{
				"id": "staff",
				"title": "Op de stand en in de staff",
				"text": "<p>Sta je in de staff van een con, dan krijg je een rooster. Kun je een blok niet, vraag dan op tijd om vervanging in het dashboard.</p>"
			},
			{
				"id": "fotos",
				"title": "Foto’s",
				"text": "<p>Op events maken we foto’s voor de site en Discord. Wil je er niet op, zeg het tegen het team; een foto die online staat halen we weg als je dat vraagt.</p>"
			},
			{
				"id": "regels",
				"title": "Regels en bans",
				"text": "<p>Op events gelden dezelfde regels als in de server: <a href=\"/regels/\">Regels en veiligheid</a>. Bezwaar tegen een ban doe je via de <a href=\"https://discord.com/invite/UerGcn55ca\">appeal-server</a> op Discord.</p>"
			},
			{
				"id": "aansprakelijkheid",
				"title": "Aansprakelijkheid",
				"text": "<p>Je gaat op eigen risico naar een event. DAC is niet aansprakelijk voor verlies, diefstal of schade, voor zover de wet dat toelaat.</p>"
			}
		]
	}$text$;
	-- The props of the colophon's TextWithContents block, with the disclaimer.
	colophon jsonb := $text${
		"heading": {
			"label": "Colofon",
			"title": "Over deze site.",
			"intro": "Wie DAC is, wie de site maakte en wat je van de inhoud mag verwachten."
		},
		"contentsLabel": "Op deze pagina",
		"updated": "Bijgewerkt op 13 december 2026",
		"items": [
			{
				"id": "wie",
				"title": "Wie we zijn",
				"text": "<p>Dutch Anime Community is een community van vrijwilligers op Discord, geen bedrijf, vereniging of stichting. Mail: <a href=\"mailto:contact@dutchanimecommunity.nl\">contact@dutchanimecommunity.nl</a>, ook voor privacy en een lek melden.</p><p>Wie de website maakte, staat onderaan elke pagina. Foto’s: DAC en de leden die ze deelden.</p><p>Lees ook: <a href=\"/privacy/\">Privacy</a>, <a href=\"/voorwaarden/\">Voorwaarden voor events</a>, <a href=\"/regels/\">Regels en veiligheid</a>.</p>"
			},
			{
				"id": "disclaimer",
				"title": "Disclaimer",
				"text": "<p>We doen ons best dat alles op deze site klopt, maar data en tijden kunnen veranderen: kijk bij twijfel op Discord. Voor sites waar we naar linken zijn we niet verantwoordelijk.</p><p>De foto’s en teksten op deze site zijn van DAC of van wie ze maakte. Afbeeldingen van anime gebruiken we om erover te praten; DAC hoort niet bij de makers ervan. Staat er iets van jou op dat weg moet, mail ons en we halen het weg.</p>"
			}
		]
	}$text$;
	-- The part of /regels, with one id for its live version and its draft, so the page editor knows it is one block.
	sharing_part jsonb := jsonb_build_object(
		'id', gen_random_uuid()::text,
		'block', 'MediaText',
		'props', $text${
			"colorset": "white",
			"heading": {
				"label": "Delen",
				"title": "Wat je deelt."
			},
			"text": "<p>Wat je deelt in de openbare kanalen van de server, zoals kunst en foto’s, mag DAC met jouw naam laten zien op de site en socials. Vraag het en we halen het weg. Staan er herkenbare mensen op, dan alleen als zij het goed vinden.</p><p>Bezwaar tegen een ban doe je via de <a href=\"https://discord.com/invite/UerGcn55ca\">appeal-server</a> op Discord.</p>"
		}$text$::jsonb
	);
	live_blocks jsonb;
begin
	if not exists (select 1 from public.pages where path = '/' and live_version_id is not null) then
		return;
	end if;

	-- The pages that are new. A page already at one of these addresses (made in the editor, maybe not live yet) is kept,
	-- and gets the text as its new live version.
	insert into public.pages (path, title)
	values
		('/privacy', 'Privacy'),
		('/voorwaarden', 'Voorwaarden voor events'),
		('/colofon', 'Over deze site')
	on conflict (path) do nothing;

	select version.blocks into live_blocks
	from public.pages as page
	join public.page_versions as version on version.id = page.live_version_id
	where page.path = '/privacy';

	perform private.put_blocks_live('/privacy', private.with_privacy_statement(coalesce(live_blocks, '[]'), privacy_statement));
	perform private.put_blocks_live('/voorwaarden', jsonb_build_array(jsonb_build_object(
		'id', gen_random_uuid()::text,
		'block', 'TextWithContents',
		'props', terms
	)));
	perform private.put_blocks_live('/colofon', jsonb_build_array(jsonb_build_object(
		'id', gen_random_uuid()::text,
		'block', 'TextWithContents',
		'props', colophon
	)));

	-- /regels keeps its house rules, its way of reporting and its questions; only a page that is live gets the part.
	live_blocks := null;

	select version.blocks into live_blocks
	from public.pages as page
	join public.page_versions as version on version.id = page.live_version_id
	where page.path = '/regels';

	if live_blocks is not null then
		perform private.put_blocks_live('/regels', private.with_sharing_part(live_blocks, sharing_part));
	end if;

	-- The check on a changed version would record these as edits (its edited_at would become now), and the dashboard
	-- would then show the drafts and every page with a footer as changed today. Nobody edited them, so the check is off
	-- meanwhile.
	alter table public.page_versions disable trigger check_page_version_change;

	update public.page_versions as version
	set blocks = private.with_privacy_statement(version.blocks, privacy_statement)
	from public.pages as page
	where page.id = version.page_id
		and page.path = '/privacy'
		and version.status in ('draft', 'waiting', 'returned');

	update public.page_versions as version
	set blocks = private.with_sharing_part(version.blocks, sharing_part)
	from public.pages as page
	where page.id = version.page_id
		and page.path = '/regels'
		and version.status in ('draft', 'waiting', 'returned');

	update public.page_versions
	set footer = jsonb_set(
		footer,
		'{legalLinks}',
		(footer -> 'legalLinks') || jsonb_build_array(jsonb_build_object('value', 'Colofon', 'url', '/colofon'))
	)
	where status in ('live', 'draft', 'waiting', 'returned')
		and jsonb_typeof(footer -> 'legalLinks') = 'array'
		and not jsonb_path_exists(footer, '$.legalLinks[*] ? (@.url == "/colofon")');

	alter table public.page_versions enable trigger check_page_version_change;
end;
$pages$;

drop function private.put_blocks_live(text, jsonb);
drop function private.with_privacy_statement(jsonb, jsonb);
drop function private.with_sharing_part(jsonb, jsonb);

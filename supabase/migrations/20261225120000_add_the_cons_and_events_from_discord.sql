-- The cons DAC goes to, for "Evenementen › Cons", and the events it announced on Discord and Instagram: the Top 50 live
-- and the knutselmiddag still to come, what took place since August, and Anime Bingo 2027 as a concept without a date.
-- /agenda's "Geweest" links to four of them (match_the_pages_to_discord).

insert into public.conventions (name, short_name, place, address, website, editions_per_year, colour, has_stand, has_events)
values
	('Heroes Dutch Comic Con', 'DCC', 'Jaarbeurs, Utrecht', 'Jaarbeursplein 6, 3521 AL Utrecht', 'https://www.dutchcomiccon.com', 2, 'purple', true, false),
	('Heroes Made in Asia', 'HMIA', 'Jaarbeurs, Utrecht', 'Jaarbeursplein 6, 3521 AL Utrecht', 'https://www.made-in-asia.nl', 1, 'red', true, true),
	('Abunai!', 'Abunai', 'Veldhoven', null, null, 1, 'teal', false, true),
	('AnimeCon', 'AnimeCon', 'De Broodfabriek, Rijswijk', 'Volmerlaan 12, 2288 GD Rijswijk', 'https://animecon.nl', 1, 'orange', true, true),
	('IsekaiCon', 'IsekaiCon', 'Buurthuis de Nieuwe Gaffel, Rotterdam', 'Gaffelstraat 63A, 3014 TV Rotterdam', null, 1, 'green', false, true);

-- Publishing an event sends every member a notification ("Nieuw: …"). For events filled in afterwards, most of them
-- over, that is only noise, so that trigger is off meanwhile. log_event_published still writes an audit row for each,
-- without an actor. A con event gets its edition by itself (create_con_edition).
alter table public.events disable trigger notify_published_event;

insert into public.events (slug, kind, status, name, short_description, description, starts_at, ends_at, place, contribution)
values
	(
		'knutselmiddag-2027',
		'meetup',
		'published',
		'Knutselmiddag',
		'Een middag workshops, spelletjes en lekker eten, gehost door leden van DAC.',
		'We beginnen 2027 met een knutselmiddag bij Stichting Eekta in Den Haag. Er zijn workshops Sip & Paint, polymeer klei, vilt en origami, en een hoek voor wie graag breit. We sluiten af met Weerwolven van Wakkerdam, in het echt. Voor de workshops schrijf je je in via Discord. Parkeren is gratis tot 18:00.',
		'2027-01-09 11:00 Europe/Amsterdam',
		'2027-01-09 18:00 Europe/Amsterdam',
		'Stichting Eekta, Den Haag',
		'Gratis'
	),
	(
		'dac-top-50-live-2026',
		'online',
		'published',
		'DAC Top 50 live',
		'Live op Discord: welke nummers haalden de DAC Top 50?',
		'Eerst stemde iedereen op zijn favoriete nummers, met het formulier in #aankondigingen. In de live uitzending hoor je welke nummers de DAC Top 50 haalden.',
		'2026-12-30 20:00 Europe/Amsterdam',
		null,
		'Discord',
		null
	),
	(
		'anime-bingo-2027',
		'online',
		'concept',
		'Anime Bingo 2027',
		'Het hele jaar anime kijken en je bingokaart vol maken.',
		'De bingo van 2025 komt terug: Amelia maakte hem als afscheid van de Amelia Guild. Hij begint begin 2027 en loopt het hele jaar, in een thread in #anime.',
		null,
		null,
		null,
		null
	),
	(
		'abunai-lunchmeet-2026',
		'meetup',
		'published',
		'Abunai-lunchmeet',
		'Pizza delen met andere leden, voor de ingang van het hotel.',
		'Op Abunai! spraken we af voor de ingang van het hotel, aan de kant van de receptie, met pizza voor iedereen.',
		'2026-08-08 13:00 Europe/Amsterdam',
		null,
		'Abunai!, Veldhoven',
		null
	),
	(
		'zomerse-picknick-2026',
		'meetup',
		'published',
		'Zomerse picknick',
		'Samen picknicken in de zon en hapjes met elkaar delen.',
		'We zetten om 12:00 op in het Zuiderpark in Rotterdam. Parkeren kan bij P+R Slinge, gratis als je met het OV verder reist.',
		'2026-08-16 12:30 Europe/Amsterdam',
		'2026-08-16 16:00 Europe/Amsterdam',
		'Zuiderpark, Rotterdam',
		null
	),
	(
		'mha-concertmeet-2026',
		'meetup',
		'published',
		'My Hero Academia-concertmeet',
		'Voor het concert samen verzamelen bij de ingang van AFAS Live.',
		'Voor het My Hero Academia-concert in Amsterdam verzamelden we bij de ingang van AFAS Live, met een groepsfoto.',
		'2026-09-23 19:30 Europe/Amsterdam',
		null,
		'AFAS Live, Amsterdam',
		null
	),
	(
		'isekaicon-2026',
		'con',
		'published',
		'IsekaiCon',
		'Een kleine animecon in Rotterdam, met Guess the Anime, origami en Tetris van DAC.',
		'Een kleine, gezellige animecon met workshops, games en cosplay. DAC deed Guess the Anime (12:15), origami (15:00), een Tetris-toernooi (tot 16:00) en een marketplace, de hele dag.',
		'2026-10-24 12:00 Europe/Amsterdam',
		'2026-10-24 20:00 Europe/Amsterdam',
		'Buurthuis de Nieuwe Gaffel, Rotterdam',
		null
	),
	(
		'heroes-dutch-comic-con-winter-2026',
		'con',
		'published',
		'Heroes Dutch Comic Con',
		'De winter-editie, met de stand op 4.29, een Hot Beverages Meet en de Friendship Quest.',
		'Op zaterdag en zondag stonden we op stand 4.29. Om 12:30 was er bij de stand een Hot Beverages Meet, met warme choco, thee of koffie. We deden ook mee aan de Friendship Quest van de con.',
		'2026-11-21 10:00 Europe/Amsterdam',
		'2026-11-22 18:00 Europe/Amsterdam',
		'Jaarbeurs, Utrecht',
		null
	),
	(
		'repo-gamenight-2026',
		'online',
		'published',
		'R.E.P.O-gamenight',
		'Samen R.E.P.O spelen op Discord, met mods.',
		'Vanaf 18:00 installeerden we samen de modpacks, om 19:00 begon het spel.',
		'2026-12-04 19:00 Europe/Amsterdam',
		null,
		'Discord',
		null
	),
	(
		'efteling-meet-2026',
		'meetup',
		'published',
		'Efteling-meet',
		'Een dag samen in de Efteling, met een lunch om 13:00.',
		'We spraken om 10:00 af bij de entree en lunchten om 13:00 bij restaurant Het Witte Paard.',
		'2026-12-06 10:00 Europe/Amsterdam',
		null,
		'Efteling, Kaatsheuvel',
		null
	);

alter table public.events enable trigger notify_published_event;

insert into public.event_addresses (event_id, address)
select id, 'Gaffelstraat 63A, 3014 TV Rotterdam' from public.events where slug = 'isekaicon-2026';

update public.con_editions
set convention_id = (select id from public.conventions where name = 'IsekaiCon')
where event_id = (select id from public.events where slug = 'isekaicon-2026');

update public.con_editions
set convention_id = (select id from public.conventions where name = 'Heroes Dutch Comic Con'),
	stand = '4.29'
where event_id = (select id from public.events where slug = 'heroes-dutch-comic-con-winter-2026');

insert into public.programme_items (event_id, starts_at, title, note)
select event.id, item.starts_at::time, item.title, item.note
from public.events as event
cross join (
	values
		('11:30', 'Workshop: Sip & Paint', 'Een klein canvas of magneten beschilderen, met iets te drinken (geen alcohol).'),
		('13:30', 'Workshop: polymeer klei', 'Een sleutelhanger, oorbellen, een trinket of een worry stone.'),
		('15:30', 'Workshop: vilt', 'Plushies, boekenleggers of een kroontje. Naald, draad en schaar liggen klaar.'),
		('17:00', 'Weerwolven van Wakkerdam', 'Het rollenspel, in het echt, om de dag af te sluiten.')
) as item (starts_at, title, note)
where event.slug = 'knutselmiddag-2027';

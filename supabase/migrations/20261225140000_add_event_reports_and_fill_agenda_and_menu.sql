-- A short report of each event that took place since August, as a thank-you post that names its event, written from what
-- DAC announced on Discord and Instagram, with a photo of the day where there is one. On /agenda, "Geweest" now fills
-- itself with those events and their reports (source pastEvents), and the card under "Community" in the menu shows the
-- next event (hasNextEvent) instead of a weekly anime night that stopped. A changed page gets a new live version, so
-- "Versies" can put the old one back, and an open draft changes in place.


-- ---------------------------------------------------------------------------------------------------
-- 1. The reports
-- ---------------------------------------------------------------------------------------------------

-- Published now, a minute apart in the order the events took place, so the newest event's report comes first.
insert into public.posts (kind, status, slug, title, intro, body, photo_path, event_id, show_figures, show_photos, show_thanks, published_at)
select
	'thank_you',
	'published',
	report.slug,
	report.title,
	report.intro,
	report.body,
	report.photo_path,
	event.id,
	false,
	false,
	false,
	now() - (report.position * interval '1 minute')
from (
	values
		(
			0,
			'efteling-meet-2026',
			'verslag-efteling-meet',
			'Zo was de Efteling-meet',
			'Een dag samen in de Efteling, met om 13:00 een lunch bij Het Witte Paard.',
			'<p>Op zondag 6 december gingen we met een groep naar de Efteling. We spraken om 10:00 af bij de entree; wie later kwam, vond de groep via de groepsapp. Om 13:00 lunchten we samen bij restaurant Het Witte Paard, en daarna ging het park weer in.</p><p>Bedankt aan iedereen die erbij was!</p>',
			'/media/efteling-meet.webp'
		),
		(
			1,
			'repo-gamenight-2026',
			'verslag-repo-gamenight',
			'Zo was de R.E.P.O-gamenight',
			'Samen R.E.P.O spelen op Discord, met mods.',
			'<p>Op vrijdag 4 december speelden we samen R.E.P.O op Discord. Vanaf 18:00 installeerden we de modpacks, om 19:00 begon het spel.</p><p>Bedankt aan iedereen die meedeed!</p>',
			null
		),
		(
			2,
			'heroes-dutch-comic-con-winter-2026',
			'verslag-heroes-dutch-comic-con-winter',
			'Zo was Heroes Dutch Comic Con',
			'Twee dagen op stand 4.29, met een Hot Beverages Meet en de Friendship Quest.',
			'<p>Op zaterdag 21 en zondag 22 november stonden we op Heroes Dutch Comic Con in de Jaarbeurs, op stand 4.29. Beide dagen was er om 12:30 een Hot Beverages Meet bij de stand, met warme choco, thee of koffie en iets lekkers.</p><p>We deden ook mee aan de Friendship Quest van de con, waarbij bezoekers stempels verzamelden bij verschillende stands. Bedankt voor jullie gezelligheid, en tot de volgende con!</p>',
			null
		),
		(
			3,
			'isekaicon-2026',
			'verslag-isekaicon',
			'Zo was IsekaiCon',
			'Een kleine animecon in Rotterdam, met Guess the Anime, origami, een Tetris-toernooi en een marketplace van DAC.',
			'<p>Op zaterdag 24 oktober waren we op IsekaiCon, een kleine, gezellige animecon in Buurthuis de Nieuwe Gaffel in Rotterdam, met workshops, games en cosplay.</p><p>DAC deed een deel van het programma: om 12:15 Guess the Anime, om 15:00 origami, een Tetris-toernooi tot 16:00 en de hele dag een marketplace. Het was supertof om iedereen weer te zien. Op naar de volgende keer!</p>',
			'/media/isekaicon-guess-the-anime.webp'
		),
		(
			4,
			'mha-concertmeet-2026',
			'verslag-mha-concertmeet',
			'Zo was de My Hero Academia-concertmeet',
			'Voor het concert in AFAS Live verzamelden we bij de ingang, voor een groepsfoto en samen naar binnen.',
			'<p>Op woensdag 23 september was My Hero Academia in concert in AFAS Live in Amsterdam. Wie via de giveaway van DAC een ticket won, en wie er zelf heen ging, verzamelde om 19:30 bij de ingang.</p><p>Het werd een geweldige avond, met een groepsfoto voor het podium. Bedankt voor het komen!</p>',
			'/media/mha-concertmeet.webp'
		),
		(
			5,
			'zomerse-picknick-2026',
			'verslag-zomerse-picknick',
			'Zo was de zomerse picknick',
			'Hapjes delen in de zon in het Zuiderpark in Rotterdam.',
			'<p>Op zondag 16 augustus picknickten we in het Zuiderpark in Rotterdam. Iedereen nam iets lekkers mee om te delen, en het weer werkte mee.</p><p>Wie erbij was, kreeg met een duimpje onder de aankondiging op Discord de meet-badge. Bedankt voor jullie gezelligheid!</p>',
			'/media/zomerse-picknick.webp'
		),
		(
			6,
			'abunai-lunchmeet-2026',
			'verslag-abunai-lunchmeet',
			'Zo was de lunchmeet op Abunai!',
			'Pizza delen voor de ingang van het hotel op Abunai!',
			'<p>Op zaterdag 8 augustus spraken we op Abunai! af voor de ingang van het hotel, aan de kant van de receptie. Er stonden vier pizza’s klaar om met elkaar te delen.</p><p>Leuk om jullie allemaal gezien te hebben, en tot de volgende con!</p>',
			null
		)
) as report (position, event_slug, slug, title, intro, body, photo_path)
join public.events as event on event.slug = report.event_slug;


-- ---------------------------------------------------------------------------------------------------
-- 2. The pages: "Geweest" and the card in the menu
-- ---------------------------------------------------------------------------------------------------

-- The blocks with "Geweest" (agenda-3) filled by the site from the events that took place. Its own cards go: the site
-- puts the events in. Only this migration uses it; it is dropped below.
create function private.with_past_events_source(blocks jsonb)
returns jsonb
language sql
immutable
set search_path = ''
as $$
	select coalesce(jsonb_agg(
		case when block->>'id' = 'agenda-3'
			then jsonb_set(block, '{props}', ((block->'props') - 'items') || '{"source": "pastEvents"}'::jsonb)
			else block
		end
		order by position
	), '[]'::jsonb)
	from jsonb_array_elements(blocks) with ordinality as listed (block, position);
$$;

-- A menu bar with the card "Watchparty in #cinema" showing the next event instead; the card keeps its picture. A menu
-- bar without it stays as it is. Only this migration uses it; it is dropped below.
create function private.with_next_event_card(navigation jsonb)
returns jsonb
language sql
immutable
set search_path = ''
as $$
	select case when navigation is null or navigation->'items' is null then navigation else jsonb_set(navigation, '{items}', (
		select coalesce(jsonb_agg(
			case when item->'menu'->'featured'->>'title' = 'Watchparty in #cinema'
				then jsonb_set(item, '{menu,featured}', jsonb_strip_nulls(jsonb_build_object(
					'imageUrl', item->'menu'->'featured'->'imageUrl',
					'hasNextEvent', true
				)))
				else item
			end
			order by position
		), '[]'::jsonb)
		from jsonb_array_elements(navigation->'items') with ordinality as listed (item, position)
	)) end;
$$;

-- Puts new blocks and a new menu bar live on a page, as approving a version does: its live version becomes history
-- (replaced), and a new live version takes its other settings. Only this migration uses it; it is dropped below.
create function private.put_page_live(target_page bigint, new_blocks jsonb, new_navigation jsonb)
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
		new_navigation,
		live.footer,
		live.active_menu_url,
		now()
	)
	returning id into new_version;

	update public.pages set live_version_id = new_version where id = target_page;
end;
$$;

select private.put_page_live(page.id, private.with_past_events_source(version.blocks), private.with_next_event_card(version.navigation))
from public.pages as page
join public.page_versions as version on version.id = page.live_version_id
where private.with_past_events_source(version.blocks) <> version.blocks
	or private.with_next_event_card(version.navigation) is distinct from version.navigation;

-- The check on a changed version would record this as an edit (its edited_at would become now), and the dashboard would
-- then show the draft as changed today. Nobody edited it, so the check is off meanwhile.
alter table public.page_versions disable trigger check_page_version_change;

update public.page_versions
set blocks = private.with_past_events_source(blocks),
	navigation = private.with_next_event_card(navigation)
where status in ('draft', 'waiting', 'returned')
	and (
		private.with_past_events_source(blocks) <> blocks
		or private.with_next_event_card(navigation) is distinct from navigation
	);

alter table public.page_versions enable trigger check_page_version_change;

drop function private.put_page_live(bigint, jsonb, jsonb);
drop function private.with_next_event_card(jsonb);
drop function private.with_past_events_source(jsonb);

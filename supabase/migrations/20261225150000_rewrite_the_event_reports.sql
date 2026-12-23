-- Gives each report of add_event_reports_and_fill_agenda_and_menu a title and a text of its own instead of the same
-- "Zo was …" for all of them, and the report of Heroes Dutch Comic Con a photo of the team at the stand. The web
-- developer, who had these reports written, becomes their publisher, so the site no longer names a deleted member as
-- their author. Only these seven reports change, found by their slug.

update public.posts as post
set title = report.title,
	intro = report.intro,
	body = report.body,
	photo_path = coalesce(report.photo_path, post.photo_path),
	published_by = coalesce(post.published_by, (
		select role.member_id
		from public.member_internal_roles as role
		where role.internal_role = 'web_developer'
		order by role.granted_at
		limit 1
	))
from (
	values
		(
			'verslag-efteling-meet',
			'Met de hele groep naar de Efteling',
			'Achtbanen, een lunch bij Het Witte Paard en de Efteling in wintersfeer: zo zag onze zondag in Kaatsheuvel eruit.',
			'<p>Om tien uur stonden de eersten bij de entree. Wie later kwam, vond de rest via de groepsapp. Om één uur schoven we aan bij Het Witte Paard voor de lunch, daarna ging iedereen het park weer in.</p><p>Op de foto: een deel van de groep in de Efteling.</p>',
			null
		),
		(
			'verslag-repo-gamenight',
			'R.E.P.O met mods op Discord',
			'Een vrijdagavond buit verzamelen en wegrennen voor monsters, samen in de voice-call.',
			'<p>Vanaf zes uur hielpen we elkaar met het installeren van de modpacks, zodat om zeven uur iedereen tegelijk kon beginnen. Voor wie later op de avond nog zin had, stond Among Us klaar.</p>',
			null
		),
		(
			'verslag-heroes-dutch-comic-con-winter',
			'Warme choco op stand 4.29',
			'Twee dagen Heroes Dutch Comic Con, met elke middag een Hot Beverages Meet bij onze stand.',
			'<p>Op zaterdag 21 en zondag 22 november stond DAC in de Jaarbeurs, op stand 4.29. Beide dagen om half één was er de Hot Beverages Meet: warme choco, thee of koffie en iets lekkers, en tijd om bij te kletsen.</p><p>We deden ook mee aan de Friendship Quest van de con, waarbij bezoekers stempels ophaalden bij verschillende stands, ook bij die van ons. Op de foto: een deel van de groep bij de stand, op zondag.</p>',
			'/media/dcc-winter-stand.webp'
		),
		(
			'verslag-isekaicon',
			'Guess the Anime op IsekaiCon',
			'Op deze kleine con in Rotterdam deed DAC een deel van het programma: een quiz, origami, Tetris en een marketplace.',
			'<p>IsekaiCon is klein en gezellig: workshops, games en cosplay in Buurthuis de Nieuwe Gaffel. Om kwart over twaalf begon Guess the Anime, om drie uur zaten we aan het origami, en tot vier uur liep het Tetris-toernooi. De hele dag stond er een marketplace.</p><p>Op de foto: de zaal tijdens Guess the Anime.</p>',
			null
		),
		(
			'verslag-mha-concertmeet',
			'Samen naar My Hero Academia in concert',
			'Met tickets uit onze giveaway en een groepsfoto voor het podium van AFAS Live.',
			'<p>Een paar weken eerder gaf DAC tickets weg voor My Hero Academia in concert. Op woensdag 23 september verzamelden de winnaars en andere leden om half acht bij de ingang van AFAS Live in Amsterdam en gingen samen naar binnen.</p><p>In de zaal maakten we de groepsfoto voor het podium.</p>',
			null
		),
		(
			'verslag-zomerse-picknick',
			'Picknick in het Zuiderpark',
			'Ieder nam iets mee, en zo lag er een kleed vol hapjes in de zon in Rotterdam.',
			'<p>Op zondag 16 augustus streken we neer in het Zuiderpark in Rotterdam. Vanaf twaalf uur gingen de kleden uit, en de rest van de middag werd er gegeten en bijgepraat.</p><p>Wie erbij was, kreeg met een duimpje onder de aankondiging op Discord de meet-badge. Op de foto: de groep in het park.</p>',
			null
		),
		(
			'verslag-abunai-lunchmeet',
			'Pizza bij de ingang van Abunai!',
			'Vier pizza’s, een plek bij de receptie en even bijpraten met wie er op de con was.',
			'<p>Op zaterdag 8 augustus om één uur spraken we op Abunai! af voor de ingang van het hotel, aan de kant van de receptie. Er stonden vier pizza’s klaar; wie langskwam, pakte een punt en schoof aan.</p><p>Daarna ging iedereen weer de con op.</p>',
			null
		)
) as report (slug, title, intro, body, photo_path)
where post.slug = report.slug;

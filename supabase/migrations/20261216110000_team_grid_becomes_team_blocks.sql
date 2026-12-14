-- The TeamGrid block ("Teamkaarten") showed the team as cards, with its head, the groups as pills and a note under the
-- cards. It is gone, and two blocks that read the team from the roles take its place: TeamCollageHeader ("Kop met het
-- team": the words with the faces of the team around them) and TeamList ("Team per groep": the people as rows under a
-- head per group, with what each role does). This rewrites every version of every page, history included:
-- - A TeamGrid with its groups (Het team) becomes a TeamCollageHeader with the words of the old head (its link, when it
--   had one, as a last button), followed by a TeamList.
-- - A TeamGrid without groups (lower on Over DAC) becomes one TeamList that keeps its head, its colour and its anchor.
-- - A note under the old cards becomes a MediaText with the call to help after the TeamList, keeping the note's title,
--   text and button. A TeamGrid without a note gets no call: a page that has one already keeps its own MediaText.
-- - What the editor wrote under a person ("Waar ze voor zijn") becomes what their role does in the TeamList, the
--   points of the first person with that role.
-- Everything the old block did not hold, the new blocks get as a new block starts: White and Paper as their colours;
-- in the head the buttons "De leiding", "De moderatie" and "Events en de stand" and Amelia peeking up; per group what it
-- does ("Zij houden het overzicht: …", also for "De site") and its anchor; what each role does where no person carried
-- points ("De koers van DAC", "Een warn geven" …); and in a call made from a note, "Word lid" beside its button, a
-- waving Amelia, and "Zin om mee te helpen?" and "Soms zoeken we mensen voor de stand, events of de site. Kijk wat er
-- open staat." where the note had no title or text of its own.
--
-- These words go into every version, live included, because the owner asked for the team page to be replaced by this
-- design, with its group texts and the points of each role. Each version is changed in place, as for a renamed block:
-- TeamGrid no longer exists, so an older version under "Versies" must hold the new blocks too, or putting it back would
-- show nothing. Nobody edited anything, so the check that records an edit is off meanwhile.


-- ---------------------------------------------------------------------------------------------------
-- 1. One block
-- ---------------------------------------------------------------------------------------------------

-- Returns the blocks that take the place of one stored block, as a list: for a TeamGrid the new blocks, for every other
-- block the block itself. A new block's id comes from the old block's, so it is the same in every version of the
-- page. Only this migration uses it; it is dropped below.
create function private.replace_team_grid(block jsonb)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
declare
	props jsonb := coalesce(block -> 'props', '{}'::jsonb);
	hidden jsonb := jsonb_strip_nulls(jsonb_build_object('hidden', block -> 'hidden'));
	has_groups boolean;
	heading jsonb;
	note jsonb;
	people jsonb;
	written_points jsonb;
	header_actions jsonb;
	list_props jsonb;
	call_block jsonb;
	new_blocks jsonb;
begin
	if block ->> 'block' is distinct from 'TeamGrid' or jsonb_typeof(props) <> 'object' then
		return jsonb_build_array(block);
	end if;

	has_groups := coalesce((props ->> 'hasGroups')::boolean, true);
	heading := case when jsonb_typeof(props -> 'heading') = 'object' then props -> 'heading' else '{}'::jsonb end;
	note := case when jsonb_typeof(props -> 'note') = 'object' then props -> 'note' end;
	people := case when jsonb_typeof(props -> 'items') = 'array' then props -> 'items' else '[]'::jsonb end;

	-- The points the editor wrote under the people, by role: someone in "De site" stood there as 'Redacteur' or
	-- 'Web-developer', everyone else by the rank of their card ('head-yakuza' is the role head_yakuza).
	select coalesce(jsonb_object_agg(firsts.role_key, firsts.points), '{}'::jsonb)
	into written_points
	from (
		select distinct on (keyed.role_key) keyed.role_key, listed.person -> 'responsibilities' as points
		from jsonb_array_elements(people) with ordinality as listed (person, position)
		cross join lateral (
			select case listed.person ->> 'role'
				when 'Redacteur' then 'editor'
				when 'Web-developer' then 'web_developer'
				else replace(listed.person #>> '{card,rank}', '-', '_')
			end as role_key
		) as keyed
		where jsonb_typeof(listed.person -> 'responsibilities') = 'array'
			and jsonb_array_length(listed.person -> 'responsibilities') > 0
			and keyed.role_key in (
				'oyabun', 'head_yakuza', 'yakuza', 'trial_yakuza', 'event_manager', 'stand_staff', 'editor', 'web_developer'
			)
		order by keyed.role_key, listed.position
	) as firsts;

	list_props := jsonb_build_object(
		'colorset', 'light',
		'groups', '{
			"leadership": {"id": "de-leiding", "text": "Zij houden het overzicht: de koers van DAC, het geld en wie een rol krijgt."},
			"moderation": {"id": "de-moderatie", "text": "Zij houden de server veilig en prettig: tickets, meldingen, warns en bans."},
			"events": {"id": "events-en-de-stand", "text": "Zij regelen de meetups en de cons, en staan op de stand als DAC er een heeft."},
			"site": {"id": "de-site", "text": "Zij houden de site en het dashboard bij: het nieuws, de pagina’s en dat alles blijft werken."}
		}'::jsonb,
		'responsibilities', '{
			"oyabun": ["De koers van DAC", "Beslissen over geld", "Wie een rol krijgt"],
			"head_yakuza": ["Het team van yakuza", "De trials begeleiden en beoordelen", "Een rol geven: trial, yakuza of standcrew"],
			"yakuza": ["Tickets en meldingen op Discord", "Een warn geven", "Bannen, als het echt moet"],
			"trial_yakuza": ["Meelezen bij tickets", "Een warn voorstellen; een yakuza beslist"],
			"event_manager": ["Een meetup of con organiseren", "De plek, het rooster en de standcrew"],
			"stand_staff": ["Een shift op de stand op een con", "Wie langskomt even opvangen"],
			"editor": ["Het nieuws en de bedankposts", "Pagina’s van de site aanpassen"],
			"web_developer": ["De site zelf, en dat hij blijft werken", "Pagina’s goedkeuren, toevoegen of weghalen"]
		}'::jsonb || written_points
	) || jsonb_strip_nulls(jsonb_build_object('id', props -> 'id'));

	-- The call to help under the team, made from the old note: its words and button where it had them.
	call_block := jsonb_build_object(
		'id', md5((block ->> 'id') || ':MediaText')::uuid::text,
		'block', 'MediaText',
		'props', jsonb_build_object(
			'colorset', 'light',
			'heading', jsonb_build_object(
				'title', 'Zin om mee te helpen?',
				'intro', 'Soms zoeken we mensen voor de stand, events of de site. Kijk wat er open staat.'
			) || jsonb_strip_nulls(jsonb_build_object('title', note -> 'title', 'intro', note -> 'text')),
			'actions', jsonb_build_array(
				'{"value": "Word lid", "url": "/word-lid/", "icon": "arrow-up-right"}'::jsonb,
				case
					when jsonb_typeof(note -> 'action') = 'object' then (note -> 'action') || '{"variant": "outline"}'::jsonb
					else '{"value": "Help mee", "url": "/help-mee/", "variant": "outline"}'::jsonb
				end
			),
			'media', '{"src": "/media/amelia-zwaait.webp", "alt": ""}'::jsonb,
			'mediaSize', 'small'
		)
	) || hidden;

	-- Lower on a page, the team keeps its own head, colour (TeamGrid's was White when it had none) and anchor.
	if not has_groups then
		list_props := list_props
			|| jsonb_build_object('colorset', coalesce(props -> 'colorset', '"white"'::jsonb))
			|| jsonb_strip_nulls(jsonb_build_object('heading', props -> 'heading'));
		new_blocks := jsonb_build_array(block || jsonb_build_object('block', 'TeamList', 'props', list_props));
	else
		header_actions := '[
			{"value": "De leiding", "url": "#de-leiding", "variant": "outline"},
			{"value": "De moderatie", "url": "#de-moderatie", "variant": "outline"},
			{"value": "Events en de stand", "url": "#events-en-de-stand", "variant": "outline"}
		]'::jsonb;

		if jsonb_typeof(heading -> 'link') = 'object' then
			header_actions := header_actions || jsonb_build_array((heading -> 'link') || '{"variant": "outline"}'::jsonb);
		end if;

		new_blocks := jsonb_build_array(
			block || jsonb_build_object(
				'block', 'TeamCollageHeader',
				'props', jsonb_build_object(
					'colorset', 'white',
					'label', 'Het team',
					'title', 'Wie DAC draait.',
					'intro', 'Allemaal vrijwilligers. Een rol wordt gevraagd, niet verdiend, en er is niet altijd plek.',
					'actions', header_actions,
					'mascotUrl', '/media/amelia-gluurt.webp'
				) || jsonb_strip_nulls(jsonb_build_object(
					'label', heading -> 'label',
					'title', heading -> 'title',
					'intro', heading -> 'intro'
				))
			),
			jsonb_build_object(
				'id', md5((block ->> 'id') || ':TeamList')::uuid::text,
				'block', 'TeamList',
				'props', list_props
			) || hidden
		);
	end if;

	if note is null then
		return new_blocks;
	end if;

	return new_blocks || jsonb_build_array(call_block);
end;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 2. Every version, history included
-- ---------------------------------------------------------------------------------------------------

-- The check on a changed version would record this as an edit (its edited_at would become now), and the dashboard would
-- then show every page as changed today. Nobody edited anything, so the check is off meanwhile.
alter table public.page_versions disable trigger check_page_version_change;

update public.page_versions as version
set blocks = (
	select jsonb_agg(replaced.block order by listed.position, replaced.position)
	from jsonb_array_elements(version.blocks) with ordinality as listed (block, position)
	cross join lateral jsonb_array_elements(private.replace_team_grid(listed.block)) with ordinality as replaced (block, position)
)
where jsonb_path_exists(version.blocks, '$[*] ? (@.block == "TeamGrid")');

alter table public.page_versions enable trigger check_page_version_change;

drop function private.replace_team_grid(jsonb);

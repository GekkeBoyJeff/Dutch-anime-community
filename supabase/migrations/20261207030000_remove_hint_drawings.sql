-- Anime Pictionary's hints lose their line drawings: the game shows a real picture from the anime's wiki or a
-- character's portrait, and a hint with neither shows its words as extra information. The name of the drawing each hint
-- still stored (`icon`) goes, so no hint points at a drawing the game no longer has.

update public.pictionary_anime
set hints = (
	select jsonb_agg(hint.value - 'icon' order by hint.position)
	from jsonb_array_elements(hints) with ordinality as hint (value, position)
)
where hints is not null
	and jsonb_path_exists(hints, '$[*].icon');

-- A sixth colorset, "Geel" ('yellow'): DAC's full yellow as a surface, for a block's section in the page editor and for
-- the "Publieksscherm" of Anime Pictionary. The database checks that the colour of a block's tile is one of the
-- colorsets of the site (Section.tsx COLORSETS), so the check takes the new one too; the rest of is_block_shape() stays
-- as it was.

create or replace function private.is_block_shape(block jsonb)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
begin
	if jsonb_typeof(block) <> 'object' then
		return false;
	end if;

	return jsonb_typeof(block -> 'id') = 'string'
		and jsonb_typeof(block -> 'block') = 'string'
		and jsonb_typeof(block -> 'props') = 'object'
		and coalesce(jsonb_typeof(block -> 'hidden'), 'boolean') = 'boolean'
		and not exists (select 1 from jsonb_object_keys(block) as key where key not in ('id', 'block', 'props', 'hidden'))
		and coalesce(block -> 'props' -> 'colorset' in ('"white"', '"light"', '"secondary"', '"primary"', '"yellow"', '"dark"'), true);
end;
$$;

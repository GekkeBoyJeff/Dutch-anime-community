# A data migration for stored pages

A page is stored as a list of blocks `{ id, block, props, hidden }` in `public.page_versions.blocks`, one row per version.

## The rules

- **Every version of every page**, history included: an older version can be restored.
- **The version check is off while it runs.** The trigger `check_page_version_change` would record the rewrite as an
  edit, and the dashboard would show every page as changed today. Nobody edited anything.
- **Shape, never words.** It renames and reshapes; what an editor wrote stays. It never copies pages between test and
  live: it changes what is in the database it runs on.
- **What it adds, it adds everywhere.** A default it fills in (a link the block used to show by itself, a text) lands on
  live too. Name that in the header comment, so the owner sees it when approving the live run.
- **Its header comment** says what changes in the stored pages and why, in words a newcomer follows.
- **Try it first on a local copy of all versions**: copy `page_versions` from test into the local database
  (`supabase db start`), run the migration there and compare.
- **After the merge into develop, check test** (read-only): the number of blocks with the old name is 0, with the new
  name what the old one was, and every `edited_at` is unchanged.

## New words, only when the owner asks

Words are the editors' job, so a migration brings new words onto the site only when the owner asks for it, as for the
legal texts (`20261214161000_change_legal_pages.sql`) and the way to the team (`20261214162000_change_ticket_wording.sql`),
both in the tag `migrations-before-squash`.
Such a migration does what approving in the page editor does: each changed page gets a new live version, and the version
that was live becomes `replaced`, so "Versies" shows the change and can put the old words back. An open draft gets the
same change in place, with the version check off. Its header says that it puts words live without an approval, and on
which pages.

## The shape

The helper function handles one block, so the update stays short. Examples, in the tag `migrations-before-squash`:
`20261125170000_split_page_header_blocks.sql` (several changes), `20261201190000_quote_wall_becomes_quote_swiper.sql`
(props reshaped), `20261202000000_logo_rows_becomes_sliding_rows.sql` (only the name, no helper needed).

```sql
-- <What changes in the stored pages, and why.> This rewrites every version of every page, history included; <what
-- stays as it is, and anything it adds>.

-- Returns one stored block in its new shape when it is a <OldName>; every other block comes back as it is. Only this
-- migration uses it; it is dropped below.
create function private.<verb_thing>(block jsonb)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
declare
	props jsonb := block -> 'props';
begin
	if block ->> 'block' is distinct from '<OldName>' then
		return block;
	end if;

	-- <reshape props here>

	return block || jsonb_build_object('block', '<NewName>', 'props', props);
end;
$$;

-- The check on a changed version would record this as an edit (its edited_at would become now), and the dashboard would
-- then show every page as changed today. Nobody edited anything, so the check is off meanwhile.
alter table public.page_versions disable trigger check_page_version_change;

update public.page_versions as version
set blocks = (
	select jsonb_agg(private.<verb_thing>(listed.block) order by listed.position)
	from jsonb_array_elements(version.blocks) with ordinality as listed (block, position)
)
where jsonb_path_exists(version.blocks, '$[*] ? (@.block == "<OldName>")');

alter table public.page_versions enable trigger check_page_version_change;

drop function private.<verb_thing>(jsonb);
```

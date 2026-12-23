-- The list a component shows is called `items` everywhere, so the choices of a choice field are `items` too, as Select
-- calls them. In the stored pages that is ContactForm: each of its fields that is a choice ("Waar gaat het over?") kept
-- its choices under `options`, and keeps them under `items` now. This rewrites every version of every page, history
-- included; only the name changes: every choice keeps its value and its label, and nothing is added.


-- Returns one stored block with the choices of its fields under `items` when it is a ContactForm; every other block
-- comes back as it is. Only this migration uses it; it is dropped below.
create function private.rename_contact_form_choices(block jsonb)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
declare
	fields jsonb := block #> '{props,form,fields}';
begin
	if block ->> 'block' is distinct from 'ContactForm' or jsonb_typeof(fields) is distinct from 'array' then
		return block;
	end if;

	select coalesce(
		jsonb_agg(
			case
				when jsonb_typeof(listed.field) = 'object' and listed.field ? 'options'
					then (listed.field - 'options') || jsonb_build_object('items', listed.field -> 'options')
				else listed.field
			end
			order by listed.position
		),
		'[]'::jsonb
	)
	into fields
	from jsonb_array_elements(fields) with ordinality as listed (field, position);

	return jsonb_set(block, '{props,form,fields}', fields);
end;
$$;

-- The check on a changed version would record this as an edit (its edited_at would become now), and the dashboard would
-- then show every page as changed today. Nobody edited anything, so the check is off meanwhile.
alter table public.page_versions disable trigger check_page_version_change;

update public.page_versions as version
set blocks = (
	select jsonb_agg(private.rename_contact_form_choices(listed.block) order by listed.position)
	from jsonb_array_elements(version.blocks) with ordinality as listed (block, position)
)
where jsonb_path_exists(version.blocks, '$[*] ? (@.block == "ContactForm").props.form.fields[*].options');

alter table public.page_versions enable trigger check_page_version_change;

drop function private.rename_contact_form_choices(jsonb);

-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.clean_mail_addresses (
  addresses text[]
)
  RETURNS text[]
  LANGUAGE plpgsql
  IMMUTABLE
  SET search_path TO ''
  AS $function$
declare
	cleaned text[];
begin
	select coalesce(array_agg(typed_once.address order by typed_once.first_position), '{}') into cleaned
	from (
		select lower(btrim(typed.address)) as address, min(typed.position) as first_position
		from unnest(coalesce(clean_mail_addresses.addresses, '{}')) with ordinality as typed (address, position)
		where btrim(typed.address) <> ''
		group by lower(btrim(typed.address))
	) as typed_once;

	if cardinality(cleaned) > 20 then
		raise exception 'At most 20 addresses' using errcode = '22023';
	end if;

	if exists (select 1 from unnest(cleaned) as address where not private.is_mail_address(address)) then
		raise exception 'Not a mail address' using errcode = '22023';
	end if;

	return cleaned;
end;
$function$;
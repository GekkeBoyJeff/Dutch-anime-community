-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.set_mail_topic()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SET search_path TO ''
  AS $function$
begin
	new.topic := case
		when new.subject ilike '%[help mee]%' then 'help_mee'
		when new.subject ilike '%[contact]%' then 'contact'
		when new.subject ilike '%[cons]%' then 'cons'
		when new.subject ilike '%[partners]%' then 'partners'
		when new.subject ilike '%[pers]%' then 'pers'
	end;

	return new;
end;
$function$;
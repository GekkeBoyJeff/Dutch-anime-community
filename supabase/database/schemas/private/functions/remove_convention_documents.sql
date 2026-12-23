CREATE FUNCTION private.remove_convention_documents()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
	delete from public.convention_documents as document
	using public.con_editions as edition
	where edition.event_id = document.event_id
		and edition.convention_id = old.id;

	return old;
end;
$function$;
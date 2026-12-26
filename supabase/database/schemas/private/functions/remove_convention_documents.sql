-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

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

COMMENT ON FUNCTION private.remove_convention_documents() IS 'Trigger that removes the documents of every edition of a convention that is removed. Security definer because the caller may not see every edition (a draft con is hidden from Cons without edit access to Evenementen), and its documents must go as well; only who may remove the convention reaches it.';
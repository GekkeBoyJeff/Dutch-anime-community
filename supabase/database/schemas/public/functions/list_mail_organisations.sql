-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.list_mail_organisations()
  RETURNS TABLE (
    organisation text,
    address      text,
    name         text,
    role         text
  )
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select distinct on (lower(btrim(contact.organisation)), lower(contact.email))
		btrim(contact.organisation),
		lower(contact.email),
		contact.name,
		contact.role
	from public.convention_contacts as contact
	where contact.organisation is not null
		and contact.email is not null
		and (select private.can_answer_mail())
	order by lower(btrim(contact.organisation)), lower(contact.email), contact.id;
$function$;

COMMENT ON FUNCTION public.list_mail_organisations() IS 'The organisations of the cons with their addresses, for whoever answers mail or forms (can_answer_mail()): of each contact at a con only the organisation, the address, the name and the role, what they need to find someone to write to. Their phone and the note on them stay with Cons.';

GRANT ALL ON FUNCTION public.list_mail_organisations() TO authenticated;
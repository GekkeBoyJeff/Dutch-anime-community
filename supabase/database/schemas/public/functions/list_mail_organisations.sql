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

GRANT ALL ON FUNCTION public.list_mail_organisations() TO authenticated;
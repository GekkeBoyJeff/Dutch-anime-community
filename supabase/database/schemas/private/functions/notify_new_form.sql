-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.notify_new_form()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
	insert into public.notifications (member_id, kind, title, body, href)
	select
		member.id,
		'forms',
		'Nieuw formulier: ' || new.subject,
		concat_ws(' · ', new.name, new.form_name),
		'/dashboard/berichten/?id=' || new.id
	from public.members as member
	where private.may_use_forms(member.id);

	return null;
end;
$function$;
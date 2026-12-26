-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.notify_new_expense_claim()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
	insert into public.notifications (member_id, kind, title, body, href)
	select held.member_id, 'expense_claims', 'Nieuwe declaratie van ' || private.first_name(new.member_id),
		new.description || ' · ' || private.format_euros(new.amount_cents),
		'/dashboard/geld/declaraties/declaratie/?id=' || new.id
	from public.member_internal_roles as held
	where held.internal_role = 'treasurer' and held.member_id <> new.member_id;

	return new;
end;
$function$;
-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.log_expense_claim_paid()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
	if old.status = 'paid' or new.status <> 'paid' then
		return new;
	end if;

	insert into public.audit_log (actor_member_id, action, subject_member_id, details)
	values (
		new.paid_by,
		'expense_claim_paid',
		new.member_id,
		jsonb_build_object('claim_id', new.id, 'amount_cents', new.amount_cents, 'description', new.description)
	);
	return new;
end;
$function$;

COMMENT ON FUNCTION private.log_expense_claim_paid() IS 'Trigger that writes a step in the audit log when a claim is marked paid. Security definer because nobody may insert into audit_log directly: only functions of this database write it, as their owner.';
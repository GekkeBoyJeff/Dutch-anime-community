CREATE FUNCTION private.clear_bank_details_of_deleted_account()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
	update public.expense_claims set iban = null, account_holder = null where member_id = new.id;
	return new;
end;
$function$;
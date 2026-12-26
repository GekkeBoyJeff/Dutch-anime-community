-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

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

COMMENT ON FUNCTION private.clear_bank_details_of_deleted_account() IS 'Trigger that empties the account number and its holder on every claim of a member whose site account goes: an account number is personal. The claims themselves stay for the books, and a claim still to pay is then settled in cash.';
-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.set_convention_mail_addresses (
  target_convention bigint,
  addresses         text[]
)
  RETURNS void
  LANGUAGE sql
  SET search_path TO ''
  AS $function$
	delete from public.convention_mail_addresses
	where convention_id = target_convention and address <> all (addresses);

	insert into public.convention_mail_addresses (convention_id, address)
	select distinct target_convention, entry
	from unnest(addresses) as entry
	where entry not in (
		select stored.address from public.convention_mail_addresses as stored where stored.convention_id = target_convention
	);
$function$;

COMMENT ON FUNCTION public.set_convention_mail_addresses(bigint,text[]) IS 'Makes the mail addresses of a convention exactly these, in one go. Security invoker: the policies on convention_mail_addresses decide, so only Cons with edit access changes them.';

GRANT ALL ON FUNCTION public.set_convention_mail_addresses(bigint, text[]) TO authenticated;
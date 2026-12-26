-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.may_hold_mailbox (
  target_member_id bigint
)
  RETURNS boolean
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select exists (
		select 1
		from public.members
		where id = target_member_id
			and auth_user_id is not null
			and rank >= 'yakuza'
	);
$function$;

COMMENT ON FUNCTION private.may_hold_mailbox(bigint) IS 'Whether a member may hold a mailbox: they can sign in and their rank is yakuza or higher. A holder who drops below that or deletes their account loses the mailbox at once. Security definer, so the check reads the member''s rank whoever asks.';

GRANT ALL ON FUNCTION private.may_hold_mailbox(bigint) TO authenticated;
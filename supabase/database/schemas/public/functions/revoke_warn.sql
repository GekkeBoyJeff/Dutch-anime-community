-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.revoke_warn (
  target_warn bigint,
  reason      text
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
	warn public.warns;
begin
	if private.access_level('members') <> 'edit' then
		raise exception 'revoke_warn: only Leden with edit access revokes warns' using errcode = 'insufficient_privilege';
	end if;

	select * into warn from public.warns where id = target_warn for update;

	if warn.id is null then
		raise exception 'revoke_warn: no such warn' using errcode = 'no_data_found';
	end if;

	-- Nobody takes back their own warn, just as nobody gives themselves one or bans themselves.
	if warn.member_id = private.current_member_id() then
		raise exception 'revoke_warn: you cannot revoke your own warn' using errcode = 'insufficient_privilege';
	end if;

	if warn.revoked_at is not null then
		raise exception 'revoke_warn: the warn is already revoked' using errcode = 'check_violation';
	end if;

	update public.warns
	set revoked_at = now(), revoked_by = private.current_member_id(), revoke_reason = nullif(trim(revoke_warn.reason), '')
	where id = warn.id;

	update public.warns set merged_into = null where merged_into = warn.id;
end;
$function$;

COMMENT ON FUNCTION public.revoke_warn(bigint,text) IS 'Revokes a warn that was wrong, for Leden with edit access, always with a reason and never a warn of your own. Security definer for the same reason as give_warn().';

GRANT ALL ON FUNCTION public.revoke_warn(bigint, text) TO authenticated;
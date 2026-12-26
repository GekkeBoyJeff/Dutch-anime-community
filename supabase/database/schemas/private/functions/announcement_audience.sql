-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.announcement_audience (
  ranks          public.member_rank[],
  internal_roles public.internal_role[]
)
  RETURNS SETOF bigint
  LANGUAGE sql
  STABLE
  SET search_path TO ''
  AS $function$
	select member.id
	from public.members as member
	where member.in_server
		and member.auth_user_id is not null
		and (
			member.rank = any (announcement_audience.ranks)
			or exists (
				select 1
				from public.member_internal_roles as held
				where held.member_id = member.id and held.internal_role = any (announcement_audience.internal_roles)
			)
		);
$function$;

COMMENT ON FUNCTION private.announcement_audience(public.member_rank[],public.internal_role[]) IS 'The members a notification of the oyabun reaches: in the Discord server (members.in_server) and with an account, holding one of these ranks or one of these internal roles, each member once. The one rule both count_announcement_audience() and send_announcement() read, so the count is the send. Only those two call it, as their owner, so nobody else may execute it; it runs as that caller, who reads every member.';
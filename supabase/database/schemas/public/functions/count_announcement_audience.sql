-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.count_announcement_audience (
  ranks          public.member_rank[],
  internal_roles public.internal_role[]
)
  RETURNS integer
  LANGUAGE plpgsql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
	if not private.can_send_announcements() then
		raise exception 'count_announcement_audience: only the oyabun' using errcode = 'insufficient_privilege';
	end if;

	return (
		select count(*)::integer
		from private.announcement_audience(count_announcement_audience.ranks, count_announcement_audience.internal_roles)
	);
end;
$function$;

COMMENT ON FUNCTION public.count_announcement_audience(public.member_rank[],public.internal_role[]) IS 'How many members a notification to these ranks and internal roles reaches (announcement_audience()), for the dialog before it is sent, for the oyabun alone (can_send_announcements()). Security definer because a member reads only their own row of members and nobody but Leden and Beheer reads everyone; it checks who asks itself and gives only the number.';

GRANT ALL ON FUNCTION public.count_announcement_audience(public.member_rank[], public.internal_role[]) TO authenticated;
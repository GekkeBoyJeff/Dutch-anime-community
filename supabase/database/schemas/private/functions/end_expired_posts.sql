-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.end_expired_posts()
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
	ended_count integer;
begin
	update public.posts as post
	set status = 'ended'
	from public.post_partnerships as partnership
	where partnership.post_id = post.id
		and post.status = 'published'
		and partnership.live_until < (now() at time zone 'Europe/Amsterdam')::date;

	get diagnostics ended_count = row_count;

	if ended_count > 0 then
		perform private.request_deploy();
	end if;
end;
$function$;
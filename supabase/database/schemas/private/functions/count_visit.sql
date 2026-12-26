-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.count_visit (
  target_event bigint,
  visitor      public.members,
  is_card_scan boolean
)
  RETURNS public.card_scan
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
	today date := (now() at time zone 'Europe/Amsterdam')::date;
	counted public.scans;
	is_new boolean := false;
	answer public.card_scan;
begin
	select * into counted
	from public.scans
	where scans.event_id = target_event and scans.member_id = visitor.id
	order by scans.scanned_at
	limit 1;

	if counted.id is null then
		insert into public.scans (event_id, day_id, member_id, scanned_by, is_first_visit)
		values (
			target_event,
			private.con_day_at(target_event, now()),
			visitor.id,
			private.current_member_id(),
			not exists (select 1 from public.scans where scans.member_id = visitor.id)
		)
		on conflict on constraint scans_event_id_scanned_on_member_id_key do nothing
		returning * into counted;

		is_new := counted.id is not null;

		-- Another scanner counted the same card a moment ago.
		if not is_new then
			select * into counted
			from public.scans
			where scans.event_id = target_event and scans.scanned_on = today and scans.member_id = visitor.id;
		end if;
	end if;

	select
		is_new,
		visitor.id,
		counted.scanned_on,
		counted.scanned_at,
		(select count(*)::integer from public.scans where scans.member_id = visitor.id),
		coalesce(visitor.display_name, visitor.discord_name),
		visitor.discord_handle,
		visitor.card_photo_url,
		case when is_card_scan then visitor.favourite_anime end,
		visitor.rank,
		case when is_card_scan then private.is_banned(visitor.id) end,
		case when is_card_scan then private.banned_since(visitor.id) end
	into answer;

	return answer;
end;
$function$;

COMMENT ON FUNCTION private.count_visit(bigint,public.members,boolean) IS 'The one function that adds scans: it counts a visitor once per event, and says when they were counted. Only a scanned card shows the visitor''s favourite anime and whether they are banned: its code is secret, so the visitor is there; a banned member''s scan still counts.';
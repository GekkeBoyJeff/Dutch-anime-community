-- "Met dank aan" in a thank-you post can name any member of the Discord server, found by their name or their Discord
-- username, beside the staff of its event. Only Inhoud with edit access may read members this way (they may not read
-- the members table itself), and it gives only what the choice shows: the name and the username. A
-- member who left the server or deleted their account is not found; a member without an account on the dashboard is.

create function public.search_thanks_members (
	search text
)
	returns table (
		member_id bigint,
		name      text,
		handle    text
	)
	language sql
	stable
	security definer
	set search_path to ''
	as $function$
	select member.id, coalesce(member.display_name, member.discord_name), member.discord_handle
	from public.members as member
	where private.access_level('content') = 'edit'
		and member.in_server
		and member.deleted_at is null
		and char_length(trim(search)) >= 2
		and (
			coalesce(member.display_name, member.discord_name) ilike '%' || trim(search) || '%'
			or member.discord_handle ilike '%' || trim(search) || '%'
		)
	order by 2
	limit 8;
$function$;

revoke all on function public.search_thanks_members(text) from public, anon, authenticated, service_role;
grant execute on function public.search_thanks_members(text) to authenticated;

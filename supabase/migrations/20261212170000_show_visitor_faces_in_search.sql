-- Shows a visitor's face and handle in "Zoek een bezoeker" in "Kaart scannen", so whoever scans sees who they count
-- before they tap "Tellen": search_visitors() now also returns the handle and the card's photo, as con_scans() already
-- does for the visitors counted. Who may search and whom it finds stay the same. A changed return type needs the
-- function dropped and made again, with its grants.

drop function public.search_visitors(bigint, text);

-- At most ten members with an account whose handle holds what was typed (two letters at least), with their name,
-- handle and the photo on their card.
create function public.search_visitors(target_event bigint, search text)
returns table (member_id bigint, name text, handle text, photo_url text)
language sql
stable
security definer
set search_path = ''
as $$
	select member.id, coalesce(member.display_name, member.discord_name), member.discord_handle, member.card_photo_url
	from public.members as member
	where private.can_scan(target_event)
		and member.auth_user_id is not null
		and char_length(trim(search)) >= 2
		and member.discord_handle ilike '%' || trim(search) || '%'
	order by member.discord_handle
	limit 10;
$$;

revoke all on function public.search_visitors(bigint, text) from public, anon, authenticated, service_role;
grant execute on function public.search_visitors(bigint, text) to authenticated;

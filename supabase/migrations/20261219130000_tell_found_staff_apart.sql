-- The search for staff also gives each member's Discord name and rank, so two people with the same name can be told
-- apart ("@name · Lid").

drop function public.search_hosts(text);

create function public.search_hosts(search text)
returns table (member_id bigint, name text, avatar_url text, handle text, rank public.member_rank)
language sql
stable
security definer
set search_path = ''
as $$
	select member.id, coalesce(member.display_name, member.discord_name), member.discord_avatar_url, member.discord_handle, member.rank
	from public.members as member
	where private.access_level('events') = 'edit'
		and member.auth_user_id is not null
		and char_length(trim(search)) >= 2
		and (
			coalesce(member.display_name, member.discord_name) ilike '%' || trim(search) || '%'
			or member.discord_handle ilike '%' || trim(search) || '%'
		)
	order by 2
	limit 8;
$$;

revoke all on function public.search_hosts(text) from public, anon, authenticated, service_role;
grant execute on function public.search_hosts(text) to authenticated;

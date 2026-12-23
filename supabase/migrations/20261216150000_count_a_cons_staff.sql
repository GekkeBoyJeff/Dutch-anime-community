-- "De staff" in "Enquête versturen" says how many people the push reaches. A survey about a con goes to that con's own
-- staff (the group 'con_staff'), which the redactie may not read: RLS on staff shows a con's staff only to the event
-- team and to that staff. So count_staff() counts a con's staff too:
-- - given a con, the members on its staff who have an account: the members send_survey() reaches with 'con_staff';
-- - without one, as before, stand-staff and up with an account: the members send_survey() reaches with 'staff'.
-- It gives only the number, and only to Inhoud with edit access, who alone send a survey. It runs as its owner, past
-- RLS, so it checks that itself, as send_survey() does. A new argument changes the function's signature, so the old
-- function is dropped and made anew, and its grants are given again.

drop function public.count_staff();

create function public.count_staff(target_event bigint default null)
returns integer
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
	if private.access_level('content') <> 'edit' then
		raise exception 'count_staff: no edit access to Inhoud' using errcode = 'insufficient_privilege';
	end if;

	if target_event is null then
		return (select count(*)::integer from public.members where rank <> 'member' and auth_user_id is not null);
	end if;

	return (
		select count(*)::integer
		from public.members as member
		where member.auth_user_id is not null
			and exists (select 1 from public.staff where staff.event_id = target_event and staff.member_id = member.id)
	);
end;
$$;

-- Functions in public can be called by anyone by default; this one is for signed-in members, and checks Inhoud itself.
revoke all on function public.count_staff(bigint) from public, anon;

grant execute on function public.count_staff(bigint) to authenticated;

-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.ban_member (
  target_member   bigint,
  reason          text,
  also_in_discord boolean DEFAULT true
)
  RETURNS bigint
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
	member public.members;
	new_ban public.bans;
begin
	if private.access_level('members') <> 'edit' then
		raise exception 'ban_member: only Leden with edit access bans' using errcode = 'insufficient_privilege';
	end if;

	select * into member from public.members where id = target_member for update;

	if member.id is null then
		raise exception 'ban_member: no such member' using errcode = 'no_data_found';
	end if;

	if member.id = private.current_member_id() then
		raise exception 'ban_member: you cannot ban yourself' using errcode = 'check_violation';
	end if;

	if private.is_banned(member.id) then
		raise exception 'ban_member: the member is already banned' using errcode = 'unique_violation';
	end if;

	insert into public.bans (member_id, reason, also_in_discord, banned_by)
	values (member.id, trim(ban_member.reason), ban_member.also_in_discord, private.current_member_id())
	returning * into new_ban;

	if ban_member.also_in_discord then
		insert into public.discord_actions (kind, discord_id, reason, ban_id)
		values ('ban', member.discord_id, new_ban.reason, new_ban.id);
	end if;

	return new_ban.id;
end;
$function$;

COMMENT ON FUNCTION public.ban_member(bigint,text,boolean) IS 'Bans a member from their dossier, for Leden with edit access and never yourself; with also_in_discord Amelia bans them in Discord too. Security definer because the browser may not write bans or the Discord queue itself.';

GRANT ALL ON FUNCTION public.ban_member(bigint, text, boolean) TO authenticated;
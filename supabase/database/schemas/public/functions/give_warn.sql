-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.give_warn (
  target_member       bigint,
  warn_colour         public.warn_colour,
  reason              text,
  discord_message_url text               DEFAULT NULL::text
)
  RETURNS TABLE (
    warn_id      bigint,
    became_red   boolean,
    suggests_ban boolean
  )
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
	member public.members;
	older_yellow bigint;
	new_warn public.warns;
begin
	if private.access_level('members') <> 'edit' then
		raise exception 'give_warn: only Leden with edit access gives warns' using errcode = 'insufficient_privilege';
	end if;

	-- Lock the member's row, so two warns given at the same moment cannot both miss the other's yellow.
	select * into member from public.members where id = target_member for update;

	if member.id is null then
		raise exception 'give_warn: no such member' using errcode = 'no_data_found';
	end if;

	if member.id = private.current_member_id() then
		raise exception 'give_warn: you cannot warn yourself' using errcode = 'check_violation';
	end if;

	if warn_colour = 'yellow' then
		select id into older_yellow
		from public.warns
		where member_id = member.id
			and colour = 'yellow'
			and revoked_at is null
			and merged_into is null
			and counts_until > now()
		order by created_at
		limit 1;
	end if;

	-- The table's checks refuse an empty reason and an address that is not a message in Discord.
	insert into public.warns (member_id, colour, reason, discord_message_url, given_by, counts_until, is_combined)
	values (
		member.id,
		case when older_yellow is null then warn_colour else 'red' end,
		trim(give_warn.reason),
		nullif(trim(give_warn.discord_message_url), ''),
		private.current_member_id(),
		now() + case when warn_colour = 'yellow' and older_yellow is null then interval '1 year' else interval '2 years' end,
		older_yellow is not null
	)
	returning * into new_warn;

	if older_yellow is not null then
		update public.warns set merged_into = new_warn.id where id = older_yellow;
	end if;

	-- A push for the member, when they have an account to receive it on.
	if member.auth_user_id is not null then
		insert into public.notifications (member_id, kind, title, body, href)
		values (
			member.id,
			'moderation',
			'Je hebt een warn gekregen',
			rtrim(new_warn.reason, '.') || '. Tik om te zien wat het betekent.',
			'/dashboard/jij/'
		);
	end if;

	insert into public.discord_actions (kind, discord_id, reason, warn_id)
	values ('dm', member.discord_id, new_warn.reason, new_warn.id);

	return query
	select
		new_warn.id,
		older_yellow is not null,
		private.counting_warns(member.id, 'red') >= 3 and not private.is_banned(member.id);
end;
$function$;

COMMENT ON FUNCTION public.give_warn(bigint,public.warn_colour,text,text) IS 'Gives a member a warn from their dossier: the warn, a push for the member when they have an account, and a DM in Amelia''s queue, together. Security definer because the browser may not write warns, notifications or the Discord queue itself; the checks it does in their place are edit access to Leden, and never yourself.';

GRANT ALL ON FUNCTION public.give_warn(bigint, public.warn_colour, text, text) TO authenticated;
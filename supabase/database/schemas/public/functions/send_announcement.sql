-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.send_announcement (
  title          text,
  body           text,
  href           text,
  ranks          public.member_rank[],
  internal_roles public.internal_role[]
)
  RETURNS integer
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
	clean_title text := regexp_replace(send_announcement.title, '^\s+|\s+$', '', 'g');
	clean_body text := regexp_replace(send_announcement.body, '^\s+|\s+$', '', 'g');
	clean_href text := nullif(regexp_replace(send_announcement.href, '^\s+|\s+$', '', 'g'), '');
	reached integer;
begin
	if not private.can_send_announcements() then
		raise exception 'send_announcement: only the oyabun' using errcode = 'insufficient_privilege';
	end if;

	if coalesce(char_length(clean_title), 0) not between 1 and 60 then
		raise exception 'send_announcement: the title is 1 to 60 characters' using errcode = 'check_violation';
	end if;

	if coalesce(char_length(clean_body), 0) not between 1 and 280 then
		raise exception 'send_announcement: the text is 1 to 280 characters' using errcode = 'check_violation';
	end if;

	if clean_href is not null and not (clean_href ~ '^/' and clean_href !~ '//|\\|\s' and char_length(clean_href) <= 300) then
		raise exception 'send_announcement: the link is a path of this site: a / at the start, no // and no backslash'
			using errcode = 'check_violation';
	end if;

	if coalesce(cardinality(send_announcement.ranks), 0) + coalesce(cardinality(send_announcement.internal_roles), 0) = 0 then
		raise exception 'send_announcement: no rank or role chosen' using errcode = 'check_violation';
	end if;

	insert into public.notifications (member_id, kind, title, body, href)
	select audience.member_id, 'announcements', clean_title, clean_body, clean_href
	from private.announcement_audience(send_announcement.ranks, send_announcement.internal_roles) as audience (member_id);

	get diagnostics reached = row_count;

	insert into public.audit_log (actor_member_id, action, details)
	values (
		private.current_member_id(),
		'announcement_sent',
		jsonb_build_object(
			'title', clean_title,
			'href', clean_href,
			'ranks', coalesce(send_announcement.ranks, '{}'),
			'internal_roles', coalesce(send_announcement.internal_roles, '{}'),
			'reached', reached
		)
	);

	return reached;
end;
$function$;

COMMENT ON FUNCTION public.send_announcement(text,text,text,public.member_rank[],public.internal_role[]) IS 'Sends a notification of the oyabun''s own words (can_send_announcements()) to the members of these ranks and internal roles (announcement_audience()), one row each in one statement, and answers how many it reached. It trims the words, refuses a title outside 1 to 60 characters, a text outside 1 to 280, a link that is not a path of this site (a / at the start, no // and no backslash anywhere, no whitespace, at most 300 characters) and no rank or role at all, and logs the title, the link, the roles and the reach, never the text. Security definer because nobody may write notifications or the audit log directly.';

GRANT ALL ON FUNCTION public.send_announcement(text, text, text, public.member_rank[], public.internal_role[]) TO authenticated;
-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.check_mail_text (
  body    text,
  closing text,
  html    text
)
  RETURNS void
  LANGUAGE plpgsql
  IMMUTABLE
  SET search_path TO ''
  AS $function$
begin
	if check_mail_text.body is null or char_length(check_mail_text.body) not between 1 and 20000 then
		raise exception 'A mail is 1 to 20000 characters' using errcode = '22023';
	end if;

	if char_length(check_mail_text.closing) > 2500 then
		raise exception 'A closing is at most 2500 characters' using errcode = '22023';
	end if;

	if char_length(check_mail_text.html) > 200000 then
		raise exception 'The HTML of a mail is at most 200000 characters' using errcode = '22023';
	end if;
end;
$function$;
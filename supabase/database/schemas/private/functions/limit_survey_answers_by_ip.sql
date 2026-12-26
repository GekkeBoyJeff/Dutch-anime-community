-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.limit_survey_answers_by_ip (
  target_survey bigint
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
	forwarded_for text := nullif(current_setting('request.headers', true), '')::json ->> 'x-forwarded-for';
	visitor_ip text := nullif(btrim(split_part(coalesce(forwarded_for, ''), ',', 1)), '');
	visitor_ip_hash text;
begin
	if visitor_ip is null then
		return;
	end if;

	select encode(extensions.hmac(convert_to(visitor_ip, 'UTF8'), (select limit_key.key from private.rate_limit_key as limit_key), 'sha256'), 'hex')
	into visitor_ip_hash;

	delete from private.survey_answers_by_ip where created_at <= now() - interval '1 hour';

	if (
		select count(*) from private.survey_answers_by_ip
		where survey_id = target_survey and ip_hash = visitor_ip_hash
	) >= 20 then
		raise exception 'Too many answers from this connection, try again in an hour' using errcode = 'PT429';
	end if;

	insert into private.survey_answers_by_ip (survey_id, ip_hash) values (target_survey, visitor_ip_hash);
end;
$function$;

COMMENT ON FUNCTION private.limit_survey_answers_by_ip(bigint) IS 'Refuses an answer without an account (PT429) when its internet address already gave too many answers to the survey in the last hour; otherwise counts this one, keeping only a keyed hash of the address. The address is the first one in X-Forwarded-For; without that header there is no address, so nothing is counted or refused. That header can be forged, so this slows a flood down rather than stopping a determined one.';
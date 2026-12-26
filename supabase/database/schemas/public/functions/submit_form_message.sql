-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.submit_form_message (
  topic          public.message_topic,
  name           text,
  email          text,
  subject        text,
  message        text,
  page           text,
  fields         jsonb                DEFAULT '[]'::jsonb,
  website        text                 DEFAULT ''::text,
  discord_handle text                 DEFAULT ''::text,
  form_name      text                 DEFAULT ''::text
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
	clean_name text := btrim(submit_form_message.name);
	clean_email text := lower(btrim(submit_form_message.email));
	clean_subject text := btrim(submit_form_message.subject);
	clean_message text := btrim(submit_form_message.message);
	-- People write their Discord name with an "@" in front and with capitals; Discord itself has neither.
	clean_discord_handle text := nullif(lower(ltrim(btrim(submit_form_message.discord_handle), '@')), '');
	-- The name of the form on the site; a site built before this migration sends none.
	clean_form_name text := nullif(btrim(submit_form_message.form_name), '');
	clean_fields jsonb := '[]';
	field jsonb;
	field_label text;
	field_value text;
	-- PostgREST puts the request's headers here. The first address in X-Forwarded-For is the visitor's; without the
	-- header (a call from inside the database, a test) there is no IP and that limit is skipped.
	forwarded_for text := nullif(current_setting('request.headers', true), '')::json ->> 'x-forwarded-for';
	visitor_ip text := nullif(btrim(split_part(coalesce(forwarded_for, ''), ',', 1)), '');
	visitor_ip_hash text;
begin
	if coalesce(submit_form_message.website, '') <> '' then
		return;
	end if;

	if submit_form_message.topic is null then
		raise exception 'A form needs a topic' using errcode = '22023';
	end if;

	if clean_name is null or char_length(clean_name) not between 1 and 100 then
		raise exception 'A name is 1 to 100 characters' using errcode = '22023';
	end if;

	if clean_email is null or char_length(clean_email) not between 3 and 254 or clean_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
		raise exception 'Not an e-mail address' using errcode = '22023';
	end if;

	if clean_discord_handle is not null and clean_discord_handle !~ '^[a-z0-9_.]{2,32}$' then
		raise exception 'Not a Discord name' using errcode = '22023';
	end if;

	if char_length(clean_form_name) > 80 then
		raise exception 'A form name is at most 80 characters' using errcode = '22023';
	end if;

	if clean_subject is null or char_length(clean_subject) not between 1 and 200 then
		raise exception 'A subject is 1 to 200 characters' using errcode = '22023';
	end if;

	if clean_message is null or char_length(clean_message) not between 1 and 5000 then
		raise exception 'A message is 1 to 5000 characters' using errcode = '22023';
	end if;

	if submit_form_message.page is null or submit_form_message.page !~ '^/[a-z0-9/_-]{0,99}$' then
		raise exception 'Not a page of the site' using errcode = '22023';
	end if;

	if submit_form_message.fields is null
		or jsonb_typeof(submit_form_message.fields) <> 'array'
		or jsonb_array_length(submit_form_message.fields) > 10 then
		raise exception 'The fields are a list of at most 10' using errcode = '22023';
	end if;

	-- Each field is {"label": text, "value": text}; it is stored trimmed, with nothing else in it.
	for field in select element from jsonb_array_elements(submit_form_message.fields) as element loop
		if jsonb_typeof(field) <> 'object'
			or jsonb_typeof(field -> 'label') is distinct from 'string'
			or jsonb_typeof(field -> 'value') is distinct from 'string' then
			raise exception 'A field has a label and a value' using errcode = '22023';
		end if;

		field_label := btrim(field ->> 'label');
		field_value := btrim(field ->> 'value');

		if char_length(field_label) not between 1 and 50 or char_length(field_value) not between 1 and 1000 then
			raise exception 'A field label is 1 to 50 characters, its value 1 to 1000' using errcode = '22023';
		end if;

		clean_fields := clean_fields || jsonb_build_array(jsonb_build_object('label', field_label, 'value', field_value));
	end loop;

	if (
		select count(*) from public.form_messages
		where form_messages.email = clean_email and form_messages.created_at > now() - interval '1 hour'
	) >= 3 then
		raise exception 'Too many forms from this address, try again in an hour' using errcode = 'PT429';
	end if;

	if (select count(*) from public.form_messages where form_messages.created_at > now() - interval '1 hour') >= 50 then
		raise exception 'Too many forms, try again in an hour' using errcode = 'PT429';
	end if;

	if visitor_ip is not null then
		select encode(extensions.hmac(convert_to(visitor_ip, 'UTF8'), (select limit_key.key from private.rate_limit_key as limit_key), 'sha256'), 'hex')
		into visitor_ip_hash;

		delete from private.form_submissions_by_ip where form_submissions_by_ip.created_at <= now() - interval '1 hour';

		if (select count(*) from private.form_submissions_by_ip where form_submissions_by_ip.ip_hash = visitor_ip_hash) >= 10 then
			raise exception 'Too many forms from this connection, try again in an hour' using errcode = 'PT429';
		end if;

		insert into private.form_submissions_by_ip (ip_hash) values (visitor_ip_hash);
	end if;

	insert into public.form_messages (topic, form_name, page, name, email, discord_handle, subject, message, fields)
	values (
		submit_form_message.topic,
		clean_form_name,
		submit_form_message.page,
		clean_name,
		clean_email,
		clean_discord_handle,
		clean_subject,
		clean_message,
		clean_fields
	);
end;
$function$;

COMMENT ON FUNCTION public.submit_form_message(public.message_topic,text,text,text,text,text,jsonb,text,text,text) IS 'Stores a form from the site; anyone may call it, also without an account. Security definer because nobody has an insert grant on form_messages, so every form passes these checks: a form that fills the hidden field `website`, which a person never sees, returns first with the same answer, so a bot neither learns it was caught nor uses up anyone''s limit, and past its limits (per e-mail address, per internet address and in all, each per hour) it refuses with PT429, so nobody floods Berichten.';

GRANT ALL ON FUNCTION public.submit_form_message(public.message_topic, text, text, text, text, text, jsonb, text, text, text) TO anon;

GRANT ALL ON FUNCTION public.submit_form_message(public.message_topic, text, text, text, text, text, jsonb, text, text, text) TO authenticated;
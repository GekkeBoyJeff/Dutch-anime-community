-- A form from the site gets a subject line ("Ik wil helpen op de stand") and the fields of that form beyond name, e-mail
-- and message (Discord, Wanneer, Wat), so Berichten shows a form the way the board does: the subject as its title in
-- the list and above the open form, and every field as a row under Naam and E-mail.
--
-- The fields are stored as one jsonb list of {label, value} pairs in the order of the form, because each form of the
-- site has its own fields: the page decides them, not this table. submit_form_message() is still the only way in, and
-- checks the subject and every field before anything is stored.


-- ---------------------------------------------------------------------------------------------------
-- 1. The columns
-- ---------------------------------------------------------------------------------------------------

alter table public.form_messages
	add column subject text,
	-- The fields of the form beyond name, e-mail and message, in the order of the form:
	-- [{"label": "Discord", "value": "@name"}, {"label": "Wanneer", "value": "Zaterdag"}]. Empty for a form without them.
	add column fields jsonb not null default '[]' check (jsonb_typeof(fields) = 'array');

-- A form sent before this migration has no subject line; the first line of its message stands in for it.
update public.form_messages set subject = left(split_part(message, E'\n', 1), 200);

alter table public.form_messages
	alter column subject set not null,
	add constraint form_messages_subject_check check (char_length(subject) between 1 and 200);


-- ---------------------------------------------------------------------------------------------------
-- 2. The function, now with the subject and the fields
-- ---------------------------------------------------------------------------------------------------

-- The parameters change, so the old function goes and a new one takes its place (create or replace would add a second
-- one beside it). PostgREST calls it by the names of the parameters, so their order only matters in SQL.
drop function public.submit_form_message(public.message_topic, text, text, text, text, text);

-- The same checks and limits as before (migrations create_messages and rate_limit_form_messages), plus the subject
-- (1 to 200 characters) and the fields (at most 10, each a label of 1 to 50 and a value of 1 to 1000 characters).
-- Security definer, because nobody has a grant to insert into form_messages. The honeypot still returns first.
create function public.submit_form_message(
	topic public.message_topic,
	name text,
	email text,
	subject text,
	message text,
	page text,
	fields jsonb default '[]',
	website text default ''
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
	clean_name text := btrim(submit_form_message.name);
	clean_email text := lower(btrim(submit_form_message.email));
	clean_subject text := btrim(submit_form_message.subject);
	clean_message text := btrim(submit_form_message.message);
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

	insert into public.form_messages (topic, page, name, email, subject, message, fields)
	values (submit_form_message.topic, submit_form_message.page, clean_name, clean_email, clean_subject, clean_message, clean_fields);
end;
$$;

revoke all on function public.submit_form_message(public.message_topic, text, text, text, text, text, jsonb, text)
from public, anon, authenticated, service_role;

-- The forms of the site are for everyone, also without an account.
grant execute on function public.submit_form_message(public.message_topic, text, text, text, text, text, jsonb, text)
to anon, authenticated;

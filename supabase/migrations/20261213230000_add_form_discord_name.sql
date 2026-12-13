-- The contact form of the site gets an optional field "Discord-naam", so "Berichten › Formulieren" can tell whether the
-- sender is a member: when the name they give is a member's Discord name exactly, the form shows that member's line
-- ("Lid sinds 2025 · @name", "Bekijk in Leden"). Until now no form asked for it, and an extra field goes along only
-- under the label an editor gave it, which code cannot rely on.
--
-- 1. form_messages keeps the Discord name in a column of its own, discord_handle, as members does: the username without
--    "@", in lower case. Only the name is stored; whether it is a member, and since when, is read from the members row
--    when the form is shown, so it follows the member's profile and leaves with a deleted account.
-- 2. submit_form_message() takes it as one more parameter, discord_handle, and stores it cleaned ("@Name.Surname"
--    becomes "name.surname"); empty stores nothing, and a value that cannot be a Discord name is refused. Every other
--    check, the limits and the honeypot stay as they were.
-- 3. Every stored ContactForm block gets the field after "E-mail", in every version of every page, history included,
--    on test and on live: kind text, name discord_handle, label "Discord-naam", placeholder "@naam". The label and the
--    placeholder can be changed in the page editor; the list of fields is locked, so the field cannot be removed there.


-- ---------------------------------------------------------------------------------------------------
-- 1. The column
-- ---------------------------------------------------------------------------------------------------

-- A Discord username: 2 to 32 lower-case letters, digits, "_" and ".". Null when the form left it empty.
alter table public.form_messages
	add column discord_handle text check (discord_handle ~ '^[a-z0-9_.]{2,32}$');


-- ---------------------------------------------------------------------------------------------------
-- 2. The function, now with the Discord name
-- ---------------------------------------------------------------------------------------------------

-- The parameters change, so the old function goes and a new one takes its place (create or replace would add a second
-- one beside it). PostgREST calls it by the names of the parameters, so a site built before this migration still sends
-- its forms: discord_handle has a default.
drop function public.submit_form_message(public.message_topic, text, text, text, text, text, jsonb, text);

-- The same checks and limits as before (migrations create_messages, rate_limit_form_messages and
-- form_message_subject_and_fields), plus the Discord name. Security definer, because nobody has a grant to insert into
-- form_messages. The honeypot still returns first.
create function public.submit_form_message(
	topic public.message_topic,
	name text,
	email text,
	subject text,
	message text,
	page text,
	fields jsonb default '[]',
	website text default '',
	discord_handle text default ''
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
	-- People write their Discord name with an "@" in front and with capitals; Discord itself has neither.
	clean_discord_handle text := nullif(lower(ltrim(btrim(submit_form_message.discord_handle), '@')), '');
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

	insert into public.form_messages (topic, page, name, email, discord_handle, subject, message, fields)
	values (
		submit_form_message.topic,
		submit_form_message.page,
		clean_name,
		clean_email,
		clean_discord_handle,
		clean_subject,
		clean_message,
		clean_fields
	);
end;
$$;

revoke all on function public.submit_form_message(public.message_topic, text, text, text, text, text, jsonb, text, text)
from public, anon, authenticated, service_role;

-- The forms of the site are for everyone, also without an account.
grant execute on function public.submit_form_message(public.message_topic, text, text, text, text, text, jsonb, text, text)
to anon, authenticated;


-- ---------------------------------------------------------------------------------------------------
-- 3. The field in the stored contact forms
-- ---------------------------------------------------------------------------------------------------

-- Returns one stored block with the field "Discord-naam" after the field named email when it is a ContactForm that does
-- not have it yet (a block added in the page editor after this change starts with it); every other block comes back as
-- it is. Only this migration uses it; it is dropped below.
create function private.add_discord_field_to_contact_form(block jsonb)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
declare
	fields jsonb := block #> '{props,form,fields}';
	new_fields jsonb := '[]';
	field jsonb;
begin
	if block ->> 'block' is distinct from 'ContactForm'
		or jsonb_typeof(fields) is distinct from 'array'
		or jsonb_path_exists(fields, '$[*] ? (@.name == "discord_handle")') then
		return block;
	end if;

	for field in select element from jsonb_array_elements(fields) as element loop
		new_fields := new_fields || jsonb_build_array(field);

		if field ->> 'name' = 'email' then
			new_fields := new_fields || jsonb_build_array(jsonb_build_object(
				'kind', 'text',
				'name', 'discord_handle',
				'label', 'Discord-naam',
				'placeholder', '@naam',
				'maxLength', 33
			));
		end if;
	end loop;

	return jsonb_set(block, '{props,form,fields}', new_fields);
end;
$$;

-- The check on a changed version would record this as an edit (its edited_at would become now), and the dashboard would
-- then show every page as changed today. Nobody edited anything, so the check is off meanwhile.
alter table public.page_versions disable trigger check_page_version_change;

update public.page_versions as version
set blocks = (
	select jsonb_agg(private.add_discord_field_to_contact_form(listed.block) order by listed.position)
	from jsonb_array_elements(version.blocks) with ordinality as listed (block, position)
)
where jsonb_path_exists(version.blocks, '$[*] ? (@.block == "ContactForm")');

alter table public.page_versions enable trigger check_page_version_change;

drop function private.add_discord_field_to_contact_form(jsonb);

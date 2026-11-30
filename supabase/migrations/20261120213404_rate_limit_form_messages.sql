-- A limit on the forms of the site, so nobody can flood Berichten through submit_form_message() (anyone may call it,
-- also without an account). Per hour, at most:
--   - 3 forms from one e-mail address,
--   - 10 forms from one internet address (IP), when the request says which one it came from,
--   - 50 forms in total.
-- Past a limit the function refuses with the code PT429, which PostgREST answers as HTTP 429 (Too Many Requests); the
-- site then says to try again in an hour.
--
-- The IP is never stored. The function keeps only a keyed hash of it (HMAC-SHA256 with a random key that lives in this
-- database and nowhere else) with the time, and throws those rows away once they are an hour old. Without the key the
-- hash cannot be turned back into an IP, not even by trying every IPv4 address.


-- ---------------------------------------------------------------------------------------------------
-- 1. What the limit counts
-- ---------------------------------------------------------------------------------------------------

-- Counting the forms of one address in the last hour reads this index, not the whole table.
create index form_messages_email_created_at_idx on public.form_messages (email, created_at);

-- The random key for the IP hashes, made once. Every limit on calls without an account uses it (these forms, the
-- answers to a survey). In `private`, so the API cannot reach it, and with no grants.
create table private.rate_limit_key (
	id boolean primary key default true check (id),
	key bytea not null default extensions.gen_random_bytes(32)
);

insert into private.rate_limit_key default values;

-- One row per form, by the hash of the IP it came from, kept for an hour.
create table private.form_submissions_by_ip (
	ip_hash text not null check (char_length(ip_hash) = 64),
	created_at timestamptz not null default now()
);

create index form_submissions_by_ip_hash_created_at_idx on private.form_submissions_by_ip (ip_hash, created_at);

revoke all on table private.rate_limit_key, private.form_submissions_by_ip from public, anon, authenticated, service_role;


-- ---------------------------------------------------------------------------------------------------
-- 2. The function, now with the limit
-- ---------------------------------------------------------------------------------------------------

-- The same checks as before (migration create_messages), then the three limits, then the insert. The honeypot still
-- returns first, so a bot's forms do not use up anyone's limit.
create or replace function public.submit_form_message(
	topic public.message_topic,
	name text,
	email text,
	message text,
	page text,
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
	clean_message text := btrim(submit_form_message.message);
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

	if clean_message is null or char_length(clean_message) not between 1 and 5000 then
		raise exception 'A message is 1 to 5000 characters' using errcode = '22023';
	end if;

	if submit_form_message.page is null or submit_form_message.page !~ '^/[a-z0-9/_-]{0,99}$' then
		raise exception 'Not a page of the site' using errcode = '22023';
	end if;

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

	insert into public.form_messages (topic, page, name, email, message)
	values (submit_form_message.topic, submit_form_message.page, clean_name, clean_email, clean_message);
end;
$$;

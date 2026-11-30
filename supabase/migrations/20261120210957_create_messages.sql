-- Berichten, the Oyabun's module: what visitors send through the forms of the site (form_messages), and the mailbox
-- contact@dutchanimecommunity.nl (mail_messages, with their attachments in mail_attachments and the Storage bucket
-- mail).
--
-- Who may do what:
--   - anyone, also without an account, sends a form, only through submit_form_message(): it checks the lengths and
--     the topic, and quietly drops what a bot filled in. Nobody but the Oyabun reads a form back.
--   - the Oyabun (the only one with access to Berichten, a fixed cell in module_access) reads both, answers through
--     reply_to_message(), marks a form as handled, marks mail as read and archives it.
--   - the Edge Function mail-sync (the secret key) fetches new mail over IMAP and sends the answers over SMTP.
--
-- Every form puts a fixed topic in front ([Contact], [Cons], [Partners], [Pers], [Help mee], decision 20 November),
-- and so does the answer from contact@. A mail whose subject carries one gets that topic, so Mail sorts on it the way
-- the board sorts per mailbox.
--
-- How the database reaches mail-sync: pg_cron asks for it every minute through pg_net, with the project's secret
-- key from Vault (the same two entries as migration send_push). Without them (the local database) nothing is asked.


-- ---------------------------------------------------------------------------------------------------
-- 1. Tables
-- ---------------------------------------------------------------------------------------------------

-- What a message is about: the forms of the site, and the [Topic] in the subject of a mail.
create type public.message_topic as enum ('contact', 'cons', 'partners', 'pers', 'help_mee');

-- Whether a mail came in to contact@ or went out from it.
create type public.mail_direction as enum ('in', 'out');

-- A form sent from the site. The site only ever writes one through submit_form_message().
create table public.form_messages (
	id bigint generated always as identity primary key,
	created_at timestamptz not null default now(),
	topic public.message_topic not null,
	-- The address of the page the form was on ("/contact/"), shown as "formulier op /contact".
	page text not null check (page ~ '^/[a-z0-9/_-]{0,99}$'),
	name text not null check (char_length(name) between 1 and 100),
	email text not null check (char_length(email) between 3 and 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
	message text not null check (char_length(message) between 1 and 5000),
	-- When the Oyabun marked it as handled (Afgehandeld, or by answering). Null while it waits.
	handled_at timestamptz
);

create index form_messages_created_at_idx on public.form_messages (created_at desc);

alter table public.form_messages enable row level security;

-- One mail of contact@: one that came in over IMAP, or an answer waiting for or sent over SMTP.
create table public.mail_messages (
	id bigint generated always as identity primary key,
	created_at timestamptz not null default now(),
	direction public.mail_direction not null,
	-- From the [Topic] in the subject (the trigger below); null for a mail without one.
	topic public.message_topic,
	-- The Message-ID header. Unique, so fetching the same mail twice stores it once. An answer gets it when it is sent.
	message_id text unique check (char_length(message_id) <= 1000),
	-- The Message-ID of the mail this one answers, so the answer lands in the same thread in the sender's mail app.
	in_reply_to text check (char_length(in_reply_to) <= 1000),
	-- The number IMAP gives a mail in the inbox; mail-sync fetches what is above the highest one stored.
	imap_uid bigint unique,
	from_address text not null check (char_length(from_address) between 3 and 320),
	-- The sender's name from the From header ("Jaarbeurs Utrecht"), if it had one.
	from_name text check (char_length(from_name) <= 200),
	to_address text not null check (char_length(to_address) between 3 and 320),
	subject text not null default '' check (char_length(subject) <= 1000),
	-- The text of the mail. mail-sync keeps the plain text part, never the html.
	body text not null default '' check (char_length(body) <= 200000),
	-- In: the date in its header. Out: when it was written.
	sent_or_received_at timestamptz not null default now(),
	-- In: when the Oyabun opened it (null shows the dot) and when it was archived (out of the inbox).
	read_at timestamptz,
	archived_at timestamptz,
	-- Out: when SMTP took it, and the last error while it could not.
	sent_at timestamptz,
	send_error text check (char_length(send_error) <= 1000),
	-- Out: the form or the mail it answers, and who wrote it.
	form_message_id bigint references public.form_messages (id) on delete set null,
	reply_to_mail_id bigint references public.mail_messages (id) on delete set null,
	sent_by bigint references public.members (id) on delete set null
);

create index mail_messages_inbox_idx on public.mail_messages (direction, sent_or_received_at desc);
create index mail_messages_form_message_id_idx on public.mail_messages (form_message_id);
create index mail_messages_reply_to_mail_id_idx on public.mail_messages (reply_to_mail_id);
create index mail_messages_sent_by_idx on public.mail_messages (sent_by);
-- mail-sync looks for the answers that still wait for SMTP.
create index mail_messages_waiting_idx on public.mail_messages (created_at) where direction = 'out' and sent_at is null;

alter table public.mail_messages enable row level security;

-- A file that came with a mail, in the private Storage bucket mail; storage_path is its path there: <mail id>/<name>.
create table public.mail_attachments (
	id bigint generated always as identity primary key,
	mail_message_id bigint not null references public.mail_messages (id) on delete cascade,
	file_name text not null check (char_length(file_name) between 1 and 300),
	content_type text not null check (char_length(content_type) between 1 and 200),
	size_bytes integer not null check (size_bytes >= 0),
	storage_path text not null unique check (char_length(storage_path) between 1 and 500)
);

create index mail_attachments_mail_message_id_idx on public.mail_attachments (mail_message_id);

alter table public.mail_attachments enable row level security;


-- ---------------------------------------------------------------------------------------------------
-- 2. The topic of a mail
-- ---------------------------------------------------------------------------------------------------

-- Sets the topic from the [Topic] in the subject, whoever writes the mail (mail-sync or reply_to_message), so it is
-- worked out in one place. Upper or lower case does not matter.
create function private.set_mail_topic()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
	new.topic := case
		when new.subject ilike '%[help mee]%' then 'help_mee'
		when new.subject ilike '%[contact]%' then 'contact'
		when new.subject ilike '%[cons]%' then 'cons'
		when new.subject ilike '%[partners]%' then 'partners'
		when new.subject ilike '%[pers]%' then 'pers'
	end;

	return new;
end;
$$;

create trigger set_mail_topic
before insert or update of subject on public.mail_messages
for each row execute function private.set_mail_topic();


-- ---------------------------------------------------------------------------------------------------
-- 3. Sending a form
-- ---------------------------------------------------------------------------------------------------

-- Stores a form from the site. Security definer, because nobody has a grant to insert into form_messages: this is the
-- only way in, so every form passes these checks. `website` is the honeypot, a field people never see; a bot that
-- fills in every field fills it too, and then nothing is stored. The bot gets the same answer as a person, so it does
-- not learn that it was caught. Everything else that does not fit is refused with an error.
create function public.submit_form_message(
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

	insert into public.form_messages (topic, page, name, email, message)
	values (submit_form_message.topic, submit_form_message.page, clean_name, clean_email, clean_message);
end;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 4. Answering
-- ---------------------------------------------------------------------------------------------------

-- Answers a form or a mail from contact@ in one go: the answer is stored as a mail that waits for SMTP (mail-sync
-- sends it within a minute), and a form becomes handled, a mail read. A function, so both steps happen together or not
-- at all, and so the address and the subject come from the message itself and never from the browser. Give either
-- form_message_id or mail_id. Returns the id of the answer.
create function public.reply_to_message(
	form_message_id bigint default null,
	mail_id bigint default null,
	body text default null
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
	clean_body text := btrim(reply_to_message.body);
	form public.form_messages;
	original public.mail_messages;
	answer_id bigint;
begin
	if (select private.access_level('messages')) <> 'edit' then
		raise exception 'Only Berichten answers messages' using errcode = '42501';
	end if;

	if (reply_to_message.form_message_id is null) = (reply_to_message.mail_id is null) then
		raise exception 'Give a form or a mail to answer' using errcode = '22023';
	end if;

	if clean_body is null or char_length(clean_body) not between 1 and 20000 then
		raise exception 'An answer is 1 to 20000 characters' using errcode = '22023';
	end if;

	if reply_to_message.form_message_id is not null then
		select * into form from public.form_messages where id = reply_to_message.form_message_id;

		if form.id is null then
			raise exception 'No such form' using errcode = 'P0002';
		end if;

		insert into public.mail_messages (direction, from_address, to_address, subject, body, form_message_id, sent_by)
		values (
			'out',
			'contact@dutchanimecommunity.nl',
			form.email,
			'[' || case form.topic
				when 'contact' then 'Contact'
				when 'cons' then 'Cons'
				when 'partners' then 'Partners'
				when 'pers' then 'Pers'
				when 'help_mee' then 'Help mee'
			end || '] Je bericht aan Dutch Anime Community',
			clean_body,
			form.id,
			private.current_member_id()
		)
		returning id into answer_id;

		update public.form_messages set handled_at = now() where id = form.id and handled_at is null;

		return answer_id;
	end if;

	select * into original from public.mail_messages where id = reply_to_message.mail_id and direction = 'in';

	if original.id is null then
		raise exception 'No such mail' using errcode = 'P0002';
	end if;

	-- "Re: " once, also when the subject already has it, so a thread does not grow "Re: Re: Re:".
	insert into public.mail_messages (direction, from_address, to_address, subject, body, in_reply_to, reply_to_mail_id, sent_by)
	values (
		'out',
		'contact@dutchanimecommunity.nl',
		original.from_address,
		case when original.subject ~* '^re:' then original.subject else 'Re: ' || original.subject end,
		clean_body,
		original.message_id,
		original.id,
		private.current_member_id()
	)
	returning id into answer_id;

	update public.mail_messages set read_at = now() where id = original.id and read_at is null;

	return answer_id;
end;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 5. Fetching and sending, every minute
-- ---------------------------------------------------------------------------------------------------

create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron;

-- Asks mail-sync to send the waiting answers and fetch new mail. Reads the address and the secret key from Vault
-- itself, so the job needs nothing else; without them it does nothing.
create function private.request_mail_sync()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
	project_url text;
	secret_key text;
begin
	select decrypted_secret into project_url from vault.decrypted_secrets where name = 'supabase_url';
	select decrypted_secret into secret_key from vault.decrypted_secrets where name = 'supabase_secret_key';

	if project_url is null or secret_key is null then
		return;
	end if;

	perform net.http_post(
		url := project_url || '/functions/v1/mail-sync',
		headers := jsonb_build_object('Content-Type', 'application/json', 'apikey', secret_key),
		body := '{}'::jsonb
	);
end;
$$;

select cron.schedule('mail-sync', '* * * * *', 'select private.request_mail_sync()');


-- ---------------------------------------------------------------------------------------------------
-- 6. Policies and grants
-- ---------------------------------------------------------------------------------------------------

revoke all on table public.form_messages, public.mail_messages, public.mail_attachments
from public, anon, authenticated, service_role;

revoke all on function
	private.set_mail_topic(),
	public.submit_form_message(public.message_topic, text, text, text, text, text),
	public.reply_to_message(bigint, bigint, text),
	private.request_mail_sync()
from public, anon, authenticated, service_role;

-- The forms of the site are for everyone, also without an account.
grant execute on function public.submit_form_message(public.message_topic, text, text, text, text, text) to anon, authenticated;
-- The function itself checks for access to Berichten.
grant execute on function public.reply_to_message(bigint, bigint, text) to authenticated;

-- form_messages: only Berichten reads them; it marks one handled (or open again) and removes one, such as spam.
create policy "Berichten reads forms"
on public.form_messages for select
to authenticated
using ((select private.access_level('messages')) <> 'none');

create policy "Berichten marks forms handled"
on public.form_messages for update
to authenticated
using ((select private.access_level('messages')) = 'edit')
with check ((select private.access_level('messages')) = 'edit');

create policy "Berichten removes forms"
on public.form_messages for delete
to authenticated
using ((select private.access_level('messages')) = 'edit');

grant select, delete on public.form_messages to authenticated;
grant update (handled_at) on public.form_messages to authenticated;

-- mail_messages: only Berichten reads them, and marks mail read or archived. Mail is only written by mail-sync and
-- reply_to_message(), never straight from the browser, so nobody can send as contact@ to an address of their choice.
create policy "Berichten reads mail"
on public.mail_messages for select
to authenticated
using ((select private.access_level('messages')) <> 'none');

create policy "Berichten marks mail read or archived"
on public.mail_messages for update
to authenticated
using ((select private.access_level('messages')) = 'edit' and direction = 'in')
with check ((select private.access_level('messages')) = 'edit' and direction = 'in');

grant select on public.mail_messages to authenticated;
grant update (read_at, archived_at) on public.mail_messages to authenticated;

-- mail_attachments: only Berichten reads them.
create policy "Berichten reads attachments"
on public.mail_attachments for select
to authenticated
using ((select private.access_level('messages')) <> 'none');

grant select on public.mail_attachments to authenticated;

-- mail-sync works with the secret key (service_role): it stores new mail with its attachments and marks answers sent.
grant select, insert on public.mail_messages to service_role;
grant update (message_id, sent_at, send_error) on public.mail_messages to service_role;
grant insert on public.mail_attachments to service_role;


-- ---------------------------------------------------------------------------------------------------
-- 7. Attachments
-- ---------------------------------------------------------------------------------------------------

-- The files that came with a mail. Private: an invoice shows addresses and amounts. The dashboard downloads one only
-- for the Oyabun, such as an invoice for Geld › Kosten. mail-sync uploads with the secret key, which Storage lets
-- through without a policy.
insert into storage.buckets (id, name, public, file_size_limit)
values ('mail', 'mail', false, 10485760);

create policy "Berichten reads mail attachments"
on storage.objects for select
to authenticated
using (bucket_id = 'mail' and (select private.access_level('messages')) <> 'none');

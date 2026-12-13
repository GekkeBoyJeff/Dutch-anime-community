-- An answer from "Berichten" with formatting and files. Until now an answer was plain text with a closing under it. Now:
--
--   - mail_messages.html: an answer's text with its bold, italic and links, as the answer field wrote it. body stays the
--     plain text: the search, the preview in the list and the text part of the mail. mail-sync cleans the HTML again
--     before it sends it under DAC's name.
--   - the private Storage bucket mail-answer-files holds the files of an answer from the moment it is written until
--     mail-sync has sent it and put it in the mailbox's Sent folder. From then on a file is a part of the mail in Sent,
--     opened from the mailbox like the file of any mail (the Edge Function mail-attachment), and leaves the bucket. Each
--     member uploads into a folder of their own (<member id>/<random name>) while they answer mail or forms.
--   - mail_attachments: a file is either a part of a mail on the mail server (part) or, for an answer not sent yet, a
--     file in that bucket (storage_path).
--   - reply_to_message() stores the HTML and adds the files: each one the caller uploaded, at most 10, at most 20 MB
--     together (a file at most 10 MB, the bucket's limit).
--   - list_expired_files() also names an upload in that bucket that no file of an answer points at after a day: an
--     answer that was never stored, or a file mail-sync already put in Sent. remove-expired-files removes it.


-- ---------------------------------------------------------------------------------------------------
-- 1. The HTML of an answer
-- ---------------------------------------------------------------------------------------------------

-- Simple HTML (<br>, <strong>, <em>, <a href>), null for an answer without it. The table's select grant covers the new
-- column, for the browser and for mail-sync.
alter table public.mail_messages add column html text check (char_length(html) <= 200000);


-- ---------------------------------------------------------------------------------------------------
-- 2. The files of an answer not sent yet
-- ---------------------------------------------------------------------------------------------------

-- Private: a file of an answer is for the people in the conversation. Any kind of file, up to 10 MB.
insert into storage.buckets (id, name, public, file_size_limit)
values ('mail-answer-files', 'mail-answer-files', false, 10485760);

-- A file is a part of a mail on the server, or a file in the bucket while its answer is not in Sent yet; never both.
alter table public.mail_attachments
	alter column part drop not null,
	add column storage_path text unique check (char_length(storage_path) between 1 and 500),
	add constraint mail_attachments_part_or_storage_path check ((part is null) <> (storage_path is null));

-- Adds the files of a new answer: each one the signed-in member uploaded into their own folder of mail-answer-files, at
-- most 10, at most 20 MB together. The size and the type come from the bucket, which measured the upload. Called only
-- by reply_to_message() right after it stored the answer, in the same transaction, so a file that is refused stores no
-- answer either. It runs with the rights of its caller: reply_to_message() already runs as the owner, and nobody else
-- may call it.
create function private.add_answer_files(answer_id bigint, files jsonb)
returns void
language plpgsql
set search_path = ''
as $$
declare
	answer_file jsonb;
	file_path text;
	uploaded storage.objects;
	file_size bigint;
	total_size bigint := 0;
begin
	if jsonb_typeof(add_answer_files.files) is distinct from 'array' then
		raise exception 'The files of an answer are a list' using errcode = '22023';
	end if;

	if jsonb_array_length(add_answer_files.files) > 10 then
		raise exception 'An answer has at most 10 files' using errcode = '22023';
	end if;

	for answer_file in select value from jsonb_array_elements(add_answer_files.files) loop
		file_path := answer_file ->> 'path';

		-- Only a file from the caller's own folder: nobody sends a file someone else uploaded.
		if split_part(file_path, '/', 1) is distinct from private.current_member_id()::text then
			raise exception 'Only a file you uploaded goes with your answer' using errcode = '42501';
		end if;

		select * into uploaded from storage.objects where bucket_id = 'mail-answer-files' and name = file_path;

		if uploaded.id is null then
			raise exception 'No such file' using errcode = '22023';
		end if;

		file_size := coalesce((uploaded.metadata ->> 'size')::bigint, 0);
		total_size := total_size + file_size;

		if total_size > 20971520 then
			raise exception 'The files of an answer are at most 20 MB together' using errcode = '22023';
		end if;

		insert into public.mail_attachments (mail_message_id, file_name, content_type, size_bytes, storage_path)
		values (
			add_answer_files.answer_id,
			left(btrim(answer_file ->> 'file_name'), 300),
			left(coalesce(nullif(uploaded.metadata ->> 'mimetype', ''), 'application/octet-stream'), 200),
			file_size,
			file_path
		);
	end loop;
end;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 3. Answering with formatting and files
-- ---------------------------------------------------------------------------------------------------

-- Answers a form or a mail conversation in one go, as migration link_conversations_to_forms has it, and stores the HTML
-- of the answer and its files. New parameters change the function's signature, so it is dropped and created again, with its
-- grants.
drop function public.reply_to_message(bigint, bigint, text, text);

create function public.reply_to_message(
	form_message_id bigint default null,
	conversation_id bigint default null,
	body text default null,
	closing text default null,
	html text default null,
	files jsonb default '[]'
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
	clean_body text := btrim(reply_to_message.body);
	clean_closing text := nullif(btrim(reply_to_message.closing), '');
	clean_html text := nullif(btrim(reply_to_message.html), '');
	form public.form_messages;
	conversation public.mail_conversations;
	answered public.mail_messages;
	answer_subject text;
	answer_references text[];
	answer_id bigint;
begin
	if (reply_to_message.form_message_id is null) = (reply_to_message.conversation_id is null) then
		raise exception 'Give a form or a conversation to answer' using errcode = '22023';
	end if;

	if reply_to_message.form_message_id is not null then
		if not private.can_use_forms() then
			raise exception 'Only the Oyabun answers forms' using errcode = '42501';
		end if;

		select * into form from public.form_messages where id = reply_to_message.form_message_id;

		if form.id is null then
			raise exception 'No such form' using errcode = 'P0002';
		end if;

		answer_subject := '[' || case form.topic
			when 'contact' then 'Contact'
			when 'cons' then 'Cons'
			when 'partners' then 'Partners'
			when 'pers' then 'Pers'
			when 'help_mee' then 'Help mee'
		end || '] Je bericht aan Dutch Anime Community';

		select conversation_row.* into conversation
		from public.mail_conversations as conversation_row
		where conversation_row.form_message_id = form.id;
	else
		select * into conversation from public.mail_conversations where id = reply_to_message.conversation_id;

		if conversation.id is null then
			raise exception 'No such conversation' using errcode = 'P0002';
		end if;

		-- The conversation of a form is answered as that form, by the Oyabun in "Formulieren", never as mail of contact@.
		if conversation.form_message_id is not null then
			raise exception 'The conversation of a form is answered as the form' using errcode = '42501';
		end if;

		if not private.can_use_mailbox(conversation.mailbox_id) then
			raise exception 'Only who may use the mailbox answers its mail' using errcode = '42501';
		end if;

		-- "Re: " once, also when the subject already has it, so a thread does not grow "Re: Re: Re:".
		answer_subject := case when conversation.subject ~* '^re:' then conversation.subject else 'Re: ' || conversation.subject end;
	end if;

	if clean_body is null or char_length(clean_body) not between 1 and 20000 then
		raise exception 'An answer is 1 to 20000 characters' using errcode = '22023';
	end if;

	if char_length(clean_closing) > 2500 then
		raise exception 'A closing is at most 2500 characters' using errcode = '22023';
	end if;

	if char_length(clean_html) > 200000 then
		raise exception 'The HTML of an answer is at most 200000 characters' using errcode = '22023';
	end if;

	if conversation.id is null then
		insert into public.mail_conversations (mailbox_id, subject, contact_address, contact_name, form_message_id)
		select mailbox.id, answer_subject, form.email, form.name, form.id
		from public.mailboxes as mailbox
		where mailbox.address = 'contact@dutchanimecommunity.nl'
		returning * into conversation;
	end if;

	select * into answered
	from public.mail_messages as mail
	where mail.conversation_id = conversation.id and mail.direction = 'in'
	order by mail.sent_or_received_at desc, mail.id desc
	limit 1;

	-- The References of an answer: the chain of the mail it answers (its References, or else its In-Reply-To), then
	-- that mail itself. Empty when nothing came in yet, such as the first answer to a form.
	answer_references := case
		when answered.id is null then '{}'
		when cardinality(answered.reference_ids) > 0 then answered.reference_ids
		else array_remove(array[answered.in_reply_to], null)
	end || array_remove(array[answered.message_id], null);

	insert into public.mail_messages (
		direction,
		mailbox_id,
		conversation_id,
		from_address,
		to_address,
		subject,
		body,
		closing,
		html,
		in_reply_to,
		reference_ids,
		form_message_id,
		reply_to_mail_id,
		sent_by
	)
	values (
		'out',
		conversation.mailbox_id,
		conversation.id,
		(select address from public.mailboxes where id = conversation.mailbox_id),
		conversation.contact_address,
		answer_subject,
		clean_body,
		clean_closing,
		clean_html,
		answered.message_id,
		answer_references,
		form.id,
		answered.id,
		private.current_member_id()
	)
	returning id into answer_id;

	perform private.add_answer_files(answer_id, reply_to_message.files);

	update public.mail_messages as mail
	set read_at = now()
	where mail.conversation_id = conversation.id and mail.direction = 'in' and mail.read_at is null;

	if form.id is not null then
		update public.form_messages set read_at = now() where id = form.id and read_at is null;
	end if;

	return answer_id;
end;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 4. Uploads that no answer took
-- ---------------------------------------------------------------------------------------------------

-- RPC for remove-expired-files only (service role): the files past their period that still exist, read from
-- storage.objects so a night that failed halfway simply finds the rest again. Receipts of paid or rejected claims and of
-- costs two years after their money year (a claim's money year is its receipt date, a cost's the day it was spent), as
-- long as no row still inside its period points at the same file; every banner in the folder of a member without a site
-- account (only a signed-in member can upload one); every file of a convention's documents older than a day that no
-- document points at; and every upload for an answer older than a day that no file of an answer points at. The same as
-- migration remove_files_of_removed_documents has it, with the last part added; create or replace keeps its grants.
create or replace function public.list_expired_files()
returns table (bucket text, path text)
language sql
stable
security definer
set search_path = ''
as $$
	select object.bucket_id, object.name
	from storage.objects as object
	where object.bucket_id = 'receipts'
		and object.name in (
			select claim.receipt_path
			from public.expense_claims as claim
			where claim.status in ('paid', 'rejected') and claim.receipt_date < private.receipts_kept_from()
			union
			select cost.receipt_path
			from public.costs as cost
			where cost.spent_on < private.receipts_kept_from()
		)
		-- A cost made from a claim shares its receipt: the file stays while any row that still keeps it points at it.
		and not exists (
			select 1
			from public.expense_claims as claim
			where claim.receipt_path = object.name
				and (claim.status not in ('paid', 'rejected') or claim.receipt_date >= private.receipts_kept_from())
		)
		and not exists (
			select 1
			from public.costs as cost
			where cost.receipt_path = object.name and cost.spent_on >= private.receipts_kept_from()
		)
	union all
	select object.bucket_id, object.name
	from storage.objects as object
	where object.bucket_id = 'card-banners'
		and not exists (
			select 1
			from public.members as member
			where member.id::text = split_part(object.name, '/', 1) and member.auth_user_id is not null
		)
	union all
	select object.bucket_id, object.name
	from storage.objects as object
	where object.bucket_id = 'convention-documents'
		and object.created_at < now() - interval '1 day'
		and not exists (
			select 1
			from public.convention_documents as document
			where document.storage_path = object.name
		)
	union all
	select object.bucket_id, object.name
	from storage.objects as object
	where object.bucket_id = 'mail-answer-files'
		and object.created_at < now() - interval '1 day'
		and not exists (
			select 1
			from public.mail_attachments as attachment
			where attachment.storage_path = object.name
		);
$$;


-- ---------------------------------------------------------------------------------------------------
-- 5. Policies and grants
-- ---------------------------------------------------------------------------------------------------

revoke all on function
	private.add_answer_files(bigint, jsonb),
	public.reply_to_message(bigint, bigint, text, text, text, jsonb)
from public, anon, authenticated, service_role;

-- The function itself checks who answers what; add_answer_files() runs only inside it.
grant execute on function public.reply_to_message(bigint, bigint, text, text, text, jsonb) to authenticated;

-- mail-sync (the secret key) reads the files of the answers it sends, and once an answer is in Sent turns each file of
-- it into its part there.
grant select on public.mail_attachments to service_role;
grant update (part, storage_path) on public.mail_attachments to service_role;

-- A member who answers uploads into their own folder and reads what they uploaded; whoever may read a file of an answer
-- (its row, under the caller's own policies on mail_attachments) reads its file. Nothing is removed from the browser:
-- an upload of an answer that was never stored goes with the nightly clean-up, and mail-sync removes the rest with the
-- secret key, so no file of an answer that waits to be sent can go.
create policy "Who answers uploads files into their own folder"
on storage.objects for insert
to authenticated
with check (
	bucket_id = 'mail-answer-files'
	and (storage.foldername(name))[1] = (select private.current_member_id())::text
	and (select private.can_answer_mail())
);

create policy "Who answers reads their uploads and the files of answers"
on storage.objects for select
to authenticated
using (
	bucket_id = 'mail-answer-files'
	and (
		(
			(storage.foldername(name))[1] = (select private.current_member_id())::text
			and (select private.can_answer_mail())
		)
		or exists (
			select 1
			from public.mail_attachments as attachment
			where attachment.storage_path = objects.name
		)
	)
);

-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.add_answer_files (
  answer_id bigint,
  files     jsonb
)
  RETURNS void
  LANGUAGE plpgsql
  SET search_path TO ''
  AS $function$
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
$function$;

COMMENT ON FUNCTION private.add_answer_files(bigint,jsonb) IS 'Adds the files of a new answer: each one the signed-in member uploaded into their own folder of mail-answer-files, with the size the bucket keeps for the upload and the type the file was uploaded with, never a size or type given in the call. It runs with the rights of its caller: only reply_to_message() and send_new_mail() call it, as their owner, and no role may execute it.';
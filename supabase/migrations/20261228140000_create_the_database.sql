-- The structure of the database as the 185 migrations up to 20261228140000 left it, in one file; the rows a new
-- database needs are in the next file. Everything after the three lines below was written by
-- `supabase migration squash` (CLI 2.109.1). How the database is now is easier to read in supabase/database/; the 185
-- files, each with what it changed and why, are in git under the tag migrations-before-squash.
--
-- Supabase gives a new table, sequence or function in public some privileges for anon, authenticated and service_role
-- by itself (the default privileges of the role postgres). The migrations took those away object by object; this file
-- grants those roles only what each object must have and never takes a privilege away from them, so it switches the
-- defaults off first. The default privileges at the end of this file put them back as they were, so a migration after
-- this one starts from the same defaults as before.
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated, service_role;
alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated, service_role;
alter default privileges for role postgres in schema public revoke all on functions from anon, authenticated, service_role;




SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;


CREATE EXTENSION IF NOT EXISTS "pg_cron" WITH SCHEMA "pg_catalog";






CREATE EXTENSION IF NOT EXISTS "pg_net" WITH SCHEMA "extensions";






CREATE SCHEMA IF NOT EXISTS "private";


ALTER SCHEMA "private" OWNER TO "postgres";


COMMENT ON SCHEMA "private" IS 'The helpers of the policies and triggers, and the tables no client may reach. It is not one of the schemas the Data API exposes, so nobody calls a function here over HTTP; authenticated and service_role have USAGE only so their policies and functions can call the helpers from inside the database, and anon has none.';



COMMENT ON SCHEMA "public" IS 'standard public schema';



CREATE EXTENSION IF NOT EXISTS "pg_stat_statements" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "pgcrypto" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "supabase_vault" WITH SCHEMA "vault";






CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA "extensions";






CREATE TYPE "public"."access" AS ENUM (
    'none',
    'read',
    'edit'
);


ALTER TYPE "public"."access" OWNER TO "postgres";


CREATE TYPE "public"."card_photo" AS ENUM (
    'discord',
    'amelia',
    'amelia_waving',
    'amelia_hugging',
    'amelia_peeking',
    'amelia_drinking',
    'amelia_painting',
    'amelia_picnicking',
    'amelia_christmas'
);


ALTER TYPE "public"."card_photo" OWNER TO "postgres";


CREATE TYPE "public"."member_rank" AS ENUM (
    'member',
    'stand_staff',
    'event_manager',
    'trial_yakuza',
    'yakuza',
    'head_yakuza',
    'oyabun'
);


ALTER TYPE "public"."member_rank" OWNER TO "postgres";


CREATE TYPE "public"."card_scan" AS (
	"is_counted" boolean,
	"member_id" bigint,
	"scanned_on" "date",
	"scanned_at" timestamp with time zone,
	"visits" integer,
	"name" "text",
	"handle" "text",
	"photo_url" "text",
	"favourite_anime" "text",
	"rank" "public"."member_rank",
	"is_banned" boolean,
	"banned_since" "date"
);


ALTER TYPE "public"."card_scan" OWNER TO "postgres";


CREATE TYPE "public"."card_step" AS ENUM (
    'name',
    'photo',
    'anime',
    'about',
    'notifications'
);


ALTER TYPE "public"."card_step" OWNER TO "postgres";


CREATE TYPE "public"."convention_colour" AS ENUM (
    'plum',
    'purple',
    'blue',
    'teal',
    'green',
    'yellow',
    'orange',
    'red'
);


ALTER TYPE "public"."convention_colour" OWNER TO "postgres";


CREATE TYPE "public"."cost_category" AS ENUM (
    'print',
    'material',
    'stand_rent',
    'travel',
    'transport',
    'prizes',
    'hosting'
);


ALTER TYPE "public"."cost_category" OWNER TO "postgres";


CREATE TYPE "public"."cost_paid_with" AS ENUM (
    'dac_account',
    'cash'
);


ALTER TYPE "public"."cost_paid_with" OWNER TO "postgres";


CREATE TYPE "public"."dashboard_module" AS ENUM (
    'start',
    'events',
    'cons',
    'apps',
    'members',
    'money',
    'content',
    'messages',
    'manage',
    'me'
);


ALTER TYPE "public"."dashboard_module" OWNER TO "postgres";


CREATE TYPE "public"."discord_action_kind" AS ENUM (
    'dm',
    'ban'
);


ALTER TYPE "public"."discord_action_kind" OWNER TO "postgres";


CREATE TYPE "public"."event_kind" AS ENUM (
    'online',
    'meetup',
    'con'
);


ALTER TYPE "public"."event_kind" OWNER TO "postgres";


CREATE TYPE "public"."event_status" AS ENUM (
    'concept',
    'published'
);


ALTER TYPE "public"."event_status" OWNER TO "postgres";


CREATE TYPE "public"."expense_claim_status" AS ENUM (
    'open',
    'approved',
    'rejected',
    'paid'
);


ALTER TYPE "public"."expense_claim_status" OWNER TO "postgres";


CREATE TYPE "public"."income_kind" AS ENUM (
    'kofi',
    'sale',
    'sponsor',
    'contribution',
    'other'
);


ALTER TYPE "public"."income_kind" OWNER TO "postgres";


CREATE TYPE "public"."internal_role" AS ENUM (
    'editor',
    'treasurer',
    'web_developer'
);


ALTER TYPE "public"."internal_role" OWNER TO "postgres";


CREATE TYPE "public"."link_kind" AS ENUM (
    'fight',
    'drove_away',
    'same_person',
    'other'
);


ALTER TYPE "public"."link_kind" OWNER TO "postgres";


CREATE TYPE "public"."mail_delivery_problem" AS ENUM (
    'delayed',
    'failed'
);


ALTER TYPE "public"."mail_delivery_problem" OWNER TO "postgres";


CREATE TYPE "public"."mail_direction" AS ENUM (
    'in',
    'out'
);


ALTER TYPE "public"."mail_direction" OWNER TO "postgres";


CREATE TYPE "public"."mail_folder_role" AS ENUM (
    'inbox',
    'archive',
    'sent',
    'trash'
);


ALTER TYPE "public"."mail_folder_role" OWNER TO "postgres";


CREATE TYPE "public"."message_topic" AS ENUM (
    'contact',
    'cons',
    'partners',
    'pers',
    'help_mee'
);


ALTER TYPE "public"."message_topic" OWNER TO "postgres";


CREATE TYPE "public"."notification_kind" AS ENUM (
    'events',
    'reminders',
    'waitlist',
    'surveys',
    'moderation',
    'expense_claims',
    'internal_roles',
    'content',
    'mail',
    'forms',
    'announcements'
);


ALTER TYPE "public"."notification_kind" OWNER TO "postgres";


CREATE TYPE "public"."page_version_status" AS ENUM (
    'draft',
    'waiting',
    'returned',
    'live',
    'replaced'
);


ALTER TYPE "public"."page_version_status" OWNER TO "postgres";


CREATE TYPE "public"."post_kind" AS ENUM (
    'news',
    'thank_you'
);


ALTER TYPE "public"."post_kind" OWNER TO "postgres";


CREATE TYPE "public"."post_status" AS ENUM (
    'draft',
    'published',
    'ended'
);


ALTER TYPE "public"."post_status" OWNER TO "postgres";


CREATE TYPE "public"."practical_part_icon" AS ENUM (
    'info',
    'door',
    'car',
    'clock',
    'plug',
    'gem',
    'warning'
);


ALTER TYPE "public"."practical_part_icon" OWNER TO "postgres";


CREATE TYPE "public"."signup_status" AS ENUM (
    'signed_up',
    'offered',
    'waitlist'
);


ALTER TYPE "public"."signup_status" OWNER TO "postgres";


CREATE TYPE "public"."supporter_tier" AS ENUM (
    'shatei',
    'kaikei',
    'kyoudai'
);


ALTER TYPE "public"."supporter_tier" OWNER TO "postgres";


CREATE TYPE "public"."survey_audience" AS ENUM (
    'everyone',
    'meetup_visitors',
    'staff',
    'scanned',
    'con_staff'
);


ALTER TYPE "public"."survey_audience" OWNER TO "postgres";


CREATE TYPE "public"."survey_fill_mode" AS ENUM (
    'anonymous',
    'discord_name',
    'account'
);


ALTER TYPE "public"."survey_fill_mode" OWNER TO "postgres";


CREATE TYPE "public"."survey_status" AS ENUM (
    'draft',
    'open',
    'closed'
);


ALTER TYPE "public"."survey_status" OWNER TO "postgres";


CREATE TYPE "public"."warn_colour" AS ENUM (
    'yellow',
    'red'
);


ALTER TYPE "public"."warn_colour" OWNER TO "postgres";


CREATE TYPE "public"."withdrawal_status" AS ENUM (
    'open',
    'kept',
    'removed'
);


ALTER TYPE "public"."withdrawal_status" OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."access_level"("target_module" "public"."dashboard_module") RETURNS "public"."access"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	select private.member_access_level(private.current_member_id(), target_module);
$$;


ALTER FUNCTION "private"."access_level"("target_module" "public"."dashboard_module") OWNER TO "postgres";


COMMENT ON FUNCTION "private"."access_level"("target_module" "public"."dashboard_module") IS 'The access the signed-in member has to one module, none when nobody is signed in. The RLS policies that go by module access ask this, so a change in module_access works at once, and authenticated may execute it because policies run as the signed-in member; rules that go by a role or a mailbox ask their own helper instead, such as is_web_developer() or can_use_mailbox(). Security definer so it may call member_access_level(), which no role may execute itself.';



CREATE OR REPLACE FUNCTION "private"."add_answer_files"("answer_id" bigint, "files" "jsonb") RETURNS "void"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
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


ALTER FUNCTION "private"."add_answer_files"("answer_id" bigint, "files" "jsonb") OWNER TO "postgres";


COMMENT ON FUNCTION "private"."add_answer_files"("answer_id" bigint, "files" "jsonb") IS 'Adds the files of a new answer: each one the signed-in member uploaded into their own folder of mail-answer-files, with the size the bucket keeps for the upload and the type the file was uploaded with, never a size or type given in the call. It runs with the rights of its caller: only reply_to_message() and send_new_mail() call it, as their owner, and no role may execute it.';



CREATE OR REPLACE FUNCTION "private"."announcement_audience"("ranks" "public"."member_rank"[], "internal_roles" "public"."internal_role"[]) RETURNS SETOF bigint
    LANGUAGE "sql" STABLE
    SET "search_path" TO ''
    AS $$
	select member.id
	from public.members as member
	where member.in_server
		and member.auth_user_id is not null
		and (
			member.rank = any (announcement_audience.ranks)
			or exists (
				select 1
				from public.member_internal_roles as held
				where held.member_id = member.id and held.internal_role = any (announcement_audience.internal_roles)
			)
		);
$$;


ALTER FUNCTION "private"."announcement_audience"("ranks" "public"."member_rank"[], "internal_roles" "public"."internal_role"[]) OWNER TO "postgres";


COMMENT ON FUNCTION "private"."announcement_audience"("ranks" "public"."member_rank"[], "internal_roles" "public"."internal_role"[]) IS 'The members a notification of the oyabun reaches: in the Discord server (members.in_server) and with an account, holding one of these ranks or one of these internal roles, each member once. The one rule both count_announcement_audience() and send_announcement() read, so the count is the send. Only those two call it, as their owner, so nobody else may execute it; it runs as that caller, who reads every member.';



CREATE OR REPLACE FUNCTION "private"."are_pictionary_hint_texts_short"("hints" "jsonb") RETURNS boolean
    LANGUAGE "sql" IMMUTABLE
    SET "search_path" TO ''
    AS $$
	select case
		when jsonb_typeof(hints) <> 'array' then true
		else not exists (
			select 1
			from jsonb_array_elements(hints) as hint (value)
			where char_length(btrim(hint.value ->> 'text')) > 60
				or (
					select count(*)
					from regexp_split_to_table(hint.value ->> 'text', '\s+') as word
					where word <> ''
				) > 6
		)
	end;
$$;


ALTER FUNCTION "private"."are_pictionary_hint_texts_short"("hints" "jsonb") OWNER TO "postgres";


COMMENT ON FUNCTION "private"."are_pictionary_hint_texts_short"("hints" "jsonb") IS 'Whether every text of the hints is short enough to read at a glance, for the check on pictionary_anime.hints. That check runs while someone at the stand saves hints, so it runs as that member and authenticated may execute it.';



CREATE OR REPLACE FUNCTION "private"."are_pictionary_hints_valid"("hints" "jsonb") RETURNS boolean
    LANGUAGE "sql" IMMUTABLE
    SET "search_path" TO ''
    AS $$
	select case
		when jsonb_typeof(hints) <> 'array' then false
		when jsonb_array_length(hints) not between 1 and 3 then false
		else not exists (
			select 1
			from jsonb_array_elements(hints) as hint (value)
			where case
				when jsonb_typeof(hint.value) <> 'object' then true
				when hint.value - 'kind' - 'text' <> '{}'::jsonb then true
				when jsonb_typeof(hint.value -> 'kind') is distinct from 'string' then true
				when jsonb_typeof(hint.value -> 'text') is distinct from 'string' then true
				else hint.value ->> 'kind' not in ('character', 'object', 'place', 'moment', 'creature', 'power')
					or hint.value ->> 'text' !~ '\S'
			end
		)
	end;
$$;


ALTER FUNCTION "private"."are_pictionary_hints_valid"("hints" "jsonb") OWNER TO "postgres";


COMMENT ON FUNCTION "private"."are_pictionary_hints_valid"("hints" "jsonb") IS 'Whether hints have the shape the game reads, for the check on pictionary_anime.hints. That check runs while someone at the stand saves hints, so it runs as that member and authenticated may execute it.';



CREATE OR REPLACE FUNCTION "private"."are_post_figures_valid"("figures" "jsonb") RETURNS boolean
    LANGUAGE "sql" IMMUTABLE
    SET "search_path" TO ''
    AS $$
	select case
		when jsonb_typeof(figures) <> 'array' then true
		else not exists (
			select 1
			from jsonb_array_elements(figures) as figure (value)
			where case
				when jsonb_typeof(figure.value) <> 'object' then true
				when figure.value - 'value' - 'label' <> '{}'::jsonb then true
				else jsonb_typeof(figure.value -> 'value') is distinct from 'string'
					or jsonb_typeof(figure.value -> 'label') is distinct from 'string'
			end
		)
	end;
$$;


ALTER FUNCTION "private"."are_post_figures_valid"("figures" "jsonb") OWNER TO "postgres";


COMMENT ON FUNCTION "private"."are_post_figures_valid"("figures" "jsonb") IS 'Whether the figures of a post have the shape the site and the post editor read, for the check on posts.figures. That check runs while an editor saves a post, so it runs as that member and authenticated may execute it.';



CREATE OR REPLACE FUNCTION "private"."are_survey_conditions_met"("answers" "jsonb", "conditions" "jsonb") RETURNS boolean
    LANGUAGE "sql" IMMUTABLE
    SET "search_path" TO ''
    AS $$
	select coalesce(bool_and(private.is_survey_condition_met(answers -> (condition.value ->> 'questionKey'), condition.value)), true)
	from jsonb_array_elements(coalesce(conditions, '[]')) as condition (value);
$$;


ALTER FUNCTION "private"."are_survey_conditions_met"("answers" "jsonb", "conditions" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."audit_action_module"("action" "text") RETURNS "public"."dashboard_module"
    LANGUAGE "sql" IMMUTABLE
    SET "search_path" TO ''
    AS $$
	select (case action
		when 'warn_given' then 'members'
		when 'warn_revoked' then 'members'
		when 'ban_given' then 'members'
		when 'ban_lifted' then 'members'
		when 'note_added' then 'members'
		when 'note_removed' then 'members'
		when 'link_added' then 'members'
		when 'link_removed' then 'members'
		when 'module_access_changed' then 'manage'
		when 'internal_role_granted' then 'manage'
		when 'internal_role_revoked' then 'manage'
		when 'expense_claim_paid' then 'money'
		when 'event_published' then 'events'
		when 'post_published' then 'content'
		when 'page_version_approved' then 'content'
		when 'survey_sent' then 'content'
		when 'announcement_sent' then 'apps'
	end)::public.dashboard_module;
$$;


ALTER FUNCTION "private"."audit_action_module"("action" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."banned_since"("target_member" bigint) RETURNS "date"
    LANGUAGE "sql" STABLE
    SET "search_path" TO ''
    AS $$
	select (created_at at time zone 'Europe/Amsterdam')::date
	from public.bans
	where member_id = target_member and lifted_at is null;
$$;


ALTER FUNCTION "private"."banned_since"("target_member" bigint) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."block_stretches"("block_ids" bigint[]) RETURNS TABLE("starts_at" timestamp with time zone, "ends_at" timestamp with time zone)
    LANGUAGE "sql" STABLE
    SET "search_path" TO ''
    AS $$
	with ordered as (
		select block.day_id, block.starts_at, block.ends_at,
			lag(block.ends_at) over (partition by block.day_id order by block.starts_at) as previous_end
		from public.blocks as block
		where block.id = any (block_ids)
	),
	numbered as (
		select ordered.*,
			count(*) filter (where previous_end is distinct from ordered.starts_at)
				over (partition by day_id order by ordered.starts_at) as stretch
		from ordered
	)
	select min(numbered.starts_at), max(numbered.ends_at)
	from numbered
	group by day_id, stretch
	order by 1;
$$;


ALTER FUNCTION "private"."block_stretches"("block_ids" bigint[]) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."build_at_night"("moment" timestamp with time zone DEFAULT "now"()) RETURNS boolean
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
begin
	if extract(hour from moment at time zone 'Europe/Amsterdam') <> 4 then
		return false;
	end if;

	perform private.request_deploy();

	return true;
end;
$$;


ALTER FUNCTION "private"."build_at_night"("moment" timestamp with time zone) OWNER TO "postgres";

SET default_tablespace = '';

SET default_table_access_method = "heap";


CREATE TABLE IF NOT EXISTS "public"."mail_messages" (
    "id" bigint NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "direction" "public"."mail_direction" NOT NULL,
    "topic" "public"."message_topic",
    "message_id" "text",
    "in_reply_to" "text",
    "imap_uid" bigint,
    "from_address" "text" NOT NULL,
    "from_name" "text",
    "to_address" "text" NOT NULL,
    "subject" "text" DEFAULT ''::"text" NOT NULL,
    "body" "text" DEFAULT ''::"text" NOT NULL,
    "sent_or_received_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "read_at" timestamp with time zone,
    "sent_at" timestamp with time zone,
    "send_error" "text",
    "form_message_id" bigint,
    "reply_to_mail_id" bigint,
    "sent_by" bigint,
    "mailbox_id" bigint NOT NULL,
    "conversation_id" bigint NOT NULL,
    "reference_ids" "text"[] DEFAULT '{}'::"text"[] NOT NULL,
    "folder_id" bigint,
    "is_seen_on_server" boolean,
    "has_no_sent_copy" boolean DEFAULT false NOT NULL,
    "closing" "text",
    "html" "text",
    "delivery_problem" "public"."mail_delivery_problem",
    "delivery_note" "text",
    "cc_addresses" "text"[] DEFAULT '{}'::"text"[] NOT NULL,
    "bcc_addresses" "text"[] DEFAULT '{}'::"text"[] NOT NULL,
    CONSTRAINT "mail_messages_bcc_addresses_check" CHECK (("cardinality"("bcc_addresses") <= 20)),
    CONSTRAINT "mail_messages_bcc_only_out" CHECK ((("direction" = 'out'::"public"."mail_direction") OR ("cardinality"("bcc_addresses") = 0))),
    CONSTRAINT "mail_messages_body_check" CHECK (("char_length"("body") <= 200000)),
    CONSTRAINT "mail_messages_cc_addresses_check" CHECK (("cardinality"("cc_addresses") <= 50)),
    CONSTRAINT "mail_messages_closing_check" CHECK (("char_length"("closing") <= 2500)),
    CONSTRAINT "mail_messages_delivery_note_check" CHECK (("char_length"("delivery_note") <= 1000)),
    CONSTRAINT "mail_messages_from_address_check" CHECK ((("char_length"("from_address") >= 3) AND ("char_length"("from_address") <= 320))),
    CONSTRAINT "mail_messages_from_name_check" CHECK (("char_length"("from_name") <= 200)),
    CONSTRAINT "mail_messages_html_check" CHECK (("char_length"("html") <= 200000)),
    CONSTRAINT "mail_messages_in_reply_to_check" CHECK (("char_length"("in_reply_to") <= 1000)),
    CONSTRAINT "mail_messages_message_id_check" CHECK (("char_length"("message_id") <= 1000)),
    CONSTRAINT "mail_messages_reference_ids_check" CHECK (("cardinality"("reference_ids") <= 100)),
    CONSTRAINT "mail_messages_send_error_check" CHECK (("char_length"("send_error") <= 1000)),
    CONSTRAINT "mail_messages_subject_check" CHECK (("char_length"("subject") <= 1000)),
    CONSTRAINT "mail_messages_to_address_check" CHECK ((("char_length"("to_address") >= 3) AND ("char_length"("to_address") <= 320)))
);


ALTER TABLE "public"."mail_messages" OWNER TO "postgres";


COMMENT ON TABLE "public"."mail_messages" IS 'The mail of DAC''s mailboxes, read by whoever may use the mailbox, who only marks what came in read or unread (the column grant). There is no insert grant for the browser: mail-sync (the secret key) stores what the mail server holds, and reply_to_message() and send_new_mail() write an answer only for whoever may answer it.';



CREATE OR REPLACE FUNCTION "private"."build_mail_answer_json"("answer" "public"."mail_messages") RETURNS "jsonb"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	select jsonb_build_object(
		'id', answer.id,
		'to_address', answer.to_address,
		'cc_addresses', to_jsonb(answer.cc_addresses),
		'bcc_addresses', to_jsonb(answer.bcc_addresses),
		'subject', answer.subject,
		'body', answer.body,
		'html', answer.html,
		'closing', answer.closing,
		'in_reply_to', answer.in_reply_to,
		'reference_ids', to_jsonb(answer.reference_ids),
		'message_id', answer.message_id,
		'sent_or_received_at', answer.sent_or_received_at,
		'files', coalesce((
			select jsonb_agg(jsonb_build_object(
				'id', file.id,
				'file_name', file.file_name,
				'content_type', file.content_type,
				'storage_path', file.storage_path
			) order by file.id)
			from public.mail_attachments as file
			where file.mail_message_id = answer.id
		), '[]')
	);
$$;


ALTER FUNCTION "private"."build_mail_answer_json"("answer" "public"."mail_messages") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."can_answer_mail"() RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	select private.can_use_forms()
		or private.is_web_developer()
		or (
			private.may_hold_mailbox(private.current_member_id())
			and exists (select 1 from public.mailbox_holders as holder where holder.member_id = private.current_member_id())
		);
$$;


ALTER FUNCTION "private"."can_answer_mail"() OWNER TO "postgres";


COMMENT ON FUNCTION "private"."can_answer_mail"() IS 'Whether the signed-in member answers mail or forms: who may use the forms, every web developer, and whoever holds a mailbox while they may hold one. It decides who uploads the files of an answer into their own folder of mail-answer-files, and who reads the contacts of the cons through list_mail_organisations().';



CREATE OR REPLACE FUNCTION "private"."can_delete_notes"() RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	select coalesce(private.current_rank() in ('head_yakuza', 'oyabun'), false) or private.is_web_developer();
$$;


ALTER FUNCTION "private"."can_delete_notes"() OWNER TO "postgres";


COMMENT ON FUNCTION "private"."can_delete_notes"() IS 'Whether the signed-in member deletes notes for good instead of archiving them: a head yakuza, the oyabun or a web developer, except a note about themselves, which they only archive (remove_member_note()). They alone also read archived notes, as long as they may open Leden (the select policy on member_notes).';



CREATE OR REPLACE FUNCTION "private"."can_scan"("target_event" bigint) RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	select exists (
		select 1
		from public.events as event
		where event.id = target_event
			and event.status = 'published'
			and (
				(
					event.kind = 'con'
					and private.con_day_at(event.id, now()) is not null
					and (private.access_level('apps') = 'edit' or private.is_con_staff(event.id))
				)
				or (
					event.kind = 'meetup'
					and (now() at time zone 'Europe/Amsterdam')::date
						between (event.starts_at at time zone 'Europe/Amsterdam')::date
						and (coalesce(event.ends_at, event.starts_at) at time zone 'Europe/Amsterdam')::date
					and (private.access_level('apps') = 'edit' or private.access_level('events') = 'edit')
				)
			)
	);
$$;


ALTER FUNCTION "private"."can_scan"("target_event" bigint) OWNER TO "postgres";


COMMENT ON FUNCTION "private"."can_scan"("target_event" bigint) IS 'Whether the signed-in member may scan at an event now: at a published con on one of its days, for whoever may change Apps or is on the con''s staff; at a published meetup from its first to its last day, for whoever may change Apps or the event team. The functions of the scanner ask it, and count, show or take back nothing for anyone else.';



CREATE OR REPLACE FUNCTION "private"."can_see_con"("target_event" bigint) RETURNS boolean
    LANGUAGE "sql" STABLE
    SET "search_path" TO ''
    AS $$
	select private.access_level('events') = 'edit' or private.is_con_staff(target_event);
$$;


ALTER FUNCTION "private"."can_see_con"("target_event" bigint) OWNER TO "postgres";


COMMENT ON FUNCTION "private"."can_see_con"("target_event" bigint) IS 'Whether the signed-in member may see the staff, roster and packing list of a con: the event team (edit access to Evenementen), or the con''s own staff. The policies of the roster ask it as the signed-in member.';



CREATE OR REPLACE FUNCTION "private"."can_send_announcements"() RETURNS boolean
    LANGUAGE "sql" STABLE
    SET "search_path" TO ''
    AS $$
	select coalesce(private.current_rank() = 'oyabun', false);
$$;


ALTER FUNCTION "private"."can_send_announcements"() OWNER TO "postgres";


COMMENT ON FUNCTION "private"."can_send_announcements"() IS 'Whether the signed-in member may send a notification of their own to everyone or to roles (send_announcement()) and count who it reaches (count_announcement_audience()): the oyabun alone, because it reaches every member at once. Only those two call it, as their owner, so nobody else may execute it; it runs as that caller and reads the rank through current_rank().';



CREATE OR REPLACE FUNCTION "private"."can_use_forms"() RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	select private.may_use_forms(private.current_member_id());
$$;


ALTER FUNCTION "private"."can_use_forms"() OWNER TO "postgres";


COMMENT ON FUNCTION "private"."can_use_forms"() IS 'Whether the signed-in member may use the forms of the site (may_use_forms()): the oyabun alone. The policies on forms and their conversations ask it as the signed-in member.';



CREATE OR REPLACE FUNCTION "private"."can_use_mailbox"("target_mailbox_id" bigint) RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	select private.is_web_developer() or (
		private.may_hold_mailbox(private.current_member_id())
		and exists (
			select 1
			from public.mailbox_holders as holder
			where holder.mailbox_id = target_mailbox_id and holder.member_id = private.current_member_id()
		)
	);
$$;


ALTER FUNCTION "private"."can_use_mailbox"("target_mailbox_id" bigint) OWNER TO "postgres";


COMMENT ON FUNCTION "private"."can_use_mailbox"("target_mailbox_id" bigint) IS 'Whether the signed-in member may read, answer and archive the mail of a mailbox: a holder while they may hold a mailbox, and every web developer. The policies on mailboxes, their folders, conversations and mail ask it as the signed-in member; the conversations of forms and their mail are also open to who may use the forms (can_use_forms()). A conversation of a form belongs to its form: through the mailbox it is read, but not answered, archived or deleted, because it is answered as the form and is removed with it.';



CREATE OR REPLACE FUNCTION "private"."cancel_signups_of_deleted_account"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	freed_event bigint;
begin
	for freed_event in
		select signup.event_id
		from public.signups as signup
		join public.events as event on event.id = signup.event_id
		where signup.member_id = new.id
			and (event.is_weekly or coalesce(event.ends_at, event.starts_at) >= now())
		order by signup.event_id
	loop
		perform 1 from public.events where id = freed_event for update;
		delete from public.signups where event_id = freed_event and member_id = new.id;
		perform private.fill_open_spots(freed_event);
	end loop;
	return new;
end;
$$;


ALTER FUNCTION "private"."cancel_signups_of_deleted_account"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."check_mail_text"("body" "text", "closing" "text", "html" "text") RETURNS "void"
    LANGUAGE "plpgsql" IMMUTABLE
    SET "search_path" TO ''
    AS $$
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
$$;


ALTER FUNCTION "private"."check_mail_text"("body" "text", "closing" "text", "html" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."check_page_version_change"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	page public.pages;
begin
	select * into page from public.pages where id = new.page_id;

	if tg_op = 'INSERT' then
		new.title := coalesce(new.title, left(page.title, 40));
		new.path := coalesce(new.path, page.path);
		new.description := coalesce(new.description, page.description);
		new.share_image_path := coalesce(new.share_image_path, page.share_image_path);
		new.is_visible := coalesce(new.is_visible, page.is_visible);
	end if;

	if (page.path = '/') <> (new.path = '/') or (new.path = '/' and not new.is_visible) then
		raise exception 'Home stays at / and on the site, and only Home is there'
			using errcode = 'check_violation';
	end if;

	if new.path = '/' and (new.navigation is null or new.footer is null) then
		raise exception 'Home holds the menu bar and the footer that every other page follows'
			using errcode = 'check_violation';
	end if;

	if exists (select 1 from jsonb_array_elements(new.blocks) as listed (block) where not private.is_block_shape(block))
		or (select count(distinct block ->> 'id') from jsonb_array_elements(new.blocks) as listed (block)) <> jsonb_array_length(new.blocks) then
		raise exception 'Every block has its own id, the name of a block and its props'
			using errcode = 'check_violation';
	end if;

	-- React writes the text under this key into the page as HTML, and a block hands its stored props to the page's
	-- elements. A script stored there would run in the preview with the web developer's session, before approval. In
	-- the text of the blocks a key is always in quotes; inside a string value the quotes are escaped, so a sentence
	-- that mentions the word passes. The menu bar and the footer are props too.
	if position('"dangerouslySetInnerHTML"' in new.blocks::text) > 0
		or position('"dangerouslySetInnerHTML"' in coalesce(new.navigation::text, '')) > 0
		or position('"dangerouslySetInnerHTML"' in coalesce(new.footer::text, '')) > 0 then
		raise exception 'A block holds no raw HTML'
			using errcode = 'check_violation';
	end if;

	if private.has_unsafe_link(new.blocks)
		or private.has_unsafe_link(coalesce(new.navigation, '{}'::jsonb))
		or private.has_unsafe_link(coalesce(new.footer, '{}'::jsonb)) then
		raise exception 'A link in a block must start with https://, http://, /, # or mailto:'
			using errcode = 'check_violation';
	end if;

	new.edited_by := coalesce(private.current_member_id(), new.edited_by);
	new.edited_at := now();

	return new;
end;
$$;


ALTER FUNCTION "private"."check_page_version_change"() OWNER TO "postgres";


COMMENT ON FUNCTION "private"."check_page_version_change"() IS 'Trigger on page_versions that guards what a version holds, whoever writes it, because the site shows it to every visitor. No block, menu bar or footer holds the key dangerouslySetInnerHTML, every text under a key that ends in url, href or src (in any case) or is logo, mascot, picture, poster or image is empty or starts with https://, http://, /, # or mailto: (in any case), and Home stays at / and on the site with its menu bar and footer. It also sets who changed the version last and when, whatever the browser sends.';



CREATE OR REPLACE FUNCTION "private"."clean_mail_addresses"("addresses" "text"[]) RETURNS "text"[]
    LANGUAGE "plpgsql" IMMUTABLE
    SET "search_path" TO ''
    AS $$
declare
	cleaned text[];
begin
	select coalesce(array_agg(typed_once.address order by typed_once.first_position), '{}') into cleaned
	from (
		select lower(btrim(typed.address)) as address, min(typed.position) as first_position
		from unnest(coalesce(clean_mail_addresses.addresses, '{}')) with ordinality as typed (address, position)
		where btrim(typed.address) <> ''
		group by lower(btrim(typed.address))
	) as typed_once;

	if cardinality(cleaned) > 20 then
		raise exception 'At most 20 addresses' using errcode = '22023';
	end if;

	if exists (select 1 from unnest(cleaned) as address where not private.is_mail_address(address)) then
		raise exception 'Not a mail address' using errcode = '22023';
	end if;

	return cleaned;
end;
$$;


ALTER FUNCTION "private"."clean_mail_addresses"("addresses" "text"[]) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."clear_bank_details_of_deleted_account"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
	update public.expense_claims set iban = null, account_holder = null where member_id = new.id;
	return new;
end;
$$;


ALTER FUNCTION "private"."clear_bank_details_of_deleted_account"() OWNER TO "postgres";


COMMENT ON FUNCTION "private"."clear_bank_details_of_deleted_account"() IS 'Trigger that empties the account number and its holder on every claim of a member whose site account goes: an account number is personal. The claims themselves stay for the books, and a claim still to pay is then settled in cash.';



CREATE OR REPLACE FUNCTION "private"."close_filled_ask"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	open_ask_id bigint;
	block public.blocks;
	con_event_id bigint;
	con_name text;
	least_per_block integer;
	new_name text;
begin
	select id into open_ask_id from public.shift_asks where block_id = new.block_id and filled_at is null;

	if open_ask_id is null then
		return null;
	end if;

	select * into block from public.blocks where id = new.block_id;
	select edition.min_per_block, event.id, event.name into least_per_block, con_event_id, con_name
	from public.con_edition_days as con_day
	join public.con_editions as edition on edition.event_id = con_day.event_id
	join public.events as event on event.id = con_day.event_id
	where con_day.id = block.day_id;

	if (select count(*) from public.roster_entries where block_id = new.block_id) < least_per_block then
		return null;
	end if;

	update public.shift_asks set filled_by = new.staff_id, filled_at = now() where id = open_ask_id;

	-- A roster that is dealt out again tells nobody who stands where.
	if private.is_roster_hidden(con_event_id) then
		return null;
	end if;

	select split_part(coalesce(member.display_name, member.discord_name, staff.name), ' ', 1) into new_name
	from public.staff
	left join public.members as member on member.id = staff.member_id
	where staff.id = new.staff_id;

	insert into public.notifications (member_id, kind, title, body, href)
	select staff.member_id, 'events',
		'Al geregeld: ' || new_name || ' staat er ' || private.format_clock_time(block.starts_at) || ' – ' || private.format_clock_time(block.ends_at),
		'Je hoeft niets te doen. · ' || con_name,
		'/dashboard/'
	from public.shift_ask_answers as answer
	join public.staff on staff.id = answer.staff_id
	where answer.ask_id = open_ask_id
		and answer.can_help is null
		and staff.member_id is not null
		-- Who was planned in meanwhile stands there too, so for them it is not arranged without them.
		and not exists (select 1 from public.roster_entries as entry where entry.block_id = new.block_id and entry.staff_id = answer.staff_id);

	return null;
end;
$$;


ALTER FUNCTION "private"."close_filled_ask"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."con_day_at"("target_event" bigint, "moment" timestamp with time zone) RETURNS bigint
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	select con_day.id
	from public.con_edition_days as con_day
	cross join (select (moment at time zone 'Europe/Amsterdam')::date as day) as today
	where con_day.event_id = target_event
		and (
			con_day.day = today.day
			or (
				con_day.day = today.day - 1
				and con_day.closes_at <= con_day.opens_at
				and moment < private.con_day_closes_at(con_day)
			)
		)
	order by con_day.day
	limit 1;
$$;


ALTER FUNCTION "private"."con_day_at"("target_event" bigint, "moment" timestamp with time zone) OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."con_edition_days" (
    "id" bigint NOT NULL,
    "event_id" bigint NOT NULL,
    "day" "date" NOT NULL,
    "opens_at" time without time zone NOT NULL,
    "closes_at" time without time zone NOT NULL,
    "night_arranged_at" timestamp with time zone,
    CONSTRAINT "con_edition_days_check" CHECK ((("closes_at" > "opens_at") OR ("closes_at" < '06:00:00'::time without time zone)))
);


ALTER TABLE "public"."con_edition_days" OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."con_day_closes_at"("con_day" "public"."con_edition_days") RETURNS timestamp with time zone
    LANGUAGE "sql" STABLE
    SET "search_path" TO ''
    AS $$
	select (
		con_day.day
		+ con_day.closes_at
		+ case when con_day.closes_at <= con_day.opens_at then interval '1 day' else interval '0' end
	) at time zone 'Europe/Amsterdam';
$$;


ALTER FUNCTION "private"."con_day_closes_at"("con_day" "public"."con_edition_days") OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."members" (
    "id" bigint NOT NULL,
    "discord_id" "text" NOT NULL,
    "auth_user_id" "uuid",
    "discord_name" "text" NOT NULL,
    "discord_handle" "text" NOT NULL,
    "discord_avatar_url" "text",
    "rank" "public"."member_rank" DEFAULT 'member'::"public"."member_rank" NOT NULL,
    "rank_synced_at" timestamp with time zone,
    "in_server" boolean DEFAULT false NOT NULL,
    "display_name" "text",
    "favourite_anime" "text",
    "card_photo" "public"."card_photo" DEFAULT 'discord'::"public"."card_photo" NOT NULL,
    "show_on_thank_you_wall" boolean DEFAULT false NOT NULL,
    "card_token" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "joined_at" timestamp with time zone,
    "last_seen_at" timestamp with time zone,
    "card_photo_url" "text" GENERATED ALWAYS AS (
CASE "card_photo"
    WHEN 'discord'::"public"."card_photo" THEN "discord_avatar_url"
    WHEN 'amelia_waving'::"public"."card_photo" THEN '/media/amelia-zwaait.webp'::"text"
    WHEN 'amelia_hugging'::"public"."card_photo" THEN '/media/amelia-knuffel.webp'::"text"
    WHEN 'amelia_peeking'::"public"."card_photo" THEN '/media/amelia-gluurt.webp'::"text"
    WHEN 'amelia_drinking'::"public"."card_photo" THEN '/media/amelia-sapje.webp'::"text"
    WHEN 'amelia_painting'::"public"."card_photo" THEN '/media/amelia-schildert.webp'::"text"
    WHEN 'amelia_picnicking'::"public"."card_photo" THEN '/media/amelia-picknick.webp'::"text"
    WHEN 'amelia_christmas'::"public"."card_photo" THEN '/media/amelia-kerst.webp'::"text"
    ELSE NULL::"text"
END) STORED,
    "about" "text",
    "deleted_at" timestamp with time zone,
    "answered_card_steps" "public"."card_step"[] DEFAULT '{}'::"public"."card_step"[] NOT NULL,
    CONSTRAINT "members_about_check" CHECK ((("char_length"("about") >= 1) AND ("char_length"("about") <= 280))),
    CONSTRAINT "members_discord_id_check" CHECK (("discord_id" ~ '^[0-9]{17,20}$'::"text")),
    CONSTRAINT "members_display_name_check" CHECK ((("char_length"("display_name") >= 1) AND ("char_length"("display_name") <= 50))),
    CONSTRAINT "members_favourite_anime_check" CHECK ((("char_length"("favourite_anime") >= 1) AND ("char_length"("favourite_anime") <= 100)))
);


ALTER TABLE "public"."members" OWNER TO "postgres";


COMMENT ON TABLE "public"."members" IS 'One row per person from the DAC Discord server that the dashboard knows; the Discord ID is their identity, so warns, notes and bans stay on it when someone deletes their account. A member reads their own row and changes only their own profile fields (the update policy and the column grants). The secret key itself reads only id, discord_id and auth_user_id and changes only the rank and the Discord fields, which it brings from Discord; new rows come only from save_member_file(), which only the secret key may call, and from the sign-in trigger link_member_to_auth_user(), both running as their owner.';



COMMENT ON COLUMN "public"."members"."show_on_thank_you_wall" IS 'Off until the member turns it on: a name is on the public Thank you wall only by their own choice, and only for who gave on Ko-fi (refuse_thank_you_wall_without_support()).';



COMMENT ON COLUMN "public"."members"."card_token" IS 'The random code behind the QR on the member card, scanned at the stand: random, so nobody can guess another''s. It is in no grant, not even for Leden, because whoever knows it can present that card; a member reads their own through my_card_token(), and a removed site account gets a new one, which makes the old QR worthless.';



COMMENT ON COLUMN "public"."members"."about" IS 'The member''s own words on their card, which the public site shows for team members (team_members()), so only they change them: the column grant lets a signed-in user change this column, and the update policy allows it only on their own row. Removing their site account wipes them.';



CREATE OR REPLACE FUNCTION "private"."count_visit"("target_event" bigint, "visitor" "public"."members", "is_card_scan" boolean) RETURNS "public"."card_scan"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	today date := (now() at time zone 'Europe/Amsterdam')::date;
	counted public.scans;
	is_new boolean := false;
	answer public.card_scan;
begin
	select * into counted
	from public.scans
	where scans.event_id = target_event and scans.member_id = visitor.id
	order by scans.scanned_at
	limit 1;

	if counted.id is null then
		insert into public.scans (event_id, day_id, member_id, scanned_by, is_first_visit)
		values (
			target_event,
			private.con_day_at(target_event, now()),
			visitor.id,
			private.current_member_id(),
			not exists (select 1 from public.scans where scans.member_id = visitor.id)
		)
		on conflict on constraint scans_event_id_scanned_on_member_id_key do nothing
		returning * into counted;

		is_new := counted.id is not null;

		-- Another scanner counted the same card a moment ago.
		if not is_new then
			select * into counted
			from public.scans
			where scans.event_id = target_event and scans.scanned_on = today and scans.member_id = visitor.id;
		end if;
	end if;

	select
		is_new,
		visitor.id,
		counted.scanned_on,
		counted.scanned_at,
		(select count(*)::integer from public.scans where scans.member_id = visitor.id),
		coalesce(visitor.display_name, visitor.discord_name),
		visitor.discord_handle,
		visitor.card_photo_url,
		case when is_card_scan then visitor.favourite_anime end,
		visitor.rank,
		case when is_card_scan then private.is_banned(visitor.id) end,
		case when is_card_scan then private.banned_since(visitor.id) end
	into answer;

	return answer;
end;
$$;


ALTER FUNCTION "private"."count_visit"("target_event" bigint, "visitor" "public"."members", "is_card_scan" boolean) OWNER TO "postgres";


COMMENT ON FUNCTION "private"."count_visit"("target_event" bigint, "visitor" "public"."members", "is_card_scan" boolean) IS 'The one function that adds scans: it counts a visitor once per event, and says when they were counted. Only a scanned card shows the visitor''s favourite anime and whether they are banned: its code is secret, so the visitor is there; a banned member''s scan still counts.';



CREATE OR REPLACE FUNCTION "private"."counting_warns"("target_member" bigint, "target_colour" "public"."warn_colour") RETURNS integer
    LANGUAGE "sql" STABLE
    SET "search_path" TO ''
    AS $$
	select count(*)::integer
	from public.warns
	where member_id = target_member
		and colour = target_colour
		and revoked_at is null
		and merged_into is null
		and counts_until > now();
$$;


ALTER FUNCTION "private"."counting_warns"("target_member" bigint, "target_colour" "public"."warn_colour") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."create_con_edition"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
	insert into public.con_editions (event_id) values (new.id);
	return new;
end;
$$;


ALTER FUNCTION "private"."create_con_edition"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."current_member_id"() RETURNS bigint
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	select id from public.members where auth_user_id = (select auth.uid());
$$;


ALTER FUNCTION "private"."current_member_id"() OWNER TO "postgres";


COMMENT ON FUNCTION "private"."current_member_id"() IS 'The id of the signed-in member, or null, which most policies ask. Security definer so the lookup never depends on the policies on members, which ask it themselves through access_level(); its search_path is empty, so no look-alike table can stand in for members. Policies run as the signed-in member, so authenticated may execute it.';



CREATE OR REPLACE FUNCTION "private"."current_rank"() RETURNS "public"."member_rank"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	select rank from public.members where auth_user_id = (select auth.uid());
$$;


ALTER FUNCTION "private"."current_rank"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."deploy_after_page_delete"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
	perform private.request_deploy();

	return null;
end;
$$;


ALTER FUNCTION "private"."deploy_after_page_delete"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."describe_shift_change"("target_staff" bigint, "target_block" bigint) RETURNS "text"
    LANGUAGE "sql" STABLE
    SET "search_path" TO ''
    AS $$
	select case
		when exists (
			select 1 from public.roster_entries as entry join public.blocks as own on own.id = entry.block_id
			where entry.staff_id = target_staff and own.ends_at = block.starts_at
		) then 'tot ' || private.format_clock_time(block.ends_at) || ' blijven'
		when exists (
			select 1 from public.roster_entries as entry join public.blocks as own on own.id = entry.block_id
			where entry.staff_id = target_staff and own.starts_at = block.ends_at
		) then 'al om ' || private.format_clock_time(block.starts_at) || ' beginnen'
		else private.format_clock_time(block.starts_at) || ' – ' || private.format_clock_time(block.ends_at) || ' op de stand staan'
	end
	from public.blocks as block
	where block.id = target_block;
$$;


ALTER FUNCTION "private"."describe_shift_change"("target_staff" bigint, "target_block" bigint) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."dutch_time_span"("starts_at" timestamp with time zone, "ends_at" timestamp with time zone) RETURNS "text"
    LANGUAGE "sql" STABLE
    SET "search_path" TO ''
    AS $$
	select (array['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'])[
			extract(dow from starts_at at time zone 'Europe/Amsterdam')::integer + 1
		]
		|| ' ' || private.format_clock_time(starts_at)
		|| ' – ' || private.format_clock_time(ends_at);
$$;


ALTER FUNCTION "private"."dutch_time_span"("starts_at" timestamp with time zone, "ends_at" timestamp with time zone) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."end_expired_posts"() RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	ended_count integer;
begin
	update public.posts as post
	set status = 'ended'
	from public.post_partnerships as partnership
	where partnership.post_id = post.id
		and post.status = 'published'
		and partnership.live_until < (now() at time zone 'Europe/Amsterdam')::date;

	get diagnostics ended_count = row_count;

	if ended_count > 0 then
		perform private.request_deploy();
	end if;
end;
$$;


ALTER FUNCTION "private"."end_expired_posts"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."event_page_url"("target_event" bigint) RETURNS "text"
    LANGUAGE "sql" IMMUTABLE
    SET "search_path" TO ''
    AS $$
	select '/dashboard/evenementen/evenement/?id=' || target_event;
$$;


ALTER FUNCTION "private"."event_page_url"("target_event" bigint) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."fill_open_spots"("target_event" bigint) RETURNS boolean
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	event public.events;
	taken integer;
	next_signup public.signups;
	has_offered_spot boolean := false;
begin
	select * into event from public.events where id = target_event;

	if not event.is_weekly and coalesce(event.ends_at, event.starts_at) < now() then
		return false;
	end if;

	loop
		select count(*) into taken
		from public.signups
		where event_id = target_event and status in ('signed_up', 'offered');

		exit when event.signup_limit is not null and taken >= event.signup_limit;

		select * into next_signup
		from public.signups
		where event_id = target_event and status = 'waitlist'
		order by created_at, id
		limit 1;

		exit when next_signup.id is null;

		update public.signups
		set status = 'offered', offer_expires_at = now() + interval '24 hours'
		where id = next_signup.id;

		insert into public.notifications (member_id, kind, title, body, href, event_id)
		values (
			next_signup.member_id,
			'waitlist',
			'Er is een plek voor je bij ' || event.name,
			'Je hebt 24 uur om hem te nemen. Daarna gaat hij naar de volgende op de wachtlijst.',
			private.event_page_url(target_event),
			target_event
		);

		has_offered_spot := true;
		next_signup := null;
	end loop;

	return has_offered_spot;
end;
$$;


ALTER FUNCTION "private"."fill_open_spots"("target_event" bigint) OWNER TO "postgres";


COMMENT ON FUNCTION "private"."fill_open_spots"("target_event" bigint) IS 'Offers the free spots of an event to its waiting list: as long as it has room, the one who waits longest gets 24 hours to take a spot, with a notification; a spot that is offered counts as taken, and nothing is offered once the event is over. The caller holds the event''s row lock, so no sign-up slips in between. Answers only whether it offered a spot, never to whom: cancel_signup() hands the answer to whoever cancels, and who goes is for the event team, whose Aanmeldingen shows who got it. Security definer because nobody writes signups or notifications directly.';



CREATE OR REPLACE FUNCTION "private"."fill_spots_after_new_limit"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
	if new.signup_limit is distinct from old.signup_limit then
		perform private.fill_open_spots(new.id);
	end if;
	return new;
end;
$$;


ALTER FUNCTION "private"."fill_spots_after_new_limit"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."find_media_uses"("media_path" "text") RETURNS TABLE("kind" "text", "id" bigint, "title" "text")
    LANGUAGE "sql" STABLE
    SET "search_path" TO ''
    AS $$
	select 'page', page.id, page.title
	from public.pages as page
	where exists (
		select 1
		from public.page_versions as version
		where version.page_id = page.id
			and version.status in ('draft', 'waiting', 'returned', 'live')
			and strpos(concat(version.blocks, version.navigation, version.footer, version.share_image_path), media_path) > 0
	)
	union all
	select 'post', post.id, post.title
	from public.posts as post
	where media_path = post.photo_path or media_path = any (post.photo_paths);
$$;


ALTER FUNCTION "private"."find_media_uses"("media_path" "text") OWNER TO "postgres";


COMMENT ON FUNCTION "private"."find_media_uses"("media_path" "text") IS 'The pages and posts that show a photo, by its path; a version a page replaced does not count. refuse_removing_used_media(), the rule on the files of the bucket media and media_uses() call it as the signed-in member, so authenticated may execute it, and its callers may open Inhoud, so they read every page, version and post through RLS.';



CREATE OR REPLACE FUNCTION "private"."find_shown_survey_pages"("pages" "jsonb", "answers" "jsonb") RETURNS TABLE("page_key" "text", "question" "jsonb")
    LANGUAGE "plpgsql" IMMUTABLE
    SET "search_path" TO ''
    AS $$
declare
	page_place integer := 0;
	next_place integer;
	page jsonb;
	asked jsonb;
	follow_up jsonb;
	-- The answers to the questions shown so far.
	shown_answers jsonb := '{}';
begin
	while page_place < jsonb_array_length(pages) loop
		page := pages -> page_place;

		if not private.are_survey_conditions_met(shown_answers, page -> 'rule' -> 'conditions') then
			select other.place - 1 into next_place
			from jsonb_array_elements(pages) with ordinality as other (value, place)
			where other.value ->> 'key' = page -> 'rule' ->> 'otherwisePageKey';

			page_place := case when next_place > page_place then next_place else page_place + 1 end;
			continue;
		end if;

		for asked in select value from jsonb_array_elements(page -> 'questions') loop
			page_key := page ->> 'key';
			question := asked;
			return next;

			if answers ? (asked ->> 'key') then
				shown_answers := shown_answers || jsonb_build_object(asked ->> 'key', answers -> (asked ->> 'key'));
			end if;

			for follow_up in select value from jsonb_array_elements(coalesce(asked -> 'followUps', '[]')) loop
				if private.is_survey_condition_met(shown_answers -> (asked ->> 'key'), follow_up -> 'showWhen') then
					question := follow_up;
					return next;

					if answers ? (follow_up ->> 'key') then
						shown_answers := shown_answers || jsonb_build_object(follow_up ->> 'key', answers -> (follow_up ->> 'key'));
					end if;
				end if;
			end loop;
		end loop;

		page_place := page_place + 1;
	end loop;
end;
$$;


ALTER FUNCTION "private"."find_shown_survey_pages"("pages" "jsonb", "answers" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."find_survey_problem"("pages" "jsonb") RETURNS "text"
    LANGUAGE "plpgsql" IMMUTABLE
    SET "search_path" TO ''
    AS $$
declare
	each_page record;
	each_question record;
	each_condition record;
	problem text;
	repeated_key text;
	condition_operator text;
begin
	if jsonb_typeof(pages) is distinct from 'array' or jsonb_array_length(pages) = 0 then
		return 'a survey needs a question';
	end if;

	-- The pages first: what list_survey_questions() reads must be lists.
	for each_page in select page.value, page.place from jsonb_array_elements(pages) with ordinality as page (value, place) loop
		if jsonb_typeof(each_page.value) <> 'object' then
			return format('page %s is not a page', each_page.place);
		end if;

		if jsonb_typeof(each_page.value -> 'key') is distinct from 'string' or char_length(each_page.value ->> 'key') not between 1 and 100 then
			return format('page %s has no key', each_page.place);
		end if;

		if jsonb_typeof(each_page.value -> 'title') is distinct from 'string' or char_length(each_page.value ->> 'title') > 120 then
			return format('page %s has no title of at most 120 characters', each_page.place);
		end if;

		if jsonb_typeof(each_page.value -> 'questions') is distinct from 'array' then
			return format('page %s has no question', each_page.place);
		end if;

		if jsonb_array_length(each_page.value -> 'questions') = 0 then
			return format('page %s has no question', each_page.place);
		end if;

		if exists (
			select 1
			from jsonb_array_elements(each_page.value -> 'questions') as asked (value)
			where jsonb_typeof(asked.value -> 'followUps') is distinct from 'array'
		) then
			return format('a question on page %s is not a question with a list of follow-up questions', each_page.place);
		end if;

		if jsonb_typeof(each_page.value -> 'rule') not in ('object', 'null') then
			return format('the rule of page %s is not a rule', each_page.place);
		end if;

		if jsonb_typeof(each_page.value -> 'rule') = 'object' and jsonb_typeof(each_page.value -> 'rule' -> 'conditions') is distinct from 'array' then
			return format('the rule of page %s has no list of conditions', each_page.place);
		end if;

		if each_page.value -> 'rule' ->> 'otherwisePageKey' is not null and not exists (
			select 1
			from jsonb_array_elements(pages) with ordinality as later (value, place)
			where later.place > each_page.place and later.value ->> 'key' = each_page.value -> 'rule' ->> 'otherwisePageKey'
		) then
			return format('the rule of page %s leads to a page that is not after it', each_page.place);
		end if;
	end loop;

	for each_question in select listed.question, listed.parent from private.list_survey_questions(pages) as listed loop
		problem := private.find_survey_question_problem(each_question.question, each_question.parent is not null);

		if problem is not null then
			return problem;
		end if;
	end loop;

	select every_key.key
	into repeated_key
	from (
		select page.value ->> 'key' as key from jsonb_array_elements(pages) as page (value)
		union all
		select listed.question ->> 'key' from private.list_survey_questions(pages) as listed
	) as every_key
	group by every_key.key
	having count(*) > 1
	limit 1;

	if repeated_key is not null then
		return format('the key %s is used more than once', repeated_key);
	end if;

	-- Every condition with the question it looks at: a follow-up question's showWhen with the question it hangs under,
	-- a rule's condition with the question of that key on an earlier page (null when there is none).
	for each_condition in
		select listed.question -> 'showWhen' as tested,
			listed.parent as target,
			format('follow-up question %s', listed.question ->> 'key') as owner
		from private.list_survey_questions(pages) as listed
		where listed.parent is not null
		union all
		select rule_condition.value,
			(
				select earlier.question
				from private.list_survey_questions(pages) as earlier
				where earlier.page_place < page.place and earlier.question ->> 'key' = rule_condition.value ->> 'questionKey'
			),
			format('the rule of page %s', page.place)
		from jsonb_array_elements(pages) with ordinality as page (value, place)
		cross join jsonb_array_elements(coalesce(page.value -> 'rule' -> 'conditions', '[]')) as rule_condition (value)
	loop
		if each_condition.target is null then
			return format('%s looks at a question that is not on an earlier page', each_condition.owner);
		end if;

		condition_operator := each_condition.tested ->> 'operator';

		if jsonb_typeof(each_condition.tested) is distinct from 'object' or condition_operator is null
			or condition_operator not in ('is', 'is_not', 'filled', 'empty') then
			return format('%s has no condition', each_condition.owner);
		end if;

		if condition_operator in ('is', 'is_not') and each_condition.target ->> 'kind' = 'open' then
			return format('%s compares an open answer: only filled or empty can', each_condition.owner);
		end if;

		if condition_operator in ('is', 'is_not') and jsonb_typeof(each_condition.tested -> 'values') is distinct from 'array' then
			return format('%s looks for no answer', each_condition.owner);
		end if;

		if condition_operator in ('is', 'is_not') and (
			jsonb_array_length(each_condition.tested -> 'values') = 0
			or exists (
				select 1
				from jsonb_array_elements(each_condition.tested -> 'values') as wanted (value)
				where not exists (
					select 1 from private.list_survey_answer_places(each_condition.target) as place where to_jsonb(place) = wanted.value
				)
			)
		) then
			return format('%s looks for an answer its question does not have', each_condition.owner);
		end if;
	end loop;

	return null;
end;
$$;


ALTER FUNCTION "private"."find_survey_problem"("pages" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."find_survey_question_problem"("question" "jsonb", "is_follow_up" boolean) RETURNS "text"
    LANGUAGE "plpgsql" IMMUTABLE
    SET "search_path" TO ''
    AS $$
declare
	question_key text := question ->> 'key';
	question_kind text := question ->> 'kind';
	choice_count integer;
begin
	if jsonb_typeof(question -> 'key') is distinct from 'string' or char_length(question_key) not between 1 and 100 then
		return 'a question has no key of 1 to 100 characters';
	end if;

	if question_kind is null or question_kind not in ('single', 'multiple', 'yes_no', 'rating', 'list', 'open') then
		return format('question %s has no kind', question_key);
	end if;

	if jsonb_typeof(question -> 'title') is distinct from 'string' or char_length(btrim(question ->> 'title')) not between 1 and 200 then
		return format('question %s has no title of 1 to 200 characters', question_key);
	end if;

	if jsonb_typeof(question -> 'isRequired') is distinct from 'boolean' then
		return format('question %s does not say whether it is required', question_key);
	end if;

	if jsonb_typeof(question -> 'items') is distinct from 'array' then
		return format('question %s has no list of choices', question_key);
	end if;

	if exists (
		select 1
		from jsonb_array_elements(question -> 'items') as item (value)
		where jsonb_typeof(item.value) <> 'string' or char_length(btrim(item.value #>> '{}')) not between 1 and 100
	) then
		return format('a choice of question %s is not a line of 1 to 100 characters', question_key);
	end if;

	choice_count := jsonb_array_length(question -> 'items');

	if (question_kind in ('single', 'multiple') and choice_count not between 2 and 30)
		or (question_kind = 'yes_no' and choice_count <> 2)
		or (question_kind = 'list' and choice_count not between 2 and 200)
		or (question_kind in ('rating', 'open') and choice_count <> 0) then
		return format('question %s has the wrong number of choices for its kind', question_key);
	end if;

	if jsonb_typeof(question -> 'hasOther') not in ('boolean', 'null')
		or jsonb_typeof(question -> 'isShuffled') not in ('boolean', 'null')
		or jsonb_typeof(question -> 'hasSearch') not in ('boolean', 'null')
		or jsonb_typeof(question -> 'isLong') not in ('boolean', 'null') then
		return format('question %s has a switch that is not true or false', question_key);
	end if;

	if (question ->> 'hasOther')::boolean and question_kind not in ('single', 'multiple', 'list') then
		return format('question %s cannot have "Iets anders"', question_key);
	end if;

	if question_kind = 'multiple' and question ? 'maxChoices' and (
		jsonb_typeof(question -> 'maxChoices') <> 'number'
		or not exists (
			select 1
			from private.list_survey_answer_places(question) as place
			where to_jsonb(place + 1) = question -> 'maxChoices'
		)
	) then
		return format('question %s lets you tick a number of choices it does not have', question_key);
	end if;

	if question_kind = 'rating' and question -> 'scaleMax' is distinct from '5'::jsonb
		and question -> 'scaleMax' is distinct from '10'::jsonb then
		return format('question %s is not a score up to 5 or 10', question_key);
	end if;

	if jsonb_typeof(question -> 'lowLabel') not in ('string', 'null') or char_length(question ->> 'lowLabel') > 40
		or jsonb_typeof(question -> 'highLabel') not in ('string', 'null') or char_length(question ->> 'highLabel') > 40 then
		return format('question %s has a word at an end of its score that is not a text of at most 40 characters', question_key);
	end if;

	if question_kind = 'open' and question ? 'maxLength' and (
		jsonb_typeof(question -> 'maxLength') <> 'number'
		or not exists (
			select 1 from generate_series(1, 2000) as length where to_jsonb(length) = question -> 'maxLength'
		)
	) then
		return format('question %s allows no answer of 1 to 2000 characters', question_key);
	end if;

	if is_follow_up and coalesce(question -> 'followUps', '[]') <> '[]'::jsonb then
		return format('follow-up question %s has follow-up questions of its own', question_key);
	end if;

	return null;
end;
$$;


ALTER FUNCTION "private"."find_survey_question_problem"("question" "jsonb", "is_follow_up" boolean) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."first_name"("target_member" bigint) RETURNS "text"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	select split_part(coalesce(member.display_name, member.discord_name), ' ', 1)
	from public.members as member
	where member.id = target_member;
$$;


ALTER FUNCTION "private"."first_name"("target_member" bigint) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."fixed_access"("cell_rank" "public"."member_rank", "cell_internal_role" "public"."internal_role", "cell_module" "public"."dashboard_module") RETURNS "public"."access"
    LANGUAGE "sql" IMMUTABLE
    SET "search_path" TO ''
    AS $$
	select case
		when cell_module in ('start', 'me') and cell_rank is not null then 'edit'
		when cell_module in ('start', 'me') then 'none'
		when cell_module = 'manage' and cell_rank = 'oyabun' then 'edit'
	end::public.access;
$$;


ALTER FUNCTION "private"."fixed_access"("cell_rank" "public"."member_rank", "cell_internal_role" "public"."internal_role", "cell_module" "public"."dashboard_module") OWNER TO "postgres";


COMMENT ON FUNCTION "private"."fixed_access"("cell_rank" "public"."member_rank", "cell_internal_role" "public"."internal_role", "cell_module" "public"."dashboard_module") IS 'The cells of the access table that nobody may change, or null for a cell Beheer sets: Start and Jij are edit for every rank and none for every internal role, and the oyabun keeps edit on Beheer. Nobody may take away their own Beheer, so nobody may take the oyabun''s either: otherwise someone else with edit on Beheer could lock the oyabun out of the one place only they can act in.';



CREATE OR REPLACE FUNCTION "private"."forget_member"("target_member" bigint) RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
	perform private.remove_site_account(target_member);

	update public.scans set member_id = null where member_id = target_member;
	delete from public.signups where member_id = target_member and status <> 'signed_up';
	update public.signups set member_id = null where member_id = target_member;
	delete from public.staff where member_id = target_member;
	update public.survey_responses
	set member_id = null, discord_handle = null, mode = 'anonymous'
	where member_id = target_member;
	delete from public.survey_participants where member_id = target_member;
	delete from public.kofi_names where member_id = target_member;

	update public.members
	set
		discord_name = 'Verwijderd lid',
		discord_handle = '',
		discord_avatar_url = null,
		deleted_at = now()
	where id = target_member;
end;
$$;


ALTER FUNCTION "private"."forget_member"("target_member" bigint) OWNER TO "postgres";


COMMENT ON FUNCTION "private"."forget_member"("target_member" bigint) IS 'Forgets a member: their site account goes (remove_site_account(), which also gives up their spots at weekly and coming events and clears the bank details of their claims), their places on a waiting list and as staff go, and their scans, their signed-up spots at past events and their survey answers lose their name, so the counts and results stay. Warns, bans, notes, member links and claims stay under their own rules (keeping a banned person out needs the Discord ID); only functions of this database call it, as its owner.';



CREATE OR REPLACE FUNCTION "private"."format_block_stretches"("block_ids" bigint[]) RETURNS "text"
    LANGUAGE "sql" STABLE
    SET "search_path" TO ''
    AS $$
	select string_agg(private.dutch_time_span(stretch.starts_at, stretch.ends_at), ', ' order by stretch.starts_at)
	from private.block_stretches(block_ids) as stretch;
$$;


ALTER FUNCTION "private"."format_block_stretches"("block_ids" bigint[]) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."format_clock_time"("moment" timestamp with time zone) RETURNS "text"
    LANGUAGE "sql" STABLE
    SET "search_path" TO ''
    AS $$
	select to_char(moment at time zone 'Europe/Amsterdam', 'FMHH24:MI');
$$;


ALTER FUNCTION "private"."format_clock_time"("moment" timestamp with time zone) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."format_euros"("cents" integer) RETURNS "text"
    LANGUAGE "sql" IMMUTABLE
    SET "search_path" TO ''
    AS $$
	select '€ ' || translate(to_char(cents / 100.0, 'FM999,999,990.00'), ',.', '.,');
$$;


ALTER FUNCTION "private"."format_euros"("cents" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."has_unsafe_link"("target" "jsonb", "key" "text" DEFAULT NULL::"text") RETURNS boolean
    LANGUAGE "sql" IMMUTABLE
    SET "search_path" TO ''
    AS $_$
	select case jsonb_typeof(target)
		when 'object' then coalesce(
			(select bool_or(private.has_unsafe_link(child.value, child.key)) from jsonb_each(target) as child),
			false
		)
		when 'array' then coalesce(
			(select bool_or(private.has_unsafe_link(item.value, key)) from jsonb_array_elements(target) as item),
			false
		)
		when 'string' then (key ~* '(url|href|src)$' or key in ('logo', 'mascot', 'picture', 'poster', 'image'))
			and target #>> '{}' <> ''
			and target #>> '{}' !~* '^(https?://|/|#|mailto:)'
		else false
	end;
$_$;


ALTER FUNCTION "private"."has_unsafe_link"("target" "jsonb", "key" "text") OWNER TO "postgres";


COMMENT ON FUNCTION "private"."has_unsafe_link"("target" "jsonb", "key" "text") IS 'Whether a stored value holds, under a key that ends in url, href or src (in any case) or is logo, mascot, picture, poster or image, a text that is not empty and does not start with https://, http://, /, # or mailto: (in any case). A javascript: link would run code on the site, so check_page_version_change() refuses a version in which this finds such a text.';



CREATE OR REPLACE FUNCTION "private"."is_banned"("target_member" bigint) RETURNS boolean
    LANGUAGE "sql" STABLE
    SET "search_path" TO ''
    AS $$
	select exists (select 1 from public.bans where member_id = target_member and lifted_at is null);
$$;


ALTER FUNCTION "private"."is_banned"("target_member" bigint) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."is_block_shape"("block" "jsonb") RETURNS boolean
    LANGUAGE "plpgsql" IMMUTABLE
    SET "search_path" TO ''
    AS $$
begin
	if jsonb_typeof(block) <> 'object' then
		return false;
	end if;

	return jsonb_typeof(block -> 'id') = 'string'
		and jsonb_typeof(block -> 'block') = 'string'
		and jsonb_typeof(block -> 'props') = 'object'
		and coalesce(jsonb_typeof(block -> 'hidden'), 'boolean') = 'boolean'
		and not exists (select 1 from jsonb_object_keys(block) as key where key not in ('id', 'block', 'props', 'hidden'))
		and coalesce(block -> 'props' -> 'colorset' in ('"white"', '"light"', '"secondary"', '"primary"', '"yellow"', '"dark"'), true);
end;
$$;


ALTER FUNCTION "private"."is_block_shape"("block" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."is_con_staff"("target_event" bigint) RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	select exists (
		select 1
		from public.staff
		where staff.event_id = target_event
			and staff.member_id = (select private.current_member_id())
	);
$$;


ALTER FUNCTION "private"."is_con_staff"("target_event" bigint) OWNER TO "postgres";


COMMENT ON FUNCTION "private"."is_con_staff"("target_event" bigint) IS 'Whether the signed-in member is on the staff of a con. Security definer so the policies on staff can ask it without running into their own policy, which would loop; policies run as the signed-in member, so authenticated may execute it.';



CREATE OR REPLACE FUNCTION "private"."is_convention_staff"("target_convention" bigint) RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	select exists (
		select 1
		from public.con_editions as edition
		join public.staff on staff.event_id = edition.event_id
		where edition.convention_id = target_convention
			and staff.member_id = (select private.current_member_id())
	);
$$;


ALTER FUNCTION "private"."is_convention_staff"("target_convention" bigint) OWNER TO "postgres";


COMMENT ON FUNCTION "private"."is_convention_staff"("target_convention" bigint) IS 'Whether the signed-in member is on the staff of one of the convention''s editions. Security definer, like is_con_staff(), so it reads the editions and their staff whatever the caller may see of them; the policies on conventions and their Informatie ask it as the signed-in member.';



CREATE OR REPLACE FUNCTION "private"."is_in_team"("target_member" bigint) RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	select exists (
		select 1
		from public.members as member
		where member.id = target_member
			and (member.rank <> 'member' or private.site_roles(member.id) <> '{}')
	);
$$;


ALTER FUNCTION "private"."is_in_team"("target_member" bigint) OWNER TO "postgres";


COMMENT ON FUNCTION "private"."is_in_team"("target_member" bigint) IS 'Whether a member is in the team: a rank above member, or a role that builds the site (site_roles()); team_members() gives a card on the public team page only to those of them who also have an account and are in the server. Security definer so it answers for any member, past the policies of members and member_internal_roles: without Leden or Beheer access a signed-in member reads only their own member row, and without Beheer access only their own roles. Only team_members() calls it, as its owner, so no role may execute it.';



CREATE OR REPLACE FUNCTION "private"."is_mail_address"("address" "text") RETURNS boolean
    LANGUAGE "sql" IMMUTABLE
    SET "search_path" TO ''
    AS $_$
	select char_length(address) <= 254 and address ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$';
$_$;


ALTER FUNCTION "private"."is_mail_address"("address" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."is_page_address"("address" "text") RETURNS boolean
    LANGUAGE "sql" IMMUTABLE
    SET "search_path" TO ''
    AS $_$
	select address ~ '^/([a-z0-9]+(-[a-z0-9]+)*(/[a-z0-9]+(-[a-z0-9]+)*)*)?$'
		and char_length(address) <= 80
		and address !~ '^/(dashboard|login|voorbeeld|e|enquete|account-verwijderd|media|downloads|404)(/|$)'
		and address !~ '^/(events|nieuws)/';
$_$;


ALTER FUNCTION "private"."is_page_address"("address" "text") OWNER TO "postgres";


COMMENT ON FUNCTION "private"."is_page_address"("address" "text") IS 'Whether an address can be a page: / or lower-case words and numbers with a hyphen between them, in parts split by a slash, at most 80 characters, never /dashboard, /login, /voorbeeld, /e, /enquete, /account-verwijderd, /media, /downloads or /404 or anything under them, and nothing under /events/ or /nieuws/. The site keeps all of those but /e for its own pages and files: the dashboard, sign-in, the editor''s preview, the survey at /enquete, the page after deleting an account, the media and downloads folders, the 404 page and the pages of events and posts; /e has no page on the site and is refused as well. The checks on pages and page_versions call it while a web developer adds a page or an editor changes a version, so it runs as them and authenticated may execute it.';



CREATE OR REPLACE FUNCTION "private"."is_receipt_used"("path" "text") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	select exists (select 1 from public.expense_claims where receipt_path = path)
		or exists (select 1 from public.costs where receipt_path = path);
$$;


ALTER FUNCTION "private"."is_receipt_used"("path" "text") OWNER TO "postgres";


COMMENT ON FUNCTION "private"."is_receipt_used"("path" "text") IS 'Whether a claim or a cost points at a receipt file, for the rule on the bucket receipts that lets a member remove their own upload only while nothing points at it. Security definer because a member reads only their own claims and no costs, while the answer must count every row.';



CREATE OR REPLACE FUNCTION "private"."is_roster_hidden"("target_event" bigint) RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	select exists (
		select 1 from public.con_editions
		where event_id = target_event and team_fills_roster and roster_sent_at is null
	);
$$;


ALTER FUNCTION "private"."is_roster_hidden"("target_event" bigint) OWNER TO "postgres";


COMMENT ON FUNCTION "private"."is_roster_hidden"("target_event" bigint) IS 'Whether the event team is still dealing out the roster of a con: until the roster is sent, the policies hide roster_entries and late_arrivals from the staff.';



CREATE OR REPLACE FUNCTION "private"."is_survey_condition_met"("answer" "jsonb", "condition" "jsonb") RETURNS boolean
    LANGUAGE "sql" IMMUTABLE
    SET "search_path" TO ''
    AS $_$
	select case condition ->> 'operator'
		when 'filled' then answer is not null
		when 'empty' then answer is null
		when 'is' then answer is not null and exists (
			select 1 from jsonb_path_query(condition, '$.values[*]') as wanted where answer @> wanted
		)
		when 'is_not' then answer is not null and not exists (
			select 1 from jsonb_path_query(condition, '$.values[*]') as wanted where answer @> wanted
		)
		else false
	end;
$_$;


ALTER FUNCTION "private"."is_survey_condition_met"("answer" "jsonb", "condition" "jsonb") OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."surveys" (
    "id" bigint NOT NULL,
    "title" "text" NOT NULL,
    "status" "public"."survey_status" DEFAULT 'draft'::"public"."survey_status" NOT NULL,
    "fill_modes" "public"."survey_fill_mode"[] DEFAULT '{anonymous,discord_name,account}'::"public"."survey_fill_mode"[] NOT NULL,
    "closes_on" "date" DEFAULT (CURRENT_DATE + 14) NOT NULL,
    "response_count" integer DEFAULT 0 NOT NULL,
    "created_by" bigint DEFAULT "private"."current_member_id"(),
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "sent_by" bigint,
    "sent_at" timestamp with time zone,
    "event_id" bigint,
    "pages" "jsonb" DEFAULT '[]'::"jsonb" NOT NULL,
    "audience" "public"."survey_audience",
    "audience_count" integer,
    CONSTRAINT "surveys_audience_count_check" CHECK (("audience_count" >= 0)),
    CONSTRAINT "surveys_check" CHECK ((("status" = 'draft'::"public"."survey_status") OR ("sent_at" IS NOT NULL))),
    CONSTRAINT "surveys_fill_modes_check" CHECK ((("cardinality"("fill_modes") >= 1) AND ("cardinality"("fill_modes") <= 3))),
    CONSTRAINT "surveys_pages_check" CHECK ((("jsonb_typeof"("pages") = 'array'::"text") AND ("octet_length"(("pages")::"text") < 200000))),
    CONSTRAINT "surveys_response_count_check" CHECK (("response_count" >= 0)),
    CONSTRAINT "surveys_title_check" CHECK ((("char_length"("title") >= 1) AND ("char_length"("title") <= 120)))
);


ALTER TABLE "public"."surveys" OWNER TO "postgres";


COMMENT ON TABLE "public"."surveys" IS 'The surveys of Inhoud. A sent survey is read by every member, and anon reads every sent survey, but only what the fill-in page shows (the column grant for anon): not who made or sent it, nor who it went to. Its title, pages, ways to fill in and closing day change only while it is a draft, so members answer exactly what it asked, and the status and who it went to are in no insert or update grant: only send_survey() and close_survey() set them.';



CREATE OR REPLACE FUNCTION "private"."is_survey_open"("survey" "public"."surveys") RETURNS boolean
    LANGUAGE "sql" STABLE
    SET "search_path" TO ''
    AS $$
	select survey.status = 'open'
		and now() < ((survey.closes_on + 1)::timestamp at time zone 'Europe/Amsterdam');
$$;


ALTER FUNCTION "private"."is_survey_open"("survey" "public"."surveys") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."is_web_developer"() RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	select exists (
		select 1
		from public.member_internal_roles as held
		where held.member_id = private.current_member_id() and held.internal_role = 'web_developer'
	);
$$;


ALTER FUNCTION "private"."is_web_developer"() OWNER TO "postgres";


COMMENT ON FUNCTION "private"."is_web_developer"() IS 'Whether the signed-in member holds the internal role web_developer, which only the oyabun gives. The policies and functions that let only a web developer add or remove pages, approve a page, give mailboxes or change DAC''s closing ask this; policies run as the signed-in member, so authenticated may execute it.';



CREATE OR REPLACE FUNCTION "private"."keep_con_day_in_use"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
	perform 1 from public.events where id = old.event_id for update;

	-- The con itself is being deleted, so its days go too.
	if not found then
		return old;
	end if;

	if exists (select 1 from public.scans where day_id = old.id) then
		raise exception 'con_edition_days: cards were scanned on this day' using errcode = 'check_violation';
	end if;

	if exists (
		select 1 from public.roster_entries as entry join public.blocks as block on block.id = entry.block_id
		where block.day_id = old.id
	) then
		raise exception 'con_edition_days: people stand in this day''s blocks' using errcode = 'check_violation';
	end if;

	return old;
end;
$$;


ALTER FUNCTION "private"."keep_con_day_in_use"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."keep_deleted_member_without_rank"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
begin
	new.rank := 'member';
	new.rank_synced_at := null;
	return new;
end;
$$;


ALTER FUNCTION "private"."keep_deleted_member_without_rank"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."keep_own_manage_access"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
declare
	access_left public.access;
begin
	if current_user <> 'authenticated' or old.member_id <> private.current_member_id() then
		return old;
	end if;

	select coalesce(max(cell.access), 'none')
	into access_left
	from public.module_access as cell
	join public.members as member on member.id = old.member_id
	where cell.module = 'manage'
		and (
			cell.rank = member.rank
			or cell.internal_role in (
				select held.internal_role
				from public.member_internal_roles as held
				where held.member_id = member.id and held.internal_role <> old.internal_role
			)
		);

	if access_left <> 'edit' then
		raise exception 'member_internal_roles: you cannot take away your own access to Beheer'
			using errcode = 'check_violation';
	end if;
	return old;
end;
$$;


ALTER FUNCTION "private"."keep_own_manage_access"() OWNER TO "postgres";


COMMENT ON FUNCTION "private"."keep_own_manage_access"() IS 'Trigger on member_internal_roles that refuses taking away a member''s own role when that role is what gives them edit access to Beheer. It is security invoker on purpose: current_user is then the role of the request, so only a removal by the signed-in member through the browser is checked, and the functions of this database that remove roles for a good reason (deleting an account) run as their owner and pass.';



CREATE OR REPLACE FUNCTION "private"."keep_roster_way_in_use"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
	perform 1 from public.events where id = new.event_id for update;

	if exists (
		select 1
		from public.roster_entries as entry
		join public.blocks as block on block.id = entry.block_id
		join public.con_edition_days as con_day on con_day.id = block.day_id
		where con_day.event_id = new.event_id
	) then
		raise exception 'con_editions: people stand in the roster' using errcode = 'check_violation';
	end if;

	return new;
end;
$$;


ALTER FUNCTION "private"."keep_roster_way_in_use"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."limit_convention_mail_addresses"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
	perform 1 from public.conventions where id = new.convention_id for update;

	if (select count(*) from public.convention_mail_addresses where convention_id = new.convention_id) >= 20 then
		raise exception 'A convention has at most 20 mail addresses' using errcode = '23514';
	end if;

	return new;
end;
$$;


ALTER FUNCTION "private"."limit_convention_mail_addresses"() OWNER TO "postgres";


COMMENT ON FUNCTION "private"."limit_convention_mail_addresses"() IS 'Trigger that caps the mail addresses of a convention, which a check constraint cannot count. Security definer so it counts every row whoever inserts, and it locks the convention first, so two saves at the same moment cannot pass the cap together.';



CREATE OR REPLACE FUNCTION "private"."limit_survey_answers_by_ip"("target_survey" bigint) RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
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
$$;


ALTER FUNCTION "private"."limit_survey_answers_by_ip"("target_survey" bigint) OWNER TO "postgres";


COMMENT ON FUNCTION "private"."limit_survey_answers_by_ip"("target_survey" bigint) IS 'Refuses an answer without an account (PT429) when its internet address already gave too many answers to the survey in the last hour; otherwise counts this one, keeping only a keyed hash of the address. The address is the first one in X-Forwarded-For; without that header there is no address, so nothing is counted or refused. That header can be forged, so this slows a flood down rather than stopping a determined one.';



CREATE OR REPLACE FUNCTION "private"."link_member_to_auth_user"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	discord_id text := new.raw_user_meta_data ->> 'provider_id';
begin
	if new.raw_app_meta_data ->> 'provider' is distinct from 'discord' or discord_id is null then
		return new;
	end if;

	-- Discord's display name is global_name; full_name holds the username (the handle).
	insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, discord_avatar_url)
	values (
		discord_id,
		new.id,
		coalesce(new.raw_user_meta_data -> 'custom_claims' ->> 'global_name', new.raw_user_meta_data ->> 'full_name'),
		new.raw_user_meta_data ->> 'full_name',
		new.raw_user_meta_data ->> 'avatar_url'
	)
	on conflict on constraint members_discord_id_key do update set
		auth_user_id = excluded.auth_user_id,
		discord_name = excluded.discord_name,
		discord_handle = excluded.discord_handle,
		discord_avatar_url = excluded.discord_avatar_url,
		deleted_at = null;
	return new;
end;
$$;


ALTER FUNCTION "private"."link_member_to_auth_user"() OWNER TO "postgres";


COMMENT ON FUNCTION "private"."link_member_to_auth_user"() IS 'Trigger on auth.users that links a new Discord sign-in to the members row with that Discord ID, or makes one with rank member. The Discord ID is read from raw_user_meta_data, which a user can edit later, so it is trusted only here, at creation, and only when raw_app_meta_data (which only the Auth server writes) says the provider is Discord; an e-mail sign-up with a made-up provider_id is ignored.';



CREATE OR REPLACE FUNCTION "private"."list_survey_answer_places"("question" "jsonb") RETURNS SETOF integer
    LANGUAGE "sql" IMMUTABLE
    SET "search_path" TO ''
    AS $$
	select place
	from generate_series(1, case when question ->> 'kind' = 'rating' then (question ->> 'scaleMax')::numeric::integer else 0 end) as place
	union all
	select place
	from generate_series(0, case
		when question ->> 'kind' in ('single', 'multiple', 'yes_no', 'list')
			then jsonb_array_length(question -> 'items') + case when (question ->> 'hasOther')::boolean then 1 else 0 end - 1
		else -1
	end) as place;
$$;


ALTER FUNCTION "private"."list_survey_answer_places"("question" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."list_survey_questions"("pages" "jsonb") RETURNS TABLE("page_key" "text", "page_place" bigint, "question_place" bigint, "follow_up_place" bigint, "question" "jsonb", "parent" "jsonb")
    LANGUAGE "sql" IMMUTABLE
    SET "search_path" TO ''
    AS $$
	select listed.page_key, listed.page_place, listed.question_place, listed.follow_up_place, listed.question, listed.parent
	from (
		select page.value ->> 'key' as page_key,
			page.place as page_place,
			asked.place as question_place,
			0::bigint as follow_up_place,
			asked.value as question,
			null::jsonb as parent
		from jsonb_array_elements(pages) with ordinality as page (value, place)
		cross join jsonb_array_elements(page.value -> 'questions') with ordinality as asked (value, place)
		union all
		select page.value ->> 'key', page.place, asked.place, follow_up.place, follow_up.value, asked.value
		from jsonb_array_elements(pages) with ordinality as page (value, place)
		cross join jsonb_array_elements(page.value -> 'questions') with ordinality as asked (value, place)
		cross join jsonb_array_elements(asked.value -> 'followUps') with ordinality as follow_up (value, place)
	) as listed
	order by listed.page_place, listed.question_place, listed.follow_up_place;
$$;


ALTER FUNCTION "private"."list_survey_questions"("pages" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."log_event_published"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
	if new.status <> 'published' or (tg_op = 'UPDATE' and old.status = 'published') then
		return new;
	end if;

	insert into public.audit_log (actor_member_id, action, details)
	values (
		coalesce(private.current_member_id(), new.created_by),
		'event_published',
		jsonb_build_object('event_id', new.id, 'name', new.name, 'slug', new.slug)
	);
	return new;
end;
$$;


ALTER FUNCTION "private"."log_event_published"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."log_expense_claim_paid"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
	if old.status = 'paid' or new.status <> 'paid' then
		return new;
	end if;

	insert into public.audit_log (actor_member_id, action, subject_member_id, details)
	values (
		new.paid_by,
		'expense_claim_paid',
		new.member_id,
		jsonb_build_object('claim_id', new.id, 'amount_cents', new.amount_cents, 'description', new.description)
	);
	return new;
end;
$$;


ALTER FUNCTION "private"."log_expense_claim_paid"() OWNER TO "postgres";


COMMENT ON FUNCTION "private"."log_expense_claim_paid"() IS 'Trigger that writes a step in the audit log when a claim is marked paid. Security definer because nobody may insert into audit_log directly: only functions of this database write it, as their owner.';



CREATE OR REPLACE FUNCTION "private"."log_internal_role_change"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
	if tg_op = 'INSERT' then
		insert into public.audit_log (actor_member_id, action, subject_member_id, details)
		values (new.granted_by, 'internal_role_granted', new.member_id, jsonb_build_object('internal_role', new.internal_role));
		return new;
	end if;

	insert into public.audit_log (actor_member_id, action, subject_member_id, details)
	values (private.current_member_id(), 'internal_role_revoked', old.member_id, jsonb_build_object('internal_role', old.internal_role));
	return old;
end;
$$;


ALTER FUNCTION "private"."log_internal_role_change"() OWNER TO "postgres";


COMMENT ON FUNCTION "private"."log_internal_role_change"() IS 'Trigger that writes a step in the audit log when an internal role is given or taken away. Security definer because nobody may insert into audit_log directly: only functions of this database write it, as their owner.';



CREATE OR REPLACE FUNCTION "private"."log_moderation_step"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
	if tg_table_name = 'member_links' and tg_op = 'DELETE' then
		if private.current_member_id() is null then
			return old;
		end if;

		insert into public.audit_log (actor_member_id, action, subject_member_id, details)
		values (
			private.current_member_id(),
			'link_removed',
			old.member_id,
			jsonb_build_object('other_member_id', old.other_member_id, 'kind', old.kind)
		);
		return old;
	end if;

	if tg_table_name = 'warns' then
		if tg_op = 'INSERT' then
			insert into public.audit_log (actor_member_id, action, subject_member_id, details)
			values (
				new.given_by,
				'warn_given',
				new.member_id,
				jsonb_build_object('colour', new.colour, 'reason', new.reason, 'is_combined', new.is_combined)
			);
		elsif old.revoked_at is null and new.revoked_at is not null then
			insert into public.audit_log (actor_member_id, action, subject_member_id, details)
			values (
				new.revoked_by,
				'warn_revoked',
				new.member_id,
				jsonb_build_object('colour', new.colour, 'reason', new.revoke_reason)
			);
		end if;
		return new;
	end if;

	if tg_table_name = 'bans' then
		if tg_op = 'INSERT' then
			insert into public.audit_log (actor_member_id, action, subject_member_id, details)
			values (
				new.banned_by,
				'ban_given',
				new.member_id,
				jsonb_build_object('reason', new.reason, 'also_in_discord', new.also_in_discord)
			);
		elsif old.lifted_at is null and new.lifted_at is not null then
			-- An unban comes from Amelia, so nobody in the dashboard did it.
			insert into public.audit_log (actor_member_id, action, subject_member_id, details)
			values (null, 'ban_lifted', new.member_id, '{}');
		end if;
		return new;
	end if;

	if tg_table_name = 'member_notes' then
		insert into public.audit_log (actor_member_id, action, subject_member_id, details)
		values (new.written_by, 'note_added', new.member_id, '{}');
		return new;
	end if;

	insert into public.audit_log (actor_member_id, action, subject_member_id, details)
	values (
		new.added_by,
		'link_added',
		new.member_id,
		jsonb_build_object('other_member_id', new.other_member_id, 'kind', new.kind)
	);
	return new;
end;
$$;


ALTER FUNCTION "private"."log_moderation_step"() OWNER TO "postgres";


COMMENT ON FUNCTION "private"."log_moderation_step"() IS 'Trigger that writes a step in the audit log for every warn, ban, note and member link, whoever writes it. Security definer because nobody may insert into audit_log directly. The nightly clean-up (nobody signed in) removes an old member link without a step, because a new step would keep its trace two more years.';



CREATE OR REPLACE FUNCTION "private"."log_module_access_change"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
	if new.access = old.access then
		return new;
	end if;

	insert into public.audit_log (actor_member_id, action, details)
	values (
		private.current_member_id(),
		'module_access_changed',
		jsonb_build_object(
			'rank', new.rank,
			'internal_role', new.internal_role,
			'module', new.module,
			'from', old.access,
			'to', new.access
		)
	);
	return new;
end;
$$;


ALTER FUNCTION "private"."log_module_access_change"() OWNER TO "postgres";


COMMENT ON FUNCTION "private"."log_module_access_change"() IS 'Trigger that writes a step in the audit log for every changed cell of the access table, whoever changes it. Security definer because nobody may insert into audit_log directly: only functions of this database write it, as their owner.';



CREATE OR REPLACE FUNCTION "private"."log_note_removed"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
	if tg_op = 'UPDATE' then
		if old.archived_at is null and new.archived_at is not null then
			insert into public.audit_log (actor_member_id, action, subject_member_id, details)
			values (new.archived_by, 'note_removed', new.member_id, '{}');
		end if;
		return new;
	end if;

	if private.current_member_id() is null then
		return old;
	end if;

	if old.archived_at is null then
		insert into public.audit_log (actor_member_id, action, subject_member_id, details)
		values (private.current_member_id(), 'note_removed', old.member_id, '{}');
	end if;
	return old;
end;
$$;


ALTER FUNCTION "private"."log_note_removed"() OWNER TO "postgres";


COMMENT ON FUNCTION "private"."log_note_removed"() IS 'Trigger that writes a step in the audit log when a note is archived, or when it is deleted before it was archived; deleting a note that is already archived writes no second step. Security definer because nobody may insert into audit_log directly. The nightly clean-up (nobody signed in) removes an old note without a step, because a new step would keep its trace two more years.';



CREATE OR REPLACE FUNCTION "private"."log_page_version_approved"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
	if new.status <> 'live' or old.status = 'live' then
		return new;
	end if;

	insert into public.audit_log (actor_member_id, action, subject_member_id, details)
	select
		coalesce(private.current_member_id(), new.decided_by),
		'page_version_approved',
		new.sent_by,
		jsonb_build_object('page_id', page.id, 'version_id', new.id, 'title', page.title, 'path', page.path)
	from public.pages as page
	where page.id = new.page_id;
	return new;
end;
$$;


ALTER FUNCTION "private"."log_page_version_approved"() OWNER TO "postgres";


COMMENT ON FUNCTION "private"."log_page_version_approved"() IS 'Trigger that writes a step in the audit log when a version of a page goes live. Security definer because nobody may insert into audit_log directly: only functions of this database write it, as their owner.';



CREATE OR REPLACE FUNCTION "private"."log_post_published"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
	if new.status <> 'published' or (tg_op = 'UPDATE' and old.status = 'published') then
		return new;
	end if;

	insert into public.audit_log (actor_member_id, action, details)
	values (
		coalesce(private.current_member_id(), new.published_by),
		'post_published',
		jsonb_build_object('post_id', new.id, 'title', new.title, 'slug', new.slug)
	);
	return new;
end;
$$;


ALTER FUNCTION "private"."log_post_published"() OWNER TO "postgres";


COMMENT ON FUNCTION "private"."log_post_published"() IS 'Trigger that writes a step in the audit log when a post is published. Security definer because nobody may insert into audit_log directly: only functions of this database write it, as their owner.';



CREATE OR REPLACE FUNCTION "private"."log_survey_sent"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
	if new.status <> 'open' or old.status <> 'draft' then
		return new;
	end if;

	insert into public.audit_log (actor_member_id, action, details)
	values (
		coalesce(private.current_member_id(), new.sent_by),
		'survey_sent',
		jsonb_build_object('survey_id', new.id, 'title', new.title)
	);
	return new;
end;
$$;


ALTER FUNCTION "private"."log_survey_sent"() OWNER TO "postgres";


COMMENT ON FUNCTION "private"."log_survey_sent"() IS 'Trigger that writes a step in the audit log when a survey is sent. Security definer because nobody may insert into audit_log directly: only functions of this database write it, as their owner.';



CREATE OR REPLACE FUNCTION "private"."mail_sync_batch_size"() RETURNS integer
    LANGUAGE "sql" IMMUTABLE
    AS $$
	select 25;
$$;


ALTER FUNCTION "private"."mail_sync_batch_size"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."may_be_on_thank_you_wall"("target_member" bigint) RETURNS boolean
    LANGUAGE "sql" STABLE
    SET "search_path" TO ''
    AS $$
	select exists (
		select 1
		from public.incomes as income
		join public.kofi_names as kofi_name on kofi_name.name = income.source
		where income.kind = 'kofi' and kofi_name.member_id = target_member
	);
$$;


ALTER FUNCTION "private"."may_be_on_thank_you_wall"("target_member" bigint) OWNER TO "postgres";


COMMENT ON FUNCTION "private"."may_be_on_thank_you_wall"("target_member" bigint) IS 'Whether a member may have their name on the Thank you wall: only who gave, so who has a Ko-fi donation under a Ko-fi name linked to them, whatever the amount. Only functions of this database call it, as their owner.';



CREATE OR REPLACE FUNCTION "private"."may_hold_mailbox"("target_member_id" bigint) RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	select exists (
		select 1
		from public.members
		where id = target_member_id
			and auth_user_id is not null
			and rank >= 'yakuza'
	);
$$;


ALTER FUNCTION "private"."may_hold_mailbox"("target_member_id" bigint) OWNER TO "postgres";


COMMENT ON FUNCTION "private"."may_hold_mailbox"("target_member_id" bigint) IS 'Whether a member may hold a mailbox: they can sign in and their rank is yakuza or higher. A holder who drops below that or deletes their account loses the mailbox at once. Security definer, so the check reads the member''s rank whoever asks.';



CREATE OR REPLACE FUNCTION "private"."may_open_messages"("target_member_id" bigint) RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	select private.may_hold_mailbox(target_member_id)
		or exists (
			select 1
			from public.member_internal_roles as held
			where held.member_id = target_member_id
				and held.internal_role = 'web_developer'
		);
$$;


ALTER FUNCTION "private"."may_open_messages"("target_member_id" bigint) OWNER TO "postgres";


COMMENT ON FUNCTION "private"."may_open_messages"("target_member_id" bigint) IS 'Whether a member may open Berichten: whoever may hold a mailbox, also before a web developer gives them one, and every web developer, who uses every mailbox. member_access_level() gives it as the access to Berichten, which has no cells in module_access.';



CREATE OR REPLACE FUNCTION "private"."may_use_forms"("target_member_id" bigint) RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	select coalesce((select rank = 'oyabun' from public.members where id = target_member_id), false);
$$;


ALTER FUNCTION "private"."may_use_forms"("target_member_id" bigint) OWNER TO "postgres";


COMMENT ON FUNCTION "private"."may_use_forms"("target_member_id" bigint) IS 'Whether a member may read, answer, mark and remove the forms of the site: the oyabun alone. Written for any member, so a notification can find them, and can_use_forms() asks it for the signed-in one, so the rule is written once; security definer, so it reads the rank whoever asks.';



CREATE OR REPLACE FUNCTION "private"."member_access_level"("target_member_id" bigint, "target_module" "public"."dashboard_module") RETURNS "public"."access"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	select case
		when target_module <> 'messages' then (
			select coalesce(max(cell.access), 'none')
			from public.module_access as cell
			join public.members as member on member.id = target_member_id
			where cell.module = target_module
				and (
					cell.rank = member.rank
					or cell.internal_role in (
						select held.internal_role
						from public.member_internal_roles as held
						where held.member_id = member.id
					)
				)
		)
		when private.may_open_messages(target_member_id) then 'edit'
		else 'none'
	end::public.access;
$$;


ALTER FUNCTION "private"."member_access_level"("target_member_id" bigint, "target_module" "public"."dashboard_module") OWNER TO "postgres";


COMMENT ON FUNCTION "private"."member_access_level"("target_member_id" bigint, "target_module" "public"."dashboard_module") IS 'The access any member has to one module: for Berichten the rule of may_open_messages(), for every other module the highest cell of their rank and their internal roles. Security definer so it reads the rank and roles of any member, past the policies that show a member only their own rows. Only other functions call it, as their owner, so no role may execute it.';



CREATE OR REPLACE FUNCTION "private"."moderation_is_kept"("target_member" bigint) RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	select coalesce((
		select member.in_server
			or member.last_seen_at is null
			or member.last_seen_at >= now() - interval '5 years'
			or exists (select 1 from public.bans as ban where ban.member_id = member.id and ban.lifted_at is null)
		from public.members as member
		where member.id = target_member
	), true);
$$;


ALTER FUNCTION "private"."moderation_is_kept"("target_member" bigint) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."my_blocks_url"("target_event" bigint) RETURNS "text"
    LANGUAGE "sql" IMMUTABLE
    SET "search_path" TO ''
    AS $$
	select '/dashboard/evenementen/mijn-blokken/?id=' || target_event;
$$;


ALTER FUNCTION "private"."my_blocks_url"("target_event" bigint) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."notify_changed_address"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	event_name text;
begin
	select name into event_name from public.events where id = new.event_id and status = 'published';

	if event_name is not null and new.address is distinct from old.address then
		perform private.notify_signups(new.event_id, event_name || ' is veranderd', 'Het adres is anders. Kijk op de pagina.');
	end if;
	return new;
end;
$$;


ALTER FUNCTION "private"."notify_changed_address"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."notify_changed_event"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
	if new.status = 'published' and old.status = 'published' and (
		new.starts_at is distinct from old.starts_at
		or new.ends_at is distinct from old.ends_at
		or new.place is distinct from old.place
	) then
		perform private.notify_signups(new.id, new.name || ' is veranderd', 'De datum, de tijd of de plek is anders. Kijk op de pagina.');
	end if;
	return new;
end;
$$;


ALTER FUNCTION "private"."notify_changed_event"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."notify_event_full"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	event public.events;
	taken integer;
	full_title text;
begin
	if new.status <> 'signed_up' then
		return new;
	end if;

	select * into event from public.events where id = new.event_id;

	if event.status <> 'published' or event.signup_limit is null or event.created_by is null then
		return new;
	end if;

	select count(*) into taken from public.signups where event_id = event.id and status = 'signed_up';

	if taken < event.signup_limit then
		return new;
	end if;

	full_title := event.name || ' is vol';

	if exists (
		select 1
		from public.notifications as notification
		where notification.member_id = event.created_by
			and notification.kind = 'events'
			and notification.event_id = event.id
			and notification.title = full_title
	) then
		return new;
	end if;

	insert into public.notifications (member_id, kind, title, body, href, event_id)
	values (
		event.created_by,
		'events',
		full_title,
		case
			when event.has_waitlist then 'Alle ' || event.signup_limit || ' plekken zijn bezet. Wie zich nu aanmeldt, komt op de wachtlijst.'
			else 'Alle ' || event.signup_limit || ' plekken zijn bezet. Aanmelden is gesloten.'
		end,
		private.event_page_url(event.id),
		event.id
	);

	return new;
end;
$$;


ALTER FUNCTION "private"."notify_event_full"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."notify_internal_role_given"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	role_label text := case new.internal_role
		when 'editor' then 'Redacteur'
		when 'treasurer' then 'Penningmeester'
		else 'Web-developer'
	end;
	giver text := private.first_name(new.granted_by);
	new_modules text[];
	module_count integer;
	module_list text;
begin
	if new.granted_by is null then
		return new;
	end if;

	select array_agg(
		case gained.module
			when 'start' then 'Start'
			when 'events' then 'Evenementen'
			when 'cons' then 'Cons'
			when 'members' then 'Leden'
			when 'money' then 'Geld'
			when 'content' then 'Inhoud'
			when 'manage' then 'Beheer'
			else 'Jij'
		end
		order by gained.module
	)
	into new_modules
	from public.module_access as gained
	join public.members as member on member.id = new.member_id
	where gained.internal_role = new.internal_role
		and gained.access > (
			select coalesce(max(had.access), 'none')
			from public.module_access as had
			where had.module = gained.module
				and (
					had.rank = member.rank
					or had.internal_role in (
						select held.internal_role
						from public.member_internal_roles as held
						where held.member_id = member.id and held.internal_role <> new.internal_role
					)
				)
		);

	module_count := coalesce(array_length(new_modules, 1), 0);

	-- "Inhoud", "Inhoud en Evenementen", "Geld, Inhoud en Evenementen".
	if module_count = 1 then
		module_list := new_modules[1];
	elsif module_count > 1 then
		module_list := array_to_string(new_modules[1:module_count - 1], ', ') || ' en ' || new_modules[module_count];
	end if;

	insert into public.notifications (member_id, kind, title, body, href)
	values (
		new.member_id,
		'internal_roles',
		'Je bent nu ' || lower(role_label),
		coalesce(giver, 'Beheer') || ' gaf je de rol ' || role_label || '.' || coalesce(' Je ziet nu ' || module_list || '.', ''),
		'/dashboard/'
	);
	return new;
end;
$$;


ALTER FUNCTION "private"."notify_internal_role_given"() OWNER TO "postgres";


COMMENT ON FUNCTION "private"."notify_internal_role_given"() IS 'Trigger that tells a member about an internal role they were given and the modules it opens for them. Security definer because nobody may insert notifications directly.';



CREATE OR REPLACE FUNCTION "private"."notify_mail_readers"("target_mailbox_id" bigint, "target_conversation_id" bigint, "title" "text", "body" "text") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	form_id bigint;
	recipient_ids bigint[];
begin
	select form_message_id into form_id from public.mail_conversations where id = target_conversation_id;

	select array_agg(holder.member_id) into recipient_ids
	from public.mailbox_holders as holder
	where holder.mailbox_id = target_mailbox_id and private.may_hold_mailbox(holder.member_id);

	if form_id is not null then
		select array_agg(member.id) into recipient_ids
		from public.members as member
		where member.id = any (coalesce(recipient_ids, '{}')) or private.may_use_forms(member.id);
	elsif recipient_ids is null then
		select array_agg(held.member_id) into recipient_ids
		from public.member_internal_roles as held
		where held.internal_role = 'web_developer';
	end if;

	insert into public.notifications (member_id, kind, title, body, href)
	select
		recipient_id,
		'mail',
		notify_mail_readers.title,
		notify_mail_readers.body,
		case
			when form_id is null then '/dashboard/berichten/mail/?id=' || target_conversation_id
			else '/dashboard/berichten/?id=' || form_id
		end
	from unnest(recipient_ids) as recipient_id;
end;
$$;


ALTER FUNCTION "private"."notify_mail_readers"("target_mailbox_id" bigint, "target_conversation_id" bigint, "title" "text", "body" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."notify_new_expense_claim"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
	insert into public.notifications (member_id, kind, title, body, href)
	select held.member_id, 'expense_claims', 'Nieuwe declaratie van ' || private.first_name(new.member_id),
		new.description || ' · ' || private.format_euros(new.amount_cents),
		'/dashboard/geld/declaraties/declaratie/?id=' || new.id
	from public.member_internal_roles as held
	where held.internal_role = 'treasurer' and held.member_id <> new.member_id;

	return new;
end;
$$;


ALTER FUNCTION "private"."notify_new_expense_claim"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."notify_new_form"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
	insert into public.notifications (member_id, kind, title, body, href)
	select
		member.id,
		'forms',
		'Nieuw formulier: ' || new.subject,
		concat_ws(' · ', new.name, new.form_name),
		'/dashboard/berichten/?id=' || new.id
	from public.members as member
	where private.may_use_forms(member.id);

	return null;
end;
$$;


ALTER FUNCTION "private"."notify_new_form"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."notify_new_mail"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	mailbox_address text;
	sender text;
begin
	select address into mailbox_address from public.mailboxes where id = new.mailbox_id;

	select btrim(contact.organisation) into sender
	from public.convention_contacts as contact
	where lower(contact.email) = lower(new.from_address) and contact.organisation is not null
	order by lower(btrim(contact.organisation)), contact.id
	limit 1;

	perform private.notify_mail_readers(
		new.mailbox_id,
		new.conversation_id,
		'Nieuwe mail op ' || split_part(mailbox_address, '@', 1) || '@',
		concat_ws(' · ', coalesce(sender, nullif(btrim(new.from_name), ''), new.from_address), nullif(btrim(new.subject), ''))
	);

	return null;
end;
$$;


ALTER FUNCTION "private"."notify_new_mail"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."notify_new_staff"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
	if new.member_id is not null
		and exists (select 1 from public.events as event where event.id = new.event_id and event.status = 'published')
	then
		perform private.tell_staff(new.event_id, array[new.member_id]);
	end if;

	return new;
end;
$$;


ALTER FUNCTION "private"."notify_new_staff"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."notify_published_event"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
	if new.status <> 'published' or (tg_op = 'UPDATE' and old.status = 'published') then
		return new;
	end if;

	insert into public.notifications (member_id, kind, title, body, href, event_id)
	select member.id, 'events', 'Nieuw: ' || new.name, new.short_description, private.event_page_url(new.id), new.id
	from public.members as member
	where member.auth_user_id is not null
		and member.id is distinct from private.current_member_id()
		and not exists (
			select 1
			from public.notification_preferences as preference
			where preference.member_id = member.id and preference.kind = 'events' and not preference.push
		);
	return new;
end;
$$;


ALTER FUNCTION "private"."notify_published_event"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."notify_signups"("target_event" bigint, "title" "text", "body" "text") RETURNS "void"
    LANGUAGE "sql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	insert into public.notifications (member_id, kind, title, body, href, event_id)
	select signup.member_id, 'events', title, body, private.event_page_url(target_event), target_event
	from public.signups as signup
	where signup.event_id = target_event;
$$;


ALTER FUNCTION "private"."notify_signups"("target_event" bigint, "title" "text", "body" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."notify_staff_of_published_con"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
	perform private.tell_staff(
		new.id,
		(select coalesce(array_agg(staff.member_id), '{}') from public.staff where staff.event_id = new.id and staff.member_id is not null)
	);

	return new;
end;
$$;


ALTER FUNCTION "private"."notify_staff_of_published_con"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."page_editor_url"("target_page" bigint) RETURNS "text"
    LANGUAGE "sql" IMMUTABLE
    SET "search_path" TO ''
    AS $$
	select '/dashboard/inhoud/pagina/?id=' || target_page;
$$;


ALTER FUNCTION "private"."page_editor_url"("target_page" bigint) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."pass_expired_offers"() RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	expired public.signups;
	event_name text;
	is_passed_on boolean;
begin
	for expired in
		select * from public.signups
		where status = 'offered' and offer_expires_at <= now()
		order by event_id, offer_expires_at
	loop
		select name into event_name from public.events where id = expired.event_id for update;

		delete from public.signups where id = expired.id;

		is_passed_on := private.fill_open_spots(expired.event_id);

		insert into public.notifications (member_id, kind, title, body, href, event_id)
		values (
			expired.member_id,
			'waitlist',
			'Je 24 uur voor ' || event_name || ' zijn om',
			case
				when is_passed_on then 'Je nam de plek niet op tijd. Je plek ging naar de volgende op de wachtlijst.'
				else 'Je nam de plek niet op tijd. Hij is weer vrij; meld je gerust opnieuw aan.'
			end,
			private.event_page_url(expired.event_id),
			expired.event_id
		);
	end loop;
end;
$$;


ALTER FUNCTION "private"."pass_expired_offers"() OWNER TO "postgres";


COMMENT ON FUNCTION "private"."pass_expired_offers"() IS 'Every offer whose 24 hours have passed: the member leaves the list and the next on the waiting list gets the offer. The member is told the spot went to the next on the waiting list, never to whom: who goes is for the event team. Run every 5 minutes by pg_cron; nobody else may call it.';



CREATE OR REPLACE FUNCTION "private"."protect_fixed_access_cells"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
declare
	fixed public.access;
begin
	if tg_op = 'DELETE' then
		if private.fixed_access(old.rank, old.internal_role, old.module) is not null then
			raise exception 'module_access: the % cell is fixed and cannot be removed', old.module
				using errcode = 'check_violation';
		end if;
		return old;
	end if;

	if tg_op = 'UPDATE' and (
		new.rank is distinct from old.rank
		or new.internal_role is distinct from old.internal_role
		or new.module <> old.module
	) then
		raise exception 'module_access: a cell cannot move; change its access instead'
			using errcode = 'check_violation';
	end if;

	fixed := private.fixed_access(new.rank, new.internal_role, new.module);
	if fixed is not null and new.access <> fixed then
		raise exception 'module_access: the % cell is fixed at %', new.module, fixed
			using errcode = 'check_violation';
	end if;
	return new;
end;
$$;


ALTER FUNCTION "private"."protect_fixed_access_cells"() OWNER TO "postgres";


COMMENT ON FUNCTION "private"."protect_fixed_access_cells"() IS 'Trigger on module_access that keeps the fixed cells (fixed_access) as they are and every cell in its place, whoever inserts, updates or deletes a row: save_module_access() for Beheer or a migration, since no role has a write grant on the table. A cell may change its access, never its rank, internal role or module, and a fixed cell can be neither changed nor deleted row by row; a TRUNCATE fires no row trigger, so this one does not stop it.';



CREATE OR REPLACE FUNCTION "private"."put_mail_in_conversation"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
	if new.conversation_id is not null then
		return new;
	end if;

	-- The same mail fetched twice: it gets the conversation of the stored one, and the insert then skips it (mail-sync
	-- inserts with "on conflict do nothing"), so no empty conversation is left behind.
	select stored.conversation_id into new.conversation_id
	from public.mail_messages as stored
	where stored.mailbox_id = new.mailbox_id and stored.message_id = new.message_id;

	if new.conversation_id is not null then
		return new;
	end if;

	select stored.conversation_id into new.conversation_id
	from public.mail_messages as stored
	where stored.mailbox_id = new.mailbox_id
		and (stored.message_id = new.in_reply_to or stored.message_id = any (new.reference_ids))
	order by stored.sent_or_received_at desc
	limit 1;

	if new.conversation_id is not null then
		return new;
	end if;

	insert into public.mail_conversations (mailbox_id, subject, contact_address, contact_name, last_message_at)
	values (new.mailbox_id, new.subject, new.from_address, new.from_name, new.sent_or_received_at)
	returning id into new.conversation_id;

	return new;
end;
$$;


ALTER FUNCTION "private"."put_mail_in_conversation"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."queue_mail_server_removal"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
	if old.imap_uid is not null and old.folder_id is not null then
		insert into public.mail_server_removals (mailbox_id, folder_id, uid, uid_validity)
		select old.mailbox_id, old.folder_id, old.imap_uid, folder.uid_validity
		from public.mail_folders as folder
		where folder.id = old.folder_id and folder.role <> 'trash';
	end if;

	return old;
end;
$$;


ALTER FUNCTION "private"."queue_mail_server_removal"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."read_form_replies"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
	update public.mail_messages as mail
	set read_at = new.read_at
	from public.mail_conversations as conversation
	where conversation.form_message_id = new.id
		and mail.conversation_id = conversation.id
		and mail.direction = 'in'
		and mail.read_at is null;

	return null;
end;
$$;


ALTER FUNCTION "private"."read_form_replies"() OWNER TO "postgres";


COMMENT ON FUNCTION "private"."read_form_replies"() IS 'Trigger that marks the replies to a form read when the form is read, so mail-sync marks them read on the server too. A trigger running as its owner, because who may use the forms changes a form, not the mail of the mailbox.';



CREATE OR REPLACE FUNCTION "private"."receipts_kept_from"() RETURNS "date"
    LANGUAGE "sql" STABLE
    SET "search_path" TO ''
    AS $$
	select (date_trunc('year', (now() at time zone 'Europe/Amsterdam')::date) - interval '2 years')::date;
$$;


ALTER FUNCTION "private"."receipts_kept_from"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."refuse_audit_log_change"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
begin
	if tg_op = 'DELETE' then
		if old.created_at < now() - interval '2 years' then
			return old;
		end if;
	end if;

	raise exception 'audit_log is append-only: rows cannot be changed or removed'
		using errcode = 'insufficient_privilege';
end;
$$;


ALTER FUNCTION "private"."refuse_audit_log_change"() OWNER TO "postgres";


COMMENT ON FUNCTION "private"."refuse_audit_log_change"() IS 'Trigger that keeps the audit log append-only, also for the database owner: every update and truncate is refused, and a delete only passes for a step older than two years, which the nightly clean-up removes. No role has a delete grant on audit_log, so only the owner can delete at all and the age is the only check needed.';



CREATE OR REPLACE FUNCTION "private"."refuse_removing_used_media"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
begin
	if exists (select 1 from private.find_media_uses(old.path)) then
		raise exception 'This photo is still on a page or a post; take it out there first'
			using errcode = 'foreign_key_violation';
	end if;

	return old;
end;
$$;


ALTER FUNCTION "private"."refuse_removing_used_media"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."refuse_thank_you_wall_without_support"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
	if not private.may_be_on_thank_you_wall(new.id) then
		raise exception 'members: only who gave on Ko-fi can put their name on the Thank you wall' using errcode = 'check_violation';
	end if;

	return new;
end;
$$;


ALTER FUNCTION "private"."refuse_thank_you_wall_without_support"() OWNER TO "postgres";


COMMENT ON FUNCTION "private"."refuse_thank_you_wall_without_support"() IS 'Trigger on members that refuses switching a name on for the Thank you wall without a donation. Security definer, because the member who saves may not execute the rule, and without access to Geld may not read the Ko-fi names and incomes it looks at.';



CREATE OR REPLACE FUNCTION "private"."remove_convention_documents"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
	delete from public.convention_documents as document
	using public.con_editions as edition
	where edition.event_id = document.event_id
		and edition.convention_id = old.id;

	return old;
end;
$$;


ALTER FUNCTION "private"."remove_convention_documents"() OWNER TO "postgres";


COMMENT ON FUNCTION "private"."remove_convention_documents"() IS 'Trigger that removes the documents of every edition of a convention that is removed. Security definer because the caller may not see every edition (a draft con is hidden from Cons without edit access to Evenementen), and its documents must go as well; only who may remove the convention reaches it.';



CREATE OR REPLACE FUNCTION "private"."remove_expired_data"() RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	today date := (now() at time zone 'Europe/Amsterdam')::date;
	changed jsonb := '{}';
	affected bigint;
	leaving bigint;
begin
	-- 1. A site account without sign-in or refreshed session for two years goes; the person stays a member. Supabase
	-- does not update last_sign_in_at when an installed app refreshes its session, so the newest session counts too.
	-- auth.sessions.refreshed_at has no time zone and is in UTC.
	affected := 0;
	for leaving in
		select member.id
		from public.members as member
		join auth.users as account on account.id = member.auth_user_id
		where greatest(
			account.last_sign_in_at,
			(
				select max(greatest(session.refreshed_at at time zone 'UTC', session.updated_at))
				from auth.sessions as session
				where session.user_id = account.id
			)
		) < now() - interval '2 years'
	loop
		perform private.remove_site_account(leaving);
		affected := affected + 1;
	end loop;
	changed := changed || jsonb_build_object('site_accounts', affected);

	-- 2. A member who left the server and was not seen there for two years is forgotten.
	affected := 0;
	for leaving in
		select id from public.members
		where not in_server and last_seen_at < now() - interval '2 years' and deleted_at is null
	loop
		perform private.forget_member(leaving);
		affected := affected + 1;
	end loop;
	changed := changed || jsonb_build_object('forgotten_members', affected);

	-- 3. Badge scans lose their member after two years.
	update public.scans set member_id = null
	where member_id is not null and scanned_at < now() - interval '2 years';
	get diagnostics affected = row_count;
	changed := changed || jsonb_build_object('scans', affected);

	-- 4. A year after an event is over, its waiting list goes and its sign-ups lose their member.
	delete from public.signups as signup
	using public.events as event
	where event.id = signup.event_id
		and signup.status <> 'signed_up'
		and not event.is_weekly
		and coalesce(event.ends_at, event.starts_at) < now() - interval '1 year';
	get diagnostics affected = row_count;
	changed := changed || jsonb_build_object('waiting_list', affected);

	update public.signups as signup
	set member_id = null
	from public.events as event
	where event.id = signup.event_id
		and signup.member_id is not null
		and not event.is_weekly
		and coalesce(event.ends_at, event.starts_at) < now() - interval '1 year';
	get diagnostics affected = row_count;
	changed := changed || jsonb_build_object('signups', affected);

	-- 5. A year after an event is over, its staff goes, with their days, roster, withdrawals and packing list.
	delete from public.staff as staff
	using public.events as event
	where event.id = staff.event_id
		and not event.is_weekly
		and coalesce(event.ends_at, event.starts_at) < now() - interval '1 year';
	get diagnostics affected = row_count;
	changed := changed || jsonb_build_object('staff', affected);

	-- 6. A year after a survey closed, its answers become anonymous and who took part goes; the results stay.
	update public.survey_responses as response
	set member_id = null, discord_handle = null, mode = 'anonymous'
	from public.surveys as survey
	where survey.id = response.survey_id
		and response.mode <> 'anonymous'
		and survey.closes_on < (today - interval '1 year')::date;
	get diagnostics affected = row_count;
	changed := changed || jsonb_build_object('survey_answers', affected);

	delete from public.survey_participants as participant
	using public.surveys as survey
	where survey.id = participant.survey_id
		and survey.closes_on < (today - interval '1 year')::date;
	get diagnostics affected = row_count;
	changed := changed || jsonb_build_object('survey_participants', affected);

	-- 7. Contact form messages and mail conversations go two years after their last message.
	delete from public.form_messages where created_at < now() - interval '2 years';
	get diagnostics affected = row_count;
	changed := changed || jsonb_build_object('form_messages', affected);

	delete from public.mail_conversations where last_message_at < now() - interval '2 years';
	get diagnostics affected = row_count;
	changed := changed || jsonb_build_object('mail_conversations', affected);

	-- 8. A Ko-fi income keeps its amount and date but loses the supporter's name after two years, and a Ko-fi name's
	-- link to a member goes after two years.
	update public.incomes
	set source = 'Ko-fi'
	where kind = 'kofi' and source <> 'Ko-fi' and received_on < (today - interval '2 years')::date;
	get diagnostics affected = row_count;
	changed := changed || jsonb_build_object('kofi_names_on_incomes', affected);

	delete from public.kofi_names where linked_at < now() - interval '2 years';
	get diagnostics affected = row_count;
	changed := changed || jsonb_build_object('kofi_links', affected);

	-- 9. A claim that is paid or rejected needs no bank details any more.
	update public.expense_claims
	set iban = null, account_holder = null
	where status in ('paid', 'rejected') and (iban is not null or account_holder is not null);
	get diagnostics affected = row_count;
	changed := changed || jsonb_build_object('bank_details', affected);

	-- 10. Two years after its money year, a paid or rejected claim keeps its amount and description but loses its
	-- member. Its receipt file goes through remove-expired-files.
	update public.expense_claims
	set member_id = null
	where status in ('paid', 'rejected') and member_id is not null and receipt_date < private.receipts_kept_from();
	get diagnostics affected = row_count;
	changed := changed || jsonb_build_object('claims', affected);

	-- 11–14. Moderation stays while its member is kept (moderation_is_kept): warns, also once they no longer count,
	-- lifted bans, notes and member links go together, five years after the member left the server, unless a ban still
	-- holds. A warn's or ban's Discord actions go with it.
	delete from public.warns where not private.moderation_is_kept(member_id);
	get diagnostics affected = row_count;
	changed := changed || jsonb_build_object('warns', affected);

	delete from public.bans where lifted_at is not null and not private.moderation_is_kept(member_id);
	get diagnostics affected = row_count;
	changed := changed || jsonb_build_object('bans', affected);

	delete from public.member_notes where not private.moderation_is_kept(member_id);
	get diagnostics affected = row_count;
	changed := changed || jsonb_build_object('notes', affected);

	delete from public.member_links
	where not private.moderation_is_kept(member_id) and not private.moderation_is_kept(other_member_id);
	get diagnostics affected = row_count;
	changed := changed || jsonb_build_object('member_links', affected);

	-- 16. A notification goes once it is read, and 30 days after it came, read or not.
	delete from public.notifications where read_at is not null or created_at < now() - interval '30 days';
	get diagnostics affected = row_count;
	changed := changed || jsonb_build_object('notifications', affected);

	-- 17. The hourly counters of submissions per internet address keep an hour, also without a new submission.
	delete from private.form_submissions_by_ip where created_at < now() - interval '1 hour';
	get diagnostics affected = row_count;
	changed := changed || jsonb_build_object('form_counters', affected);

	delete from private.survey_answers_by_ip where created_at < now() - interval '1 hour';
	get diagnostics affected = row_count;
	changed := changed || jsonb_build_object('survey_counters', affected);

	-- 19. A forgotten member who is no longer in the server goes altogether once nothing refers to them any more. The
	-- foreign keys decide: a warn, ban, note or link that still points at them keeps the row. While someone is in the
	-- server, Amelia would make the row again, so it stays.
	affected := 0;
	for leaving in
		select id from public.members where deleted_at is not null and not in_server
	loop
		begin
			delete from public.members where id = leaving;
			affected := affected + 1;
		exception
			when foreign_key_violation then
				null;
		end;
	end loop;
	changed := changed || jsonb_build_object('member_rows', affected);

	-- 18. Last, so the steps this run wrote are young: audit steps older than two years go.
	delete from public.audit_log where created_at < now() - interval '2 years';
	get diagnostics affected = row_count;
	changed := changed || jsonb_build_object('audit_steps', affected);

	return changed;
end;
$$;


ALTER FUNCTION "private"."remove_expired_data"() OWNER TO "postgres";


COMMENT ON FUNCTION "private"."remove_expired_data"() IS 'Removes what is past its retention period, in numbered steps, all or nothing: a night that fails keeps the data one more day, and the next night tries again. pg_cron runs it as the database owner, and no role may execute it.';



CREATE OR REPLACE FUNCTION "private"."remove_site_account"("target_member" bigint) RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	account uuid;
begin
	select auth_user_id into account from public.members where id = target_member;

	delete from public.member_internal_roles where member_id = target_member;
	delete from public.notifications where member_id = target_member;
	delete from public.notification_preferences where member_id = target_member;
	delete from public.push_subscriptions where member_id = target_member;
	delete from public.mail_closings where member_id = target_member;

	update public.members
	set
		auth_user_id = null,
		display_name = null,
		favourite_anime = null,
		about = null,
		card_photo = 'discord',
		show_on_thank_you_wall = false,
		answered_card_steps = '{}',
		card_token = gen_random_uuid()
	where id = target_member;

	-- Its sessions and refresh tokens cascade.
	if account is not null then
		delete from auth.users where id = account;
	end if;
end;
$$;


ALTER FUNCTION "private"."remove_site_account"("target_member" bigint) OWNER TO "postgres";


COMMENT ON FUNCTION "private"."remove_site_account"("target_member" bigint) IS 'Removes the site account of a member, with what belongs only to that account and the profile fields they wrote; the person stays a member of the Discord server, with their history. The internal roles go first, while the row is still linked, so the audit log names who did it, and a new card token makes the old QR worthless.';



CREATE OR REPLACE FUNCTION "private"."request_deploy"() RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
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
		url := project_url || '/functions/v1/trigger-deploy',
		headers := jsonb_build_object('Content-Type', 'application/json', 'apikey', secret_key),
		body := '{}'::jsonb
	);
end;
$$;


ALTER FUNCTION "private"."request_deploy"() OWNER TO "postgres";


COMMENT ON FUNCTION "private"."request_deploy"() IS 'Asks the Edge Function trigger-deploy to build and deploy the site, through pg_net after the commit. It reads the address and the secret key from Vault itself, so the key is in no file; without those entries (a local database) it does nothing.';



CREATE OR REPLACE FUNCTION "private"."request_expired_files_removal"() RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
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
		url := project_url || '/functions/v1/remove-expired-files',
		headers := jsonb_build_object('Content-Type', 'application/json', 'apikey', secret_key),
		body := '{}'::jsonb
	);
end;
$$;


ALTER FUNCTION "private"."request_expired_files_removal"() OWNER TO "postgres";


COMMENT ON FUNCTION "private"."request_expired_files_removal"() IS 'Asks the Edge Function remove-expired-files to remove the files SQL cannot remove, after the nightly clean-up. It reads the address and the secret key from Vault itself, so the key is in no file; without those entries (a local database) it does nothing.';



CREATE OR REPLACE FUNCTION "private"."request_mail_sync"() RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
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


ALTER FUNCTION "private"."request_mail_sync"() OWNER TO "postgres";


COMMENT ON FUNCTION "private"."request_mail_sync"() IS 'Asks mail-sync to send the waiting answers and fetch new mail. It reads the address and the secret key from Vault itself, so the scheduled job needs nothing else and the key is in no file; without those entries (a local database) it does nothing.';



CREATE OR REPLACE FUNCTION "private"."request_mail_sync_for_answer"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
	perform private.request_mail_sync();

	return null;
end;
$$;


ALTER FUNCTION "private"."request_mail_sync_for_answer"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."send_event_reminders"() RETURNS "void"
    LANGUAGE "sql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	insert into public.notifications (member_id, kind, title, body, href, event_id)
	select
		signup.member_id,
		'reminders',
		'Morgen: ' || event.name,
		'Om ' || private.format_clock_time(event.starts_at) || coalesce(' · ' || event.place, ''),
		private.event_page_url(event.id),
		event.id
	from public.events as event
	join public.signups as signup on signup.event_id = event.id and signup.status = 'signed_up'
	cross join lateral (select ((now() at time zone 'Europe/Amsterdam')::date + 1) as day) as tomorrow
	where event.status = 'published'
		and (
			(event.starts_at at time zone 'Europe/Amsterdam')::date = tomorrow.day
			or (
				event.is_weekly
				and (event.starts_at at time zone 'Europe/Amsterdam')::date < tomorrow.day
				and extract(isodow from event.starts_at at time zone 'Europe/Amsterdam') = extract(isodow from tomorrow.day)
			)
		);
$$;


ALTER FUNCTION "private"."send_event_reminders"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."send_push_for_notification"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	project_url text;
	secret_key text;
begin
	select decrypted_secret into project_url from vault.decrypted_secrets where name = 'supabase_url';
	select decrypted_secret into secret_key from vault.decrypted_secrets where name = 'supabase_secret_key';

	if project_url is null or secret_key is null then
		return new;
	end if;

	perform net.http_post(
		url := project_url || '/functions/v1/send-push',
		headers := jsonb_build_object('Content-Type', 'application/json', 'apikey', secret_key),
		body := jsonb_build_object('notification_id', new.id)
	);

	return new;
end;
$$;


ALTER FUNCTION "private"."send_push_for_notification"() OWNER TO "postgres";


COMMENT ON FUNCTION "private"."send_push_for_notification"() IS 'Trigger that asks the Edge Function send-push to push a new notification, through pg_net after the commit. Security definer: whoever adds a notification needs no access to Vault or pg_net, because this function reads the two Vault entries itself; without them (a local database) it sends nothing.';



CREATE OR REPLACE FUNCTION "private"."send_shift_reminders"() RETURNS "void"
    LANGUAGE "sql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	with own_blocks as (
		select staff.id as staff_id, staff.member_id, staff.event_id, block.id as block_id, block.starts_at, block.ends_at
		from public.roster_entries as entry
		join public.staff on staff.id = entry.staff_id
		join public.blocks as block on block.id = entry.block_id
		where staff.member_id is not null
			and not private.is_roster_hidden(staff.event_id)
	),
	shift_starts as (
		select own.*
		from own_blocks as own
		where own.starts_at > now()
			and own.starts_at <= now() + interval '30 minutes'
			and not exists (
				select 1 from own_blocks as before
				where before.staff_id = own.staff_id and before.ends_at = own.starts_at
			)
	)
	insert into public.notifications (member_id, kind, title, body, href)
	select
		shift.member_id,
		'reminders',
		'Over ' || ceil(extract(epoch from shift.starts_at - now()) / 60)::integer || ' minuten aan de stand',
		event.name || ' · '
			|| private.format_clock_time(shift.starts_at) || ' – '
			|| private.format_clock_time(shift_end.ends_at)
			|| coalesce(' met ' || others.names, ''),
		'/dashboard/'
	from shift_starts as shift
	join public.events as event on event.id = shift.event_id and event.status = 'published'
	-- The end of the shift: the first of the member's blocks from its start on that no own block follows straight after.
	cross join lateral (
		select min(own.ends_at) as ends_at
		from own_blocks as own
		where own.staff_id = shift.staff_id
			and own.starts_at >= shift.starts_at
			and not exists (
				select 1 from own_blocks as after
				where after.staff_id = own.staff_id and after.starts_at = own.ends_at
			)
	) as shift_end
	-- The first names of the others in the first block, in the order they joined, as Dutch writes a list ("Mika, Sem en
	-- Eva"); null when nobody else stands there.
	cross join lateral (
		select case
			when count(*) = 0 then null
			when count(*) = 1 then min(person.first_name)
			else array_to_string((array_agg(person.first_name order by entry.created_at))[1:count(*)::integer - 1], ', ')
				|| ' en ' || (array_agg(person.first_name order by entry.created_at))[count(*)::integer]
		end as names
		from public.roster_entries as entry
		join public.staff as other on other.id = entry.staff_id
		left join public.members as member on member.id = other.member_id
		cross join lateral (
			select split_part(coalesce(member.display_name, member.discord_name, other.name, 'Iemand'), ' ', 1) as first_name
		) as person
		where entry.block_id = shift.block_id and entry.staff_id <> shift.staff_id
	) as others
	where not exists (
		select 1
		from public.notifications as sent
		where sent.member_id = shift.member_id
			and sent.kind = 'reminders'
			and sent.title like 'Over % minuten aan de stand'
			and sent.created_at >= shift.starts_at - interval '30 minutes'
	);
$$;


ALTER FUNCTION "private"."send_shift_reminders"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."set_mail_topic"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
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


ALTER FUNCTION "private"."set_mail_topic"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."site_roles"("target_member" bigint) RETURNS "public"."internal_role"[]
    LANGUAGE "sql" STABLE
    SET "search_path" TO ''
    AS $$
	select coalesce(array_agg(held.internal_role order by held.internal_role), '{}')
	from public.member_internal_roles as held
	where held.member_id = target_member and held.internal_role in ('editor', 'web_developer');
$$;


ALTER FUNCTION "private"."site_roles"("target_member" bigint) OWNER TO "postgres";


COMMENT ON FUNCTION "private"."site_roles"("target_member" bigint) IS 'The roles a member holds that build the site, editor and web developer, never another role such as treasurer. Only is_in_team() and team_members() call it, as the owner of the tables, so no role may execute it.';



CREATE OR REPLACE FUNCTION "private"."supporter_tier"("target_member" bigint) RETURNS "public"."supporter_tier"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	select private.tier_for_total(coalesce(sum(income.amount_cents), 0))
	from public.incomes as income
	join public.kofi_names as kofi_name on kofi_name.name = income.source
	where income.kind = 'kofi' and kofi_name.member_id = target_member;
$$;


ALTER FUNCTION "private"."supporter_tier"("target_member" bigint) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."survey_length"("question_count" integer) RETURNS "text"
    LANGUAGE "sql" IMMUTABLE
    SET "search_path" TO ''
    AS $$
	select coalesce(
			(array['Eén', 'Twee', 'Drie', 'Vier', 'Vijf', 'Zes', 'Zeven', 'Acht', 'Negen', 'Tien', 'Elf', 'Twaalf'])[question_count],
			question_count::text
		)
		|| case when question_count = 1 then ' vraag, ' else ' vragen, ' end
		|| coalesce(
			(array['één', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien', 'elf', 'twaalf'])[duration.minutes],
			duration.minutes::text
		)
		|| case when duration.minutes = 1 then ' minuut' else ' minuten' end
	from (select greatest(1, ceil(question_count / 2.0))::integer as minutes) as duration;
$$;


ALTER FUNCTION "private"."survey_length"("question_count" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."tell_moved_part"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	event public.events;
	today date;
	new_day date;
	old_day date;
	new_start timestamptz;
	new_end timestamptz;
	old_start timestamptz;
	moved_title text;
begin
	select * into event from public.events where id = new.event_id and kind = 'con' and status = 'published';

	select day into today from public.con_edition_days where id = private.con_day_at(event.id, now());

	-- No con, or one that is not on now; or a part of a day that is over.
	if today is null or greatest(new.day, old.day) < today then
		return null;
	end if;

	-- A time before six in the morning is in the night after its day.
	new_day := coalesce(new.day, today);
	old_day := coalesce(old.day, today);
	new_start := (new_day + new.starts_at + case when new.starts_at < time '06:00' then interval '1 day' else interval '0' end) at time zone 'Europe/Amsterdam';
	new_end := new_start + coalesce(new.duration_minutes, 0) * interval '1 minute';
	old_start := (old_day + old.starts_at + case when old.starts_at < time '06:00' then interval '1 day' else interval '0' end) at time zone 'Europe/Amsterdam';

	-- Another day than the one that is on is named: "Karaoke begint zondag 12:00".
	moved_title := case
		when new_start <> old_start and new_day = today and old_day = today then new.title || ' begint om ' || private.format_clock_time(new_start)
		when new_start <> old_start then new.title || ' begint ' || split_part(private.dutch_time_span(new_start, new_end), ' – ', 1)
		when new.duration_minutes is not null then new.title || ' duurt tot ' || private.format_clock_time(new_end)
	end;

	if moved_title is not null then
		insert into public.notifications (member_id, kind, title, body, href)
		select told.member_id, 'events', moved_title,
			case
				when new_start = old_start then ''
				when new_day = today and old_day = today then 'Was ' || private.format_clock_time(old_start) || ' · '
				else 'Was ' || split_part(private.dutch_time_span(old_start, old_start), ' – ', 1) || ' · '
			end || event.name,
			'/dashboard/evenementen/evenement/?id=' || event.id || '&deel=programma'
		from (
			select new.host_member_id as member_id
			union
			select staff.member_id
			from public.roster_entries as entry
			join public.blocks as block on block.id = entry.block_id
			join public.staff on staff.id = entry.staff_id and staff.event_id = event.id
			where block.starts_at < greatest(new_end, new_start + interval '1 minute')
				and block.ends_at > new_start
				and not private.is_roster_hidden(event.id)
		) as told
		where told.member_id is not null and told.member_id is distinct from private.current_member_id();
	end if;

	if not new.is_staff_only then
		perform private.request_deploy();
	end if;

	return null;
end;
$$;


ALTER FUNCTION "private"."tell_moved_part"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."tell_staff"("target_event" bigint, "member_ids" bigint[]) RETURNS "void"
    LANGUAGE "sql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	insert into public.notifications (member_id, kind, title, body, href)
	select
		member_id,
		'events',
		'Je staat in de staff van ' || event.name,
		case when edition.team_fills_roster then 'Geef door wanneer je kunt.' else 'Kies zelf je blokken.' end,
		private.my_blocks_url(event.id)
	from public.events as event
	join public.con_editions as edition on edition.event_id = event.id
	cross join unnest(member_ids) as member_id
	where event.id = target_event;
$$;


ALTER FUNCTION "private"."tell_staff"("target_event" bigint, "member_ids" bigint[]) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."tier_for_total"("total_cents" bigint) RETURNS "public"."supporter_tier"
    LANGUAGE "sql" IMMUTABLE
    SET "search_path" TO ''
    AS $$
	select case
		when total_cents >= 1250 then 'kyoudai'
		when total_cents >= 750 then 'kaikei'
		when total_cents >= 500 then 'shatei'
	end::public.supporter_tier;
$$;


ALTER FUNCTION "private"."tier_for_total"("total_cents" bigint) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."touch_post"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
begin
	new.updated_at := now();

	return new;
end;
$$;


ALTER FUNCTION "private"."touch_post"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."touch_practical_part"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
begin
	new.updated_by := private.current_member_id();
	new.updated_at := now();

	return new;
end;
$$;


ALTER FUNCTION "private"."touch_practical_part"() OWNER TO "postgres";


COMMENT ON FUNCTION "private"."touch_practical_part"() IS 'Trigger on the parts of a convention''s Informatie: who changed a part last and when come from the database, whatever the browser sends.';



CREATE OR REPLACE FUNCTION "private"."update_mail_conversation"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
	update public.mail_conversations
	set last_message_at = greatest(last_message_at, new.sent_or_received_at)
	where id = new.conversation_id;

	if new.direction = 'in' then
		update public.mail_conversations set archived_at = null where id = new.conversation_id and archived_at is not null;

		update public.form_messages as form
		set
			archived_at = null,
			read_at = case when new.read_at is null then null else form.read_at end
		from public.mail_conversations as conversation
		where conversation.id = new.conversation_id and form.id = conversation.form_message_id;
	end if;

	return null;
end;
$$;


ALTER FUNCTION "private"."update_mail_conversation"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."answer_ask"("target_ask" bigint, "can_help" boolean) RETURNS boolean
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	own_staff public.staff;
	ask public.shift_asks;
	block public.blocks;
	event public.events;
	most_per_block integer;
	own_name text;
	change text;
begin
	select staff.* into own_staff
	from public.shift_ask_answers as answer
	join public.staff on staff.id = answer.staff_id and staff.member_id = private.current_member_id()
	where answer.ask_id = target_ask;

	if own_staff.id is null then
		raise exception 'answer_ask: nobody asked you this' using errcode = 'insufficient_privilege';
	end if;

	if private.is_roster_hidden(own_staff.event_id) then
		raise exception 'answer_ask: there is no roster to join' using errcode = 'check_violation';
	end if;

	select * into event from public.events where id = own_staff.event_id for update;
	select * into ask from public.shift_asks where id = target_ask;
	select * into block from public.blocks where id = ask.block_id;

	-- The place is filled: there is nothing left to say yes or no to. The event team may have put them there meanwhile.
	if ask.filled_at is not null then
		return exists (select 1 from public.roster_entries as entry where entry.block_id = ask.block_id and entry.staff_id = own_staff.id);
	end if;

	if block.starts_at <= now() then
		raise exception 'answer_ask: the block has started' using errcode = 'check_violation';
	end if;

	update public.shift_ask_answers as answer
	set can_help = answer_ask.can_help, answered_at = now()
	where answer.ask_id = target_ask and answer.staff_id = own_staff.id;

	select split_part(coalesce(display_name, discord_name), ' ', 1) into own_name from public.members where id = own_staff.member_id;

	if not can_help then
		if ask.asked_by is not null and not exists (
			select 1 from public.shift_ask_answers as answer
			where answer.ask_id = target_ask and answer.can_help is distinct from false
		) then
			insert into public.notifications (member_id, kind, title, body, href)
			values (ask.asked_by, 'events', 'Niemand die je vroeg kan', private.dutch_time_span(block.starts_at, block.ends_at) || ' · ' || event.name,
				'/dashboard/evenementen/evenement/?id=' || event.id || '&deel=rooster');
		end if;

		return false;
	end if;

	select max_per_block into most_per_block from public.con_editions where event_id = event.id;

	if (select count(*) from public.roster_entries where block_id = block.id) >= most_per_block then
		raise exception 'answer_ask: the block is full' using errcode = 'check_violation';
	end if;

	change := private.describe_shift_change(own_staff.id, block.id);

	-- close_filled_ask() closes the ask and tells the others.
	insert into public.roster_entries (block_id, staff_id) values (block.id, own_staff.id) on conflict do nothing;
	insert into public.staff_days (staff_id, day_id, can_come) values (own_staff.id, block.day_id, true)
	on conflict (staff_id, day_id) do update set can_come = true;

	if ask.asked_by is not null and ask.asked_by <> own_staff.member_id then
		insert into public.notifications (member_id, kind, title, body, href)
		values (ask.asked_by, 'events', own_name || ' kan ' || change, private.dutch_time_span(block.starts_at, block.ends_at) || ' · ' || event.name,
			'/dashboard/evenementen/evenement/?id=' || event.id || '&deel=rooster');
	end if;

	return true;
end;
$$;


ALTER FUNCTION "public"."answer_ask"("target_ask" bigint, "can_help" boolean) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."approve_expense_claim"("target_claim" bigint) RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	claim public.expense_claims;
begin
	if private.access_level('money') <> 'edit' then
		raise exception 'approve_expense_claim: only Geld approves claims' using errcode = 'insufficient_privilege';
	end if;

	select * into claim from public.expense_claims where id = target_claim for update;

	if claim.id is null or claim.status <> 'open' then
		raise exception 'approve_expense_claim: claim % is not open', target_claim using errcode = 'check_violation';
	end if;

	if claim.member_id = private.current_member_id() then
		raise exception 'approve_expense_claim: nobody decides on their own claim' using errcode = 'insufficient_privilege';
	end if;

	update public.expense_claims
	set status = 'approved', decided_by = private.current_member_id(), decided_at = now()
	where id = target_claim;
end;
$$;


ALTER FUNCTION "public"."approve_expense_claim"("target_claim" bigint) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."approve_expense_claim"("target_claim" bigint) IS 'Approves an open claim, for Geld with edit access; nobody decides on their own claim, so someone else with Geld does. Security definer because nobody may update a claim directly; the checks here are the rules.';



CREATE OR REPLACE FUNCTION "public"."approve_page_version"("target_version" bigint, "seen_at" timestamp with time zone DEFAULT NULL::timestamp with time zone) RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	version public.page_versions;
	page public.pages;
begin
	if not private.is_web_developer() then
		raise exception 'approve_page_version: only the web developer approves a page' using errcode = 'insufficient_privilege';
	end if;

	select * into version from public.page_versions where id = target_version for update;

	if version.id is null
		or not (version.status = 'waiting' or (version.status in ('draft', 'returned') and version.edited_by = private.current_member_id())) then
		raise exception 'approve_page_version: nothing waits for approval' using errcode = 'check_violation';
	end if;

	if seen_at is not null and version.edited_at > seen_at then
		raise exception 'approve_page_version: the version changed after you looked at it' using errcode = 'PT409';
	end if;

	select * into page from public.pages where id = version.page_id for update;

	update public.page_versions
	set status = 'replaced'
	where page_id = version.page_id and status = 'live';

	update public.page_versions
	set status = 'live', return_message = null, decided_by = private.current_member_id(), decided_at = now()
	where id = target_version;

	update public.pages
	set live_version_id = target_version,
		title = version.title,
		path = version.path,
		description = version.description,
		share_image_path = version.share_image_path,
		is_visible = version.is_visible,
		active_menu_url = version.active_menu_url,
		old_paths = case
			when version.path <> page.path then array_append(array_remove(page.old_paths, version.path), page.path)
			else page.old_paths
		end
	where id = page.id;

	if version.sent_by is not null and version.sent_by <> private.current_member_id() then
		insert into public.notifications (member_id, kind, title, body, href)
		values (version.sent_by, 'content', version.title || ' staat live',
			private.first_name(private.current_member_id()) || ' keurde je wijziging goed.',
			private.page_editor_url(version.page_id));
	end if;

	perform private.request_deploy();
end;
$$;


ALTER FUNCTION "public"."approve_page_version"("target_version" bigint, "seen_at" timestamp with time zone) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."approve_page_version"("target_version" bigint, "seen_at" timestamp with time zone) IS 'Puts a version of a page live with its settings, for a web developer only: a waiting version, or an open one the web developer changed last themselves. When seen_at is given (when the web developer last saw the version), a version that changed after that is refused (PT409). Security definer because no role may write the status of a version or update a page.';



CREATE OR REPLACE FUNCTION "public"."arrange_night"("target_day" bigint, "picks" "jsonb") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	con_day public.con_edition_days;
	next_day public.con_edition_days;
	event public.events;
	opens_at timestamptz;
	told_before bigint[];
begin
	if private.access_level('events') <> 'edit' then
		raise exception 'arrange_night: needs edit access to Evenementen' using errcode = 'insufficient_privilege';
	end if;

	select * into con_day from public.con_edition_days where id = target_day;
	select * into event from public.events where id = con_day.event_id for update;
	select * into next_day from public.con_edition_days where event_id = con_day.event_id and day > con_day.day order by day limit 1;

	if event.id is null or event.status <> 'published' then
		raise exception 'arrange_night: the con is not published' using errcode = 'check_violation';
	end if;

	if next_day.id is null then
		raise exception 'arrange_night: the con has no day after this one' using errcode = 'check_violation';
	end if;

	if exists (
		select 1 from jsonb_to_recordset(picks) as pick (item_id bigint, staff_id bigint)
		where not exists (select 1 from public.packing_list as item where item.id = pick.item_id and item.event_id = event.id)
			or not exists (select 1 from public.staff where staff.id = pick.staff_id and staff.event_id = event.id)
	) then
		raise exception 'arrange_night: no such thing or staff on this con' using errcode = 'no_data_found';
	end if;

	opens_at := (next_day.day + next_day.opens_at) at time zone 'Europe/Amsterdam';
	told_before := array(select distinct staff_id from public.packing_nights where day_id = target_day);

	-- Whoever gets something they did not have yet, with everything they take.
	insert into public.notifications (member_id, kind, title, body, href)
	select staff.member_id, 'events',
		'Neem vannacht mee: ' || taken.things,
		'Breng het ' || split_part(private.dutch_time_span(opens_at, opens_at), ' – ', 1) || ' terug · ' || event.name,
		'/dashboard/'
	from (
		select pick.staff_id,
			case
				when count(*) = 1 then min(item.name)
				else array_to_string((array_agg(item.name order by item.id))[1:count(*)::integer - 1], ', ')
					|| ' en ' || (array_agg(item.name order by item.id))[count(*)::integer]
			end as things,
			bool_or(kept.item_id is null) as has_new
		from jsonb_to_recordset(picks) as pick (item_id bigint, staff_id bigint)
		join public.packing_list as item on item.id = pick.item_id
		left join public.packing_nights as kept on kept.day_id = target_day and kept.item_id = pick.item_id and kept.staff_id = pick.staff_id
		group by pick.staff_id
	) as taken
	join public.staff on staff.id = taken.staff_id
	where taken.has_new and staff.member_id is not null and staff.member_id is distinct from private.current_member_id();

	delete from public.packing_nights where day_id = target_day;
	insert into public.packing_nights (item_id, day_id, staff_id)
	select pick.item_id, target_day, pick.staff_id from jsonb_to_recordset(picks) as pick (item_id bigint, staff_id bigint);
	update public.con_edition_days set night_arranged_at = now() where id = target_day;

	insert into public.notifications (member_id, kind, title, body, href)
	select staff.member_id, 'events', 'Je hoeft vannacht toch niets mee te nemen', event.name, '/dashboard/'
	from public.staff
	where staff.id = any (told_before)
		and staff.member_id is not null
		and staff.member_id is distinct from private.current_member_id()
		and not exists (select 1 from public.packing_nights where day_id = target_day and staff_id = staff.id);
end;
$$;


ALTER FUNCTION "public"."arrange_night"("target_day" bigint, "picks" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."ask_staff"("target_block" bigint, "target_staff" bigint[]) RETURNS integer
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	block public.blocks;
	event public.events;
	most_per_block integer;
	open_ask_id bigint;
	new_staff bigint[];
	day_word text;
begin
	if private.access_level('events') <> 'edit' then
		raise exception 'ask_staff: needs edit access to Evenementen' using errcode = 'insufficient_privilege';
	end if;

	select * into block from public.blocks where id = target_block;
	select con.* into event
	from public.con_edition_days as con_day join public.events as con on con.id = con_day.event_id
	where con_day.id = block.day_id
	for update of con;

	if event.id is null or event.status <> 'published' or private.is_roster_hidden(event.id) then
		raise exception 'ask_staff: there is no roster to ask about' using errcode = 'check_violation';
	end if;

	if block.starts_at <= now() then
		raise exception 'ask_staff: the block has started' using errcode = 'check_violation';
	end if;

	select max_per_block into most_per_block from public.con_editions where event_id = event.id;

	if (select count(*) from public.roster_entries where block_id = target_block) >= most_per_block then
		raise exception 'ask_staff: the block is full' using errcode = 'check_violation';
	end if;

	select id into open_ask_id from public.shift_asks where block_id = target_block and filled_at is null;

	-- Only who can answer in the dashboard, can come that day, does not stand there yet and was not asked before.
	select coalesce(array_agg(staff.id), '{}') into new_staff
	from public.staff
	where staff.event_id = event.id
		and staff.id = any (target_staff)
		and staff.member_id is not null
		and not exists (select 1 from public.staff_days where staff_id = staff.id and day_id = block.day_id and not can_come)
		and not exists (select 1 from public.roster_entries where staff_id = staff.id and block_id = target_block)
		and not exists (select 1 from public.shift_ask_answers where staff_id = staff.id and ask_id = open_ask_id);

	if cardinality(new_staff) = 0 then
		raise exception 'ask_staff: nobody to ask' using errcode = 'no_data_found';
	end if;

	if open_ask_id is null then
		insert into public.shift_asks (block_id, asked_by, asked_count)
		values (target_block, private.current_member_id(), cardinality(new_staff))
		returning id into open_ask_id;
	else
		update public.shift_asks set asked_count = asked_count + cardinality(new_staff) where id = open_ask_id;
	end if;

	insert into public.shift_ask_answers (ask_id, staff_id)
	select open_ask_id, asked.staff_id from unnest(new_staff) as asked (staff_id);

	day_word := case
		when (block.starts_at at time zone 'Europe/Amsterdam')::date = (now() at time zone 'Europe/Amsterdam')::date then 'vandaag'
		else split_part(private.dutch_time_span(block.starts_at, block.ends_at), ' ', 1)
	end;

	insert into public.notifications (member_id, kind, title, body, href)
	select staff.member_id, 'events',
		'Kun je ' || day_word || ' ' || private.describe_shift_change(staff.id, target_block) || '?',
		event.name || ' · Wie het eerst ja zegt, staat erin.',
		'/dashboard/'
	from public.staff
	where staff.id = any (new_staff);

	return cardinality(new_staff);
end;
$$;


ALTER FUNCTION "public"."ask_staff"("target_block" bigint, "target_staff" bigint[]) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."assign_to_block"("target_block" bigint, "target_staff" bigint[]) RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	block public.blocks;
	con_event_id bigint;
	event_name text;
	most_per_block integer;
	new_staff bigint[];
begin
	if private.access_level('events') <> 'edit' then
		raise exception 'assign_to_block: needs edit access to Evenementen' using errcode = 'insufficient_privilege';
	end if;

	select * into block from public.blocks where id = target_block;
	select event_id into con_event_id from public.con_edition_days where id = block.day_id;

	if con_event_id is null
		or coalesce(cardinality(target_staff), 0) = 0
		or exists (
			select 1 from unnest(target_staff) as picked (staff_id)
			where not exists (select 1 from public.staff where staff.id = picked.staff_id and staff.event_id = con_event_id)
		)
	then
		raise exception 'assign_to_block: no such block or staff on this con' using errcode = 'no_data_found';
	end if;

	select name into event_name from public.events where id = con_event_id for update;
	select max_per_block into most_per_block from public.con_editions where event_id = con_event_id;

	if block.starts_at <= now() then
		raise exception 'assign_to_block: the block has started' using errcode = 'check_violation';
	end if;

	if exists (
		select 1 from public.staff_days
		where day_id = block.day_id and staff_id = any (target_staff) and not can_come
	) then
		raise exception 'assign_to_block: someone cannot come that day' using errcode = 'check_violation';
	end if;

	select coalesce(array_agg(distinct picked.staff_id), '{}') into new_staff
	from unnest(target_staff) as picked (staff_id)
	where not exists (
		select 1 from public.roster_entries as entry
		where entry.block_id = target_block and entry.staff_id = picked.staff_id
	);

	if (select count(*) from public.roster_entries where block_id = target_block) + cardinality(new_staff) > most_per_block then
		raise exception 'assign_to_block: the block is full' using errcode = 'check_violation';
	end if;

	insert into public.roster_entries (block_id, staff_id)
	select target_block, picked.staff_id from unnest(new_staff) as picked (staff_id);

	-- Nothing more while the roster is dealt out: the staff reads staff_days, and a day here would tell who is planned.
	if private.is_roster_hidden(con_event_id) then
		return;
	end if;

	insert into public.staff_days (staff_id, day_id, can_come)
	select picked.staff_id, block.day_id, true from unnest(new_staff) as picked (staff_id)
	on conflict (staff_id, day_id) do nothing;

	insert into public.notifications (member_id, kind, title, body, href)
	select staff.member_id, 'events', 'Je bent ingepland',
		private.dutch_time_span(block.starts_at, block.ends_at) || ' · ' || event_name,
		private.my_blocks_url(con_event_id)
	from public.staff
	where staff.id = any (new_staff) and staff.member_id is not null;
end;
$$;


ALTER FUNCTION "public"."assign_to_block"("target_block" bigint, "target_staff" bigint[]) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."ban_member"("target_member" bigint, "reason" "text", "also_in_discord" boolean DEFAULT true) RETURNS bigint
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	member public.members;
	new_ban public.bans;
begin
	if private.access_level('members') <> 'edit' then
		raise exception 'ban_member: only Leden with edit access bans' using errcode = 'insufficient_privilege';
	end if;

	select * into member from public.members where id = target_member for update;

	if member.id is null then
		raise exception 'ban_member: no such member' using errcode = 'no_data_found';
	end if;

	if member.id = private.current_member_id() then
		raise exception 'ban_member: you cannot ban yourself' using errcode = 'check_violation';
	end if;

	if private.is_banned(member.id) then
		raise exception 'ban_member: the member is already banned' using errcode = 'unique_violation';
	end if;

	insert into public.bans (member_id, reason, also_in_discord, banned_by)
	values (member.id, trim(ban_member.reason), ban_member.also_in_discord, private.current_member_id())
	returning * into new_ban;

	if ban_member.also_in_discord then
		insert into public.discord_actions (kind, discord_id, reason, ban_id)
		values ('ban', member.discord_id, new_ban.reason, new_ban.id);
	end if;

	return new_ban.id;
end;
$$;


ALTER FUNCTION "public"."ban_member"("target_member" bigint, "reason" "text", "also_in_discord" boolean) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."ban_member"("target_member" bigint, "reason" "text", "also_in_discord" boolean) IS 'Bans a member from their dossier, for Leden with edit access and never yourself; with also_in_discord Amelia bans them in Discord too. Security definer because the browser may not write bans or the Discord queue itself.';



CREATE OR REPLACE FUNCTION "public"."cancel_signup"("target_event" bigint) RETURNS boolean
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	own_member_id bigint := private.current_member_id();
	left_status public.signup_status;
begin
	if own_member_id is null then
		raise exception 'cancel_signup: no signed-in member' using errcode = 'insufficient_privilege';
	end if;

	perform 1 from public.events where id = target_event for update;

	delete from public.signups
	where event_id = target_event and member_id = own_member_id
	returning status into left_status;

	if left_status is null or left_status = 'waitlist' then
		return false;
	end if;

	return private.fill_open_spots(target_event);
end;
$$;


ALTER FUNCTION "public"."cancel_signup"("target_event" bigint) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."cancel_signup"("target_event" bigint) IS 'Takes the signed-in member off the list of an event (a spot, an offer or the waiting list) and offers a spot that frees up to the waiting list. Answers only whether the spot went to the next on the waiting list, so the toast can say so, never to whom: anyone with a Discord account can sign in, and who goes is for the event team. Security definer because nobody writes signups directly; it locks the event while the list moves.';



CREATE OR REPLACE FUNCTION "public"."choose_blocks"("target_day" bigint, "can_come" boolean, "chosen_blocks" bigint[]) RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	day public.con_edition_days;
	edition public.con_editions;
	own_staff_id bigint;
	phase text;
	block public.blocks;
	taken integer;
	is_chosen boolean;
	is_in boolean;
begin
	select * into day from public.con_edition_days where id = target_day;

	if day.id is null then
		raise exception 'choose_blocks: no such day' using errcode = 'no_data_found';
	end if;

	select staff.id into own_staff_id
	from public.staff
	where staff.event_id = day.event_id and staff.member_id = private.current_member_id();

	if own_staff_id is null then
		raise exception 'choose_blocks: you are not on this con''s staff' using errcode = 'insufficient_privilege';
	end if;

	perform 1 from public.events where id = day.event_id for update;
	select * into edition from public.con_editions where event_id = day.event_id;
	phase := public.roster_phase(day.event_id);

	if phase in ('passing', 'dealing') then
		raise exception 'choose_blocks: the event team deals out this roster' using errcode = 'check_violation';
	end if;

	for block in select * from public.blocks where day_id = target_day order by starts_at loop
		is_chosen := can_come and block.id = any (coalesce(chosen_blocks, '{}'));
		is_in := exists (select 1 from public.roster_entries where block_id = block.id and staff_id = own_staff_id);

		continue when is_chosen = is_in;

		if block.starts_at <= now() then
			raise exception 'choose_blocks: the block has started' using errcode = 'check_violation';
		end if;

		if is_in then
			if phase <> 'open' then
				raise exception 'choose_blocks: the roster is fixed; ask the event team' using errcode = 'check_violation';
			end if;

			delete from public.roster_entries where block_id = block.id and staff_id = own_staff_id;
			continue;
		end if;

		select count(*) into taken from public.roster_entries where block_id = block.id;

		if phase = 'open' and taken >= edition.max_per_block then
			raise exception 'choose_blocks: the block is full' using errcode = 'check_violation';
		end if;

		if phase <> 'open' and taken >= edition.min_per_block then
			raise exception 'choose_blocks: the roster is fixed; only a gap can be filled' using errcode = 'check_violation';
		end if;

		insert into public.roster_entries (block_id, staff_id) values (block.id, own_staff_id);
	end loop;

	insert into public.staff_days (staff_id, day_id, can_come)
	values (own_staff_id, target_day, choose_blocks.can_come)
	on conflict (staff_id, day_id) do update
	-- A part of the day, passed on while the event team filled this roster, goes with a no.
	set can_come = excluded.can_come,
		available_from = case when excluded.can_come then staff_days.available_from end,
		available_until = case when excluded.can_come then staff_days.available_until end;
end;
$$;


ALTER FUNCTION "public"."choose_blocks"("target_day" bigint, "can_come" boolean, "chosen_blocks" bigint[]) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."clear_removed_receipts"() RETURNS integer
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	cleared integer;
	cleared_costs integer;
begin
	update public.expense_claims as claim
	set receipt_path = null
	where claim.receipt_path is not null
		and claim.status in ('paid', 'rejected')
		and claim.receipt_date < private.receipts_kept_from()
		and not exists (
			select 1 from storage.objects as object
			where object.bucket_id = 'receipts' and object.name = claim.receipt_path
		);
	get diagnostics cleared = row_count;

	update public.costs as cost
	set receipt_path = null
	where cost.receipt_path is not null
		and cost.spent_on < private.receipts_kept_from()
		and not exists (
			select 1 from storage.objects as object
			where object.bucket_id = 'receipts' and object.name = cost.receipt_path
		);
	get diagnostics cleared_costs = row_count;

	return cleared + cleared_costs;
end;
$$;


ALTER FUNCTION "public"."clear_removed_receipts"() OWNER TO "postgres";


COMMENT ON FUNCTION "public"."clear_removed_receipts"() IS 'For the Edge Function remove-expired-files alone (service_role), after it removed files: a paid or rejected claim, or a cost, loses its receipt path when its file no longer exists and two whole money years have passed after the money year of its receipt (receipts_kept_from()).';



CREATE OR REPLACE FUNCTION "public"."close_survey"("target_survey" bigint) RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
	if private.access_level('content') <> 'edit' then
		raise exception 'close_survey: no edit access to Inhoud' using errcode = 'insufficient_privilege';
	end if;

	update public.surveys set status = 'closed' where id = target_survey and status = 'open';

	if not found then
		raise exception 'close_survey: not an open survey' using errcode = 'check_violation';
	end if;
end;
$$;


ALTER FUNCTION "public"."close_survey"("target_survey" bigint) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."close_survey"("target_survey" bigint) IS 'Closes an open survey by hand, for Inhoud with edit access; the answers stay. Security definer because no role may write the status.';



CREATE OR REPLACE FUNCTION "public"."con_staff"("target_event" bigint) RETURNS TABLE("staff_id" bigint, "member_id" bigint, "name" "text", "handle" "text", "avatar_url" "text", "rank" "public"."member_rank")
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	select staff.id, member.id, coalesce(member.display_name, member.discord_name, staff.name), member.discord_handle,
		member.discord_avatar_url, member.rank
	from public.staff
	left join public.members as member on member.id = staff.member_id
	where staff.event_id = target_event and private.can_see_con(target_event)
	order by staff.created_at, staff.id;
$$;


ALTER FUNCTION "public"."con_staff"("target_event" bigint) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."con_staff"("target_event" bigint) IS 'The names and photos of a con''s staff, for its Staff tab and roster, only for a con the caller may see as the event team or as its staff. Security definer because only Leden and Beheer read every row of the members table (any other member reads only their own), so this gives exactly that staff.';



CREATE OR REPLACE FUNCTION "public"."cons_people"("member_ids" bigint[]) RETURNS TABLE("member_id" bigint, "name" "text", "avatar_url" "text")
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	select member.id, coalesce(member.display_name, member.discord_name), member.discord_avatar_url
	from public.members as member
	where member.id = any (member_ids)
		and (
			(select private.access_level('cons')) <> 'none'
			or exists (
				select 1
				from public.conventions as convention
				where ((select private.access_level('events')) = 'edit' or private.is_convention_staff(convention.id))
					and (
						convention.contact_member_id = member.id
						or exists (
							select 1
							from public.convention_practical_parts as part
							where part.convention_id = convention.id
								and part.updated_by = member.id
						)
					)
			)
			or exists (
				select 1
				from public.edition_practical_parts as part
				where part.updated_by = member.id
					and private.can_see_con(part.event_id)
			)
		);
$$;


ALTER FUNCTION "public"."cons_people"("member_ids" bigint[]) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."cons_people"("member_ids" bigint[]) IS 'The name and photo of the members a page of Cons names, because only Leden and Beheer read every row of the members table. Cons gets any member it asks for; the event team and the staff of an edition get only who keeps the contact with a convention they may read, or who last changed a part of its Informatie or of an edition''s Informatie they may see. Being among the contacts of a con does not give the event team or the staff a member of DAC this way.';



CREATE OR REPLACE FUNCTION "public"."content_people"("member_ids" bigint[]) RETURNS TABLE("member_id" bigint, "name" "text", "avatar_url" "text", "is_editor" boolean)
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	select member.id, coalesce(member.display_name, member.discord_name), member.discord_avatar_url,
		exists (
			select 1 from public.member_internal_roles as held
			where held.member_id = member.id and held.internal_role = 'editor'
		)
	from public.members as member
	where member.id = any (member_ids) and private.access_level('content') <> 'none';
$$;


ALTER FUNCTION "public"."content_people"("member_ids" bigint[]) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."content_people"("member_ids" bigint[]) IS 'The name, the photo and whether they hold the editor role, of the members Inhoud shows (who edited a page, who wrote a post, the web developer), for whoever may open Inhoud. Security definer because access to Inhoud gives no read on those rows: only Leden and Beheer read every member, only Beheer reads every role, and anyone else reads only their own. So Inhoud gets exactly the members it asks for through here.';



CREATE OR REPLACE FUNCTION "public"."convention_edition_numbers"("target_convention" bigint) RETURNS TABLE("event_id" bigint, "staff_count" integer, "scanned_members" integer, "costs_cents" bigint)
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	select
		edition.event_id,
		(select count(*)::integer from public.staff where staff.event_id = edition.event_id),
		(select count(*)::integer from public.scans where scans.event_id = edition.event_id),
		(select sum(cost.amount_cents)::bigint from public.costs as cost where cost.event_id = edition.event_id)
	from public.con_editions as edition
	join public.events as event on event.id = edition.event_id
	where edition.convention_id = target_convention
		and (select private.access_level('cons')) <> 'none'
		and (event.status = 'published' or (select private.access_level('events')) = 'edit');
$$;


ALTER FUNCTION "public"."convention_edition_numbers"("target_convention" bigint) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."convention_edition_numbers"("target_convention" bigint) IS 'The staff, the scans and the costs of each edition of a convention, as two counts and a sum, for whoever may open Cons and only for editions whose event they may see. Security definer because a member with Cons may not read the staff, the scans or the costs themselves; it never hands out a row or a name.';



CREATE OR REPLACE FUNCTION "public"."convention_mail"("target_convention" bigint) RETURNS TABLE("conversation_id" bigint, "mailbox_name" "text", "contact_name" "text", "contact_address" "text", "subject" "text", "last_message_at" timestamp with time zone, "preview" "text", "can_open" boolean)
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	with entries as (
		select stored.address as entry
		from public.convention_mail_addresses as stored
		where stored.convention_id = target_convention
		union
		select lower(contact.email)
		from public.convention_contacts as contact
		where contact.convention_id = target_convention and contact.email is not null
	),
	matching as (
		select conversation.id, conversation.mailbox_id, conversation.contact_name, conversation.contact_address,
			conversation.subject, conversation.last_message_at
		from public.mail_conversations as conversation
		where (select private.access_level('cons')) = 'edit'
			and exists (
				select 1
				from entries
				where lower(conversation.contact_address) = entries.entry
					or (
						starts_with(entries.entry, '@')
						and right(lower(conversation.contact_address), char_length(entries.entry)) = entries.entry
					)
			)
			and exists (
				select 1 from public.mail_messages as mail where mail.conversation_id = conversation.id and mail.direction = 'in'
			)
		order by conversation.last_message_at desc
		-- The tab shows no pages, so the newest 50 are enough.
		limit 50
	)
	select
		matching.id,
		split_part(mailbox.address, '@', 1),
		matching.contact_name,
		matching.contact_address,
		matching.subject,
		matching.last_message_at,
		-- The start of the newest mail, on one line, only for who may read the mailbox.
		case when access.can_open then (
			select left(btrim(regexp_replace(newest.body, '\s+', ' ', 'g')), 140)
			from public.mail_messages as newest
			where newest.conversation_id = matching.id
			order by newest.sent_or_received_at desc
			limit 1
		) end,
		access.can_open
	from matching
	join public.mailboxes as mailbox on mailbox.id = matching.mailbox_id
	cross join lateral (select private.can_use_mailbox(matching.mailbox_id) as can_open) as access
	order by matching.last_message_at desc;
$$;


ALTER FUNCTION "public"."convention_mail"("target_convention" bigint) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."convention_mail"("target_convention" bigint) IS 'The newest 50 mail conversations of a convention that hold a received mail, found by its addresses, its domains and the e-mail of its contacts, for Cons with edit access; anyone else gets nothing. Security definer so that the caller also sees the conversations of a mailbox they may not use: the start of the newest mail comes only with a conversation whose mailbox the caller may use, the others show only who it is with, its subject, its mailbox and when.';



CREATE OR REPLACE FUNCTION "public"."count_announcement_audience"("ranks" "public"."member_rank"[], "internal_roles" "public"."internal_role"[]) RETURNS integer
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
	if not private.can_send_announcements() then
		raise exception 'count_announcement_audience: only the oyabun' using errcode = 'insufficient_privilege';
	end if;

	return (
		select count(*)::integer
		from private.announcement_audience(count_announcement_audience.ranks, count_announcement_audience.internal_roles)
	);
end;
$$;


ALTER FUNCTION "public"."count_announcement_audience"("ranks" "public"."member_rank"[], "internal_roles" "public"."internal_role"[]) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."count_announcement_audience"("ranks" "public"."member_rank"[], "internal_roles" "public"."internal_role"[]) IS 'How many members a notification to these ranks and internal roles reaches (announcement_audience()), for the dialog before it is sent, for the oyabun alone (can_send_announcements()). Security definer because a member reads only their own row of members and nobody but Leden and Beheer reads everyone; it checks who asks itself and gives only the number.';



CREATE OR REPLACE FUNCTION "public"."count_staff"("target_event" bigint DEFAULT NULL::bigint) RETURNS integer
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
	if private.access_level('content') <> 'edit' then
		raise exception 'count_staff: no edit access to Inhoud' using errcode = 'insufficient_privilege';
	end if;

	if target_event is null then
		return (select count(*)::integer from public.members where rank <> 'member' and auth_user_id is not null);
	end if;

	return (
		select count(*)::integer
		from public.members as member
		where member.auth_user_id is not null
			and exists (select 1 from public.staff where staff.event_id = target_event and staff.member_id = member.id)
	);
end;
$$;


ALTER FUNCTION "public"."count_staff"("target_event" bigint) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."count_staff"("target_event" bigint) IS 'How many members a survey would reach among the staff, for Inhoud with edit access, who alone send a survey. The staff of a con is read only by the event team and that staff, so this runs as its owner, past RLS, checks the access itself and gives only the number.';



CREATE OR REPLACE FUNCTION "public"."decide_withdrawal"("target_withdrawal" bigint, "remove" boolean, "answer" "text" DEFAULT NULL::"text") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	request public.roster_withdrawals;
	own_staff public.staff;
	event_name text;
	answer_text text := nullif(trim(decide_withdrawal.answer), '');
begin
	if private.access_level('events') <> 'edit' then
		raise exception 'decide_withdrawal: needs edit access to Evenementen' using errcode = 'insufficient_privilege';
	end if;

	select * into request from public.roster_withdrawals where id = target_withdrawal for update;

	if request.id is null or request.status <> 'open' then
		raise exception 'decide_withdrawal: no open request' using errcode = 'no_data_found';
	end if;

	select * into own_staff from public.staff where id = request.staff_id;
	select name into event_name from public.events where id = own_staff.event_id;
	perform 1 from public.events where id = own_staff.event_id for update;

	if remove then
		delete from public.roster_entries as entry
		using public.blocks as block
		where block.id = entry.block_id
			and entry.staff_id = request.staff_id
			and block.starts_at >= request.starts_at
			and block.ends_at <= request.ends_at
			and block.starts_at > now();
	end if;

	update public.roster_withdrawals
	set status = case when remove then 'removed' else 'kept' end::public.withdrawal_status,
		answer = answer_text,
		decided_at = now(),
		decided_by = private.current_member_id()
	where id = target_withdrawal;

	if own_staff.member_id is not null then
		insert into public.notifications (member_id, kind, title, body, href)
		values (
			own_staff.member_id,
			'events',
			case when remove then 'Je staat er niet meer in' else 'Je blijft ingedeeld' end,
			private.dutch_time_span(request.starts_at, request.ends_at) || ' · ' || event_name || coalesce(' · “' || answer_text || '”', ''),
			private.my_blocks_url(own_staff.event_id)
		);
	end if;
end;
$$;


ALTER FUNCTION "public"."decide_withdrawal"("target_withdrawal" bigint, "remove" boolean, "answer" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."delete_event"("target_event" bigint, "message" "text" DEFAULT NULL::"text") RETURNS integer
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	event public.events;
	told integer;
begin
	if private.access_level('events') <> 'edit' then
		raise exception 'delete_event: needs edit access to Evenementen' using errcode = 'insufficient_privilege';
	end if;

	select * into event from public.events where id = target_event for update;

	if event.id is null then
		raise exception 'delete_event: no such event' using errcode = 'no_data_found';
	end if;

	insert into public.notifications (member_id, kind, title, body)
	select
		signup.member_id,
		'events',
		event.name || ' gaat niet door',
		coalesce(nullif(trim(message), ''), 'Het evenement is verwijderd.')
	from public.signups as signup
	where signup.event_id = target_event;

	get diagnostics told = row_count;

	delete from public.events where id = target_event;
	return told;
end;
$$;


ALTER FUNCTION "public"."delete_event"("target_event" bigint, "message" "text") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."delete_event"("target_event" bigint, "message" "text") IS 'Deletes an event for the event team, after telling everyone on its list that it does not go ahead. A function because there is no delete grant on events: the telling must come first.';



CREATE OR REPLACE FUNCTION "public"."delete_my_account"() RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	own_member_id bigint;
begin
	select id into own_member_id from public.members where auth_user_id = (select auth.uid());

	if own_member_id is null then
		raise exception 'delete_my_account: no signed-in member'
			using errcode = 'insufficient_privilege';
	end if;

	perform private.forget_member(own_member_id);
end;
$$;


ALTER FUNCTION "public"."delete_my_account"() OWNER TO "postgres";


COMMENT ON FUNCTION "public"."delete_my_account"() IS 'Account verwijderen under Jij: the signed-in member is forgotten (forget_member()). It takes no argument on purpose, so it can only ever delete the account of whoever calls it; security definer because a member may not do these steps themselves. An access token already handed out stays valid until it expires but belongs to no member any more, so every rule that asks for the member gives it nothing; it still reads what anyone signed in reads, such as published events.';



CREATE OR REPLACE FUNCTION "public"."delete_my_survey_response"("target_survey" bigint) RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	answering_member bigint := private.current_member_id();
begin
	if answering_member is null then
		raise exception 'delete_my_survey_response: sign in first' using errcode = 'insufficient_privilege';
	end if;

	delete from public.survey_responses where survey_id = target_survey and member_id = answering_member;

	if not found then
		raise exception 'delete_my_survey_response: no answers of yours to remove' using errcode = 'no_data_found';
	end if;

	delete from public.survey_participants where survey_id = target_survey and member_id = answering_member;
	update public.surveys set response_count = response_count - 1 where id = target_survey;
end;
$$;


ALTER FUNCTION "public"."delete_my_survey_response"("target_survey" bigint) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."delete_my_survey_response"("target_survey" bigint) IS 'Removes the signed-in member''s own answers given with their account, so they can answer again; always possible, also after closing. Anonymous answers cannot be found, so they stay.';



CREATE OR REPLACE FUNCTION "public"."event_claims"("target_event" bigint) RETURNS TABLE("claim_id" bigint, "description" "text", "amount_cents" integer, "receipt_date" "date", "status" "public"."expense_claim_status", "member_id" bigint, "name" "text")
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	select claim.id, claim.description, claim.amount_cents, claim.receipt_date, claim.status, claim.member_id,
		coalesce(member.display_name, member.discord_name, 'Verwijderd lid')
	from public.expense_claims as claim
	left join public.members as member on member.id = claim.member_id
	where claim.event_id = target_event
		and claim.status <> 'rejected'
		and (private.access_level('events') = 'edit' or private.access_level('money') <> 'none')
	order by claim.receipt_date desc, claim.id desc;
$$;


ALTER FUNCTION "public"."event_claims"("target_event" bigint) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."event_claims"("target_event" bigint) IS 'The claims for one event that are not rejected, with who claimed them, for the event team and Geld; anyone else gets no rows. Security definer because the event team may not read expense_claims or members, and it never gives the account number, which RLS cannot hide from one group only.';



CREATE OR REPLACE FUNCTION "public"."event_hosts"() RETURNS TABLE("event_id" bigint, "name" "text", "photo_url" "text", "rank" "public"."member_rank")
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	select event.id,
		coalesce(member.display_name, member.discord_name),
		member.card_photo_url,
		member.rank
	from public.events as event
	join public.members as member on member.id = event.created_by
	where event.status = 'published' and member.auth_user_id is not null;
$$;


ALTER FUNCTION "public"."event_hosts"() OWNER TO "postgres";


COMMENT ON FUNCTION "public"."event_hosts"() IS 'The member who made each published event, as the site shows them: their name, their rank and their card photo; a deleted account is left out. Security definer because anon may not read members; it returns these things only.';



CREATE OR REPLACE FUNCTION "public"."event_people"("target_event" bigint) RETURNS TABLE("member_id" bigint, "name" "text", "avatar_url" "text", "rank" "public"."member_rank")
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	with caller as (
		select private.access_level('events') = 'edit' as is_event_team
	)
	select
		member.id,
		coalesce(member.display_name, member.discord_name),
		case when caller.is_event_team then member.discord_avatar_url end,
		case when caller.is_event_team then member.rank end
	from public.members as member
	cross join caller
	where private.current_member_id() is not null
		and exists (
			select 1
			from public.events as event
			where event.id = target_event
				and (event.status = 'published' or caller.is_event_team)
		)
		and (
			(
				caller.is_event_team
				and member.id in (select signup.member_id from public.signups as signup where signup.event_id = target_event)
			)
			or member.id in (
				select item.host_member_id
				from public.programme_items as item
				where item.event_id = target_event and (not item.is_staff_only or private.can_see_con(target_event))
			)
			or member.id = (select event.created_by from public.events as event where event.id = target_event)
		);
$$;


ALTER FUNCTION "public"."event_people"("target_event" bigint) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."event_people"("target_event" bigint) IS 'The people of one event by name, only for someone signed in and only for an event the caller may see: the hosts of its programme (of a part for the staff only to who may read that part) and who made it, for everyone; who signed up, waits or was offered a place only for the event team, whose Aanmeldingen lists them, because anyone with a Discord account can sign in. Their Discord photo and rank only for the event team too: no other screen draws them, and a Discord photo''s address holds the member''s Discord ID, which would tie a host to their face among who goes. Security definer because a member reads only their own row of the members table and only Leden and Beheer read everyone.';



CREATE OR REPLACE FUNCTION "public"."event_scans"("target_event" bigint) RETURNS TABLE("member_id" bigint, "scanned_on" "date", "scanned_at" timestamp with time zone, "name" "text", "handle" "text", "photo_url" "text")
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
	if not private.can_scan(target_event) then
		raise exception 'event_scans: scanning is for whoever may scan at this event (private.can_scan), on its day'
			using errcode = 'insufficient_privilege';
	end if;

	return query
	select
		scan.member_id,
		scan.scanned_on,
		scan.scanned_at,
		coalesce(member.display_name, member.discord_name),
		member.discord_handle,
		member.card_photo_url
	from public.scans as scan
	join public.members as member on member.id = scan.member_id
	where scan.event_id = target_event
	order by scan.scanned_at desc, scan.id desc;
end;
$$;


ALTER FUNCTION "public"."event_scans"("target_event" bigint) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."find_mail_sync_work"("target_mailbox_id" bigint) RETURNS "jsonb"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	with
		folder as (
			select id, role from public.mail_folders where mailbox_id = target_mailbox_id
		),
		-- The mails with a place on the server, each with that place as mail-sync marks or moves it: its row, its
		-- folder and its UID there.
		placed_mail as (
			select
				mail.*,
				folder.role as folder_role,
				jsonb_build_object(
					'id', mail.id,
					'folder_id', mail.folder_id,
					'imap_uid', mail.imap_uid
				) as place
			from public.mail_messages as mail
			join folder on folder.id = mail.folder_id
			where mail.mailbox_id = target_mailbox_id and mail.imap_uid is not null
		)
	select jsonb_build_object(
		'answers_to_send', coalesce((
			select jsonb_agg(private.build_mail_answer_json(answer) order by answer.created_at)
			from (
				select *
				from public.mail_messages
				where mailbox_id = target_mailbox_id and direction = 'out' and sent_at is null and send_error is null
				order by created_at
				limit private.mail_sync_batch_size()
			) as answer
		), '[]'),
		'answers_to_file', coalesce((
			select jsonb_agg(private.build_mail_answer_json(answer) order by answer.sent_at)
			from (
				select *
				from public.mail_messages
				where mailbox_id = target_mailbox_id
					and direction = 'out'
					and sent_at is not null
					and folder_id is null
					and not has_no_sent_copy
				order by sent_at
				limit private.mail_sync_batch_size()
			) as answer
		), '[]'),
		'answers_with_files', coalesce((
			select jsonb_agg(private.build_mail_answer_json(answer) order by answer.id)
			from (
				select *
				from public.mail_messages as mail
				where mail.mailbox_id = target_mailbox_id
					and mail.direction = 'out'
					and mail.folder_id is not null
					and exists (
						select 1
						from public.mail_attachments as file
						where file.mail_message_id = mail.id and file.storage_path is not null
					)
				order by mail.id
				limit private.mail_sync_batch_size()
			) as answer
		), '[]'),
		'to_read', coalesce((
			select jsonb_agg(mail.place)
			from placed_mail as mail
			where mail.folder_role in ('inbox', 'archive') and mail.read_at is not null and mail.is_seen_on_server = false
		), '[]'),
		'to_unread', coalesce((
			select jsonb_agg(mail.place)
			from placed_mail as mail
			where mail.folder_role in ('inbox', 'archive') and mail.read_at is null and mail.is_seen_on_server = true
		), '[]'),
		'to_archive', coalesce((
			select jsonb_agg(mail.place)
			from (
				select mail.*
				from placed_mail as mail
				join public.mail_conversations as conversation on conversation.id = mail.conversation_id
				where mail.folder_role = 'inbox' and mail.direction = 'in' and conversation.archived_at is not null
				order by mail.id
				limit private.mail_sync_batch_size()
			) as mail
		), '[]'),
		'to_inbox', coalesce((
			select jsonb_agg(mail.place)
			from (
				select mail.*
				from placed_mail as mail
				join public.mail_conversations as conversation on conversation.id = mail.conversation_id
				where mail.folder_role = 'archive' and mail.direction = 'in' and conversation.archived_at is null
				order by mail.id
				limit private.mail_sync_batch_size()
			) as mail
		), '[]'),
		'removals', coalesce((
			select jsonb_agg(jsonb_build_object(
				'id', removal.id,
				'folder_id', removal.folder_id,
				'uid', removal.uid,
				'uid_validity', removal.uid_validity
			) order by removal.id)
			from public.mail_server_removals as removal
			where removal.mailbox_id = target_mailbox_id
		), '[]')
	);
$$;


ALTER FUNCTION "public"."find_mail_sync_work"("target_mailbox_id" bigint) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."find_mail_sync_work"("target_mailbox_id" bigint) IS 'Everything that waits in one mailbox for mail-sync, for mail-sync alone (service_role): it hands out the answers of any mailbox, whoever holds it.';



CREATE OR REPLACE FUNCTION "public"."find_message_senders"("addresses" "text"[]) RETURNS TABLE("address" "text", "member_id" bigint, "name" "text", "handle" "text", "avatar_url" "text", "member_since" timestamp with time zone, "stand_visits" integer)
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	with asked as (
		select distinct asked_address.entry, lower(btrim(asked_address.entry)) as address
		from unnest(find_message_senders.addresses) as asked_address (entry)
	),
	readable as (
		select asked.entry, asked.address
		from asked
		where (
			(select private.can_use_forms())
			and exists (
				select 1 from public.form_messages as form where lower(btrim(form.email)) = asked.address
			)
		)
		or exists (
			select 1
			from public.mail_conversations as conversation
			where lower(btrim(conversation.contact_address)) = asked.address
				and private.can_use_mailbox(conversation.mailbox_id)
		)
	)
	select
		readable.entry,
		member.id,
		coalesce(member.display_name, member.discord_name),
		member.discord_handle,
		member.discord_avatar_url,
		-- When they joined the server, or else when the dashboard first knew them, as Leden says.
		coalesce(member.joined_at, member.created_at),
		-- Every scan is one visit, to the stand of a con or to a meetup, as on their card and Het team.
		(select count(*) from public.scans as scan where scan.member_id = member.id)::integer
	from readable
	join auth.users as account
		on lower(btrim(account.email)) = readable.address
		and account.email_confirmed_at is not null
	join public.members as member on member.auth_user_id = account.id
	where member.in_server;
$$;


ALTER FUNCTION "public"."find_message_senders"("addresses" "text"[]) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."find_message_senders"("addresses" "text"[]) IS 'The member behind each address that wrote to a form, for who may use the forms, or that is the other side of a conversation in a mailbox the caller may use, also one the mailbox began with a new mail; any other address gives no row, so the caller learns nothing about it. Only a confirmed sign-in address of a member in the server counts, and the sender of a mail can be forged, so it is a hint and not proof. Security definer because nobody may read auth.users and not every holder may read the members table or the scans; it checks the access to each address itself.';



CREATE OR REPLACE FUNCTION "public"."finish_mail_sync"("results" "jsonb") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	result record;
begin
	for result in
		select *
		from jsonb_to_recordset(finish_mail_sync.results) as item (address text, status text, message text)
	loop
		if result.status not in ('synced', 'login_failed', 'error', 'paused') then
			raise exception 'Unknown status %', result.status using errcode = '22023';
		end if;

		update public.mailboxes
		set
			syncing_until = null,
			last_synced_at = case when result.status = 'synced' then now() else last_synced_at end,
			paused_until = case result.status
				when 'synced' then null
				when 'login_failed' then now() + interval '30 minutes'
				else paused_until
			end,
			last_error = case result.status
				when 'synced' then null
				when 'paused' then last_error
				else left(coalesce(result.message, 'Unknown error'), 1000)
			end
		where address = result.address;
	end loop;
end;
$$;


ALTER FUNCTION "public"."finish_mail_sync"("results" "jsonb") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."finish_mail_sync"("results" "jsonb") IS 'Lets go of the mailboxes a run of mail-sync claimed and stores how it went, for mail-sync alone (service_role). Security definer because mail-sync may update only old_mail_swept_on of mailboxes, so this function and start_mail_sync, which sets the claim, are the only ways it writes the other columns.';



CREATE OR REPLACE FUNCTION "public"."generate_blocks"("target_day" bigint) RETURNS integer
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	day public.con_edition_days;
	minutes integer;
	block_start timestamptz;
	block_end timestamptz;
	day_end timestamptz;
	made integer := 0;
begin
	if private.access_level('events') <> 'edit' then
		raise exception 'generate_blocks: needs edit access to Evenementen' using errcode = 'insufficient_privilege';
	end if;

	select * into day from public.con_edition_days where id = target_day;

	if day.id is null then
		raise exception 'generate_blocks: no such day' using errcode = 'no_data_found';
	end if;

	perform 1 from public.events where id = day.event_id for update;

	if exists (
		select 1 from public.roster_entries as entry join public.blocks as block on block.id = entry.block_id
		where block.day_id = target_day
	) then
		raise exception 'generate_blocks: people stand in this day''s blocks' using errcode = 'check_violation';
	end if;

	select block_minutes into minutes from public.con_editions where event_id = day.event_id;

	delete from public.blocks where day_id = target_day;

	-- The opening hours are Dutch time; at time zone turns them into a moment, summer or winter time alike.
	block_start := (day.day + day.opens_at) at time zone 'Europe/Amsterdam';
	day_end := private.con_day_closes_at(day);

	while block_start < day_end loop
		block_end := least(block_start + make_interval(mins => minutes), day_end);
		insert into public.blocks (day_id, starts_at, ends_at) values (target_day, block_start, block_end);
		made := made + 1;
		block_start := block_end;
	end loop;

	return made;
end;
$$;


ALTER FUNCTION "public"."generate_blocks"("target_day" bigint) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."give_warn"("target_member" bigint, "warn_colour" "public"."warn_colour", "reason" "text", "discord_message_url" "text" DEFAULT NULL::"text") RETURNS TABLE("warn_id" bigint, "became_red" boolean, "suggests_ban" boolean)
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	member public.members;
	older_yellow bigint;
	new_warn public.warns;
begin
	if private.access_level('members') <> 'edit' then
		raise exception 'give_warn: only Leden with edit access gives warns' using errcode = 'insufficient_privilege';
	end if;

	-- Lock the member's row, so two warns given at the same moment cannot both miss the other's yellow.
	select * into member from public.members where id = target_member for update;

	if member.id is null then
		raise exception 'give_warn: no such member' using errcode = 'no_data_found';
	end if;

	if member.id = private.current_member_id() then
		raise exception 'give_warn: you cannot warn yourself' using errcode = 'check_violation';
	end if;

	if warn_colour = 'yellow' then
		select id into older_yellow
		from public.warns
		where member_id = member.id
			and colour = 'yellow'
			and revoked_at is null
			and merged_into is null
			and counts_until > now()
		order by created_at
		limit 1;
	end if;

	-- The table's checks refuse an empty reason and an address that is not a message in Discord.
	insert into public.warns (member_id, colour, reason, discord_message_url, given_by, counts_until, is_combined)
	values (
		member.id,
		case when older_yellow is null then warn_colour else 'red' end,
		trim(give_warn.reason),
		nullif(trim(give_warn.discord_message_url), ''),
		private.current_member_id(),
		now() + case when warn_colour = 'yellow' and older_yellow is null then interval '1 year' else interval '2 years' end,
		older_yellow is not null
	)
	returning * into new_warn;

	if older_yellow is not null then
		update public.warns set merged_into = new_warn.id where id = older_yellow;
	end if;

	-- A push for the member, when they have an account to receive it on.
	if member.auth_user_id is not null then
		insert into public.notifications (member_id, kind, title, body, href)
		values (
			member.id,
			'moderation',
			'Je hebt een warn gekregen',
			rtrim(new_warn.reason, '.') || '. Tik om te zien wat het betekent.',
			'/dashboard/jij/'
		);
	end if;

	insert into public.discord_actions (kind, discord_id, reason, warn_id)
	values ('dm', member.discord_id, new_warn.reason, new_warn.id);

	return query
	select
		new_warn.id,
		older_yellow is not null,
		private.counting_warns(member.id, 'red') >= 3 and not private.is_banned(member.id);
end;
$$;


ALTER FUNCTION "public"."give_warn"("target_member" bigint, "warn_colour" "public"."warn_colour", "reason" "text", "discord_message_url" "text") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."give_warn"("target_member" bigint, "warn_colour" "public"."warn_colour", "reason" "text", "discord_message_url" "text") IS 'Gives a member a warn from their dossier: the warn, a push for the member when they have an account, and a DM in Amelia''s queue, together. Security definer because the browser may not write warns, notifications or the Discord queue itself; the checks it does in their place are edit access to Leden, and never yourself.';



CREATE OR REPLACE FUNCTION "public"."list_answer_writers"("member_ids" bigint[]) RETURNS TABLE("id" bigint, "name" "text")
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	select member.id, coalesce(member.display_name, member.discord_name)
	from public.members as member
	where member.id = any (list_answer_writers.member_ids)
		and exists (
			select 1
			from public.mail_messages as answer
			where answer.sent_by = member.id
				and answer.direction = 'out'
				and (
					private.can_use_mailbox(answer.mailbox_id)
					or (answer.form_message_id is not null and private.can_use_forms())
				)
		);
$$;


ALTER FUNCTION "public"."list_answer_writers"("member_ids" bigint[]) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."list_answer_writers"("member_ids" bigint[]) IS 'The name of each given member who wrote an answer the caller may read: one in a mailbox they may use, or an answer to a form for who may use the forms. Nobody else, so it names no member the caller has no answer of; of the members table only Leden and Beheer read every row.';



CREATE OR REPLACE FUNCTION "public"."list_cons_editors"() RETURNS TABLE("member_id" bigint, "name" "text")
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	select member.id, coalesce(member.display_name, member.discord_name)
	from public.members as member
	where (select private.access_level('cons')) = 'edit'
		and member.auth_user_id is not null
		and private.member_access_level(member.id, 'cons') = 'edit'
	order by 2;
$$;


ALTER FUNCTION "public"."list_cons_editors"() OWNER TO "postgres";


COMMENT ON FUNCTION "public"."list_cons_editors"() IS 'The members who may change Cons and can sign in, for the choice of who keeps the contact with a convention, and only for Cons with edit access. Security definer because Cons may not read the members table; member_access_level() gives each member''s access the way every policy of Cons works it out.';



CREATE OR REPLACE FUNCTION "public"."list_expired_files"() RETURNS TABLE("bucket" "text", "path" "text")
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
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
	where object.bucket_id in ('card-banners', 'pictionary-pictures')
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


ALTER FUNCTION "public"."list_expired_files"() OWNER TO "postgres";


COMMENT ON FUNCTION "public"."list_expired_files"() IS 'The files the nightly clean-up must remove that still exist: receipts past their period, every file left in card-banners and pictionary-pictures, files in convention-documents older than a day that no convention document points at, and files in mail-answer-files older than a day that no mail attachment points at. It is for the Edge Function remove-expired-files alone (service_role), which removes them through the Storage API because SQL cannot. It reads storage.objects, so a night that failed halfway finds the rest again.';



CREATE OR REPLACE FUNCTION "public"."list_mail_organisations"() RETURNS TABLE("organisation" "text", "address" "text", "name" "text", "role" "text")
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	select distinct on (lower(btrim(contact.organisation)), lower(contact.email))
		btrim(contact.organisation),
		lower(contact.email),
		contact.name,
		contact.role
	from public.convention_contacts as contact
	where contact.organisation is not null
		and contact.email is not null
		and (select private.can_answer_mail())
	order by lower(btrim(contact.organisation)), lower(contact.email), contact.id;
$$;


ALTER FUNCTION "public"."list_mail_organisations"() OWNER TO "postgres";


COMMENT ON FUNCTION "public"."list_mail_organisations"() IS 'The organisations of the cons with their addresses, for whoever answers mail or forms (can_answer_mail()): of each contact at a con only the organisation, the address, the name and the role, what they need to find someone to write to. Their phone and the note on them stay with Cons.';



CREATE OR REPLACE FUNCTION "public"."list_mailbox_holders"() RETURNS TABLE("id" bigint, "name" "text", "avatar_url" "text", "rank" "public"."member_rank")
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
	if not (private.is_web_developer() or coalesce(private.current_rank() = 'oyabun', false)) then
		raise exception 'Only a web developer or the Oyabun lists who may hold a mailbox' using errcode = '42501';
	end if;

	return query
	select member.id, coalesce(member.display_name, member.discord_name), member.discord_avatar_url, member.rank
	from public.members as member
	where private.may_hold_mailbox(member.id)
	order by 2;
end;
$$;


ALTER FUNCTION "public"."list_mailbox_holders"() OWNER TO "postgres";


COMMENT ON FUNCTION "public"."list_mailbox_holders"() IS 'The members who may hold a mailbox, with only their id, name, Discord photo and rank, for a web developer or the oyabun. A function and not a policy on members: a web developer may have no access to Leden or Beheer, and a policy would show them every column the browser may read of those members, such as their Discord id and when they were last seen.';



CREATE OR REPLACE FUNCTION "public"."list_own_mail_closing_members"() RETURNS TABLE("id" bigint, "name" "text", "avatar_url" "text")
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
	if not private.is_web_developer() then
		raise exception 'Only a web developer lists who uses their own closing' using errcode = '42501';
	end if;

	return query
	select member.id, coalesce(member.display_name, member.discord_name), member.discord_avatar_url
	from public.mail_closings as closing
	join public.members as member on member.id = closing.member_id
	where closing.is_used
	order by 2;
end;
$$;


ALTER FUNCTION "public"."list_own_mail_closing_members"() OWNER TO "postgres";


COMMENT ON FUNCTION "public"."list_own_mail_closing_members"() IS 'The members whose answers get their own closing, for the web developers only: who they are, never their closing, because nobody reads another member''s closing.';



CREATE OR REPLACE FUNCTION "public"."list_own_mailboxes"() RETURNS TABLE("id" bigint, "address" "text", "other_holders" "text"[])
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	select mailbox.id,
		mailbox.address,
		coalesce(
			array_agg(coalesce(other.display_name, other.discord_name) order by coalesce(other.display_name, other.discord_name))
				filter (where other.id is not null),
			'{}'
		)
	from public.mailboxes as mailbox
	join public.mailbox_holders as own_holder
		on own_holder.mailbox_id = mailbox.id
		and own_holder.member_id = (select private.current_member_id())
	left join public.mailbox_holders as other_holder
		on other_holder.mailbox_id = mailbox.id
		and other_holder.member_id <> own_holder.member_id
		and private.may_hold_mailbox(other_holder.member_id)
	left join public.members as other on other.id = other_holder.member_id
	where private.may_hold_mailbox(own_holder.member_id)
	group by mailbox.id, mailbox.address
	order by mailbox.address;
$$;


ALTER FUNCTION "public"."list_own_mailboxes"() OWNER TO "postgres";


COMMENT ON FUNCTION "public"."list_own_mailboxes"() IS 'The mailboxes the signed-in member holds, while their rank lets them hold one, with the names of the other holders who may still hold it, for the choice of which mailbox a new mail goes out from. It gives only what that choice needs, about the caller''s own mailboxes; only the web developers read the table of holders itself.';



CREATE OR REPLACE FUNCTION "public"."list_signups"() RETURNS TABLE("id" bigint, "event_id" bigint, "member_id" bigint, "status" "public"."signup_status", "created_at" timestamp with time zone, "offer_expires_at" timestamp with time zone)
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	with caller as (
		select private.current_member_id() as member_id, private.access_level('events') = 'edit' as is_event_team
	)
	select
		signup.id,
		signup.event_id,
		case when caller.is_event_team or signup.member_id = caller.member_id then signup.member_id end,
		signup.status,
		signup.created_at,
		case when caller.is_event_team or signup.member_id = caller.member_id then signup.offer_expires_at end
	from public.signups as signup
	join public.events as event on event.id = signup.event_id
	cross join caller
	where event.status = 'published' or caller.is_event_team;
$$;


ALTER FUNCTION "public"."list_signups"() OWNER TO "postgres";


COMMENT ON FUNCTION "public"."list_signups"() IS 'Every sign-up of the events the caller may see (published, or every event for the event team), so the dashboard counts who comes, waits or was offered a place and finds the reader''s own place on the waiting list. The member and the end of an offer only on the reader''s own sign-ups, and on every one for the event team; anyone else gets no member id, because a member id names who goes wherever that member hosts or made an event. Security definer because a member reads only their own rows of signups.';



CREATE OR REPLACE FUNCTION "public"."mark_expense_claims_paid"("target_claims" bigint[]) RETURNS integer
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	claim public.expense_claims;
	marked integer := 0;
begin
	if private.access_level('money') <> 'edit' then
		raise exception 'mark_expense_claims_paid: only Geld pays claims' using errcode = 'insufficient_privilege';
	end if;

	for claim in
		select * from public.expense_claims where id = any (target_claims) order by id for update
	loop
		if claim.status <> 'approved' then
			raise exception 'mark_expense_claims_paid: claim % is not approved', claim.id using errcode = 'check_violation';
		end if;

		update public.expense_claims
		set status = 'paid', paid_by = private.current_member_id(), paid_at = now(), paid_in_cash = claim.iban is null
		where id = claim.id;

		insert into public.costs (event_id, description, amount_cents, spent_on, expense_claim_id, created_by)
		values (claim.event_id, claim.description, claim.amount_cents, claim.receipt_date, claim.id, private.current_member_id());

		insert into public.notifications (member_id, kind, title, body, href)
		values (
			claim.member_id,
			'expense_claims',
			'Je declaratie is betaald',
			case
				when claim.iban is null then private.format_euros(claim.amount_cents) || ' voor ' || claim.description || ', contant.'
				else private.format_euros(claim.amount_cents) || ' voor ' || claim.description || ' staat op je rekening.'
			end,
			'/dashboard/jij/declaraties/declaratie/?id=' || claim.id
		);

		marked := marked + 1;
	end loop;

	if marked <> coalesce(cardinality(target_claims), 0) then
		raise exception 'mark_expense_claims_paid: not every claim was found' using errcode = 'no_data_found';
	end if;

	return marked;
end;
$$;


ALTER FUNCTION "public"."mark_expense_claims_paid"("target_claims" bigint[]) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."mark_expense_claims_paid"("target_claims" bigint[]) IS 'Marks approved claims as paid, for Geld with edit access, all or nothing; each becomes a cost at that moment, never earlier. Paying your own approved claim is allowed: someone else approved it. Security definer because nobody may update a claim or write that cost directly.';



CREATE OR REPLACE FUNCTION "public"."media_uses"("target_media" bigint) RETURNS TABLE("kind" "text", "id" bigint, "title" "text")
    LANGUAGE "sql" STABLE
    SET "search_path" TO ''
    AS $$
	select uses.kind, uses.id, uses.title
	from public.media as media
	cross join lateral private.find_media_uses(media.path) as uses
	where media.id = target_media
	order by uses.kind, uses.title;
$$;


ALTER FUNCTION "public"."media_uses"("target_media" bigint) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."media_uses"("target_media" bigint) IS 'The pages and posts that show one photo of the media library, for its removal in Inhoud › Media. It runs as the caller, so only who may open Inhoud reads the photo''s row and gets an answer; anyone else gets none.';



CREATE OR REPLACE FUNCTION "public"."money_people"("member_ids" bigint[]) RETURNS TABLE("member_id" bigint, "name" "text", "avatar_url" "text", "handle" "text", "tier" "public"."supporter_tier")
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	select member.id, coalesce(member.display_name, member.discord_name), member.discord_avatar_url, member.discord_handle,
		private.supporter_tier(member.id)
	from public.members as member
	where member.id = any (member_ids)
		and (
			private.access_level('money') <> 'none'
			or member.id in (
				select claim.decided_by from public.expense_claims as claim where claim.member_id = private.current_member_id()
				union
				select claim.paid_by from public.expense_claims as claim where claim.member_id = private.current_member_id()
			)
		);
$$;


ALTER FUNCTION "public"."money_people"("member_ids" bigint[]) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."money_people"("member_ids" bigint[]) IS 'The names, photos, handles and supporter tiers of the members asked for: whoever may open Geld gets any member, and anyone else only who decided on or paid their own expense claims. Security definer because the members table lets only Leden and Beheer read every member and anyone else only their own row, and no member may execute private.supporter_tier.';



CREATE OR REPLACE FUNCTION "public"."my_access"() RETURNS TABLE("module" "public"."dashboard_module", "access" "public"."access")
    LANGUAGE "sql" STABLE
    SET "search_path" TO ''
    AS $$
	select dashboard.module, private.access_level(dashboard.module)
	from unnest(enum_range(null::public.dashboard_module)) as dashboard (module)
	order by dashboard.module;
$$;


ALTER FUNCTION "public"."my_access"() OWNER TO "postgres";


COMMENT ON FUNCTION "public"."my_access"() IS 'The signed-in member''s access to every module, for the menu and the buttons, which only shape the screen: the policies still decide what is allowed. Security invoker, because access_level() does the lookup and this needs no other rights.';



CREATE OR REPLACE FUNCTION "public"."my_badges"() RETURNS TABLE("event_id" bigint, "event_name" "text", "convention_name" "text", "short_name" "text", "colour" "public"."convention_colour", "scanned_on" "date")
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	select
		event.id,
		event.name,
		coalesce(convention.name, event.name),
		coalesce(convention.short_name, event.name),
		coalesce(convention.colour, 'plum'),
		min(scan.scanned_on)
	from public.scans as scan
	join public.events as event on event.id = scan.event_id
	left join public.con_editions as edition on edition.event_id = event.id
	left join public.conventions as convention on convention.id = edition.convention_id
	where scan.member_id = (select private.current_member_id())
		and event.kind = 'con'
	group by event.id, convention.id
	order by min(scan.scanned_on) desc, event.id desc;
$$;


ALTER FUNCTION "public"."my_badges"() OWNER TO "postgres";


COMMENT ON FUNCTION "public"."my_badges"() IS 'One row per con where the signed-in member''s card was scanned, for their badges. Security definer because a member may not read conventions; it gives only what a badge shows, and only about the caller.';



CREATE OR REPLACE FUNCTION "public"."my_ban"() RETURNS TABLE("created_at" timestamp with time zone, "reason" "text")
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	select ban.created_at, ban.reason
	from public.bans as ban
	where ban.member_id = private.current_member_id() and ban.lifted_at is null;
$$;


ALTER FUNCTION "public"."my_ban"() OWNER TO "postgres";


COMMENT ON FUNCTION "public"."my_ban"() IS 'The signed-in member''s own standing ban, if any: from when and why. Security definer because a member who may not open Leden may not read the bans table; it answers only about the caller.';



CREATE OR REPLACE FUNCTION "public"."my_card_token"() RETURNS "uuid"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	select member.card_token
	from public.members as member
	where member.auth_user_id = (select auth.uid());
$$;


ALTER FUNCTION "public"."my_card_token"() OWNER TO "postgres";


COMMENT ON FUNCTION "public"."my_card_token"() IS 'The signed-in member''s own card token, for the QR on their card. Security definer because card_token is in no grant; it returns only the caller''s own token.';



CREATE OR REPLACE FUNCTION "public"."my_next_con"() RETURNS TABLE("event_id" bigint, "event_name" "text", "convention_name" "text", "short_name" "text", "colour" "public"."convention_colour", "starts_at" timestamp with time zone, "ends_at" timestamp with time zone, "place" "text")
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	select
		event.id,
		event.name,
		coalesce(convention.name, event.name),
		coalesce(convention.short_name, event.name),
		coalesce(convention.colour, 'plum'),
		event.starts_at,
		coalesce(event.ends_at, event.starts_at),
		event.place
	from public.events as event
	left join public.con_editions as edition on edition.event_id = event.id
	left join public.conventions as convention on convention.id = edition.convention_id
	where event.kind = 'con'
		and event.status = 'published'
		and coalesce(event.ends_at, event.starts_at) >= now()
		and not exists (
			select 1
			from public.scans as scan
			where scan.event_id = event.id and scan.member_id = (select private.current_member_id())
		)
	order by event.starts_at, event.id
	limit 1;
$$;


ALTER FUNCTION "public"."my_next_con"() OWNER TO "postgres";


COMMENT ON FUNCTION "public"."my_next_con"() IS 'The first published con that has not ended and where the signed-in member was not scanned yet, for the badge they can get next. Security definer because a member reads conventions only with access to Cons, with edit access to Evenementen or on the staff of one of its editions; it gives only what a badge shows of that one published con, and reads the caller''s own scans only to skip the cons where they were scanned.';



CREATE OR REPLACE FUNCTION "public"."my_role_access"() RETURNS TABLE("internal_role" "public"."internal_role", "granted_at" timestamp with time zone, "module" "public"."dashboard_module", "access" "public"."access")
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	select held.internal_role, held.granted_at, cell.module, cell.access
	from public.member_internal_roles as held
	join public.module_access as cell on cell.internal_role = held.internal_role
	where held.member_id = (select private.current_member_id())
		and cell.access <> 'none'
	order by held.granted_at desc, cell.module;
$$;


ALTER FUNCTION "public"."my_role_access"() OWNER TO "postgres";


COMMENT ON FUNCTION "public"."my_role_access"() IS 'The modules each internal role of the signed-in member opens, with when the role was given. Security definer because only Beheer reads the access table; it returns only the cells of the caller''s own roles, never what another member or role has.';



CREATE OR REPLACE FUNCTION "public"."my_support"() RETURNS TABLE("tier" "public"."supporter_tier", "since" "date", "total_cents" bigint, "may_be_on_thank_you_wall" boolean)
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	select
		private.supporter_tier(private.current_member_id()),
		min(income.received_on),
		coalesce(sum(income.amount_cents), 0),
		private.may_be_on_thank_you_wall(private.current_member_id())
	from public.incomes as income
	join public.kofi_names as kofi_name on kofi_name.name = income.source
	where income.kind = 'kofi' and kofi_name.member_id = private.current_member_id();
$$;


ALTER FUNCTION "public"."my_support"() OWNER TO "postgres";


COMMENT ON FUNCTION "public"."my_support"() IS 'What the dashboard knows about the signed-in member''s own support: their tier, their first donation, their total and whether they may be on the Thank you wall. Security definer because a member without access to Geld may not read incomes or Ko-fi names, and no member may execute private.supporter_tier or private.may_be_on_thank_you_wall, which it uses. It only ever answers about the caller.';



CREATE OR REPLACE FUNCTION "public"."my_warns"() RETURNS TABLE("id" bigint, "colour" "public"."warn_colour", "reason" "text", "created_at" timestamp with time zone, "counts_until" timestamp with time zone, "is_combined" boolean, "merged_into" bigint)
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	select warn.id, warn.colour, warn.reason, warn.created_at, warn.counts_until, warn.is_combined, warn.merged_into
	from public.warns as warn
	where warn.member_id = private.current_member_id() and warn.revoked_at is null
	order by warn.created_at desc;
$$;


ALTER FUNCTION "public"."my_warns"() OWNER TO "postgres";


COMMENT ON FUNCTION "public"."my_warns"() IS 'The signed-in member''s own warns, without who gave them: the member sees what happened, not which moderator gave it; a revoked warn was a mistake and is left out. Security definer because a member who may not open Leden may not read the warns table, which holds everyone''s.';



CREATE OR REPLACE FUNCTION "public"."pass_availability"("target_event" bigint, "days" "jsonb", "note" "text" DEFAULT NULL::"text") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	own_staff_id bigint;
begin
	select staff.id into own_staff_id
	from public.staff
	where staff.event_id = target_event and staff.member_id = private.current_member_id();

	if own_staff_id is null then
		raise exception 'pass_availability: you are not on this con''s staff' using errcode = 'insufficient_privilege';
	end if;

	if public.roster_phase(target_event) <> 'passing' then
		raise exception 'pass_availability: the event team is dealing out the roster' using errcode = 'check_violation';
	end if;

	insert into public.staff_days (staff_id, day_id, can_come, available_from, available_until)
	select own_staff_id, con_day.id, passed.can_come, passed.available_from, passed.available_until
	from jsonb_to_recordset(days) as passed (day_id bigint, can_come boolean, available_from time, available_until time)
	join public.con_edition_days as con_day on con_day.id = passed.day_id and con_day.event_id = target_event
	on conflict (staff_id, day_id) do update
	set can_come = excluded.can_come, available_from = excluded.available_from, available_until = excluded.available_until;

	insert into public.staff_availability (staff_id, note)
	values (own_staff_id, nullif(trim(pass_availability.note), ''))
	on conflict (staff_id) do update set note = excluded.note, passed_at = now();
end;
$$;


ALTER FUNCTION "public"."pass_availability"("target_event" bigint, "days" "jsonb", "note" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."post_authors"() RETURNS TABLE("post_id" bigint, "name" "text")
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	select post.id, coalesce(member.display_name, member.discord_name)
	from public.posts as post
	join public.members as member on member.id = post.published_by
	where post.status = 'published';
$$;


ALTER FUNCTION "public"."post_authors"() OWNER TO "postgres";


COMMENT ON FUNCTION "public"."post_authors"() IS 'Who published each published post, by the name the dashboard shows, for the build of the site. Security definer because anon may not read the members table; it gives only that name, and only for published posts.';



CREATE OR REPLACE FUNCTION "public"."publish_post"("target_post" bigint, "new_slug" "text") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	post public.posts;
	partnership public.post_partnerships;
	new_income_id bigint;
begin
	if private.access_level('content') <> 'edit' then
		raise exception 'publish_post: no edit access to Inhoud' using errcode = 'insufficient_privilege';
	end if;

	select * into post from public.posts where id = target_post for update;

	if post.id is null then
		raise exception 'publish_post: no such post' using errcode = 'no_data_found';
	end if;

	if trim(post.title) = '' or trim(post.intro) = '' or post.photo_path is null then
		raise exception 'publish_post: a post needs a photo, a title and a short description' using errcode = 'check_violation';
	end if;

	if post.is_with_partner and (post.partner_name is null or post.partner_url is null) then
		raise exception 'publish_post: a partner needs a name and a link' using errcode = 'check_violation';
	end if;

	select * into partnership from public.post_partnerships where post_id = target_post for update;

	if partnership.post_id is not null and not post.is_with_partner then
		raise exception 'publish_post: a paid partnership is with a partner' using errcode = 'check_violation';
	end if;

	if partnership.post_id is not null and partnership.live_until < (now() at time zone 'Europe/Amsterdam')::date then
		raise exception 'publish_post: the last day has passed' using errcode = 'check_violation';
	end if;

	update public.posts
	set
		status = 'published',
		slug = coalesce(post.slug, new_slug),
		published_by = coalesce(post.published_by, private.current_member_id()),
		published_at = coalesce(post.published_at, now())
	where id = target_post;

	if partnership.post_id is not null and partnership.income_id is null then
		insert into public.incomes (kind, source, description, amount_cents, received_on)
		values ('sponsor', post.partner_name, left(post.title, 200), partnership.amount_cents,
			(now() at time zone 'Europe/Amsterdam')::date)
		returning id into new_income_id;

		update public.post_partnerships set income_id = new_income_id where post_id = target_post;
	elsif partnership.post_id is not null then
		update public.incomes
		set source = post.partner_name, description = left(post.title, 200), amount_cents = partnership.amount_cents
		where id = partnership.income_id;
	end if;

	perform private.request_deploy();
end;
$$;


ALTER FUNCTION "public"."publish_post"("target_post" bigint, "new_slug" "text") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."publish_post"("target_post" bigint, "new_slug" "text") IS 'Publishes a post or its changes, for Inhoud with edit access. No role may write the status, the address or who published directly, so publishing sets them here; end_expired_posts() also sets the status, to ended, when a paid partnership is over. A paid partnership becomes one sponsor income in Geld, kept up to date on every publish: edit access to Inhoud gives no right to write incomes, so this function writes it as its owner.';



CREATE OR REPLACE FUNCTION "public"."reject_expense_claim"("target_claim" bigint, "reason" "text", "message" "text" DEFAULT NULL::"text") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	claim public.expense_claims;
	clean_message text := nullif(trim(message), '');
begin
	if private.access_level('money') <> 'edit' then
		raise exception 'reject_expense_claim: only Geld rejects claims' using errcode = 'insufficient_privilege';
	end if;

	select * into claim from public.expense_claims where id = target_claim for update;

	if claim.id is null or claim.status not in ('open', 'approved') then
		raise exception 'reject_expense_claim: claim % cannot be rejected', target_claim using errcode = 'check_violation';
	end if;

	if claim.member_id = private.current_member_id() then
		raise exception 'reject_expense_claim: nobody decides on their own claim' using errcode = 'insufficient_privilege';
	end if;

	update public.expense_claims
	set
		status = 'rejected',
		decided_by = private.current_member_id(),
		decided_at = now(),
		rejection_reason = trim(reason),
		rejection_message = clean_message
	where id = target_claim;

	insert into public.notifications (member_id, kind, title, body, href)
	values (
		claim.member_id,
		'expense_claims',
		'Je declaratie is afgekeurd',
		private.first_name(private.current_member_id()) || ': “' || coalesce(clean_message, trim(reason)) || '”',
		'/dashboard/jij/declaraties/declaratie/?id=' || claim.id
	);
end;
$$;


ALTER FUNCTION "public"."reject_expense_claim"("target_claim" bigint, "reason" "text", "message" "text") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."reject_expense_claim"("target_claim" bigint, "reason" "text", "message" "text") IS 'Rejects an open or approved claim with a reason, for Geld with edit access, and never your own claim. Security definer because nobody may update a claim directly.';



CREATE OR REPLACE FUNCTION "public"."remind_staff"("target_event" bigint, "target_staff" bigint[]) RETURNS integer
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	event public.events;
	phase text;
	closes_at timestamptz;
	told integer;
begin
	if private.access_level('events') <> 'edit' then
		raise exception 'remind_staff: needs edit access to Evenementen' using errcode = 'insufficient_privilege';
	end if;

	select * into event from public.events where id = target_event and status = 'published';
	phase := public.roster_phase(target_event);

	if event.id is null or phase not in ('open', 'passing') then
		raise exception 'remind_staff: the staff has nothing to choose now' using errcode = 'check_violation';
	end if;

	select signup_closes_at into closes_at from public.con_editions where event_id = target_event;

	insert into public.notifications (member_id, kind, title, body, href)
	select
		staff.member_id,
		'reminders',
		case when phase = 'open' then 'Kies je blokken voor ' else 'Geef door wanneer je kunt: ' end || event.name,
		case
			when closes_at is null then 'Dat kan tot de con begint.'
			else 'Dat kan tot ' || split_part(private.dutch_time_span(closes_at, closes_at), ' – ', 1) || '.'
		end,
		private.my_blocks_url(target_event)
	from public.staff
	where staff.event_id = target_event and staff.id = any (target_staff) and staff.member_id is not null;

	get diagnostics told = row_count;

	return told;
end;
$$;


ALTER FUNCTION "public"."remind_staff"("target_event" bigint, "target_staff" bigint[]) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."remove_member_note"("target_note" bigint) RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	note public.member_notes;
	is_deleter boolean := private.can_delete_notes();
begin
	if private.access_level('members') <> 'edit' then
		raise exception 'remove_member_note: only Leden with edit access removes notes' using errcode = 'insufficient_privilege';
	end if;

	select * into note from public.member_notes where id = target_note for update;

	if note.id is null or (note.archived_at is not null and not is_deleter) then
		raise exception 'remove_member_note: no such note' using errcode = 'no_data_found';
	end if;

	if is_deleter then
		if note.member_id is distinct from private.current_member_id() then
			delete from public.member_notes where id = note.id;
			return;
		end if;

		if note.archived_at is not null then
			raise exception 'remove_member_note: another deletes a note about you' using errcode = 'insufficient_privilege';
		end if;
	elsif note.written_by is distinct from private.current_member_id() then
		raise exception 'remove_member_note: you remove only your own notes' using errcode = 'insufficient_privilege';
	end if;

	update public.member_notes
	set archived_at = now(), archived_by = private.current_member_id()
	where id = note.id;
end;
$$;


ALTER FUNCTION "public"."remove_member_note"("target_note" bigint) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."remove_member_note"("target_note" bigint) IS 'Removes a note, for Leden with edit access. A head yakuza, the oyabun or a web developer deletes a note for good, except a note about themselves, which is only archived so nobody erases what was written about them; anyone else archives only a note they wrote, and cannot reach an archived one. Security definer because the browser has no update or delete grant on member_notes.';



CREATE OR REPLACE FUNCTION "public"."remove_vanished_mail"("target_folder_id" bigint, "kept_uids" bigint[], "listed_up_to" bigint) RETURNS integer
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	gone_ids bigint[];
	gone_conversation_ids bigint[];
	empty_conversation_ids bigint[];
begin
	select array_agg(id), array_agg(distinct conversation_id) filter (where direction = 'in')
	into gone_ids, gone_conversation_ids
	from public.mail_messages
	where folder_id = target_folder_id
		and imap_uid is not null
		and imap_uid <= listed_up_to
		and imap_uid <> all (kept_uids);

	if gone_ids is null then
		return 0;
	end if;

	-- Without its UID the removal trigger leaves the mail off the Trash list: it is not on the server any more.
	update public.mail_messages set imap_uid = null where id = any (gone_ids);
	delete from public.mail_messages where id = any (gone_ids);

	select array_agg(conversation.id)
	into empty_conversation_ids
	from public.mail_conversations as conversation
	where conversation.id = any (gone_conversation_ids)
		and conversation.form_message_id is null
		and not exists (
			select 1
			from public.mail_messages as mail
			where mail.conversation_id = conversation.id and mail.direction = 'in'
		);

	if empty_conversation_ids is not null then
		update public.mail_messages set imap_uid = null where conversation_id = any (empty_conversation_ids);
		delete from public.mail_conversations where id = any (empty_conversation_ids);
	end if;

	return cardinality(gone_ids);
end;
$$;


ALTER FUNCTION "public"."remove_vanished_mail"("target_folder_id" bigint, "kept_uids" bigint[], "listed_up_to" bigint) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."remove_vanished_mail"("target_folder_id" bigint, "kept_uids" bigint[], "listed_up_to" bigint) IS 'For mail-sync alone (service_role): removes from the dashboard the mail that is gone from a folder on the server. Security definer because mail-sync has no delete grant on mail_messages or mail_conversations; it removes the mail of that folder the server no longer lists, and a conversation, with the answers left in it but not their copies on the server, only when no mail that came in is left in it and it is not a form''s.';



CREATE OR REPLACE FUNCTION "public"."reply_to_message"("form_message_id" bigint DEFAULT NULL::bigint, "conversation_id" bigint DEFAULT NULL::bigint, "body" "text" DEFAULT NULL::"text", "closing" "text" DEFAULT NULL::"text", "html" "text" DEFAULT NULL::"text", "files" "jsonb" DEFAULT '[]'::"jsonb", "to_address" "text" DEFAULT NULL::"text", "cc_addresses" "text"[] DEFAULT '{}'::"text"[], "bcc_addresses" "text"[] DEFAULT '{}'::"text"[]) RETURNS bigint
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	clean_body text := btrim(reply_to_message.body);
	clean_closing text := nullif(btrim(reply_to_message.closing), '');
	clean_html text := nullif(btrim(reply_to_message.html), '');
	clean_to text := nullif(lower(btrim(reply_to_message.to_address)), '');
	clean_cc text[] := private.clean_mail_addresses(reply_to_message.cc_addresses);
	clean_bcc text[] := private.clean_mail_addresses(reply_to_message.bcc_addresses);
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

	if clean_to is not null and not private.is_mail_address(clean_to) then
		raise exception 'Not a mail address' using errcode = '22023';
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

	perform private.check_mail_text(clean_body, clean_closing, clean_html);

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
		cc_addresses,
		bcc_addresses,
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
		coalesce(clean_to, conversation.contact_address),
		clean_cc,
		clean_bcc,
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


ALTER FUNCTION "public"."reply_to_message"("form_message_id" bigint, "conversation_id" bigint, "body" "text", "closing" "text", "html" "text", "files" "jsonb", "to_address" "text", "cc_addresses" "text"[], "bcc_addresses" "text"[]) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."reply_to_message"("form_message_id" bigint, "conversation_id" bigint, "body" "text", "closing" "text", "html" "text", "files" "jsonb", "to_address" "text", "cc_addresses" "text"[], "bcc_addresses" "text"[]) IS 'Answers a form or a mail conversation in one go: the answer waits for mail-sync, from the conversation''s own mailbox and in its thread, both taken from the database and never from the browser. Only who may use the forms answers a form, and a conversation only who may use its mailbox, never the conversation of a form. Security definer because nobody writes mail directly.';



CREATE OR REPLACE FUNCTION "public"."report_late"("target_event" bigint, "shift_start" timestamp with time zone, "arrival" timestamp with time zone DEFAULT NULL::timestamp with time zone, "note" "text" DEFAULT NULL::"text") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	own_staff public.staff;
	event public.events;
	shift_end timestamptz;
	note_text text := left(nullif(trim(report_late.note), ''), 200);
begin
	select * into own_staff from public.staff
	where staff.event_id = target_event and staff.member_id = private.current_member_id();

	-- While the event team still deals out the roster nobody has a shift to be late for, and saying so would tell where
	-- they stand.
	if own_staff.id is not null and not private.is_roster_hidden(target_event) then
		select stretch.ends_at into shift_end
		from private.block_stretches(array(select entry.block_id from public.roster_entries as entry where entry.staff_id = own_staff.id)) as stretch
		where stretch.starts_at = shift_start;
	end if;

	if shift_end is null then
		raise exception 'report_late: that is not a shift of yours' using errcode = 'check_violation';
	end if;

	if shift_start <= now() then
		raise exception 'report_late: the shift has started' using errcode = 'check_violation';
	end if;

	if arrival <= shift_start or arrival >= shift_end then
		raise exception 'report_late: pick a moment during the shift' using errcode = 'check_violation';
	end if;

	if arrival is null then
		delete from public.late_arrivals where staff_id = own_staff.id and shift_starts_at = shift_start;

		if not found then
			return;
		end if;
	else
		insert into public.late_arrivals (staff_id, shift_starts_at, arrives_at)
		values (own_staff.id, shift_start, arrival)
		on conflict (staff_id, shift_starts_at) do update set arrives_at = excluded.arrives_at, said_at = now();
	end if;

	select * into event from public.events where id = target_event;

	insert into public.notifications (member_id, kind, title, body, href)
	select
		event.created_by,
		'events',
		coalesce(member.display_name, member.discord_name) || case when arrival is null then ' is toch op tijd' else ' is later' end,
		case
			when arrival is null then private.dutch_time_span(shift_start, shift_end)
			else 'Rond ' || private.format_clock_time(arrival) || ' in plaats van ' || private.format_clock_time(shift_start)
		end || ' · ' || event.name || coalesce(' · “' || note_text || '”', ''),
		'/dashboard/evenementen/evenement/?id=' || event.id || '&deel=rooster'
	from public.members as member
	where member.id = own_staff.member_id and event.created_by is distinct from own_staff.member_id and event.created_by is not null;
end;
$$;


ALTER FUNCTION "public"."report_late"("target_event" bigint, "shift_start" timestamp with time zone, "arrival" timestamp with time zone, "note" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."report_mail_delivery"("target_mailbox_id" bigint, "original_message_id" "text", "reported_recipient" "text", "problem" "public"."mail_delivery_problem", "note" "text") RETURNS boolean
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	answer public.mail_messages;
	recipient text := lower(btrim(report_mail_delivery.reported_recipient));
	clean_note text := nullif(left(btrim(report_mail_delivery.note), 1000), '');
begin
	select * into answer
	from public.mail_messages as mail
	where mail.mailbox_id = report_mail_delivery.target_mailbox_id
		and mail.message_id = report_mail_delivery.original_message_id
		and mail.direction = 'out'
		and recipient = any (array[lower(mail.to_address)] || mail.cc_addresses || mail.bcc_addresses);

	if answer.id is null then
		return false;
	end if;

	if answer.delivery_problem = 'failed' or answer.delivery_problem = report_mail_delivery.problem then
		return true;
	end if;

	update public.mail_messages
	set
		delivery_problem = report_mail_delivery.problem,
		delivery_note = clean_note
	where id = answer.id;

	perform private.notify_mail_readers(
		answer.mailbox_id,
		answer.conversation_id,
		case report_mail_delivery.problem
			when 'failed' then 'Antwoord niet bezorgd aan '
			else 'Antwoord vertraagd aan '
		end || recipient,
		answer.subject
	);

	return true;
end;
$$;


ALTER FUNCTION "public"."report_mail_delivery"("target_mailbox_id" bigint, "original_message_id" "text", "reported_recipient" "text", "problem" "public"."mail_delivery_problem", "note" "text") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."report_mail_delivery"("target_mailbox_id" bigint, "original_message_id" "text", "reported_recipient" "text", "problem" "public"."mail_delivery_problem", "note" "text") IS 'For mail-sync alone (service_role): marks the answer a delivery report is about and tells the holders who may still hold its mailbox, for a form''s conversation also who may use the forms, and for any other conversation the web developers when none of its holders may still hold it. Anyone can send a mail that looks like a report, so it must name an answer of that mailbox and an address the answer went to, and the notification names only that address and the answer''s subject, never words from the report.';



CREATE OR REPLACE FUNCTION "public"."request_withdrawal"("chosen_blocks" bigint[], "reason" "text" DEFAULT NULL::"text") RETURNS integer
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	own_staff public.staff;
	event public.events;
	made integer;
begin
	-- The viewer on the staff of the con the first block is of; every block then has to be theirs on that con.
	select staff.* into own_staff
	from public.blocks as block
	join public.con_edition_days as con_day on con_day.id = block.day_id
	join public.staff on staff.event_id = con_day.event_id and staff.member_id = private.current_member_id()
	where block.id = chosen_blocks[1];

	if own_staff.id is null then
		raise exception 'request_withdrawal: pick your own blocks of one con' using errcode = 'check_violation';
	end if;

	select * into event from public.events where id = own_staff.event_id;

	-- Before looking at the blocks: while the roster is dealt out, another answer for a block of their own would tell
	-- them where they stand.
	if public.roster_phase(event.id) not in ('fixed', 'on_the_day') then
		raise exception 'request_withdrawal: the roster is not fixed yet' using errcode = 'check_violation';
	end if;

	if exists (
		select 1 from unnest(chosen_blocks) as chosen (block_id)
		where not exists (
			select 1 from public.roster_entries as entry
			where entry.block_id = chosen.block_id and entry.staff_id = own_staff.id
		)
	) then
		raise exception 'request_withdrawal: pick your own blocks of one con' using errcode = 'check_violation';
	end if;

	if exists (select 1 from public.blocks as block where block.id = any (chosen_blocks) and block.starts_at <= now()) then
		raise exception 'request_withdrawal: the block has started' using errcode = 'check_violation';
	end if;

	if exists (
		select 1
		from private.block_stretches(chosen_blocks) as stretch
		join public.roster_withdrawals as asked on asked.staff_id = own_staff.id
			and asked.status = 'open'
			and asked.starts_at < stretch.ends_at
			and asked.ends_at > stretch.starts_at
	) then
		raise exception 'request_withdrawal: you asked out of this block already' using errcode = 'check_violation';
	end if;

	insert into public.roster_withdrawals (staff_id, starts_at, ends_at, reason)
	select own_staff.id, stretch.starts_at, stretch.ends_at, nullif(trim(request_withdrawal.reason), '')
	from private.block_stretches(chosen_blocks) as stretch;

	get diagnostics made = row_count;

	if event.created_by is not null then
		insert into public.notifications (member_id, kind, title, body, href)
		select event.created_by, 'events', coalesce(member.display_name, member.discord_name) || ' kan toch niet',
			private.format_block_stretches(chosen_blocks) || ' · ' || event.name,
			'/dashboard/evenementen/evenement/?id=' || event.id || '&deel=rooster'
		from public.members as member
		where member.id = own_staff.member_id;
	end if;

	return made;
end;
$$;


ALTER FUNCTION "public"."request_withdrawal"("chosen_blocks" bigint[], "reason" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."resend_answer"("answer_id" bigint) RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	answer public.mail_messages;
begin
	select * into answer
	from public.mail_messages as mail
	where mail.id = resend_answer.answer_id and mail.direction = 'out';

	if answer.id is null then
		raise exception 'No such answer' using errcode = 'P0002';
	end if;

	if not (private.can_use_mailbox(answer.mailbox_id) or (answer.form_message_id is not null and private.can_use_forms())) then
		raise exception 'Only who may answer it sends an answer again' using errcode = '42501';
	end if;

	if answer.send_error is null or answer.sent_at is not null then
		raise exception 'Only an answer the mail server refused is sent again' using errcode = '22023';
	end if;

	update public.mail_messages set send_error = null where id = answer.id;
end;
$$;


ALTER FUNCTION "public"."resend_answer"("answer_id" bigint) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."resend_answer"("answer_id" bigint) IS 'Sends an answer the mail server refused again, for who may use its mailbox and, for an answer to a form, also for who may use the forms. A function and not a policy, because the browser may not change an answer: on mail it may only change whether incoming mail is read, and this function clears only the refusal, so mail-sync sends the answer again.';



CREATE OR REPLACE FUNCTION "public"."reset_mail_folder"("target_folder_id" bigint, "new_uid_validity" "text") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
	update public.mail_messages set imap_uid = null where folder_id = target_folder_id and imap_uid is not null;

	update public.mail_folders
	set
		uid_validity = new_uid_validity,
		last_uid = null,
		highest_modseq = null
	where id = target_folder_id;

	delete from public.mail_server_removals where folder_id = target_folder_id;
end;
$$;


ALTER FUNCTION "public"."reset_mail_folder"("target_folder_id" bigint, "new_uid_validity" "text") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."reset_mail_folder"("target_folder_id" bigint, "new_uid_validity" "text") IS 'For mail-sync alone (service_role): a folder the mail server rebuilt starts over, and its waiting removals go, because their UIDs could now point at a different mail.';



CREATE OR REPLACE FUNCTION "public"."return_page_version"("target_version" bigint, "message" "text") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	version public.page_versions;
	page_title text;
	clean_message text := nullif(trim(message), '');
begin
	if not private.is_web_developer() then
		raise exception 'return_page_version: only the web developer sends a page back' using errcode = 'insufficient_privilege';
	end if;

	if clean_message is null then
		raise exception 'return_page_version: a word is needed' using errcode = 'check_violation';
	end if;

	select * into version from public.page_versions where id = target_version for update;

	if version.id is null or version.status <> 'waiting' then
		raise exception 'return_page_version: nothing waits for approval' using errcode = 'check_violation';
	end if;

	update public.page_versions
	set status = 'returned', return_message = clean_message, decided_by = private.current_member_id(), decided_at = now()
	where id = target_version;

	select title into page_title from public.pages where id = version.page_id;

	if version.sent_by is not null then
		insert into public.notifications (member_id, kind, title, body, href)
		values (version.sent_by, 'content', page_title || ' is teruggestuurd',
			private.first_name(private.current_member_id()) || ': “' || clean_message || '”',
			private.page_editor_url(version.page_id));
	end if;
end;
$$;


ALTER FUNCTION "public"."return_page_version"("target_version" bigint, "message" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."revoke_warn"("target_warn" bigint, "reason" "text") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	warn public.warns;
begin
	if private.access_level('members') <> 'edit' then
		raise exception 'revoke_warn: only Leden with edit access revokes warns' using errcode = 'insufficient_privilege';
	end if;

	select * into warn from public.warns where id = target_warn for update;

	if warn.id is null then
		raise exception 'revoke_warn: no such warn' using errcode = 'no_data_found';
	end if;

	-- Nobody takes back their own warn, just as nobody gives themselves one or bans themselves.
	if warn.member_id = private.current_member_id() then
		raise exception 'revoke_warn: you cannot revoke your own warn' using errcode = 'insufficient_privilege';
	end if;

	if warn.revoked_at is not null then
		raise exception 'revoke_warn: the warn is already revoked' using errcode = 'check_violation';
	end if;

	update public.warns
	set revoked_at = now(), revoked_by = private.current_member_id(), revoke_reason = nullif(trim(revoke_warn.reason), '')
	where id = warn.id;

	update public.warns set merged_into = null where merged_into = warn.id;
end;
$$;


ALTER FUNCTION "public"."revoke_warn"("target_warn" bigint, "reason" "text") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."revoke_warn"("target_warn" bigint, "reason" "text") IS 'Revokes a warn that was wrong, for Leden with edit access, always with a reason and never a warn of your own. Security definer for the same reason as give_warn().';



CREATE OR REPLACE FUNCTION "public"."roster_phase"("target_event" bigint) RETURNS "text"
    LANGUAGE "sql" STABLE
    SET "search_path" TO ''
    AS $$
	select case
		when edition.team_fills_roster and edition.roster_sent_at is null then
			case when not has_begun and not is_closed then 'passing' else 'dealing' end
		when has_begun then 'on_the_day'
		when edition.team_fills_roster or is_closed then 'fixed'
		else 'open'
	end
	from public.con_editions as edition
	cross join lateral (
		select
			coalesce((now() at time zone 'Europe/Amsterdam')::date >= (
				select min(day.day) from public.con_edition_days as day where day.event_id = target_event
			), false) as has_begun,
			coalesce(now() > edition.signup_closes_at, false) as is_closed
	) as state
	where edition.event_id = target_event;
$$;


ALTER FUNCTION "public"."roster_phase"("target_event" bigint) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."roster_phase"("target_event" bigint) IS 'The phase of a con''s roster, which decides what the staff may change in it and when the event team may remind them; the dashboard asks it too, so the screen agrees with what those functions allow. Security invoker: it reads the con''s days and settings, which every signed-in member who sees the event may read.';



CREATE OR REPLACE FUNCTION "public"."save_con"("target_event" bigint, "from_status" "public"."event_status", "changes" "jsonb") RETURNS "void"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
declare
	event public.events;
	edition public.con_editions;
	is_new_length boolean;
begin
	-- Whoever may not change events finds no row to lock.
	select * into event from public.events where id = target_event and kind = 'con' for update;

	if event.id is null then
		raise exception 'save_con: no such con' using errcode = 'no_data_found';
	end if;

	if event.status <> from_status then
		raise exception 'save_con: someone published this con meanwhile' using errcode = 'check_violation';
	end if;

	select * into edition from public.con_editions where event_id = target_event;

	is_new_length := edition.block_minutes <> coalesce((changes -> 'settings' ->> 'block_minutes')::integer, edition.block_minutes);
	edition := jsonb_populate_record(edition, changes -> 'settings');

	update public.con_editions
	set convention_id = edition.convention_id,
		block_minutes = edition.block_minutes,
		min_per_block = edition.min_per_block,
		max_per_block = edition.max_per_block,
		signup_closes_at = edition.signup_closes_at,
		setup_at = edition.setup_at,
		staff_entrance = edition.staff_entrance,
		stand = edition.stand,
		needs_con_ticket = edition.needs_con_ticket,
		ticket_url = edition.ticket_url,
		team_fills_roster = edition.team_fills_roster
	where event_id = target_event;

	insert into public.con_edition_days (event_id, day, opens_at, closes_at)
	select target_event, passed.day, passed.opens_at, passed.closes_at
	from jsonb_to_recordset(changes -> 'days') as passed (day date, opens_at time, closes_at time)
	on conflict (event_id, day) do update set opens_at = excluded.opens_at, closes_at = excluded.closes_at;

	delete from public.staff
	where event_id = target_event and id in (select value::bigint from jsonb_array_elements_text(changes -> 'removed_staff'));

	insert into public.staff (event_id, member_id, name)
	select target_event, person.member_id, person.name
	from jsonb_to_recordset(changes -> 'added_staff') as person (member_id bigint, name text)
	on conflict (event_id, member_id) do nothing;

	-- The programme before the days that go: a part that moved to another day keeps its row, and only what is left on a
	-- day goes with it.
	delete from public.programme_items
	where event_id = target_event and id in (select value::bigint from jsonb_array_elements_text(changes -> 'removed_parts'));

	update public.programme_items as item
	set day = part.day,
		starts_at = part.starts_at,
		duration_minutes = part.duration_minutes,
		title = part.title,
		note = part.note,
		is_staff_only = part.is_staff_only,
		host_member_id = part.host_member_id
	from jsonb_to_recordset(changes -> 'changed_parts') as part (
		id bigint, day date, starts_at time, duration_minutes integer, title text, note text, is_staff_only boolean, host_member_id bigint
	)
	where item.id = part.id and item.event_id = target_event;

	insert into public.programme_items (event_id, day, starts_at, duration_minutes, title, note, is_staff_only, host_member_id)
	select target_event, part.day, part.starts_at, part.duration_minutes, part.title, part.note, part.is_staff_only, part.host_member_id
	from jsonb_to_recordset(changes -> 'added_parts') as part (
		day date, starts_at time, duration_minutes integer, title text, note text, is_staff_only boolean, host_member_id bigint
	);

	-- Refused for a day on which people stand or cards were scanned (keep_con_day_in_use).
	delete from public.con_edition_days
	where event_id = target_event and day in (select value::date from jsonb_array_elements_text(changes -> 'removed_days'));

	-- The blocks of the days that are new or have other hours, or of every day when a block takes longer or shorter.
	-- Refused for a day on which people stand.
	perform public.generate_blocks(con_day.id)
	from public.con_edition_days as con_day
	where con_day.event_id = target_event and (
		is_new_length
		or con_day.day in (select passed.day from jsonb_to_recordset(changes -> 'days') as passed (day date))
	);

	insert into public.packing_list (event_id, name, staff_id)
	select target_event, thing.name, staff.id
	from jsonb_to_recordset(changes -> 'packing') as thing (name text, member_id bigint, person text)
	join public.staff on staff.event_id = target_event
		and (staff.member_id = thing.member_id or (thing.member_id is null and staff.name = thing.person))
	where not exists (select 1 from public.packing_list where event_id = target_event);

	if jsonb_typeof(changes -> 'address') = 'null' then
		delete from public.event_addresses where event_id = target_event;
	elsif changes ? 'address' then
		insert into public.event_addresses (event_id, address)
		values (target_event, changes ->> 'address')
		on conflict (event_id) do update set address = excluded.address;
	end if;

	-- The event last: it tells whoever signed up of another date or place, and the staff of a con that goes out.
	event := jsonb_populate_record(event, changes -> 'event');

	update public.events
	set status = event.status,
		photo_path = event.photo_path,
		name = event.name,
		short_description = event.short_description,
		description = event.description,
		starts_at = event.starts_at,
		ends_at = event.ends_at,
		place = event.place,
		bring_along = event.bring_along,
		age_note = event.age_note
	where id = target_event;
end;
$$;


ALTER FUNCTION "public"."save_con"("target_event" bigint, "from_status" "public"."event_status", "changes" "jsonb") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."save_con"("target_event" bigint, "from_status" "public"."event_status", "changes" "jsonb") IS 'Saves a con and its parts all at once. It runs as whoever calls it, so the policies and grants of each table it writes decide who may. The blocks are the exception: generate_blocks() remakes them as its owner and itself refuses anyone without edit access to Evenementen.';



CREATE OR REPLACE FUNCTION "public"."save_member_file"("entries" "jsonb") RETURNS integer
    LANGUAGE "sql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	with saved as (
		insert into public.members (discord_id, discord_name, discord_handle, discord_avatar_url, in_server, joined_at, last_seen_at)
		select
			entry ->> 'discord_id',
			entry ->> 'name',
			entry ->> 'handle',
			entry ->> 'avatar_url',
			coalesce((entry ->> 'in_server')::boolean, true),
			(entry ->> 'joined_at')::timestamptz,
			(entry ->> 'last_seen_at')::timestamptz
		from jsonb_array_elements(entries) as entry
		on conflict (discord_id) do update set
			discord_name = case when members.deleted_at is null then excluded.discord_name else members.discord_name end,
			discord_handle = case when members.deleted_at is null then excluded.discord_handle else members.discord_handle end,
			discord_avatar_url = case when members.deleted_at is null then excluded.discord_avatar_url else members.discord_avatar_url end,
			in_server = excluded.in_server,
			joined_at = coalesce(excluded.joined_at, members.joined_at),
			last_seen_at = coalesce(excluded.last_seen_at, members.last_seen_at)
		returning 1
	)
	select count(*)::integer from saved;
$$;


ALTER FUNCTION "public"."save_member_file"("entries" "jsonb") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."save_member_file"("entries" "jsonb") IS 'For amelia-webhook alone (service_role): the people in the Discord server, matched on their Discord ID. It adds who is new and updates only the Discord fields of who is known; the rank, the member''s own profile fields and the wiped name of a deleted account stay. A function, so service_role needs no insert or update grant on the Discord ID itself, as an upsert through the Data API would.';



CREATE OR REPLACE FUNCTION "public"."save_module_access"("changes" "jsonb") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	change record;
begin
	if private.access_level('manage') <> 'edit' then
		raise exception 'save_module_access: only Beheer with edit access changes the access table'
			using errcode = 'insufficient_privilege';
	end if;

	for change in
		select item.id, item.access
		from jsonb_to_recordset(changes) as item (id bigint, access public.access)
	loop
		if private.current_rank() is distinct from 'oyabun' and exists (
			select 1 from public.module_access as cell
			where cell.id = change.id and cell.internal_role = 'web_developer' and cell.access <> change.access
		) then
			raise exception 'save_module_access: only the oyabun changes what web_developer opens'
				using errcode = 'insufficient_privilege';
		end if;

		update public.module_access as cell
		set access = change.access
		where cell.id = change.id;

		if not found then
			raise exception 'save_module_access: there is no cell %', change.id
				using errcode = 'no_data_found';
		end if;
	end loop;

	if private.access_level('manage') <> 'edit' then
		raise exception 'save_module_access: you cannot take away your own access to Beheer'
			using errcode = 'check_violation';
	end if;
end;
$$;


ALTER FUNCTION "public"."save_module_access"("changes" "jsonb") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."save_module_access"("changes" "jsonb") IS 'Changes cells of the access table for Beheer with edit access, all together or none, and lets only the oyabun change what web_developer opens. A function and not an update policy, because one check needs what RLS cannot express: after all the changes the caller must still have edit access to Beheer. Security definer because the browser has no update grant on module_access.';



CREATE OR REPLACE FUNCTION "public"."scan_member"("target_event" bigint, "target_member" bigint) RETURNS "public"."card_scan"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	visitor public.members;
begin
	if not private.can_scan(target_event) then
		raise exception 'scan_member: scanning is for whoever may scan at this event (private.can_scan), on its day'
			using errcode = 'insufficient_privilege';
	end if;

	select * into visitor from public.members where id = target_member and auth_user_id is not null;

	if visitor.id is null then
		raise exception 'scan_member: unknown member' using errcode = 'no_data_found';
	end if;

	return private.count_visit(target_event, visitor, false);
end;
$$;


ALTER FUNCTION "public"."scan_member"("target_event" bigint, "target_member" bigint) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."scan_member_card"("target_event" bigint, "card" "uuid") RETURNS "public"."card_scan"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	visitor public.members;
begin
	if not private.can_scan(target_event) then
		raise exception 'scan_member_card: scanning is for whoever may scan at this event (private.can_scan), on its day'
			using errcode = 'insufficient_privilege';
	end if;

	select * into visitor from public.members where card_token = card;

	if visitor.id is null then
		raise exception 'scan_member_card: unknown card' using errcode = 'no_data_found';
	end if;

	return private.count_visit(target_event, visitor, true);
end;
$$;


ALTER FUNCTION "public"."scan_member_card"("target_event" bigint, "card" "uuid") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."scan_member_card"("target_event" bigint, "card" "uuid") IS 'Counts a visitor by the secret code behind their card''s QR (card_token), for whoever may scan at the event now (can_scan()). A banned member''s scan counts as well; the answer only says that they are banned.';



CREATE OR REPLACE FUNCTION "public"."scans_per_hour"("target_event" bigint) RETURNS TABLE("day" "date", "hour" integer, "scans" integer)
    LANGUAGE "sql" STABLE
    SET "search_path" TO ''
    AS $$
	select
		(scan.scanned_at at time zone 'Europe/Amsterdam')::date,
		extract(hour from scan.scanned_at at time zone 'Europe/Amsterdam')::integer,
		count(*)::integer
	from public.scans as scan
	where scan.event_id = target_event
	group by 1, 2
	order by 1, 2;
$$;


ALTER FUNCTION "public"."scans_per_hour"("target_event" bigint) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."scans_per_hour"("target_event" bigint) IS 'The visits counted per hour on each day of a con. Security invoker: the policy on scans decides which scans it counts, all of them for the event team and the con''s own staff, only their own for any other member.';



CREATE OR REPLACE FUNCTION "public"."search_hosts"("search" "text") RETURNS TABLE("member_id" bigint, "name" "text", "avatar_url" "text", "handle" "text", "rank" "public"."member_rank")
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	select member.id, coalesce(member.display_name, member.discord_name), member.discord_avatar_url, member.discord_handle, member.rank
	from public.members as member
	where private.access_level('events') = 'edit'
		and member.auth_user_id is not null
		and char_length(trim(search)) >= 2
		and (
			coalesce(member.display_name, member.discord_name) ilike '%' || trim(search) || '%'
			or member.discord_handle ilike '%' || trim(search) || '%'
		)
	order by 2
	limit 8;
$$;


ALTER FUNCTION "public"."search_hosts"("search" "text") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."search_hosts"("search" "text") IS 'Finds members by name or Discord handle, to pick the host of a programme part, for the event team only. Security definer because the event team may not read the members table.';



CREATE OR REPLACE FUNCTION "public"."search_money_members"("search" "text") RETURNS TABLE("member_id" bigint, "name" "text", "avatar_url" "text", "handle" "text", "rank" "public"."member_rank")
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	select member.id, coalesce(member.display_name, member.discord_name), member.discord_avatar_url, member.discord_handle,
		member.rank
	from public.members as member
	where private.access_level('money') = 'edit'
		and member.auth_user_id is not null
		and char_length(trim(search)) >= 2
		and (
			coalesce(member.display_name, member.discord_name) ilike '%' || trim(search) || '%'
			or member.discord_handle ilike '%' || trim(search) || '%'
		)
	order by 2
	limit 8;
$$;


ALTER FUNCTION "public"."search_money_members"("search" "text") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."search_money_members"("search" "text") IS 'Finds members by name or Discord handle, to link a Ko-fi name, for Geld with edit access only. Security definer because Geld may not read the members table.';



CREATE OR REPLACE FUNCTION "public"."search_thanks_members"("search" "text") RETURNS TABLE("member_id" bigint, "name" "text", "handle" "text")
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	select member.id, coalesce(member.display_name, member.discord_name), member.discord_handle
	from public.members as member
	where private.access_level('content') = 'edit'
		and member.in_server
		and member.deleted_at is null
		and char_length(trim(search)) >= 2
		and (
			coalesce(member.display_name, member.discord_name) ilike '%' || trim(search) || '%'
			or member.discord_handle ilike '%' || trim(search) || '%'
		)
	order by 2
	limit 8;
$$;


ALTER FUNCTION "public"."search_thanks_members"("search" "text") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."search_thanks_members"("search" "text") IS 'Finds members in the server by name or username, for the names under a thank-you post, for Inhoud with edit access only. Security definer because access to Inhoud gives no read on the members table. It gives only what the choice needs: the member id, the name and the username, of at most eight members.';



CREATE OR REPLACE FUNCTION "public"."search_visitors"("target_event" bigint, "search" "text") RETURNS TABLE("member_id" bigint, "name" "text", "handle" "text", "photo_url" "text")
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	select member.id, coalesce(member.display_name, member.discord_name), member.discord_handle, member.card_photo_url
	from public.members as member
	where private.can_scan(target_event)
		and member.auth_user_id is not null
		and char_length(trim(search)) >= 2
		and member.discord_handle ilike '%' || trim(search) || '%'
	order by member.discord_handle
	limit 10;
$$;


ALTER FUNCTION "public"."search_visitors"("target_event" bigint, "search" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."send_announcement"("title" "text", "body" "text", "href" "text", "ranks" "public"."member_rank"[], "internal_roles" "public"."internal_role"[]) RETURNS integer
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $_$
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
$_$;


ALTER FUNCTION "public"."send_announcement"("title" "text", "body" "text", "href" "text", "ranks" "public"."member_rank"[], "internal_roles" "public"."internal_role"[]) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."send_announcement"("title" "text", "body" "text", "href" "text", "ranks" "public"."member_rank"[], "internal_roles" "public"."internal_role"[]) IS 'Sends a notification of the oyabun''s own words (can_send_announcements()) to the members of these ranks and internal roles (announcement_audience()), one row each in one statement, and answers how many it reached. It trims the words, refuses a title outside 1 to 60 characters, a text outside 1 to 280, a link that is not a path of this site (a / at the start, no // and no backslash anywhere, no whitespace, at most 300 characters) and no rank or role at all, and logs the title, the link, the roles and the reach, never the text. Security definer because nobody may write notifications or the audit log directly.';



CREATE OR REPLACE FUNCTION "public"."send_new_mail"("target_mailbox_id" bigint, "to_address" "text", "subject" "text", "body" "text", "cc_addresses" "text"[] DEFAULT '{}'::"text"[], "bcc_addresses" "text"[] DEFAULT '{}'::"text"[], "closing" "text" DEFAULT NULL::"text", "html" "text" DEFAULT NULL::"text", "files" "jsonb" DEFAULT '[]'::"jsonb") RETURNS bigint
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	clean_to text := lower(btrim(send_new_mail.to_address));
	clean_subject text := btrim(send_new_mail.subject);
	clean_body text := btrim(send_new_mail.body);
	clean_closing text := nullif(btrim(send_new_mail.closing), '');
	clean_html text := nullif(btrim(send_new_mail.html), '');
	clean_cc text[] := private.clean_mail_addresses(send_new_mail.cc_addresses);
	clean_bcc text[] := private.clean_mail_addresses(send_new_mail.bcc_addresses);
	mailbox public.mailboxes;
	new_conversation_id bigint;
	mail_id bigint;
begin
	select * into mailbox from public.mailboxes where id = send_new_mail.target_mailbox_id;

	if mailbox.id is null or not private.can_use_mailbox(mailbox.id) then
		raise exception 'Only who may use the mailbox writes a new mail from it' using errcode = '42501';
	end if;

	if clean_to is null or not private.is_mail_address(clean_to) then
		raise exception 'Not a mail address' using errcode = '22023';
	end if;

	if clean_subject is null or char_length(clean_subject) not between 1 and 1000 then
		raise exception 'A subject is 1 to 1000 characters' using errcode = '22023';
	end if;

	perform private.check_mail_text(clean_body, clean_closing, clean_html);

	insert into public.mail_conversations (mailbox_id, subject, contact_address)
	values (mailbox.id, clean_subject, clean_to)
	returning id into new_conversation_id;

	insert into public.mail_messages (
		direction,
		mailbox_id,
		conversation_id,
		from_address,
		to_address,
		cc_addresses,
		bcc_addresses,
		subject,
		body,
		closing,
		html,
		sent_by
	)
	values (
		'out',
		mailbox.id,
		new_conversation_id,
		mailbox.address,
		clean_to,
		clean_cc,
		clean_bcc,
		clean_subject,
		clean_body,
		clean_closing,
		clean_html,
		private.current_member_id()
	)
	returning id into mail_id;

	perform private.add_answer_files(mail_id, send_new_mail.files);

	return new_conversation_id;
end;
$$;


ALTER FUNCTION "public"."send_new_mail"("target_mailbox_id" bigint, "to_address" "text", "subject" "text", "body" "text", "cc_addresses" "text"[], "bcc_addresses" "text"[], "closing" "text", "html" "text", "files" "jsonb") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."send_new_mail"("target_mailbox_id" bigint, "to_address" "text", "subject" "text", "body" "text", "cc_addresses" "text"[], "bcc_addresses" "text"[], "closing" "text", "html" "text", "files" "jsonb") IS 'Writes a new mail from a mailbox, in a new conversation, only for whoever may use that mailbox (can_use_mailbox()). Security definer because nobody writes mail directly.';



CREATE OR REPLACE FUNCTION "public"."send_page_for_approval"("target_version" bigint, "message" "text" DEFAULT NULL::"text") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	version public.page_versions;
	page_title text;
	clean_message text := nullif(trim(message), '');
begin
	if private.access_level('content') <> 'edit' then
		raise exception 'send_page_for_approval: no edit access to Inhoud' using errcode = 'insufficient_privilege';
	end if;

	select * into version from public.page_versions where id = target_version for update;

	if version.id is null or version.status not in ('draft', 'waiting', 'returned') then
		raise exception 'send_page_for_approval: not an open version' using errcode = 'check_violation';
	end if;

	update public.page_versions
	set status = 'waiting', message = clean_message, return_message = null, sent_by = private.current_member_id(),
		sent_at = now()
	where id = target_version;

	select title into page_title from public.pages where id = version.page_id;

	insert into public.notifications (member_id, kind, title, body, href)
	select held.member_id, 'content', page_title || ' wacht op je',
		private.first_name(private.current_member_id()) || ' stuurde een wijziging ter goedkeuring.',
		private.page_editor_url(version.page_id)
	from public.member_internal_roles as held
	where held.internal_role = 'web_developer' and held.member_id <> private.current_member_id();
end;
$$;


ALTER FUNCTION "public"."send_page_for_approval"("target_version" bigint, "message" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."send_roster"("target_event" bigint) RETURNS integer
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	event_name text;
	told integer;
begin
	if private.access_level('events') <> 'edit' then
		raise exception 'send_roster: needs edit access to Evenementen' using errcode = 'insufficient_privilege';
	end if;

	select name into event_name from public.events where id = target_event and status = 'published' for update;

	if event_name is null or not private.is_roster_hidden(target_event) then
		raise exception 'send_roster: there is no roster to send' using errcode = 'check_violation';
	end if;

	update public.con_editions set roster_sent_at = now() where event_id = target_event;

	insert into public.notifications (member_id, kind, title, body, href)
	select
		staff.member_id,
		'events',
		case when own.spans is null then 'Het rooster van ' || event_name || ' is er' else 'Je blokken voor ' || event_name || ' zijn er' end,
		coalesce(upper(left(own.spans, 1)) || substr(own.spans, 2), 'Je bent deze keer niet ingedeeld.'),
		private.my_blocks_url(target_event)
	from public.staff
	cross join lateral (
		select private.format_block_stretches(array_agg(entry.block_id)) as spans
		from public.roster_entries as entry
		where entry.staff_id = staff.id
	) as own
	where staff.event_id = target_event and staff.member_id is not null;

	get diagnostics told = row_count;

	return told;
end;
$$;


ALTER FUNCTION "public"."send_roster"("target_event" bigint) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."send_survey"("target_survey" bigint, "audience" "public"."survey_audience") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	survey public.surveys;
	problem text;
	question_count integer;
	reached integer;
begin
	if private.access_level('content') <> 'edit' then
		raise exception 'send_survey: no edit access to Inhoud' using errcode = 'insufficient_privilege';
	end if;

	select * into survey from public.surveys where id = target_survey for update;

	if survey.id is null or survey.status <> 'draft' then
		raise exception 'send_survey: not a concept' using errcode = 'check_violation';
	end if;

	if send_survey.audience in ('scanned', 'con_staff') and survey.event_id is null then
		raise exception 'send_survey: this group is only for a survey about a con' using errcode = 'check_violation';
	end if;

	problem := private.find_survey_problem(survey.pages);

	if problem is not null then
		raise exception 'send_survey: %', problem using errcode = 'check_violation';
	end if;

	if survey.closes_on < (now() at time zone 'Europe/Amsterdam')::date then
		raise exception 'send_survey: the closing day is over' using errcode = 'check_violation';
	end if;

	select count(*) into question_count from private.list_survey_questions(survey.pages) as listed where listed.parent is null;

	insert into public.notifications (member_id, kind, title, body, href)
	select member.id, 'surveys', survey.title, private.survey_length(question_count) || '. Tik om mee te doen.',
		'/enquete/?id=' || survey.id
	from public.members as member
	where member.auth_user_id is not null
		and (
			send_survey.audience = 'everyone'
			or (send_survey.audience = 'staff' and member.rank <> 'member')
			or (send_survey.audience = 'meetup_visitors' and exists (
				select 1
				from public.signups as signup
				join public.events as event on event.id = signup.event_id
				where signup.member_id = member.id
					and signup.status = 'signed_up'
					and event.kind = 'meetup'
					and event.status = 'published'
					and event.starts_at < now()
					and event.starts_at >= date_trunc('year', now() at time zone 'Europe/Amsterdam') at time zone 'Europe/Amsterdam'
			))
			or (send_survey.audience = 'scanned' and exists (
				select 1 from public.scans as scan where scan.event_id = survey.event_id and scan.member_id = member.id
			))
			or (send_survey.audience = 'con_staff' and exists (
				select 1 from public.staff where staff.event_id = survey.event_id and staff.member_id = member.id
			))
		);

	get diagnostics reached = row_count;

	update public.surveys
	set status = 'open',
		sent_by = private.current_member_id(),
		sent_at = now(),
		audience = send_survey.audience,
		audience_count = reached
	where id = survey.id;
end;
$$;


ALTER FUNCTION "public"."send_survey"("target_survey" bigint, "audience" "public"."survey_audience") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."send_survey"("target_survey" bigint, "audience" "public"."survey_audience") IS 'Sends a draft to its audience, for Inhoud with edit access, after checking its pages (find_survey_problem()). Security definer because no role may write the status, who it went to or the notifications.';



CREATE OR REPLACE FUNCTION "public"."set_convention_mail_addresses"("target_convention" bigint, "addresses" "text"[]) RETURNS "void"
    LANGUAGE "sql"
    SET "search_path" TO ''
    AS $$
	delete from public.convention_mail_addresses
	where convention_id = target_convention and address <> all (addresses);

	insert into public.convention_mail_addresses (convention_id, address)
	select distinct target_convention, entry
	from unnest(addresses) as entry
	where entry not in (
		select stored.address from public.convention_mail_addresses as stored where stored.convention_id = target_convention
	);
$$;


ALTER FUNCTION "public"."set_convention_mail_addresses"("target_convention" bigint, "addresses" "text"[]) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."set_convention_mail_addresses"("target_convention" bigint, "addresses" "text"[]) IS 'Makes the mail addresses of a convention exactly these, in one go. Security invoker: the policies on convention_mail_addresses decide, so only Cons with edit access changes them.';



CREATE OR REPLACE FUNCTION "public"."set_convention_practical"("target_convention" bigint, "convention_address" "text", "parts" "jsonb") RETURNS "void"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
begin
	update public.conventions
	set address = nullif(trim(convention_address), '')
	where id = target_convention;

	-- Under RLS an update the caller may not make changes no row, without an error of its own.
	if not found then
		raise exception 'set_convention_practical: no such convention, or no edit access to Cons'
			using errcode = 'insufficient_privilege';
	end if;

	delete from public.convention_practical_parts as stored
	where stored.convention_id = target_convention
		and not exists (
			select 1
			from jsonb_array_elements(parts) as listed (part)
			where (listed.part ->> 'id')::bigint = stored.id
		);

	update public.convention_practical_parts as stored
	set
		position = listed.position,
		title = listed.part ->> 'title',
		icon = coalesce((listed.part ->> 'icon')::public.practical_part_icon, stored.icon),
		facts = listed.part -> 'facts'
	from jsonb_array_elements(parts) with ordinality as listed (part, position)
	where stored.id = (listed.part ->> 'id')::bigint
		and stored.convention_id = target_convention
		and (stored.position, stored.title, stored.icon, stored.facts) is distinct from (
			listed.position::integer,
			listed.part ->> 'title',
			coalesce((listed.part ->> 'icon')::public.practical_part_icon, stored.icon),
			listed.part -> 'facts'
		);

	insert into public.convention_practical_parts (convention_id, position, title, icon, facts)
	select
		target_convention,
		listed.position,
		listed.part ->> 'title',
		coalesce((listed.part ->> 'icon')::public.practical_part_icon, 'info'),
		listed.part -> 'facts'
	from jsonb_array_elements(parts) with ordinality as listed (part, position)
	where listed.part ->> 'id' is null;
end;
$$;


ALTER FUNCTION "public"."set_convention_practical"("target_convention" bigint, "convention_address" "text", "parts" "jsonb") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."set_convention_practical"("target_convention" bigint, "convention_address" "text", "parts" "jsonb") IS 'Saves the address of a convention and the parts of its Informatie at once. Security invoker, so the policies and column grants decide as for a plain update: only Cons with edit access, and it refuses (insufficient_privilege) before anything is written when the convention does not exist or the caller may not change it.';



CREATE OR REPLACE FUNCTION "public"."set_edition_practical"("target_event" bigint, "parts" "jsonb") RETURNS "void"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
begin
	-- Under RLS a delete the caller may not make removes nothing without an error, and an empty list inserts nothing,
	-- so without this a save by someone without access would seem to succeed.
	if not ((select private.access_level('events')) = 'edit' or (select private.access_level('cons')) = 'edit') then
		raise exception 'set_edition_practical: needs edit access to Evenementen or Cons'
			using errcode = 'insufficient_privilege';
	end if;

	delete from public.edition_practical_parts where event_id = target_event;

	insert into public.edition_practical_parts (event_id, convention_part_id, is_hidden, position, title, icon, facts)
	select
		target_event,
		(listed.part ->> 'convention_part_id')::bigint,
		coalesce((listed.part ->> 'is_hidden')::boolean, false),
		listed.position,
		listed.part ->> 'title',
		(listed.part ->> 'icon')::public.practical_part_icon,
		listed.part -> 'facts'
	from jsonb_array_elements(parts) with ordinality as listed (part, position);
end;
$$;


ALTER FUNCTION "public"."set_edition_practical"("target_event" bigint, "parts" "jsonb") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."set_edition_practical"("target_event" bigint, "parts" "jsonb") IS 'Saves what the Informatie of an edition changes from its convention, all at once. Security invoker, so the policies on edition_practical_parts decide who may, and refuse a part of another convention.';



CREATE OR REPLACE FUNCTION "public"."set_mailbox_holders"("target_mailbox_id" bigint, "holder_ids" bigint[]) RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	chosen_ids bigint[] := coalesce(set_mailbox_holders.holder_ids, '{}');
begin
	if not private.is_web_developer() then
		raise exception 'Only a web developer gives a mailbox to someone' using errcode = '42501';
	end if;

	if not exists (select 1 from public.mailboxes where id = set_mailbox_holders.target_mailbox_id) then
		raise exception 'No such mailbox' using errcode = 'P0002';
	end if;

	if exists (select 1 from unnest(chosen_ids) as chosen (member_id) where not private.may_hold_mailbox(chosen.member_id)) then
		raise exception 'Only a member who may hold a mailbox is given one' using errcode = '42501';
	end if;

	delete from public.mailbox_holders as holder
	where holder.mailbox_id = set_mailbox_holders.target_mailbox_id and holder.member_id <> all (chosen_ids);

	insert into public.mailbox_holders (mailbox_id, member_id)
	select distinct set_mailbox_holders.target_mailbox_id, chosen.member_id
	from unnest(chosen_ids) as chosen (member_id)
	on conflict do nothing;
end;
$$;


ALTER FUNCTION "public"."set_mailbox_holders"("target_mailbox_id" bigint, "holder_ids" bigint[]) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."set_mailbox_holders"("target_mailbox_id" bigint, "holder_ids" bigint[]) IS 'Sets who holds a mailbox, all at once, for a web developer only and only with members who may hold a mailbox. Security definer because the browser has no write grant on mailbox_holders.';



CREATE OR REPLACE FUNCTION "public"."sign_up"("target_event" bigint) RETURNS "public"."signup_status"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	own_member_id bigint := private.current_member_id();
	event public.events;
	existing public.signup_status;
	taken integer;
	new_status public.signup_status;
begin
	if own_member_id is null then
		raise exception 'sign_up: no signed-in member' using errcode = 'insufficient_privilege';
	end if;

	select * into event from public.events where id = target_event and status = 'published' for update;

	if event.id is null then
		raise exception 'sign_up: no such event' using errcode = 'no_data_found';
	end if;

	-- A weekly event never ends; any other event closes once it is over.
	if not event.is_weekly and coalesce(event.ends_at, event.starts_at) < now() then
		raise exception 'sign_up: the event is over' using errcode = 'check_violation';
	end if;

	select status into existing from public.signups where event_id = target_event and member_id = own_member_id;

	if existing is not null then
		return existing;
	end if;

	select count(*) into taken
	from public.signups
	where event_id = target_event and status in ('signed_up', 'offered');

	new_status := 'signed_up';
	if event.signup_limit is not null and taken >= event.signup_limit then
		if not event.has_waitlist then
			raise exception 'sign_up: the event is full' using errcode = 'check_violation';
		end if;

		new_status := 'waitlist';
	end if;

	insert into public.signups (event_id, member_id, status) values (target_event, own_member_id, new_status);
	return new_status;
end;
$$;


ALTER FUNCTION "public"."sign_up"("target_event" bigint) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."sign_up"("target_event" bigint) IS 'Signs the signed-in member up for a published event: with a spot, or on the waiting list when it is full and has one. Anyone signed in may sign up, whatever their standing, so there is no check on bans. Security definer because nobody may insert signups directly; the event row is locked while the spots are counted.';



CREATE OR REPLACE FUNCTION "public"."stand_visits"("event_ids" bigint[]) RETURNS TABLE("event_id" bigint, "visits" integer)
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	select event.id, count(scan.id)::integer
	from public.events as event
	left join public.scans as scan on scan.event_id = event.id
	where event.id = any(event_ids)
		and private.current_member_id() is not null
		and event.kind = 'con'
		and (event.status = 'published' or private.access_level('events') = 'edit')
		and coalesce(event.ends_at, event.starts_at) < now()
	group by event.id;
$$;


ALTER FUNCTION "public"."stand_visits"("event_ids" bigint[]) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."stand_visits"("event_ids" bigint[]) IS 'The number of stand visits of each con that is over, for someone signed in and only for cons they may see. Security definer because a member reads only their own scans unless they are on the con''s staff or the event team; it hands out only a number per con, never a row or a name.';



CREATE OR REPLACE FUNCTION "public"."start_mail_sync"("addresses" "text"[]) RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	started jsonb;
begin
	insert into public.mailboxes (address)
	select unnest(start_mail_sync.addresses)
	on conflict (address) do nothing;

	with claimed as (
		update public.mailboxes
		set syncing_until = now() + interval '10 minutes'
		where address = any (start_mail_sync.addresses) and (syncing_until is null or syncing_until < now())
		returning id, address, paused_until, old_mail_swept_on
	)
	select coalesce(jsonb_agg(jsonb_build_object(
		'id', claimed.id,
		'address', claimed.address,
		'paused_until', claimed.paused_until,
		'old_mail_swept_on', claimed.old_mail_swept_on,
		'folders', coalesce((
			select jsonb_agg(jsonb_build_object(
				'id', folder.id,
				'role', folder.role,
				'path', folder.path,
				'uid_validity', folder.uid_validity,
				'last_uid', folder.last_uid,
				'highest_modseq', folder.highest_modseq,
				'message_count', folder.message_count
			) order by folder.id)
			from public.mail_folders as folder
			where folder.mailbox_id = claimed.id
		), '[]'),
		'work', public.find_mail_sync_work(claimed.id)
	)), '[]')
	into started
	from claimed;

	return started;
end;
$$;


ALTER FUNCTION "public"."start_mail_sync"("addresses" "text"[]) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."start_mail_sync"("addresses" "text"[]) IS 'For mail-sync alone (service_role): claims the mailboxes for one run, for at most ten minutes, and hands that run their work. A run that starts while the claim holds skips those mailboxes, so two runs do not work on one mailbox at the same time and do not both send the same answer.';



CREATE OR REPLACE FUNCTION "public"."submit_form_message"("topic" "public"."message_topic", "name" "text", "email" "text", "subject" "text", "message" "text", "page" "text", "fields" "jsonb" DEFAULT '[]'::"jsonb", "website" "text" DEFAULT ''::"text", "discord_handle" "text" DEFAULT ''::"text", "form_name" "text" DEFAULT ''::"text") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $_$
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
$_$;


ALTER FUNCTION "public"."submit_form_message"("topic" "public"."message_topic", "name" "text", "email" "text", "subject" "text", "message" "text", "page" "text", "fields" "jsonb", "website" "text", "discord_handle" "text", "form_name" "text") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."submit_form_message"("topic" "public"."message_topic", "name" "text", "email" "text", "subject" "text", "message" "text", "page" "text", "fields" "jsonb", "website" "text", "discord_handle" "text", "form_name" "text") IS 'Stores a form from the site; anyone may call it, also without an account. Security definer because nobody has an insert grant on form_messages, so every form passes these checks: a form that fills the hidden field `website`, which a person never sees, returns first with the same answer, so a bot neither learns it was caught nor uses up anyone''s limit, and past its limits (per e-mail address, per internet address and in all, each per hour) it refuses with PT429, so nobody floods Berichten.';



CREATE OR REPLACE FUNCTION "public"."submit_survey_response"("target_survey" bigint, "fill_mode" "public"."survey_fill_mode", "answers" "jsonb", "discord_name" "text" DEFAULT NULL::"text") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	-- Null for a visitor without an account.
	answering_member bigint := private.current_member_id();
	clean_name text := nullif(btrim(submit_survey_response.discord_name), '');
	survey public.surveys;
	-- The answers that were given: without the skipped ones, and text without the spaces around it.
	given jsonb;
	-- What is kept: the answers to the questions that showed.
	kept jsonb := '{}';
	shown record;
	shown_key text;
	answer jsonb;
	saved_response uuid;
begin
	select * into survey from public.surveys where id = target_survey and status <> 'draft';

	if survey.id is null then
		raise exception 'submit_survey_response: no such survey' using errcode = 'no_data_found';
	end if;

	if not private.is_survey_open(survey) then
		raise exception 'submit_survey_response: the survey is closed' using errcode = 'check_violation';
	end if;

	if not fill_mode = any (survey.fill_modes) then
		raise exception 'submit_survey_response: this survey cannot be filled in that way' using errcode = 'check_violation';
	end if;

	if fill_mode = 'account' and answering_member is null then
		raise exception 'submit_survey_response: sign in to answer with your account' using errcode = 'insufficient_privilege';
	end if;

	if fill_mode = 'discord_name' and (clean_name is null or char_length(clean_name) > 100) then
		raise exception 'submit_survey_response: a Discord name is 1 to 100 characters' using errcode = 'check_violation';
	end if;

	if jsonb_typeof(answers) is distinct from 'object' or exists (
		select 1
		from jsonb_object_keys(answers) as answered (key)
		where answered.key not in (
			select listed.question ->> 'key' from private.list_survey_questions(survey.pages) as listed
		)
	) then
		raise exception 'submit_survey_response: answers must be an object of this survey''s questions'
			using errcode = 'check_violation';
	end if;

	select coalesce(jsonb_object_agg(
		given_answer.key,
		case when jsonb_typeof(given_answer.value) = 'string' then to_jsonb(btrim(given_answer.value #>> '{}')) else given_answer.value end
	), '{}')
	into given
	from jsonb_each(answers) as given_answer (key, value)
	where given_answer.value not in ('null'::jsonb, '[]'::jsonb)
		and not (jsonb_typeof(given_answer.value) = 'string' and btrim(given_answer.value #>> '{}') = '');

	for shown in select * from private.find_shown_survey_pages(survey.pages, given) loop
		shown_key := shown.question ->> 'key';
		answer := given -> shown_key;

		if answer is null then
			if (shown.question ->> 'isRequired')::boolean then
				raise exception 'submit_survey_response: question % needs an answer', shown_key using errcode = 'check_violation';
			end if;

			continue;
		end if;

		if shown.question ->> 'kind' = 'open' then
			if jsonb_typeof(answer) <> 'string'
				or char_length(answer #>> '{}') > coalesce((shown.question ->> 'maxLength')::numeric, 2000) then
				raise exception 'submit_survey_response: question % takes a text of at most % characters',
					shown_key, coalesce((shown.question ->> 'maxLength')::numeric, 2000) using errcode = 'check_violation';
			end if;
		elsif shown.question ->> 'kind' = 'multiple' then
			if jsonb_typeof(answer) <> 'array' then
				raise exception 'submit_survey_response: question % takes a list of choices', shown_key using errcode = 'check_violation';
			end if;

			if exists (
				select 1
				from jsonb_array_elements(answer) as picked (value)
				where not exists (
					select 1 from private.list_survey_answer_places(shown.question) as place where to_jsonb(place) = picked.value
				)
			) then
				raise exception 'submit_survey_response: not a choice of question %', shown_key using errcode = 'check_violation';
			end if;

			-- Each choice once, in the order of the choices.
			select jsonb_agg(place order by place) into answer
			from private.list_survey_answer_places(shown.question) as place
			where answer @> to_jsonb(place);

			if jsonb_array_length(answer) > coalesce((shown.question ->> 'maxChoices')::numeric, jsonb_array_length(answer)) then
				raise exception 'submit_survey_response: question % takes at most % choices', shown_key, shown.question ->> 'maxChoices'
					using errcode = 'check_violation';
			end if;
		elsif not exists (
			select 1 from private.list_survey_answer_places(shown.question) as place where to_jsonb(place) = answer
		) then
			raise exception 'submit_survey_response: % is not an answer to question %', answer, shown_key using errcode = 'check_violation';
		end if;

		kept := kept || jsonb_build_object(shown_key, answer);
	end loop;

	if fill_mode = 'account' then
		select id into saved_response from public.survey_responses where survey_id = survey.id and member_id = answering_member;
	end if;

	if saved_response is not null then
		update public.survey_responses set answers = kept where id = saved_response;
		return;
	end if;

	if answering_member is null then
		perform private.limit_survey_answers_by_ip(survey.id);
	else
		insert into public.survey_participants (survey_id, member_id)
		values (survey.id, answering_member)
		on conflict do nothing;

		if not found then
			raise exception 'submit_survey_response: you already answered this survey' using errcode = 'unique_violation';
		end if;
	end if;

	insert into public.survey_responses (survey_id, mode, discord_handle, member_id, answers)
	values (
		survey.id,
		fill_mode,
		case when fill_mode = 'discord_name' then clean_name end,
		case when fill_mode = 'account' then answering_member end,
		kept
	);

	update public.surveys set response_count = response_count + 1 where id = survey.id;
end;
$$;


ALTER FUNCTION "public"."submit_survey_response"("target_survey" bigint, "fill_mode" "public"."survey_fill_mode", "answers" "jsonb", "discord_name" "text") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."submit_survey_response"("target_survey" bigint, "fill_mode" "public"."survey_fill_mode", "answers" "jsonb", "discord_name" "text") IS 'Stores a filled-in survey, from a signed-in member or a visitor without an account, while the survey is open and in a way it allows. A signed-in member has one response per survey: in account mode the same call changes their earlier answers given with the account, and after a response given anonymously or with a Discord name any further one is refused; without an account, account mode is refused and the limit per internet address applies. Security definer because nobody writes responses directly, and the one link between a member and an anonymous response exists only inside this function while it runs.';



CREATE OR REPLACE FUNCTION "public"."survey_open_answers"("target_survey" bigint, "question_key" "text", "filters" "jsonb" DEFAULT '[]'::"jsonb", "opened_by" integer DEFAULT NULL::integer, "search" "text" DEFAULT NULL::"text", "skip" integer DEFAULT 0, "size" integer DEFAULT 8) RETURNS "jsonb"
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	can_edit boolean := private.access_level('content') = 'edit';
	searched text := nullif(btrim(search), '');
	-- The question the asked one hangs under, or null when it is a question of its own.
	parent_key text;
begin
	if private.access_level('content') = 'none' then
		raise exception 'survey_open_answers: no access to Inhoud' using errcode = 'insufficient_privilege';
	end if;

	if jsonb_typeof(filters) is distinct from 'array' then
		raise exception 'survey_open_answers: filters is a list of conditions' using errcode = 'check_violation';
	end if;

	if survey_open_answers.skip < 0 or survey_open_answers.size not between 1 and 1000 then
		raise exception 'survey_open_answers: skip is 0 or more, size 1 to 1000' using errcode = 'check_violation';
	end if;

	-- Only a sent survey, as in survey_results().
	select listed.parent ->> 'key'
	into parent_key
	from public.surveys as survey
	cross join lateral private.list_survey_questions(survey.pages) as listed
	where survey.id = target_survey
		and survey.status <> 'draft'
		and listed.question ->> 'key' = survey_open_answers.question_key;

	return (
		with matching as (
			select response.id, response.mode, response.member_id, response.discord_handle,
				response.answers ->> survey_open_answers.question_key as answer_text,
				response.answers -> parent_key as opening_answer
			from public.survey_responses as response
			where response.survey_id = target_survey
				and jsonb_typeof(response.answers -> survey_open_answers.question_key) = 'string'
				and private.are_survey_conditions_met(response.answers, filters)
				and (opened_by is null or response.answers -> parent_key @> to_jsonb(opened_by))
				and (searched is null or strpos(lower(response.answers ->> survey_open_answers.question_key), lower(searched)) > 0)
		)
		select jsonb_build_object(
			'total', (select count(*) from matching),
			'answers', coalesce((
				select jsonb_agg(jsonb_build_object(
					'text', answer_page.answer_text,
					'opened_by', answer_page.opening_answer,
					'mode', answer_page.mode,
					'name', case when can_edit and answer_page.mode <> 'anonymous'
						then coalesce(answer_page.discord_handle, member.discord_name, 'Verwijderd lid')
					end
				) order by answer_page.id)
				from (
					select * from matching order by matching.id offset survey_open_answers.skip limit survey_open_answers.size
				) as answer_page
				left join public.members as member on member.id = answer_page.member_id
			), '[]'::jsonb)
		)
	);
end;
$$;


ALTER FUNCTION "public"."survey_open_answers"("target_survey" bigint, "question_key" "text", "filters" "jsonb", "opened_by" integer, "search" "text", "skip" integer, "size" integer) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."survey_open_answers"("target_survey" bigint, "question_key" "text", "filters" "jsonb", "opened_by" integer, "search" "text", "skip" integer, "size" integer) IS 'The answers to one open question, for anyone with access to Inhoud; only edit access gets the name an answer carries. They come in the order of the responses'' random ids: the same every time, and saying nothing about who answered when.';



CREATE OR REPLACE FUNCTION "public"."survey_results"("target_survey" bigint, "filters" "jsonb" DEFAULT '[]'::"jsonb") RETURNS "jsonb"
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	survey public.surveys;
begin
	if private.access_level('content') = 'none' then
		raise exception 'survey_results: no access to Inhoud' using errcode = 'insufficient_privilege';
	end if;

	if jsonb_typeof(filters) is distinct from 'array' then
		raise exception 'survey_results: filters is a list of conditions' using errcode = 'check_violation';
	end if;

	-- Only a sent survey: send_survey() checked its pages, which no longer change.
	select * into survey from public.surveys where id = target_survey and status <> 'draft';

	return (
		with counted as (
			select response.id, response.mode, response.member_id, response.discord_handle, response.answers
			from public.survey_responses as response
			where response.survey_id = survey.id
				and private.are_survey_conditions_met(response.answers, filters)
		),
		shown as (
			select counted.id, shown_question.page_key, shown_question.question ->> 'key' as question_key
			from counted
			cross join lateral private.find_shown_survey_pages(survey.pages, counted.answers) as shown_question
		),
		asked as (
			select listed.question, listed.page_place, listed.question_place, listed.follow_up_place
			from private.list_survey_questions(survey.pages) as listed
		)
		select jsonb_build_object(
			'responses', (select count(*) from counted),
			'complete', (
				select count(*)
				from counted
				where not exists (
					select 1 from shown where shown.id = counted.id and not counted.answers ? shown.question_key
				)
			),
			'modes', jsonb_build_object(
				'anonymous', (select count(*) from counted where mode = 'anonymous'),
				'discord_name', (select count(*) from counted where mode = 'discord_name'),
				'account', (select count(*) from counted where mode = 'account')
			),
			'members', (select count(*) from public.members where in_server),
			'audience_count', survey.audience_count,
			'people', case when private.access_level('content') <> 'edit' then '[]'::jsonb else coalesce((
				select jsonb_agg(jsonb_build_object('response', person.id, 'name', person.name, 'mode', person.mode) order by lower(person.name))
				from (
					select counted.id, coalesce(counted.discord_handle, member.discord_name, 'Verwijderd lid') as name, counted.mode
					from counted
					left join public.members as member on member.id = counted.member_id
					where counted.mode <> 'anonymous'
				) as person
			), '[]'::jsonb) end,
			'pages', coalesce((
				select jsonb_agg(jsonb_build_object(
					'key', page.value ->> 'key',
					'people', (select count(distinct shown.id) from shown where shown.page_key = page.value ->> 'key')
				) order by page.place)
				from jsonb_array_elements(survey.pages) with ordinality as page (value, place)
			), '[]'::jsonb),
			'questions', coalesce((
				select jsonb_agg(jsonb_build_object(
					'key', asked.question ->> 'key',
					'answered', (select count(*) from counted where counted.answers ? (asked.question ->> 'key')),
					'counts', coalesce((
						select jsonb_agg((
							select count(*) from counted where counted.answers -> (asked.question ->> 'key') @> to_jsonb(place)
						) order by place)
						from private.list_survey_answer_places(asked.question) as place
					), '[]'::jsonb)
				) order by asked.page_place, asked.question_place, asked.follow_up_place)
				from asked
			), '[]'::jsonb)
		)
	);
end;
$$;


ALTER FUNCTION "public"."survey_results"("target_survey" bigint, "filters" "jsonb") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."survey_results"("target_survey" bigint, "filters" "jsonb") IS 'The numbers of a sent survey, for anyone with access to Inhoud. Only edit access also gets, per response that carries a name, its id and that name, because the redactie may not read the members table itself; those people chose to answer with a name, so linking the name to the answers is what they asked for. Read access gets the numbers without names.';



CREATE OR REPLACE FUNCTION "public"."take_offered_spot"("target_event" bigint) RETURNS "public"."signup_status"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
	own_member_id bigint := private.current_member_id();
	offer public.signups;
begin
	if own_member_id is null then
		raise exception 'take_offered_spot: no signed-in member' using errcode = 'insufficient_privilege';
	end if;

	perform 1 from public.events where id = target_event for update;

	select * into offer
	from public.signups
	where event_id = target_event and member_id = own_member_id and status = 'offered';

	if offer.id is null then
		raise exception 'take_offered_spot: no offer for you' using errcode = 'no_data_found';
	end if;

	if offer.offer_expires_at <= now() then
		raise exception 'take_offered_spot: the 24 hours have passed' using errcode = 'check_violation';
	end if;

	update public.signups set status = 'signed_up', offer_expires_at = null where id = offer.id;
	return 'signed_up';
end;
$$;


ALTER FUNCTION "public"."take_offered_spot"("target_event" bigint) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."team_members"() RETURNS TABLE("name" "text", "handle" "text", "photo_url" "text", "rank" "public"."member_rank", "site_roles" "public"."internal_role"[], "favourite_anime" "text", "visits" integer, "about" "text")
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	select coalesce(member.display_name, member.discord_name),
		member.discord_handle,
		member.card_photo_url,
		member.rank,
		private.site_roles(member.id),
		member.favourite_anime,
		(select count(*) from public.scans as scan where scan.member_id = member.id)::integer,
		member.about
	from public.members as member
	where member.auth_user_id is not null
		and member.in_server
		and private.is_in_team(member.id)
	order by member.rank desc, coalesce(member.display_name, member.discord_name);
$$;


ALTER FUNCTION "public"."team_members"() OWNER TO "postgres";


COMMENT ON FUNCTION "public"."team_members"() IS 'The team as their member cards show them on the public site: everyone with a rank above member or a role that builds the site, who has an account and is in the server. Never the supporter tier, which is public only on the Thank you wall by the member''s own choice, and never the treasurer role, which is not on the site. Security definer because anon may not read members, internal roles or scans; it returns only the card.';



CREATE OR REPLACE FUNCTION "public"."thank_you_wall"() RETURNS TABLE("name" "text", "tier" "public"."supporter_tier")
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	select
		case when person.is_shown then person.name end,
		case when person.is_shown then person.tier end
	from (
		select
			member.show_on_thank_you_wall as is_shown,
			coalesce(member.display_name, member.discord_name) as name,
			private.supporter_tier(member.id) as tier
		from public.members as member
		where member.auth_user_id is not null and private.may_be_on_thank_you_wall(member.id)
	) as person
	order by person.is_shown desc, person.tier desc nulls last, person.name;
$$;


ALTER FUNCTION "public"."thank_you_wall"() OWNER TO "postgres";


COMMENT ON FUNCTION "public"."thank_you_wall"() IS 'The public Thank you wall: one row per member with an account who may be on it, with the name and tier of who turned their name on and neither for who did not, so they are only counted. Never an amount or a Ko-fi name. Security definer because anon may not read members or the money tables; it returns these two things only.';



CREATE OR REPLACE FUNCTION "public"."treasurer_name"() RETURNS "text"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	select private.first_name(held.member_id)
	from public.member_internal_roles as held
	where held.internal_role = 'treasurer' and private.current_member_id() is not null
	order by held.granted_at
	limit 1;
$$;


ALTER FUNCTION "public"."treasurer_name"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."undo_visit"("target_event" bigint, "target_member" bigint) RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
	if not private.can_scan(target_event) then
		raise exception 'undo_visit: taking back a visit is for whoever may scan at this event (private.can_scan), on its day'
			using errcode = 'insufficient_privilege';
	end if;

	delete from public.scans
	where scans.event_id = target_event
		and scans.member_id = target_member
		and scans.scanned_on >= coalesce(
			(select con_day.day from public.con_edition_days as con_day where con_day.id = private.con_day_at(target_event, now())),
			(now() at time zone 'Europe/Amsterdam')::date
		);
end;
$$;


ALTER FUNCTION "public"."undo_visit"("target_event" bigint, "target_member" bigint) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."web_developer_name"() RETURNS "text"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	select private.first_name(held.member_id)
	from public.member_internal_roles as held
	where held.internal_role = 'web_developer' and private.access_level('content') <> 'none'
	order by held.granted_at
	limit 1;
$$;


ALTER FUNCTION "public"."web_developer_name"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."who_goes"("target_slugs" "text"[]) RETURNS TABLE("slug" "text", "starts_at" timestamp with time zone, "going" integer, "places_left" integer, "waiting" integer, "has_waitlist" boolean, "own_status" "public"."signup_status", "face_photos" "text"[])
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
	select
		event.slug,
		event.starts_at,
		(select count(*)::integer from public.signups as signup where signup.event_id = event.id and signup.status = 'signed_up'),
		case
			when event.signup_limit is null then null
			else greatest(
				event.signup_limit - (
					select count(*)::integer
					from public.signups as signup
					where signup.event_id = event.id and signup.status in ('signed_up', 'offered')
				),
				0
			)
		end,
		(select count(*)::integer from public.signups as signup where signup.event_id = event.id and signup.status = 'waitlist'),
		event.has_waitlist,
		(
			select signup.status
			from public.signups as signup
			where signup.event_id = event.id and signup.member_id = (select private.current_member_id())
		),
		coalesce(
			(
				select array_agg(face.photo order by face.signed_up_at)
				from (
					select
						member.card_photo_url as photo,
						signup.created_at as signed_up_at
					from public.signups as signup
					join public.members as member on member.id = signup.member_id
					where exists (
							select 1
							from public.members as caller
							where caller.id = (select private.current_member_id()) and caller.in_server
						)
						and signup.event_id = event.id
						and signup.status = 'signed_up'
						and member.auth_user_id is not null
					order by signup.created_at
					limit 5
				) as face
			),
			'{}'
		)
	from public.events as event
	where event.slug = any (target_slugs) and event.status = 'published';
$$;


ALTER FUNCTION "public"."who_goes"("target_slugs" "text"[]) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."who_goes"("target_slugs" "text"[]) IS 'Who goes to the events the site shows: how many have a spot, how many spots are left, how many wait and whether there is a waiting list, the signed-in member''s own place (it only ever tells someone about themselves), and only to a signed-in member who is in the Discord server (members.in_server) the card photos of the first five members with a spot who have an account, in the order they signed up; to anyone else no photo, because anyone with a Discord account can sign in and a Discord photo''s address holds the member''s Discord ID; never a name. Security definer because anon may not read signups, members or whether an event has a waiting list; it returns these things only.';



CREATE OR REPLACE FUNCTION "public"."year_overview"("target_year" integer) RETURNS TABLE("start_balance_cents" bigint, "received_cents" bigint, "paid_cents" bigint, "end_balance_cents" bigint, "claims_to_pay_cents" bigint)
    LANGUAGE "sql" STABLE
    SET "search_path" TO ''
    AS $$
	with totals as (
		select
			coalesce((select money_year.start_balance_cents from public.money_years as money_year where money_year.year = target_year), 0)::bigint as start_balance,
			coalesce((select sum(income.amount_cents) from public.incomes as income where extract(year from income.received_on) = target_year), 0)::bigint as received,
			coalesce((
				select sum(cost.amount_cents)
				from public.costs as cost
				where extract(year from cost.spent_on) = target_year and (select private.access_level('money')) <> 'none'
			), 0)::bigint as paid,
			coalesce((select sum(claim.amount_cents) from public.expense_claims as claim where claim.status = 'approved'), 0)::bigint as to_pay
	)
	select start_balance, received, paid, start_balance + received - paid, to_pay
	from totals;
$$;


ALTER FUNCTION "public"."year_overview"("target_year" integer) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."year_overview"("target_year" integer) IS 'The money of one year for Geld. Security invoker: it reads through the policies, and the costs count only for whoever may open Geld, because the event team reads the costs of events too and would otherwise see them added up as paid.';



CREATE TABLE IF NOT EXISTS "private"."form_submissions_by_ip" (
    "ip_hash" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "form_submissions_by_ip_ip_hash_check" CHECK (("char_length"("ip_hash") = 64))
);


ALTER TABLE "private"."form_submissions_by_ip" OWNER TO "postgres";


COMMENT ON TABLE "private"."form_submissions_by_ip" IS 'One row per form taken in with a known internet address, by a keyed hash of that address (HMAC with rate_limit_key), for the limit of forms per internet address: the address itself is never stored. A row counts for an hour; once older, it goes at the next such form or at the nightly clean-up. In private, so the API cannot reach it.';



CREATE TABLE IF NOT EXISTS "private"."rate_limit_key" (
    "id" boolean DEFAULT true NOT NULL,
    "key" "bytea" DEFAULT "extensions"."gen_random_bytes"(32) NOT NULL,
    CONSTRAINT "rate_limit_key_id_check" CHECK ("id")
);


ALTER TABLE "private"."rate_limit_key" OWNER TO "postgres";


COMMENT ON TABLE "private"."rate_limit_key" IS 'The random key for the hashes of internet addresses, made once; the limits per internet address on forms (submit_form_message()) and on survey answers without an account (limit_survey_answers_by_ip()) use it. In private, so the API cannot reach it, and with no grants.';



CREATE TABLE IF NOT EXISTS "private"."survey_answers_by_ip" (
    "survey_id" bigint NOT NULL,
    "ip_hash" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "survey_answers_by_ip_ip_hash_check" CHECK (("char_length"("ip_hash") = 64))
);


ALTER TABLE "private"."survey_answers_by_ip" OWNER TO "postgres";


COMMENT ON TABLE "private"."survey_answers_by_ip" IS 'One row per stored answer without an account that carried an X-Forwarded-For header, holding a keyed hash of the first address in it: what the limit per survey counts. A row older than an hour no longer counts and is removed when the next such answer is stored or by the nightly clean-up. In private, so the API cannot reach it; it holds no response id, and a response holds no time, so a row here cannot be matched to the answers.';



CREATE TABLE IF NOT EXISTS "public"."audit_log" (
    "id" bigint NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "actor_member_id" bigint,
    "action" "text" NOT NULL,
    "subject_member_id" bigint,
    "details" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "module" "public"."dashboard_module" GENERATED ALWAYS AS ("private"."audit_action_module"("action")) STORED NOT NULL
);


ALTER TABLE "public"."audit_log" OWNER TO "postgres";


COMMENT ON TABLE "public"."audit_log" IS 'The changes of module access and internal roles, the moderation steps (warns, bans, notes and links), and from money, events, content, surveys and apps only a claim paid, an event or post published, a page version approved, a survey sent and a notification the oyabun sent; for the Logboek of Beheer and Leden. Rows come only from functions of this database that run as their owner (the log triggers, and send_announcement(), which has no row of its own to hang a trigger on): no role has an insert, update or delete grant, and refuse_audit_log_change() refuses every change and every removal of a step younger than two years, so the log proves what happened. No foreign keys on purpose, so a step outlives the members it names.';



COMMENT ON COLUMN "public"."audit_log"."module" IS 'The dashboard module the step belongs to, generated from its action by private.audit_action_module().';



ALTER TABLE "public"."audit_log" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."audit_log_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."bans" (
    "id" bigint NOT NULL,
    "member_id" bigint NOT NULL,
    "reason" "text" NOT NULL,
    "also_in_discord" boolean DEFAULT true NOT NULL,
    "banned_by" bigint,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "lifted_at" timestamp with time zone,
    CONSTRAINT "bans_reason_check" CHECK ((("char_length"("reason") >= 1) AND ("char_length"("reason") <= 200)))
);


ALTER TABLE "public"."bans" OWNER TO "postgres";


COMMENT ON TABLE "public"."bans" IS 'The bans of members, read by whoever may open Leden. Only ban_member() adds one, amelia-webhook (the secret key) only fills in lifted_at when Amelia reports an unban, and remove_expired_data(), every night, deletes a lifted ban once its member''s moderation is no longer kept (moderation_is_kept()). A member reads their own standing ban through my_ban().';



ALTER TABLE "public"."bans" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."bans_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."blocks" (
    "id" bigint NOT NULL,
    "day_id" bigint NOT NULL,
    "starts_at" timestamp with time zone NOT NULL,
    "ends_at" timestamp with time zone NOT NULL,
    CONSTRAINT "blocks_check" CHECK (("ends_at" > "starts_at"))
);


ALTER TABLE "public"."blocks" OWNER TO "postgres";


COMMENT ON TABLE "public"."blocks" IS 'One block of the roster of a con on one day. There is no write grant, so only generate_blocks(), for the event team, writes blocks.';



ALTER TABLE "public"."blocks" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."blocks_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



ALTER TABLE "public"."con_edition_days" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."con_edition_days_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."con_editions" (
    "event_id" bigint NOT NULL,
    "block_minutes" integer DEFAULT 120 NOT NULL,
    "min_per_block" integer DEFAULT 3 NOT NULL,
    "max_per_block" integer DEFAULT 6 NOT NULL,
    "signup_closes_at" timestamp with time zone,
    "setup_at" timestamp with time zone,
    "staff_entrance" "text",
    "stand" "text",
    "needs_con_ticket" boolean DEFAULT false NOT NULL,
    "ticket_url" "text",
    "convention_id" bigint,
    "team_fills_roster" boolean DEFAULT false NOT NULL,
    "roster_sent_at" timestamp with time zone,
    CONSTRAINT "con_editions_block_minutes_check" CHECK (("block_minutes" = ANY (ARRAY[60, 90, 120, 180, 240]))),
    CONSTRAINT "con_editions_check" CHECK (("min_per_block" <= "max_per_block")),
    CONSTRAINT "con_editions_max_per_block_check" CHECK ((("max_per_block" >= 1) AND ("max_per_block" <= 50))),
    CONSTRAINT "con_editions_min_per_block_check" CHECK ((("min_per_block" >= 1) AND ("min_per_block" <= 50))),
    CONSTRAINT "con_editions_staff_entrance_check" CHECK ((("char_length"("staff_entrance") >= 1) AND ("char_length"("staff_entrance") <= 100))),
    CONSTRAINT "con_editions_stand_check" CHECK ((("char_length"("stand") >= 1) AND ("char_length"("stand") <= 100))),
    CONSTRAINT "con_editions_ticket_url_check" CHECK ((("char_length"("ticket_url") >= 1) AND ("char_length"("ticket_url") <= 300)))
);


ALTER TABLE "public"."con_editions" OWNER TO "postgres";


COMMENT ON TABLE "public"."con_editions" IS 'The settings of one con: its roster, its stand and its ticket. A row is made and removed only with its event (the trigger create_con_edition), so there is no insert or delete grant; the event team changes the settings.';



CREATE TABLE IF NOT EXISTS "public"."convention_agreements" (
    "id" bigint NOT NULL,
    "convention_id" bigint NOT NULL,
    "text" "text" NOT NULL,
    "written_by" bigint DEFAULT "private"."current_member_id"(),
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "convention_agreements_text_check" CHECK ((("char_length"(TRIM(BOTH FROM "text")) >= 1) AND ("char_length"(TRIM(BOTH FROM "text")) <= 1000)))
);


ALTER TABLE "public"."convention_agreements" OWNER TO "postgres";


COMMENT ON TABLE "public"."convention_agreements" IS 'What was agreed with a convention, for Cons alone. A line is written once, under the name of whoever writes it: written_by comes from its default and is not in the insert grant, and there is no update or delete grant, so together the lines are the history of what was agreed.';



ALTER TABLE "public"."convention_agreements" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."convention_agreements_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."convention_contacts" (
    "id" bigint NOT NULL,
    "convention_id" bigint NOT NULL,
    "member_id" bigint,
    "name" "text",
    "role" "text" NOT NULL,
    "organisation" "text",
    "email" "text",
    "phone" "text",
    "note" "text",
    "added_by" bigint DEFAULT "private"."current_member_id"(),
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "convention_contacts_check" CHECK (("num_nonnulls"("member_id", "name") = 1)),
    CONSTRAINT "convention_contacts_email_check" CHECK ((("char_length"("email") <= 200) AND ("email" ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'::"text"))),
    CONSTRAINT "convention_contacts_member_check" CHECK ((("member_id" IS NULL) OR ("num_nonnulls"("organisation", "email", "phone", "note") = 0))),
    CONSTRAINT "convention_contacts_name_check" CHECK ((("char_length"(TRIM(BOTH FROM "name")) >= 1) AND ("char_length"(TRIM(BOTH FROM "name")) <= 100))),
    CONSTRAINT "convention_contacts_note_check" CHECK ((("char_length"(TRIM(BOTH FROM "note")) >= 1) AND ("char_length"(TRIM(BOTH FROM "note")) <= 500))),
    CONSTRAINT "convention_contacts_organisation_check" CHECK ((("char_length"(TRIM(BOTH FROM "organisation")) >= 1) AND ("char_length"(TRIM(BOTH FROM "organisation")) <= 100))),
    CONSTRAINT "convention_contacts_phone_check" CHECK ((("char_length"(TRIM(BOTH FROM "phone")) >= 1) AND ("char_length"(TRIM(BOTH FROM "phone")) <= 40))),
    CONSTRAINT "convention_contacts_role_check" CHECK ((("char_length"(TRIM(BOTH FROM "role")) >= 1) AND ("char_length"(TRIM(BOTH FROM "role")) <= 100)))
);


ALTER TABLE "public"."convention_contacts" OWNER TO "postgres";


COMMENT ON TABLE "public"."convention_contacts" IS 'The people around a convention: someone at the con, with their organisation, e-mail, phone and note, or a member of DAC with what they do there. The people at the con are contact data, so in this table only Cons with edit access reads them; list_mail_organisations() gives who may answer mail only the organisation and e-mail of contacts that have both, with one name and role per pair, and the notice of a new mail from a contact names their organisation. Read access to Cons reads only the rows of members of DAC, which hold no organisation, e-mail, phone or note (convention_contacts_member_check), because a member is reached through DAC itself.';



ALTER TABLE "public"."convention_contacts" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."convention_contacts_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."convention_documents" (
    "id" bigint NOT NULL,
    "event_id" bigint NOT NULL,
    "name" "text" NOT NULL,
    "storage_path" "text" NOT NULL,
    "size_bytes" integer NOT NULL,
    "is_for_staff" boolean DEFAULT false NOT NULL,
    "uploaded_by" bigint DEFAULT "private"."current_member_id"(),
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "convention_documents_name_check" CHECK ((("char_length"(TRIM(BOTH FROM "name")) >= 1) AND ("char_length"(TRIM(BOTH FROM "name")) <= 200))),
    CONSTRAINT "convention_documents_size_bytes_check" CHECK ((("size_bytes" >= 1) AND ("size_bytes" <= 10485760))),
    CONSTRAINT "convention_documents_storage_path_check" CHECK ((("char_length"("storage_path") >= 1) AND ("char_length"("storage_path") <= 300)))
);


ALTER TABLE "public"."convention_documents" OWNER TO "postgres";


COMMENT ON TABLE "public"."convention_documents" IS 'A file of one edition of a convention, in the private bucket convention-documents, which the dashboard opens through a signed link that works for a short while: a contract or an invoice is not for everyone. Cons reads every document; the event team and the staff of its edition read only one marked is_for_staff.';



ALTER TABLE "public"."convention_documents" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."convention_documents_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."convention_mail_addresses" (
    "convention_id" bigint NOT NULL,
    "address" "text" NOT NULL,
    CONSTRAINT "convention_mail_addresses_address_check" CHECK ((("char_length"("address") <= 200) AND ("address" ~ '^[a-z0-9._%+-]*@[a-z0-9-]+(\.[a-z0-9-]+)+$'::"text")))
);


ALTER TABLE "public"."convention_mail_addresses" OWNER TO "postgres";


COMMENT ON TABLE "public"."convention_mail_addresses" IS 'The addresses and whole domains whose mail belongs to a convention, for Cons with edit access alone, because who wrote to DAC is contact data. A table of its own and not a column of conventions: everyone who reads a convention would read such a column, and RLS cannot hide a column.';



CREATE TABLE IF NOT EXISTS "public"."convention_practical_parts" (
    "id" bigint NOT NULL,
    "convention_id" bigint NOT NULL,
    "position" integer DEFAULT 0 NOT NULL,
    "title" "text" NOT NULL,
    "facts" "jsonb" DEFAULT '[]'::"jsonb" NOT NULL,
    "updated_by" bigint DEFAULT "private"."current_member_id"(),
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "icon" "public"."practical_part_icon" DEFAULT 'info'::"public"."practical_part_icon" NOT NULL,
    CONSTRAINT "convention_practical_parts_facts_check" CHECK ((("jsonb_typeof"("facts") = 'array'::"text") AND ("jsonb_array_length"("facts") <= 30))),
    CONSTRAINT "convention_practical_parts_title_check" CHECK ((("char_length"(TRIM(BOTH FROM "title")) >= 1) AND ("char_length"(TRIM(BOTH FROM "title")) <= 60)))
);


ALTER TABLE "public"."convention_practical_parts" OWNER TO "postgres";


ALTER TABLE "public"."convention_practical_parts" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."convention_practical_parts_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."conventions" (
    "id" bigint NOT NULL,
    "name" "text" NOT NULL,
    "place" "text" NOT NULL,
    "address" "text",
    "editions_per_year" integer DEFAULT 1 NOT NULL,
    "website" "text",
    "contact_member_id" bigint DEFAULT "private"."current_member_id"(),
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "short_name" "text" NOT NULL,
    "colour" "public"."convention_colour" DEFAULT 'plum'::"public"."convention_colour" NOT NULL,
    "has_stand" boolean DEFAULT false NOT NULL,
    "has_events" boolean DEFAULT false NOT NULL,
    "logo_path" "text",
    CONSTRAINT "conventions_address_check" CHECK ((("char_length"(TRIM(BOTH FROM "address")) >= 1) AND ("char_length"(TRIM(BOTH FROM "address")) <= 200))),
    CONSTRAINT "conventions_editions_per_year_check" CHECK ((("editions_per_year" >= 1) AND ("editions_per_year" <= 4))),
    CONSTRAINT "conventions_has_stand_or_events_check" CHECK (("has_stand" OR "has_events")),
    CONSTRAINT "conventions_logo_path_check" CHECK ((("char_length"("logo_path") >= 1) AND ("char_length"("logo_path") <= 200))),
    CONSTRAINT "conventions_name_check" CHECK ((("char_length"(TRIM(BOTH FROM "name")) >= 1) AND ("char_length"(TRIM(BOTH FROM "name")) <= 100))),
    CONSTRAINT "conventions_place_check" CHECK ((("char_length"(TRIM(BOTH FROM "place")) >= 1) AND ("char_length"(TRIM(BOTH FROM "place")) <= 200))),
    CONSTRAINT "conventions_short_name_check" CHECK ((("char_length"(TRIM(BOTH FROM "short_name")) >= 1) AND ("char_length"(TRIM(BOTH FROM "short_name")) <= 12))),
    CONSTRAINT "conventions_website_check" CHECK ((("char_length"(TRIM(BOTH FROM "website")) >= 1) AND ("char_length"(TRIM(BOTH FROM "website")) <= 300)))
);


ALTER TABLE "public"."conventions" OWNER TO "postgres";


COMMENT ON COLUMN "public"."conventions"."logo_path" IS 'The logo in the public bucket convention-logos, which only Cons with edit access fills and empties. An SVG is allowed there because the dashboard shows a logo only as a picture, in which a script never runs.';



ALTER TABLE "public"."conventions" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."conventions_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."costs" (
    "id" bigint NOT NULL,
    "event_id" bigint,
    "description" "text" NOT NULL,
    "category" "public"."cost_category",
    "amount_cents" integer NOT NULL,
    "spent_on" "date" NOT NULL,
    "paid_with" "public"."cost_paid_with",
    "expense_claim_id" bigint,
    "receipt_path" "text",
    "created_by" bigint DEFAULT "private"."current_member_id"(),
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "costs_amount_cents_check" CHECK ((("amount_cents" >= 1) AND ("amount_cents" <= 10000000))),
    CONSTRAINT "costs_check" CHECK (("num_nonnulls"("paid_with", "expense_claim_id") = 1)),
    CONSTRAINT "costs_check1" CHECK ((("category" IS NOT NULL) OR ("expense_claim_id" IS NOT NULL))),
    CONSTRAINT "costs_description_check" CHECK ((("char_length"("description") >= 1) AND ("char_length"("description") <= 100))),
    CONSTRAINT "costs_receipt_path_check" CHECK ((("char_length"("receipt_path") >= 1) AND ("char_length"("receipt_path") <= 300)))
);


ALTER TABLE "public"."costs" OWNER TO "postgres";


COMMENT ON TABLE "public"."costs" IS 'Everything DAC paid, per event or in general. Geld reads and edits them, and the event team reads and adds the costs of events. A paid claim''s cost keeps its link to the claim (expense_claim_id is in no insert or update grant), and only a cost DAC paid itself can be removed: a paid claim is money that went to someone, so it stays.';



COMMENT ON COLUMN "public"."costs"."receipt_path" IS 'The invoice of a cost in the private bucket receipts, under costs/: Geld reads every one and, with edit access, uploads and removes them; the event team uploads them too but reads back only the invoices it uploaded itself (owner_id). No rule lets anyone replace a file in that bucket.';



ALTER TABLE "public"."costs" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."costs_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."discord_actions" (
    "id" bigint NOT NULL,
    "kind" "public"."discord_action_kind" NOT NULL,
    "discord_id" "text" NOT NULL,
    "reason" "text" NOT NULL,
    "warn_id" bigint,
    "ban_id" bigint,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "done_at" timestamp with time zone,
    "failed_reason" "text",
    CONSTRAINT "discord_actions_discord_id_check" CHECK (("discord_id" ~ '^[0-9]{17,20}$'::"text"))
);


ALTER TABLE "public"."discord_actions" OWNER TO "postgres";


COMMENT ON TABLE "public"."discord_actions" IS 'The queue of DMs and bans that Amelia does in Discord, with the secret key: she reads it and marks an action done or failed, and nothing more. Nobody reads or writes it from the browser; only give_warn() and ban_member() add to it.';



ALTER TABLE "public"."discord_actions" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."discord_actions_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."discord_rank_roles" (
    "discord_role_id" "text" NOT NULL,
    "rank" "public"."member_rank" NOT NULL,
    "discord_role_name" "text",
    CONSTRAINT "discord_rank_roles_discord_role_id_check" CHECK (("discord_role_id" ~ '^[0-9]{17,20}$'::"text"))
);


ALTER TABLE "public"."discord_rank_roles" OWNER TO "postgres";


COMMENT ON TABLE "public"."discord_rank_roles" IS 'Which Discord role gives which rank. No policy and no grant for the browser: only discord-sync and amelia-webhook read it, with the secret key.';



CREATE TABLE IF NOT EXISTS "public"."edition_practical_parts" (
    "id" bigint NOT NULL,
    "event_id" bigint NOT NULL,
    "convention_part_id" bigint,
    "is_hidden" boolean DEFAULT false NOT NULL,
    "position" integer DEFAULT 0 NOT NULL,
    "title" "text",
    "icon" "public"."practical_part_icon",
    "facts" "jsonb",
    "updated_by" bigint DEFAULT "private"."current_member_id"(),
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "edition_practical_parts_check" CHECK ((("convention_part_id" IS NOT NULL) OR (("title" IS NOT NULL) AND ("icon" IS NOT NULL) AND ("facts" IS NOT NULL) AND (NOT "is_hidden")))),
    CONSTRAINT "edition_practical_parts_check1" CHECK ((("convention_part_id" IS NULL) OR "is_hidden" OR (("title" IS NOT NULL) AND ("icon" IS NOT NULL) AND ("facts" IS NOT NULL)))),
    CONSTRAINT "edition_practical_parts_facts_check" CHECK ((("jsonb_typeof"("facts") = 'array'::"text") AND ("jsonb_array_length"("facts") <= 30))),
    CONSTRAINT "edition_practical_parts_title_check" CHECK ((("char_length"(TRIM(BOTH FROM "title")) >= 1) AND ("char_length"(TRIM(BOTH FROM "title")) <= 60)))
);


ALTER TABLE "public"."edition_practical_parts" OWNER TO "postgres";


ALTER TABLE "public"."edition_practical_parts" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."edition_practical_parts_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."event_addresses" (
    "event_id" bigint NOT NULL,
    "address" "text" NOT NULL,
    CONSTRAINT "event_addresses_address_check" CHECK ((("char_length"("address") >= 1) AND ("char_length"("address") <= 200)))
);


ALTER TABLE "public"."event_addresses" OWNER TO "postgres";


COMMENT ON TABLE "public"."event_addresses" IS 'The exact address of an event, in a table of its own so RLS can hide it: only a member with a spot (not on the waiting list) and the event team read it, and anon never does. An event without a row here has no address beyond its place.';



CREATE TABLE IF NOT EXISTS "public"."events" (
    "id" bigint NOT NULL,
    "slug" "text" NOT NULL,
    "kind" "public"."event_kind" NOT NULL,
    "status" "public"."event_status" DEFAULT 'concept'::"public"."event_status" NOT NULL,
    "photo_path" "text",
    "name" "text" NOT NULL,
    "short_description" "text",
    "description" "text",
    "starts_at" timestamp with time zone,
    "ends_at" timestamp with time zone,
    "place" "text",
    "is_weekly" boolean DEFAULT false NOT NULL,
    "signup_limit" integer,
    "contribution" "text",
    "bring_along" "text",
    "age_note" "text",
    "created_by" bigint DEFAULT "private"."current_member_id"(),
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "has_waitlist" boolean DEFAULT true NOT NULL,
    "contribution_cents" integer,
    CONSTRAINT "events_age_note_check" CHECK ((("char_length"("age_note") >= 1) AND ("char_length"("age_note") <= 200))),
    CONSTRAINT "events_bring_along_check" CHECK ((("char_length"("bring_along") >= 1) AND ("char_length"("bring_along") <= 200))),
    CONSTRAINT "events_check" CHECK (("ends_at" > "starts_at")),
    CONSTRAINT "events_check1" CHECK ((("status" = 'concept'::"public"."event_status") OR ("place" IS NOT NULL))),
    CONSTRAINT "events_contribution_cents_check" CHECK ((("contribution_cents" >= 0) AND ("contribution_cents" <= 10000000))),
    CONSTRAINT "events_contribution_check" CHECK ((("char_length"("contribution") >= 1) AND ("char_length"("contribution") <= 200))),
    CONSTRAINT "events_description_check" CHECK (("char_length"("description") <= 4000)),
    CONSTRAINT "events_name_check" CHECK ((("char_length"("name") >= 1) AND ("char_length"("name") <= 100))),
    CONSTRAINT "events_place_check" CHECK ((("char_length"("place") >= 1) AND ("char_length"("place") <= 200))),
    CONSTRAINT "events_published_with_a_date" CHECK ((("status" = 'concept'::"public"."event_status") OR ("starts_at" IS NOT NULL))),
    CONSTRAINT "events_short_description_check" CHECK (("char_length"("short_description") <= 120)),
    CONSTRAINT "events_signup_limit_check" CHECK ((("signup_limit" >= 1) AND ("signup_limit" <= 10000))),
    CONSTRAINT "events_slug_check" CHECK ((("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'::"text") AND ("char_length"("slug") <= 80)))
);


ALTER TABLE "public"."events" OWNER TO "postgres";


COMMENT ON TABLE "public"."events" IS 'The events of DAC: meetups, cons and online events. A published event is for everyone signed in, and for anon (which the build of the site reads with) without who made it: the host comes through event_hosts(); a concept only for the event team. There is no delete grant, because removing goes through delete_event(), which first tells everyone on its list, and kind and slug are not in the update grant, so they stay as they were made.';



COMMENT ON COLUMN "public"."events"."photo_path" IS 'The photo in the public bucket event-photos, under a random name: anyone with its path can open it, so the photo of a concept stays hidden only because its path is in the concept''s row, which RLS keeps from everyone outside the event team. Only the event team uploads, replaces and removes these files.';



ALTER TABLE "public"."events" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."events_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."expense_claims" (
    "id" bigint NOT NULL,
    "member_id" bigint DEFAULT "private"."current_member_id"(),
    "event_id" bigint,
    "description" "text" NOT NULL,
    "amount_cents" integer NOT NULL,
    "receipt_date" "date" NOT NULL,
    "receipt_path" "text",
    "iban" "text",
    "account_holder" "text",
    "status" "public"."expense_claim_status" DEFAULT 'open'::"public"."expense_claim_status" NOT NULL,
    "submitted_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "decided_by" bigint,
    "decided_at" timestamp with time zone,
    "rejection_reason" "text",
    "rejection_message" "text",
    "paid_by" bigint,
    "paid_at" timestamp with time zone,
    "paid_in_cash" boolean,
    CONSTRAINT "expense_claims_account_holder_check" CHECK ((("char_length"("account_holder") >= 1) AND ("char_length"("account_holder") <= 100))),
    CONSTRAINT "expense_claims_amount_cents_check" CHECK ((("amount_cents" >= 1) AND ("amount_cents" <= 10000000))),
    CONSTRAINT "expense_claims_check" CHECK ((("account_holder" IS NULL) OR ("iban" IS NOT NULL))),
    CONSTRAINT "expense_claims_check1" CHECK ((("status" = 'rejected'::"public"."expense_claim_status") = ("rejection_reason" IS NOT NULL))),
    CONSTRAINT "expense_claims_check2" CHECK ((("status" = 'paid'::"public"."expense_claim_status") = ("paid_at" IS NOT NULL))),
    CONSTRAINT "expense_claims_description_check" CHECK ((("char_length"("description") >= 1) AND ("char_length"("description") <= 100))),
    CONSTRAINT "expense_claims_iban_check" CHECK (("iban" ~ '^[A-Z]{2}[0-9]{2}[A-Z0-9]{11,30}$'::"text")),
    CONSTRAINT "expense_claims_paid_in_cash_when_paid" CHECK ((("status" = 'paid'::"public"."expense_claim_status") = ("paid_in_cash" IS NOT NULL))),
    CONSTRAINT "expense_claims_receipt_path_check" CHECK ((("char_length"("receipt_path") >= 1) AND ("char_length"("receipt_path") <= 300))),
    CONSTRAINT "expense_claims_receipt_until_done" CHECK ((("receipt_path" IS NOT NULL) OR ("status" = ANY (ARRAY['paid'::"public"."expense_claim_status", 'rejected'::"public"."expense_claim_status"])))),
    CONSTRAINT "expense_claims_rejection_message_check" CHECK ((("char_length"("rejection_message") >= 1) AND ("char_length"("rejection_message") <= 1000))),
    CONSTRAINT "expense_claims_rejection_reason_check" CHECK ((("char_length"("rejection_reason") >= 1) AND ("char_length"("rejection_reason") <= 100)))
);


ALTER TABLE "public"."expense_claims" OWNER TO "postgres";


COMMENT ON TABLE "public"."expense_claims" IS 'Money a member paid for DAC and gets back. A member reads their own claims and Geld reads all; approving, rejecting and paying go only through their functions, because the status and who decided are in no insert or update grant, so a new claim is always open.';



COMMENT ON COLUMN "public"."expense_claims"."receipt_path" IS 'The receipt in the private bucket receipts, at <member id>/<file name>: a receipt can show an address or a bank card. No member replaces the receipt of a claim or removes it while the claim points at it, so what was approved stays what was submitted. Only the nightly removal of expired files takes it away, from a paid or rejected claim past its keeping period, and then clears this path.';



COMMENT ON COLUMN "public"."expense_claims"."paid_in_cash" IS 'How a paid claim was paid: true in cash, false to the account number it had. mark_expense_claims_paid sets it at the moment it marks the claim paid, from whether the claim had an account number then, and a claim that is not paid has none (expense_claims_paid_in_cash_when_paid). It is stored because the account number does not stay: the nightly clean-up removes it from a paid claim, after which the claim could no longer say how it was paid. A member reads it with their own claim and Geld with every claim; no member writes it, because it is in no insert or update grant.';



ALTER TABLE "public"."expense_claims" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."expense_claims_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."form_messages" (
    "id" bigint NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "topic" "public"."message_topic" NOT NULL,
    "page" "text" NOT NULL,
    "name" "text" NOT NULL,
    "email" "text" NOT NULL,
    "message" "text" NOT NULL,
    "read_at" timestamp with time zone,
    "subject" "text" NOT NULL,
    "fields" "jsonb" DEFAULT '[]'::"jsonb" NOT NULL,
    "archived_at" timestamp with time zone,
    "discord_handle" "text",
    "form_name" "text",
    CONSTRAINT "form_messages_discord_handle_check" CHECK (("discord_handle" ~ '^[a-z0-9_.]{2,32}$'::"text")),
    CONSTRAINT "form_messages_email_check" CHECK (((("char_length"("email") >= 3) AND ("char_length"("email") <= 254)) AND ("email" ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'::"text"))),
    CONSTRAINT "form_messages_fields_check" CHECK (("jsonb_typeof"("fields") = 'array'::"text")),
    CONSTRAINT "form_messages_form_name_check" CHECK ((("char_length"("form_name") >= 1) AND ("char_length"("form_name") <= 80))),
    CONSTRAINT "form_messages_message_check" CHECK ((("char_length"("message") >= 1) AND ("char_length"("message") <= 5000))),
    CONSTRAINT "form_messages_name_check" CHECK ((("char_length"("name") >= 1) AND ("char_length"("name") <= 100))),
    CONSTRAINT "form_messages_page_check" CHECK (("page" ~ '^/[a-z0-9/_-]{0,99}$'::"text")),
    CONSTRAINT "form_messages_subject_check" CHECK ((("char_length"("subject") >= 1) AND ("char_length"("subject") <= 200)))
);


ALTER TABLE "public"."form_messages" OWNER TO "postgres";


COMMENT ON TABLE "public"."form_messages" IS 'The forms sent from the site. There is no insert grant, so the site writes one only through submit_form_message(), and only who may use the forms (can_use_forms(), the oyabun alone) reads, marks and removes them.';



ALTER TABLE "public"."form_messages" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."form_messages_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."incomes" (
    "id" bigint NOT NULL,
    "kind" "public"."income_kind" NOT NULL,
    "source" "text" NOT NULL,
    "description" "text",
    "amount_cents" integer NOT NULL,
    "received_on" "date" NOT NULL,
    "event_id" bigint,
    "kofi_transaction_id" "text",
    "created_by" bigint DEFAULT "private"."current_member_id"(),
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "incomes_amount_cents_check" CHECK ((("amount_cents" >= 1) AND ("amount_cents" <= 10000000))),
    CONSTRAINT "incomes_check" CHECK ((("kind" = 'kofi'::"public"."income_kind") = ("kofi_transaction_id" IS NOT NULL))),
    CONSTRAINT "incomes_description_check" CHECK ((("char_length"("description") >= 1) AND ("char_length"("description") <= 200))),
    CONSTRAINT "incomes_kofi_transaction_id_check" CHECK ((("char_length"("kofi_transaction_id") >= 1) AND ("char_length"("kofi_transaction_id") <= 100))),
    CONSTRAINT "incomes_source_check" CHECK ((("char_length"("source") >= 1) AND ("char_length"("source") <= 100)))
);


ALTER TABLE "public"."incomes" OWNER TO "postgres";


COMMENT ON TABLE "public"."incomes" IS 'What DAC received. Geld reads them and adds, changes and removes any income but a Ko-fi donation: those come only from the Edge Function kofi-webhook, with the secret key, which may add a row and read kofi_transaction_id, so a donation Ko-fi sends twice is stored once.';



ALTER TABLE "public"."incomes" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."incomes_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."kofi_names" (
    "name" "text" NOT NULL,
    "member_id" bigint NOT NULL,
    "linked_by" bigint DEFAULT "private"."current_member_id"(),
    "linked_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "kofi_names_name_check" CHECK ((("char_length"("name") >= 1) AND ("char_length"("name") <= 100)))
);


ALTER TABLE "public"."kofi_names" OWNER TO "postgres";


COMMENT ON TABLE "public"."kofi_names" IS 'Which member a Ko-fi name belongs to, for their supporter tier and the Thank you wall; only Geld reads and links them.';



CREATE TABLE IF NOT EXISTS "public"."late_arrivals" (
    "staff_id" bigint NOT NULL,
    "shift_starts_at" timestamp with time zone NOT NULL,
    "arrives_at" timestamp with time zone NOT NULL,
    "said_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "late_arrivals_later_check" CHECK (("arrives_at" > "shift_starts_at"))
);


ALTER TABLE "public"."late_arrivals" OWNER TO "postgres";


COMMENT ON TABLE "public"."late_arrivals" IS 'That someone on the staff arrives later at their shift, read by the event team and the con''s own staff, but not by the staff while the event team deals out the roster. Only report_late() writes it, and the line that comes with it is not kept here: it goes only into the notification to whoever made the event, so nobody else reads it.';



CREATE TABLE IF NOT EXISTS "public"."mail_attachments" (
    "id" bigint NOT NULL,
    "mail_message_id" bigint NOT NULL,
    "file_name" "text" NOT NULL,
    "content_type" "text" NOT NULL,
    "size_bytes" integer NOT NULL,
    "part" "text",
    "storage_path" "text",
    "content_id" "text",
    CONSTRAINT "mail_attachments_content_id_check" CHECK ((("char_length"("content_id") >= 1) AND ("char_length"("content_id") <= 998))),
    CONSTRAINT "mail_attachments_content_type_check" CHECK ((("char_length"("content_type") >= 1) AND ("char_length"("content_type") <= 200))),
    CONSTRAINT "mail_attachments_file_name_check" CHECK ((("char_length"("file_name") >= 1) AND ("char_length"("file_name") <= 300))),
    CONSTRAINT "mail_attachments_part_check" CHECK (("part" ~ '^[0-9]+(\.[0-9]+)*$'::"text")),
    CONSTRAINT "mail_attachments_part_or_storage_path" CHECK ((("part" IS NULL) <> ("storage_path" IS NULL))),
    CONSTRAINT "mail_attachments_size_bytes_check" CHECK (("size_bytes" >= 0)),
    CONSTRAINT "mail_attachments_storage_path_check" CHECK ((("char_length"("storage_path") >= 1) AND ("char_length"("storage_path") <= 500)))
);


ALTER TABLE "public"."mail_attachments" OWNER TO "postgres";


COMMENT ON TABLE "public"."mail_attachments" IS 'The files of a mail: a part of a mail on the mail server, or a file of an answer in the private bucket mail-answer-files until it is sent. Whoever may read the mail reads its files, so the policies on mail_messages decide in one place.';



COMMENT ON COLUMN "public"."mail_attachments"."storage_path" IS 'A file of an answer, in the private bucket mail-answer-files until the answer has its copy in the mailbox''s Sent folder; then the file becomes a part of that mail and this is emptied. It is in the folder of the member who uploaded it while they may answer mail (can_answer_mail()), and whoever may read the answer reads the file. No browser replaces or removes a file in that bucket.';



ALTER TABLE "public"."mail_attachments" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."mail_attachments_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."mail_closings" (
    "id" bigint NOT NULL,
    "member_id" bigint,
    "body" "text" NOT NULL,
    "is_used" boolean DEFAULT true NOT NULL,
    CONSTRAINT "mail_closings_body_check" CHECK ((("char_length"("body") >= 1) AND ("char_length"("body") <= 2000))),
    CONSTRAINT "mail_closings_check" CHECK ((("member_id" IS NOT NULL) OR "is_used"))
);


ALTER TABLE "public"."mail_closings" OWNER TO "postgres";


COMMENT ON TABLE "public"."mail_closings" IS 'DAC''s closing for every answer, and a member''s own. Whoever may open Berichten reads DAC''s and writes their own, a member reads only their own, and only a web developer changes DAC''s; member_id is in no update grant, so a closing never changes hands.';



ALTER TABLE "public"."mail_closings" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."mail_closings_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."mail_conversations" (
    "id" bigint NOT NULL,
    "mailbox_id" bigint NOT NULL,
    "subject" "text" DEFAULT ''::"text" NOT NULL,
    "contact_address" "text" NOT NULL,
    "contact_name" "text",
    "last_message_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "archived_at" timestamp with time zone,
    "form_message_id" bigint,
    CONSTRAINT "mail_conversations_contact_address_check" CHECK ((("char_length"("contact_address") >= 3) AND ("char_length"("contact_address") <= 320))),
    CONSTRAINT "mail_conversations_contact_name_check" CHECK (("char_length"("contact_name") <= 200)),
    CONSTRAINT "mail_conversations_subject_check" CHECK (("char_length"("subject") <= 1000))
);


ALTER TABLE "public"."mail_conversations" OWNER TO "postgres";


COMMENT ON TABLE "public"."mail_conversations" IS 'The conversations of a mailbox, read by whoever may use it; there is no insert grant, so only the database makes them: for a mail that comes in outside a known conversation, for the first answer to a form (reply_to_message()) and for a new mail (send_new_mail()). The conversation of a form belongs to its form: who may use the forms reads it with the form, and whoever may use the mailbox reads it but can neither archive nor delete it.';



ALTER TABLE "public"."mail_conversations" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."mail_conversations_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."mail_folders" (
    "id" bigint NOT NULL,
    "mailbox_id" bigint NOT NULL,
    "role" "public"."mail_folder_role" NOT NULL,
    "path" "text" NOT NULL,
    "uid_validity" "text",
    "last_uid" bigint,
    "highest_modseq" "text",
    "message_count" integer,
    CONSTRAINT "mail_folders_highest_modseq_check" CHECK (("highest_modseq" ~ '^[0-9]{1,20}$'::"text")),
    CONSTRAINT "mail_folders_path_check" CHECK ((("char_length"("path") >= 1) AND ("char_length"("path") <= 300))),
    CONSTRAINT "mail_folders_uid_validity_check" CHECK (("uid_validity" ~ '^[0-9]{1,20}$'::"text"))
);


ALTER TABLE "public"."mail_folders" OWNER TO "postgres";


COMMENT ON TABLE "public"."mail_folders" IS 'The folders of a mailbox on the mail server, read by whoever may use the mailbox; only mail-sync (the secret key) writes them.';



ALTER TABLE "public"."mail_folders" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."mail_folders_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



ALTER TABLE "public"."mail_messages" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."mail_messages_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."mail_server_removals" (
    "id" bigint NOT NULL,
    "mailbox_id" bigint NOT NULL,
    "folder_id" bigint NOT NULL,
    "uid" bigint NOT NULL,
    "uid_validity" "text"
);


ALTER TABLE "public"."mail_server_removals" OWNER TO "postgres";


ALTER TABLE "public"."mail_server_removals" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."mail_server_removals_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."mailbox_holders" (
    "mailbox_id" bigint NOT NULL,
    "member_id" bigint NOT NULL
);


ALTER TABLE "public"."mailbox_holders" OWNER TO "postgres";


COMMENT ON TABLE "public"."mailbox_holders" IS 'Who holds which mailbox. Only the web developers read it and change it only through set_mailbox_holders(); mail-sync never reads or changes it, and a holder sees who shares their mailbox only through list_own_mailboxes().';



CREATE TABLE IF NOT EXISTS "public"."mailboxes" (
    "id" bigint NOT NULL,
    "address" "text" NOT NULL,
    "paused_until" timestamp with time zone,
    "last_error" "text",
    "last_synced_at" timestamp with time zone,
    "syncing_until" timestamp with time zone,
    "old_mail_swept_on" "date",
    CONSTRAINT "mailboxes_address_check" CHECK (("address" ~ '^[a-z0-9._-]+@dutchanimecommunity\.nl$'::"text")),
    CONSTRAINT "mailboxes_last_error_check" CHECK (("char_length"("last_error") <= 1000))
);


ALTER TABLE "public"."mailboxes" OWNER TO "postgres";


COMMENT ON TABLE "public"."mailboxes" IS 'DAC''s mailboxes that mail-sync keeps in step with the mail server. Who may use a mailbox (can_use_mailbox()) reads it; only a web developer gives it to someone, through set_mailbox_holders(). mail-sync (the secret key) changes only old_mail_swept_on directly; it adds the mailboxes of its own secrets and records each run only through start_mail_sync() and finish_mail_sync().';



COMMENT ON COLUMN "public"."mailboxes"."address" IS 'The address mail-sync signs in with: only DAC''s own domain, in lower case (mailboxes_address_check), so no mailbox outside DAC can be added.';



ALTER TABLE "public"."mailboxes" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."mailboxes_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."media" (
    "id" bigint NOT NULL,
    "path" "text" NOT NULL,
    "file_name" "text" NOT NULL,
    "alt" "text",
    "event_id" bigint,
    "uploaded_by" bigint DEFAULT "private"."current_member_id"(),
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "media_alt_check" CHECK ((("char_length"("alt") >= 1) AND ("char_length"("alt") <= 300))),
    CONSTRAINT "media_file_name_check" CHECK ((("char_length"("file_name") >= 1) AND ("char_length"("file_name") <= 200))),
    CONSTRAINT "media_path_check" CHECK (((("char_length"("path") >= 1) AND ("char_length"("path") <= 300)) AND ("path" !~* '^[a-z][a-z0-9+.-]*:'::"text")))
);


ALTER TABLE "public"."media" OWNER TO "postgres";


COMMENT ON TABLE "public"."media" IS 'The photos and files the site uses, uploaded under Inhoud › Media. Only Inhoud reads and edits the rows and anon has no grant on them: the files are served from the public bucket media, and a page or a post holds the address of each photo it shows.';



COMMENT ON COLUMN "public"."media"."path" IS 'The path of the file in the public bucket media, under a random name, so a photo nobody used yet cannot be found without its path; or a file of the site itself, starting with /. It never starts with a scheme such as javascript: (media_path_check), because the site puts it in a picture.';



ALTER TABLE "public"."media" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."media_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."member_internal_roles" (
    "member_id" bigint NOT NULL,
    "internal_role" "public"."internal_role" NOT NULL,
    "granted_by" bigint DEFAULT "private"."current_member_id"(),
    "granted_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."member_internal_roles" OWNER TO "postgres";


COMMENT ON TABLE "public"."member_internal_roles" IS 'The internal roles a member holds on top of their rank. The policies let Beheer with edit access give and take them, always under its own name (granted_by is not in the insert grant), and let only the oyabun give or take web_developer, because a web developer adds and removes the pages of the site and approves what goes live. Removing a site account (remove_site_account(), through delete_my_account() or the nightly clean-up) takes away all of that member''s roles past these policies, web_developer included.';



CREATE TABLE IF NOT EXISTS "public"."member_links" (
    "id" bigint NOT NULL,
    "member_id" bigint NOT NULL,
    "other_member_id" bigint NOT NULL,
    "kind" "public"."link_kind" NOT NULL,
    "note" "text" NOT NULL,
    "added_by" bigint DEFAULT "private"."current_member_id"(),
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "discord_message_url" "text",
    CONSTRAINT "member_links_check" CHECK (("member_id" <> "other_member_id")),
    CONSTRAINT "member_links_discord_message_url_check" CHECK (("discord_message_url" ~ '^https://(ptb\.|canary\.)?discord(app)?\.com/channels/'::"text")),
    CONSTRAINT "member_links_note_check" CHECK ((("char_length"("note") >= 1) AND ("char_length"("note") <= 1000)))
);


ALTER TABLE "public"."member_links" OWNER TO "postgres";


COMMENT ON TABLE "public"."member_links" IS 'Context between two members, shown at both. Leden reads them; with edit access a member adds one, always under their own name (added_by comes from its default and is not in the insert grant), and removes one.';



ALTER TABLE "public"."member_links" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."member_links_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."member_notes" (
    "id" bigint NOT NULL,
    "member_id" bigint NOT NULL,
    "body" "text" NOT NULL,
    "written_by" bigint DEFAULT "private"."current_member_id"(),
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "archived_at" timestamp with time zone,
    "archived_by" bigint,
    CONSTRAINT "member_notes_archived_together" CHECK ((("archived_at" IS NULL) = ("archived_by" IS NULL))),
    CONSTRAINT "member_notes_body_check" CHECK ((("char_length"("body") >= 1) AND ("char_length"("body") <= 2000)))
);


ALTER TABLE "public"."member_notes" OWNER TO "postgres";


COMMENT ON TABLE "public"."member_notes" IS 'Notes about a member, by a moderator, read by whoever may open Leden; an archived note only by those who delete notes for good (can_delete_notes()). Leden with edit access adds one, always under their own name: written_by comes from its default and is not in the insert grant. There is no update or delete grant, so from the browser a note is removed only through remove_member_note(); remove_expired_data(), every night, deletes notes once their member''s moderation is no longer kept (moderation_is_kept()).';



ALTER TABLE "public"."member_notes" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."member_notes_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



ALTER TABLE "public"."members" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."members_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."module_access" (
    "id" bigint NOT NULL,
    "rank" "public"."member_rank",
    "internal_role" "public"."internal_role",
    "module" "public"."dashboard_module" NOT NULL,
    "access" "public"."access" NOT NULL,
    CONSTRAINT "module_access_check" CHECK (("num_nonnulls"("rank", "internal_role") = 1)),
    CONSTRAINT "module_access_has_no_messages" CHECK (("module" <> 'messages'::"public"."dashboard_module"))
);


ALTER TABLE "public"."module_access" OWNER TO "postgres";


COMMENT ON TABLE "public"."module_access" IS 'The access per module for every rank and every internal role: the RLS policies that go by module access (through access_level()), the menu and the buttons all read it, so a change here works at once. Only Beheer reads the table itself and the browser has no write grant, so from the browser a cell changes only through save_module_access(); everyone else reads their own access through my_access() and what their internal roles open through my_role_access(). Berichten has no cells (module_access_has_no_messages): may_open_messages() is its access.';



ALTER TABLE "public"."module_access" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."module_access_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."money_years" (
    "year" integer NOT NULL,
    "start_balance_cents" integer NOT NULL,
    "updated_by" bigint DEFAULT "private"."current_member_id"(),
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "money_years_start_balance_cents_check" CHECK ((("start_balance_cents" >= '-100000000'::integer) AND ("start_balance_cents" <= 100000000))),
    CONSTRAINT "money_years_year_check" CHECK ((("year" >= 2000) AND ("year" <= 2100)))
);


ALTER TABLE "public"."money_years" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."notification_preferences" (
    "member_id" bigint DEFAULT "private"."current_member_id"() NOT NULL,
    "kind" "public"."notification_kind" NOT NULL,
    "push" boolean NOT NULL
);


ALTER TABLE "public"."notification_preferences" OWNER TO "postgres";


COMMENT ON TABLE "public"."notification_preferences" IS 'Which kinds of notification a member wants as a push. A member reads, adds and changes only their own, and send-push (the secret key) only reads them.';



CREATE TABLE IF NOT EXISTS "public"."notifications" (
    "id" bigint NOT NULL,
    "member_id" bigint NOT NULL,
    "kind" "public"."notification_kind" NOT NULL,
    "title" "text" NOT NULL,
    "body" "text",
    "href" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "read_at" timestamp with time zone,
    "event_id" bigint
);


ALTER TABLE "public"."notifications" OWNER TO "postgres";


COMMENT ON TABLE "public"."notifications" IS 'Messages for one member, under the bell. Only functions and triggers of this database write them, as their owner: there is no insert grant. A member reads only their own and only marks one read (the column grant on read_at), and send-push (the secret key) only reads what it pushes.';



ALTER TABLE "public"."notifications" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."notifications_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."packing_list" (
    "id" bigint NOT NULL,
    "event_id" bigint NOT NULL,
    "name" "text" NOT NULL,
    "staff_id" bigint NOT NULL,
    "is_packed" boolean DEFAULT false NOT NULL,
    "is_taken_home" boolean DEFAULT false NOT NULL,
    CONSTRAINT "packing_list_name_check" CHECK ((("char_length"(TRIM(BOTH FROM "name")) >= 1) AND ("char_length"(TRIM(BOTH FROM "name")) <= 100)))
);


ALTER TABLE "public"."packing_list" OWNER TO "postgres";


ALTER TABLE "public"."packing_list" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."packing_list_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."packing_nights" (
    "item_id" bigint NOT NULL,
    "day_id" bigint NOT NULL,
    "staff_id" bigint NOT NULL
);


ALTER TABLE "public"."packing_nights" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."page_versions" (
    "id" bigint NOT NULL,
    "page_id" bigint NOT NULL,
    "blocks" "jsonb" DEFAULT '[]'::"jsonb" NOT NULL,
    "status" "public"."page_version_status" DEFAULT 'draft'::"public"."page_version_status" NOT NULL,
    "message" "text",
    "return_message" "text",
    "edited_by" bigint DEFAULT "private"."current_member_id"(),
    "edited_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "sent_by" bigint,
    "sent_at" timestamp with time zone,
    "decided_by" bigint,
    "decided_at" timestamp with time zone,
    "title" "text" NOT NULL,
    "path" "text" NOT NULL,
    "description" "text",
    "share_image_path" "text",
    "is_visible" boolean NOT NULL,
    "navigation" "jsonb",
    "footer" "jsonb",
    "active_menu_url" "text",
    CONSTRAINT "page_versions_active_menu_url_check" CHECK ((("active_menu_url" IS NULL) OR (("active_menu_url" ~ '^/'::"text") AND ("char_length"("active_menu_url") <= 300)))),
    CONSTRAINT "page_versions_blocks_check" CHECK (("jsonb_typeof"("blocks") = 'array'::"text")),
    CONSTRAINT "page_versions_description_check" CHECK ((("char_length"("description") >= 1) AND ("char_length"("description") <= 160))),
    CONSTRAINT "page_versions_footer_check" CHECK ((("footer" IS NULL) OR ("jsonb_typeof"("footer") = 'object'::"text"))),
    CONSTRAINT "page_versions_message_check" CHECK ((("char_length"("message") >= 1) AND ("char_length"("message") <= 1000))),
    CONSTRAINT "page_versions_navigation_check" CHECK ((("navigation" IS NULL) OR ("jsonb_typeof"("navigation") = 'object'::"text"))),
    CONSTRAINT "page_versions_path_check" CHECK ("private"."is_page_address"("path")),
    CONSTRAINT "page_versions_return_message_check" CHECK ((("char_length"("return_message") >= 1) AND ("char_length"("return_message") <= 1000))),
    CONSTRAINT "page_versions_share_image_path_check" CHECK (((("char_length"("share_image_path") >= 1) AND ("char_length"("share_image_path") <= 300)) AND ("share_image_path" !~* '^[a-z][a-z0-9+.-]*:'::"text"))),
    CONSTRAINT "page_versions_title_check" CHECK ((("char_length"("title") >= 1) AND ("char_length"("title") <= 40)))
);


ALTER TABLE "public"."page_versions" OWNER TO "postgres";


COMMENT ON TABLE "public"."page_versions" IS 'Every version of a page: the open one being edited or waiting, the live one and the ones before it. Inhoud with edit access writes a version while it is open, but its status is in no insert or update grant, so sending, approving and sending back go only through their functions; anon reads only the live version of a page, never a draft.';



ALTER TABLE "public"."page_versions" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."page_versions_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."pages" (
    "id" bigint NOT NULL,
    "path" "text" NOT NULL,
    "title" "text" NOT NULL,
    "icon" "text" DEFAULT 'file'::"text" NOT NULL,
    "live_version_id" bigint,
    "created_by" bigint DEFAULT "private"."current_member_id"(),
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "description" "text",
    "share_image_path" "text",
    "is_visible" boolean DEFAULT true NOT NULL,
    "old_paths" "text"[] DEFAULT '{}'::"text"[] NOT NULL,
    "active_menu_url" "text",
    CONSTRAINT "pages_active_menu_url_check" CHECK ((("active_menu_url" IS NULL) OR (("active_menu_url" ~ '^/'::"text") AND ("char_length"("active_menu_url") <= 300)))),
    CONSTRAINT "pages_description_check" CHECK ((("char_length"("description") >= 1) AND ("char_length"("description") <= 160))),
    CONSTRAINT "pages_home_check" CHECK ((("path" <> '/'::"text") OR "is_visible")),
    CONSTRAINT "pages_icon_check" CHECK ((("char_length"("icon") >= 1) AND ("char_length"("icon") <= 40))),
    CONSTRAINT "pages_old_paths_check" CHECK (("cardinality"("old_paths") <= 20)),
    CONSTRAINT "pages_path_check" CHECK ("private"."is_page_address"("path")),
    CONSTRAINT "pages_share_image_path_check" CHECK (((("char_length"("share_image_path") >= 1) AND ("char_length"("share_image_path") <= 300)) AND ("share_image_path" !~* '^[a-z][a-z0-9+.-]*:'::"text"))),
    CONSTRAINT "pages_title_check" CHECK ((("char_length"("title") >= 1) AND ("char_length"("title") <= 100)))
);


ALTER TABLE "public"."pages" OWNER TO "postgres";


COMMENT ON TABLE "public"."pages" IS 'The pages of the site. Only a web developer adds or removes one, because that changes the menu and the addresses, and Home is never removed. anon, which the build of the site reads with, sees only pages that are live, and no role may update a page: only approve_page_version() sets its live version and the settings that go live, so a page never goes live without a web developer.';



ALTER TABLE "public"."pages" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."pages_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."pictionary_anime" (
    "mal_id" integer NOT NULL,
    "hints_from" integer,
    "hints" "jsonb",
    CONSTRAINT "pictionary_anime_hints_check" CHECK ("private"."are_pictionary_hints_valid"("hints"))
);


ALTER TABLE "public"."pictionary_anime" OWNER TO "postgres";


COMMENT ON TABLE "public"."pictionary_anime" IS 'The hints of each anime for Anime Pictionary. Whoever may open Apps reads them and whoever may change Apps adds and changes them; there is no delete grant and hints_from is in neither grant, so no row goes and which anime a sequel shares its hints with stays as it was made. mal_id is in the update grant because the game saves with an upsert, and an upsert through the API sets every column it sends, the key included.';



CREATE TABLE IF NOT EXISTS "public"."post_partnerships" (
    "post_id" bigint NOT NULL,
    "amount_cents" integer NOT NULL,
    "live_until" "date" NOT NULL,
    "income_id" bigint,
    CONSTRAINT "post_partnerships_amount_cents_check" CHECK ((("amount_cents" >= 1) AND ("amount_cents" <= 10000000)))
);


ALTER TABLE "public"."post_partnerships" OWNER TO "postgres";


COMMENT ON TABLE "public"."post_partnerships" IS 'A paid partnership of a post: the partner pays DAC to place it. A table of its own, so the column grant keeps the amount from anon while the site still reads that a published post is one and its last day.';



CREATE TABLE IF NOT EXISTS "public"."posts" (
    "id" bigint NOT NULL,
    "kind" "public"."post_kind" NOT NULL,
    "status" "public"."post_status" DEFAULT 'draft'::"public"."post_status" NOT NULL,
    "slug" "text",
    "title" "text" DEFAULT ''::"text" NOT NULL,
    "intro" "text" DEFAULT ''::"text" NOT NULL,
    "body" "text" DEFAULT ''::"text" NOT NULL,
    "photo_path" "text",
    "event_id" bigint,
    "is_with_partner" boolean DEFAULT false NOT NULL,
    "partner_name" "text",
    "partner_url" "text",
    "show_figures" boolean DEFAULT true NOT NULL,
    "show_photos" boolean DEFAULT true NOT NULL,
    "show_thanks" boolean DEFAULT true NOT NULL,
    "figures" "jsonb" DEFAULT '[]'::"jsonb" NOT NULL,
    "photo_paths" "text"[] DEFAULT '{}'::"text"[] NOT NULL,
    "thanks_names" "text"[] DEFAULT '{}'::"text"[] NOT NULL,
    "created_by" bigint DEFAULT "private"."current_member_id"(),
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "published_by" bigint,
    "published_at" timestamp with time zone,
    CONSTRAINT "posts_body_check" CHECK (("char_length"("body") <= 20000)),
    CONSTRAINT "posts_check" CHECK ((("kind" = 'news'::"public"."post_kind") OR (NOT "is_with_partner"))),
    CONSTRAINT "posts_check1" CHECK ((("status" = 'draft'::"public"."post_status") OR (("slug" IS NOT NULL) AND ("published_at" IS NOT NULL)))),
    CONSTRAINT "posts_figures_check" CHECK (("jsonb_typeof"("figures") = 'array'::"text")),
    CONSTRAINT "posts_figures_shape" CHECK ("private"."are_post_figures_valid"("figures")),
    CONSTRAINT "posts_intro_check" CHECK (("char_length"("intro") <= 160)),
    CONSTRAINT "posts_partner_name_check" CHECK ((("char_length"("partner_name") >= 1) AND ("char_length"("partner_name") <= 100))),
    CONSTRAINT "posts_partner_url_check" CHECK ((("partner_url" ~ '^https://'::"text") AND ("char_length"("partner_url") <= 300))),
    CONSTRAINT "posts_photo_path_check" CHECK (((("char_length"("photo_path") >= 1) AND ("char_length"("photo_path") <= 300)) AND ("photo_path" !~* '^[a-z][a-z0-9+.-]*:'::"text"))),
    CONSTRAINT "posts_photo_paths_check" CHECK ((("cardinality"("photo_paths") <= 100) AND ("array_to_string"("photo_paths", ' '::"text") !~* '(^| )[a-z][a-z0-9+.-]*:'::"text"))),
    CONSTRAINT "posts_slug_check" CHECK ((("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'::"text") AND ("char_length"("slug") <= 80))),
    CONSTRAINT "posts_thanks_names_check" CHECK (("cardinality"("thanks_names") <= 60)),
    CONSTRAINT "posts_title_check" CHECK (("char_length"("title") <= 150))
);


ALTER TABLE "public"."posts" OWNER TO "postgres";


COMMENT ON TABLE "public"."posts" IS 'The posts of the site. anon reads only published posts, never a draft or an ended partnership, and the status, the address and who published are in no insert or update grant, so only publish_post() sets them and only the nightly end_expired_posts() ends a partnership. A photo never starts with a scheme such as javascript: and a partner''s link always starts with https:// (the checks on photo_path, photo_paths and partner_url), because the site shows them as a picture and a link.';



ALTER TABLE "public"."posts" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."posts_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."programme_items" (
    "id" bigint NOT NULL,
    "event_id" bigint NOT NULL,
    "starts_at" time without time zone NOT NULL,
    "duration_minutes" integer,
    "title" "text" NOT NULL,
    "note" "text",
    "host_member_id" bigint,
    "day" "date",
    "is_staff_only" boolean DEFAULT false NOT NULL,
    CONSTRAINT "programme_items_duration_minutes_check" CHECK ((("duration_minutes" >= 5) AND ("duration_minutes" <= 1440))),
    CONSTRAINT "programme_items_note_check" CHECK ((("char_length"("note") >= 1) AND ("char_length"("note") <= 100))),
    CONSTRAINT "programme_items_title_check" CHECK ((("char_length"("title") >= 1) AND ("char_length"("title") <= 100)))
);


ALTER TABLE "public"."programme_items" OWNER TO "postgres";


COMMENT ON TABLE "public"."programme_items" IS 'The parts of an event''s programme. anon reads the parts for visitors without host_member_id: the site shows the time and what happens, not who runs it; a part only for the staff is read by the event team and the con''s own staff alone.';



ALTER TABLE "public"."programme_items" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."programme_items_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."push_subscriptions" (
    "id" bigint NOT NULL,
    "member_id" bigint DEFAULT "private"."current_member_id"() NOT NULL,
    "endpoint" "text" NOT NULL,
    "p256dh_key" "text" NOT NULL,
    "auth_secret" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."push_subscriptions" OWNER TO "postgres";


COMMENT ON TABLE "public"."push_subscriptions" IS 'A member''s Web Push subscriptions: one per browser or phone that gets their pushes. A member reads, adds and removes only their own; send-push (the secret key) reads them to send a push and removes one the push service reports as gone, and nothing more.';



ALTER TABLE "public"."push_subscriptions" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."push_subscriptions_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."roster_entries" (
    "block_id" bigint NOT NULL,
    "staff_id" bigint NOT NULL,
    "assigned_by" bigint DEFAULT "private"."current_member_id"(),
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."roster_entries" OWNER TO "postgres";


COMMENT ON TABLE "public"."roster_entries" IS 'Who stands in which block. While the event team deals out the roster (is_roster_hidden()), the staff does not read it, and only then does the event team take someone out by hand. There is no insert or update grant, so only the functions of the roster put someone in, each with the con locked and the block kept within the most per block, and choose_blocks() also follows the phase (roster_phase()), so that once the roster is fixed the staff only fills a block up to the fewest.';



CREATE TABLE IF NOT EXISTS "public"."roster_withdrawals" (
    "id" bigint NOT NULL,
    "staff_id" bigint NOT NULL,
    "starts_at" timestamp with time zone NOT NULL,
    "ends_at" timestamp with time zone NOT NULL,
    "reason" "text",
    "status" "public"."withdrawal_status" DEFAULT 'open'::"public"."withdrawal_status" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "decided_at" timestamp with time zone,
    "decided_by" bigint,
    "answer" "text",
    CONSTRAINT "roster_withdrawals_answer_check" CHECK ((("char_length"("answer") >= 1) AND ("char_length"("answer") <= 300))),
    CONSTRAINT "roster_withdrawals_check" CHECK (("ends_at" > "starts_at")),
    CONSTRAINT "roster_withdrawals_reason_check" CHECK (("char_length"("reason") <= 200))
);


ALTER TABLE "public"."roster_withdrawals" OWNER TO "postgres";


COMMENT ON TABLE "public"."roster_withdrawals" IS 'A request from someone on the staff to leave blocks once the roster is fixed, read by who asked and by the event team, who decides. Only request_withdrawal() and decide_withdrawal() write it; who asked may remove their own request.';



ALTER TABLE "public"."roster_withdrawals" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."roster_withdrawals_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."scans" (
    "id" bigint NOT NULL,
    "event_id" bigint NOT NULL,
    "day_id" bigint,
    "member_id" bigint,
    "scanned_by" bigint,
    "scanned_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "is_first_visit" boolean NOT NULL,
    "scanned_on" "date" GENERATED ALWAYS AS ((("scanned_at" AT TIME ZONE 'Europe/Amsterdam'::"text"))::"date") STORED NOT NULL
);


ALTER TABLE "public"."scans" OWNER TO "postgres";


COMMENT ON TABLE "public"."scans" IS 'A member card scanned at a stand, or a visitor counted at a meetup: one visit. The event team and the con''s own staff read the scans of their con and a member reads their own; there is no write grant, so only the functions of the scanner count a visit or take one back.';



ALTER TABLE "public"."scans" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."scans_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."shift_ask_answers" (
    "ask_id" bigint NOT NULL,
    "staff_id" bigint NOT NULL,
    "can_help" boolean,
    "answered_at" timestamp with time zone,
    "read_at" timestamp with time zone
);


ALTER TABLE "public"."shift_ask_answers" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."shift_asks" (
    "id" bigint NOT NULL,
    "block_id" bigint NOT NULL,
    "asked_by" bigint,
    "asked_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "asked_count" integer NOT NULL,
    "filled_by" bigint,
    "filled_at" timestamp with time zone,
    CONSTRAINT "shift_asks_asked_count_check" CHECK (("asked_count" > 0))
);


ALTER TABLE "public"."shift_asks" OWNER TO "postgres";


COMMENT ON TABLE "public"."shift_asks" IS 'An ask from the event team to fill one block. It says who stands where, so someone on the staff who was asked reads it only while the event team is not dealing out the roster; only ask_staff() and the trigger that closes a filled ask write it.';



ALTER TABLE "public"."shift_asks" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."shift_asks_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."signups" (
    "id" bigint NOT NULL,
    "event_id" bigint NOT NULL,
    "member_id" bigint,
    "status" "public"."signup_status" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "offer_expires_at" timestamp with time zone,
    CONSTRAINT "signups_offer_has_deadline" CHECK (((("status")::"text" = 'offered'::"text") = ("offer_expires_at" IS NOT NULL)))
);


ALTER TABLE "public"."signups" OWNER TO "postgres";


COMMENT ON TABLE "public"."signups" IS 'Who signed up for which event: with a spot, with an offer, or on the waiting list. A member reads their own sign-ups and the event team every one (the select policy); anyone else who sees the event counts the list through list_signups(), which leaves out whose sign-up it is. A row never holds the event''s exact address. There is no write grant: sign_up(), cancel_signup() and the functions that move the list write here, with the event locked while they count the spots so the last spot can only go to one member, and forgetting a member or the clean-up a year after the event is over takes rows away or takes their member out.';



ALTER TABLE "public"."signups" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."signups_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."staff" (
    "id" bigint NOT NULL,
    "event_id" bigint NOT NULL,
    "member_id" bigint,
    "name" "text",
    "added_by" bigint DEFAULT "private"."current_member_id"(),
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "staff_check" CHECK (("num_nonnulls"("member_id", "name") = 1)),
    CONSTRAINT "staff_name_check" CHECK ((("char_length"(TRIM(BOTH FROM "name")) >= 1) AND ("char_length"(TRIM(BOTH FROM "name")) <= 60)))
);


ALTER TABLE "public"."staff" OWNER TO "postgres";


COMMENT ON TABLE "public"."staff" IS 'Who helps at a con: a member, or someone without an account as just a name. The event team and the con''s own staff read it (can_see_con()), and of the users only the event team adds and removes people. A row also goes when its member deletes their account or is forgotten, and a year after the con is over.';



CREATE TABLE IF NOT EXISTS "public"."staff_availability" (
    "staff_id" bigint NOT NULL,
    "note" "text",
    "passed_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "staff_availability_note_check" CHECK ((("char_length"("note") >= 1) AND ("char_length"("note") <= 200)))
);


ALTER TABLE "public"."staff_availability" OWNER TO "postgres";


COMMENT ON TABLE "public"."staff_availability" IS 'That someone on the staff passed on when they can come, the moment they did and their line for the event team, read only by them and the event team; the days and hours themselves stand in staff_days, which the con''s own staff also reads. Only pass_availability() adds or changes a row, and a row goes with its staff row.';



CREATE TABLE IF NOT EXISTS "public"."staff_days" (
    "staff_id" bigint NOT NULL,
    "day_id" bigint NOT NULL,
    "can_come" boolean NOT NULL,
    "available_from" time without time zone,
    "available_until" time without time zone,
    CONSTRAINT "staff_days_part_check" CHECK (((("available_from" IS NULL) = ("available_until" IS NULL)) AND ("can_come" OR ("available_from" IS NULL))))
);


ALTER TABLE "public"."staff_days" OWNER TO "postgres";


COMMENT ON TABLE "public"."staff_days" IS 'Whether someone on the staff can come on a day of a con, read by the event team and the con''s own staff. There is no write grant, so only the functions of the roster write it.';



ALTER TABLE "public"."staff" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."staff_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."survey_participants" (
    "survey_id" bigint NOT NULL,
    "member_id" bigint NOT NULL
);


ALTER TABLE "public"."survey_participants" OWNER TO "postgres";


COMMENT ON TABLE "public"."survey_participants" IS 'Who took part in a survey, one row per member, for "once per member", and deliberately nothing else. A member reads only their own rows; nobody reads who else took part, because that list beside the anonymous answers is exactly what must stay apart.';



CREATE TABLE IF NOT EXISTS "public"."survey_responses" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "survey_id" bigint NOT NULL,
    "mode" "public"."survey_fill_mode" NOT NULL,
    "discord_handle" "text",
    "member_id" bigint,
    "answers" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    CONSTRAINT "survey_responses_answers_check" CHECK (("jsonb_typeof"("answers") = 'object'::"text")),
    CONSTRAINT "survey_responses_check" CHECK ((("mode" = 'discord_name'::"public"."survey_fill_mode") OR ("discord_handle" IS NULL))),
    CONSTRAINT "survey_responses_check1" CHECK ((("mode" <> 'discord_name'::"public"."survey_fill_mode") OR ("discord_handle" IS NOT NULL))),
    CONSTRAINT "survey_responses_check2" CHECK ((("mode" = 'account'::"public"."survey_fill_mode") OR ("member_id" IS NULL))),
    CONSTRAINT "survey_responses_discord_handle_check" CHECK ((("char_length"("discord_handle") >= 1) AND ("char_length"("discord_handle") <= 100)))
);


ALTER TABLE "public"."survey_responses" OWNER TO "postgres";


COMMENT ON TABLE "public"."survey_responses" IS 'One filled-in survey. No time on purpose, because a time could be matched with when someone was seen online, and a random id (version 4) that says nothing about when or in which order. A response says how it was filled in and in whose name, so it is read only by Inhoud with edit access and by the member who answered with their account; read access to Inhoud gets the answers only through survey_results() and survey_open_answers(), without names, and there is no write grant: only functions write them, those of the survey and forget_member() and remove_expired_data(), which make a response anonymous when its member is forgotten or a year after the survey''s closing day.';



COMMENT ON COLUMN "public"."survey_responses"."discord_handle" IS 'The Discord name the person typed, for a survey filled in with a Discord name. Only its length is checked (1 to 100 characters), not whose name it is, so it is a name, not proof of who answered.';



ALTER TABLE "public"."surveys" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."surveys_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."warns" (
    "id" bigint NOT NULL,
    "member_id" bigint NOT NULL,
    "colour" "public"."warn_colour" NOT NULL,
    "reason" "text" NOT NULL,
    "given_by" bigint,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "counts_until" timestamp with time zone NOT NULL,
    "is_combined" boolean DEFAULT false NOT NULL,
    "merged_into" bigint,
    "revoked_at" timestamp with time zone,
    "revoked_by" bigint,
    "revoke_reason" "text",
    "discord_message_url" "text",
    CONSTRAINT "warns_check1" CHECK ((("revoked_at" IS NULL) = ("revoke_reason" IS NULL))),
    CONSTRAINT "warns_discord_message_url_check" CHECK (("discord_message_url" ~ '^https://(ptb\.|canary\.)?discord(app)?\.com/channels/'::"text")),
    CONSTRAINT "warns_reason_check" CHECK ((("char_length"("reason") >= 1) AND ("char_length"("reason") <= 200))),
    CONSTRAINT "warns_revoke_reason_check" CHECK ((("char_length"("revoke_reason") >= 1) AND ("char_length"("revoke_reason") <= 200)))
);


ALTER TABLE "public"."warns" OWNER TO "postgres";


COMMENT ON TABLE "public"."warns" IS 'The warns of members, read by whoever may open Leden. There is no write grant: give_warn() and revoke_warn() write them, because a warn takes several steps that must happen together, and a member reads their own through my_warns().';



ALTER TABLE "public"."warns" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."warns_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



ALTER TABLE ONLY "private"."rate_limit_key"
    ADD CONSTRAINT "rate_limit_key_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."audit_log"
    ADD CONSTRAINT "audit_log_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."bans"
    ADD CONSTRAINT "bans_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."blocks"
    ADD CONSTRAINT "blocks_day_id_starts_at_key" UNIQUE ("day_id", "starts_at");



ALTER TABLE ONLY "public"."blocks"
    ADD CONSTRAINT "blocks_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."con_edition_days"
    ADD CONSTRAINT "con_edition_days_event_id_day_key" UNIQUE ("event_id", "day");



ALTER TABLE ONLY "public"."con_edition_days"
    ADD CONSTRAINT "con_edition_days_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."con_editions"
    ADD CONSTRAINT "con_editions_pkey" PRIMARY KEY ("event_id");



ALTER TABLE ONLY "public"."convention_agreements"
    ADD CONSTRAINT "convention_agreements_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."convention_contacts"
    ADD CONSTRAINT "convention_contacts_convention_id_member_id_key" UNIQUE ("convention_id", "member_id");



ALTER TABLE ONLY "public"."convention_contacts"
    ADD CONSTRAINT "convention_contacts_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."convention_documents"
    ADD CONSTRAINT "convention_documents_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."convention_documents"
    ADD CONSTRAINT "convention_documents_storage_path_key" UNIQUE ("storage_path");



ALTER TABLE ONLY "public"."convention_mail_addresses"
    ADD CONSTRAINT "convention_mail_addresses_pkey" PRIMARY KEY ("convention_id", "address");



ALTER TABLE ONLY "public"."convention_practical_parts"
    ADD CONSTRAINT "convention_practical_parts_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."conventions"
    ADD CONSTRAINT "conventions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."costs"
    ADD CONSTRAINT "costs_expense_claim_id_key" UNIQUE ("expense_claim_id");



ALTER TABLE ONLY "public"."costs"
    ADD CONSTRAINT "costs_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."discord_actions"
    ADD CONSTRAINT "discord_actions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."discord_rank_roles"
    ADD CONSTRAINT "discord_rank_roles_pkey" PRIMARY KEY ("discord_role_id");



ALTER TABLE ONLY "public"."edition_practical_parts"
    ADD CONSTRAINT "edition_practical_parts_event_id_convention_part_id_key" UNIQUE ("event_id", "convention_part_id");



ALTER TABLE ONLY "public"."edition_practical_parts"
    ADD CONSTRAINT "edition_practical_parts_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."event_addresses"
    ADD CONSTRAINT "event_addresses_pkey" PRIMARY KEY ("event_id");



ALTER TABLE ONLY "public"."events"
    ADD CONSTRAINT "events_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."events"
    ADD CONSTRAINT "events_slug_key" UNIQUE ("slug");



ALTER TABLE ONLY "public"."expense_claims"
    ADD CONSTRAINT "expense_claims_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."form_messages"
    ADD CONSTRAINT "form_messages_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."incomes"
    ADD CONSTRAINT "incomes_kofi_transaction_id_key" UNIQUE ("kofi_transaction_id");



ALTER TABLE ONLY "public"."incomes"
    ADD CONSTRAINT "incomes_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."kofi_names"
    ADD CONSTRAINT "kofi_names_pkey" PRIMARY KEY ("name");



ALTER TABLE ONLY "public"."late_arrivals"
    ADD CONSTRAINT "late_arrivals_pkey" PRIMARY KEY ("staff_id", "shift_starts_at");



ALTER TABLE ONLY "public"."mail_attachments"
    ADD CONSTRAINT "mail_attachments_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."mail_attachments"
    ADD CONSTRAINT "mail_attachments_storage_path_key" UNIQUE ("storage_path");



ALTER TABLE ONLY "public"."mail_closings"
    ADD CONSTRAINT "mail_closings_member_id_key" UNIQUE ("member_id");



ALTER TABLE ONLY "public"."mail_closings"
    ADD CONSTRAINT "mail_closings_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."mail_conversations"
    ADD CONSTRAINT "mail_conversations_form_message_id_key" UNIQUE ("form_message_id");



ALTER TABLE ONLY "public"."mail_conversations"
    ADD CONSTRAINT "mail_conversations_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."mail_folders"
    ADD CONSTRAINT "mail_folders_mailbox_id_id_key" UNIQUE ("mailbox_id", "id");



ALTER TABLE ONLY "public"."mail_folders"
    ADD CONSTRAINT "mail_folders_mailbox_id_role_key" UNIQUE ("mailbox_id", "role");



ALTER TABLE ONLY "public"."mail_folders"
    ADD CONSTRAINT "mail_folders_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."mail_messages"
    ADD CONSTRAINT "mail_messages_folder_id_imap_uid_key" UNIQUE ("folder_id", "imap_uid");



ALTER TABLE ONLY "public"."mail_messages"
    ADD CONSTRAINT "mail_messages_mailbox_id_message_id_key" UNIQUE ("mailbox_id", "message_id");



ALTER TABLE ONLY "public"."mail_messages"
    ADD CONSTRAINT "mail_messages_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."mail_server_removals"
    ADD CONSTRAINT "mail_server_removals_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."mailbox_holders"
    ADD CONSTRAINT "mailbox_holders_pkey" PRIMARY KEY ("mailbox_id", "member_id");



ALTER TABLE ONLY "public"."mailboxes"
    ADD CONSTRAINT "mailboxes_address_key" UNIQUE ("address");



ALTER TABLE ONLY "public"."mailboxes"
    ADD CONSTRAINT "mailboxes_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."media"
    ADD CONSTRAINT "media_path_key" UNIQUE ("path");



ALTER TABLE ONLY "public"."media"
    ADD CONSTRAINT "media_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."member_internal_roles"
    ADD CONSTRAINT "member_internal_roles_pkey" PRIMARY KEY ("member_id", "internal_role");



ALTER TABLE ONLY "public"."member_links"
    ADD CONSTRAINT "member_links_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."member_notes"
    ADD CONSTRAINT "member_notes_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."members"
    ADD CONSTRAINT "members_auth_user_id_key" UNIQUE ("auth_user_id");



ALTER TABLE ONLY "public"."members"
    ADD CONSTRAINT "members_card_token_key" UNIQUE ("card_token");



ALTER TABLE ONLY "public"."members"
    ADD CONSTRAINT "members_discord_id_key" UNIQUE ("discord_id");



ALTER TABLE ONLY "public"."members"
    ADD CONSTRAINT "members_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."module_access"
    ADD CONSTRAINT "module_access_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."module_access"
    ADD CONSTRAINT "module_access_rank_internal_role_module_key" UNIQUE NULLS NOT DISTINCT ("rank", "internal_role", "module");



ALTER TABLE ONLY "public"."money_years"
    ADD CONSTRAINT "money_years_pkey" PRIMARY KEY ("year");



ALTER TABLE ONLY "public"."notification_preferences"
    ADD CONSTRAINT "notification_preferences_pkey" PRIMARY KEY ("member_id", "kind");



ALTER TABLE ONLY "public"."notifications"
    ADD CONSTRAINT "notifications_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."packing_list"
    ADD CONSTRAINT "packing_list_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."packing_nights"
    ADD CONSTRAINT "packing_nights_pkey" PRIMARY KEY ("item_id", "day_id");



ALTER TABLE ONLY "public"."page_versions"
    ADD CONSTRAINT "page_versions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."pages"
    ADD CONSTRAINT "pages_path_key" UNIQUE ("path");



ALTER TABLE ONLY "public"."pages"
    ADD CONSTRAINT "pages_pkey" PRIMARY KEY ("id");



ALTER TABLE "public"."pictionary_anime"
    ADD CONSTRAINT "pictionary_anime_hint_texts_short" CHECK ("private"."are_pictionary_hint_texts_short"("hints")) NOT VALID;



ALTER TABLE ONLY "public"."pictionary_anime"
    ADD CONSTRAINT "pictionary_anime_pkey" PRIMARY KEY ("mal_id");



ALTER TABLE ONLY "public"."post_partnerships"
    ADD CONSTRAINT "post_partnerships_income_id_key" UNIQUE ("income_id");



ALTER TABLE ONLY "public"."post_partnerships"
    ADD CONSTRAINT "post_partnerships_pkey" PRIMARY KEY ("post_id");



ALTER TABLE ONLY "public"."posts"
    ADD CONSTRAINT "posts_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."posts"
    ADD CONSTRAINT "posts_slug_key" UNIQUE ("slug");



ALTER TABLE ONLY "public"."programme_items"
    ADD CONSTRAINT "programme_items_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."push_subscriptions"
    ADD CONSTRAINT "push_subscriptions_endpoint_key" UNIQUE ("endpoint");



ALTER TABLE ONLY "public"."push_subscriptions"
    ADD CONSTRAINT "push_subscriptions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."roster_entries"
    ADD CONSTRAINT "roster_entries_pkey" PRIMARY KEY ("block_id", "staff_id");



ALTER TABLE ONLY "public"."roster_withdrawals"
    ADD CONSTRAINT "roster_withdrawals_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."scans"
    ADD CONSTRAINT "scans_event_id_scanned_on_member_id_key" UNIQUE ("event_id", "scanned_on", "member_id");



ALTER TABLE ONLY "public"."scans"
    ADD CONSTRAINT "scans_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."shift_ask_answers"
    ADD CONSTRAINT "shift_ask_answers_pkey" PRIMARY KEY ("ask_id", "staff_id");



ALTER TABLE ONLY "public"."shift_asks"
    ADD CONSTRAINT "shift_asks_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."signups"
    ADD CONSTRAINT "signups_event_id_member_id_key" UNIQUE ("event_id", "member_id");



ALTER TABLE ONLY "public"."signups"
    ADD CONSTRAINT "signups_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."staff_availability"
    ADD CONSTRAINT "staff_availability_pkey" PRIMARY KEY ("staff_id");



ALTER TABLE ONLY "public"."staff_days"
    ADD CONSTRAINT "staff_days_pkey" PRIMARY KEY ("staff_id", "day_id");



ALTER TABLE ONLY "public"."staff"
    ADD CONSTRAINT "staff_event_id_member_id_key" UNIQUE ("event_id", "member_id");



ALTER TABLE ONLY "public"."staff"
    ADD CONSTRAINT "staff_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."survey_participants"
    ADD CONSTRAINT "survey_participants_pkey" PRIMARY KEY ("survey_id", "member_id");



ALTER TABLE ONLY "public"."survey_responses"
    ADD CONSTRAINT "survey_responses_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."survey_responses"
    ADD CONSTRAINT "survey_responses_survey_id_member_id_key" UNIQUE ("survey_id", "member_id");



ALTER TABLE ONLY "public"."surveys"
    ADD CONSTRAINT "surveys_event_id_key" UNIQUE ("event_id");



ALTER TABLE ONLY "public"."surveys"
    ADD CONSTRAINT "surveys_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."warns"
    ADD CONSTRAINT "warns_pkey" PRIMARY KEY ("id");



CREATE INDEX "form_submissions_by_ip_hash_created_at_idx" ON "private"."form_submissions_by_ip" USING "btree" ("ip_hash", "created_at");



CREATE INDEX "survey_answers_by_ip_survey_id_ip_hash_idx" ON "private"."survey_answers_by_ip" USING "btree" ("survey_id", "ip_hash", "created_at");



CREATE INDEX "bans_banned_by_idx" ON "public"."bans" USING "btree" ("banned_by");



CREATE INDEX "bans_member_id_idx" ON "public"."bans" USING "btree" ("member_id");



CREATE UNIQUE INDEX "bans_one_standing_per_member_idx" ON "public"."bans" USING "btree" ("member_id") WHERE ("lifted_at" IS NULL);



CREATE INDEX "con_editions_convention_id_idx" ON "public"."con_editions" USING "btree" ("convention_id");



CREATE INDEX "convention_agreements_convention_id_idx" ON "public"."convention_agreements" USING "btree" ("convention_id", "created_at" DESC);



CREATE INDEX "convention_agreements_written_by_idx" ON "public"."convention_agreements" USING "btree" ("written_by");



CREATE INDEX "convention_contacts_added_by_idx" ON "public"."convention_contacts" USING "btree" ("added_by");



CREATE INDEX "convention_contacts_member_id_idx" ON "public"."convention_contacts" USING "btree" ("member_id");



CREATE INDEX "convention_documents_event_id_idx" ON "public"."convention_documents" USING "btree" ("event_id");



CREATE INDEX "convention_documents_uploaded_by_idx" ON "public"."convention_documents" USING "btree" ("uploaded_by");



CREATE INDEX "convention_practical_parts_convention_id_idx" ON "public"."convention_practical_parts" USING "btree" ("convention_id", "position");



CREATE INDEX "convention_practical_parts_updated_by_idx" ON "public"."convention_practical_parts" USING "btree" ("updated_by");



CREATE INDEX "conventions_contact_member_id_idx" ON "public"."conventions" USING "btree" ("contact_member_id");



CREATE UNIQUE INDEX "conventions_name_idx" ON "public"."conventions" USING "btree" ("lower"("name"));



CREATE INDEX "costs_created_by_idx" ON "public"."costs" USING "btree" ("created_by");



CREATE INDEX "costs_event_id_idx" ON "public"."costs" USING "btree" ("event_id");



CREATE INDEX "costs_spent_on_idx" ON "public"."costs" USING "btree" ("spent_on" DESC);



CREATE INDEX "discord_actions_ban_id_idx" ON "public"."discord_actions" USING "btree" ("ban_id");



CREATE INDEX "discord_actions_open_idx" ON "public"."discord_actions" USING "btree" ("created_at") WHERE ("done_at" IS NULL);



CREATE INDEX "discord_actions_warn_id_idx" ON "public"."discord_actions" USING "btree" ("warn_id");



CREATE INDEX "edition_practical_parts_convention_part_id_idx" ON "public"."edition_practical_parts" USING "btree" ("convention_part_id");



CREATE INDEX "edition_practical_parts_event_id_idx" ON "public"."edition_practical_parts" USING "btree" ("event_id", "position");



CREATE INDEX "edition_practical_parts_updated_by_idx" ON "public"."edition_practical_parts" USING "btree" ("updated_by");



CREATE INDEX "events_created_by_idx" ON "public"."events" USING "btree" ("created_by");



CREATE INDEX "events_starts_at_idx" ON "public"."events" USING "btree" ("starts_at");



CREATE INDEX "expense_claims_decided_by_idx" ON "public"."expense_claims" USING "btree" ("decided_by");



CREATE INDEX "expense_claims_event_id_idx" ON "public"."expense_claims" USING "btree" ("event_id");



CREATE INDEX "expense_claims_member_id_idx" ON "public"."expense_claims" USING "btree" ("member_id", "submitted_at" DESC);



CREATE INDEX "expense_claims_paid_by_idx" ON "public"."expense_claims" USING "btree" ("paid_by");



CREATE INDEX "expense_claims_status_idx" ON "public"."expense_claims" USING "btree" ("status", "submitted_at");



CREATE INDEX "form_messages_created_at_idx" ON "public"."form_messages" USING "btree" ("created_at" DESC);



CREATE INDEX "form_messages_email_created_at_idx" ON "public"."form_messages" USING "btree" ("email", "created_at");



CREATE INDEX "incomes_created_by_idx" ON "public"."incomes" USING "btree" ("created_by");



CREATE INDEX "incomes_event_id_idx" ON "public"."incomes" USING "btree" ("event_id");



CREATE INDEX "incomes_kofi_source_idx" ON "public"."incomes" USING "btree" ("source") WHERE ("kind" = 'kofi'::"public"."income_kind");



CREATE INDEX "incomes_received_on_idx" ON "public"."incomes" USING "btree" ("received_on" DESC);



CREATE INDEX "kofi_names_linked_by_idx" ON "public"."kofi_names" USING "btree" ("linked_by");



CREATE INDEX "kofi_names_member_id_idx" ON "public"."kofi_names" USING "btree" ("member_id");



CREATE INDEX "mail_attachments_mail_message_id_idx" ON "public"."mail_attachments" USING "btree" ("mail_message_id");



CREATE UNIQUE INDEX "mail_closings_one_for_everyone" ON "public"."mail_closings" USING "btree" ((true)) WHERE ("member_id" IS NULL);



CREATE INDEX "mail_conversations_mailbox_id_idx" ON "public"."mail_conversations" USING "btree" ("mailbox_id", "last_message_at" DESC);



CREATE INDEX "mail_messages_conversation_id_idx" ON "public"."mail_messages" USING "btree" ("conversation_id", "sent_or_received_at");



CREATE INDEX "mail_messages_form_message_id_idx" ON "public"."mail_messages" USING "btree" ("form_message_id");



CREATE INDEX "mail_messages_inbox_idx" ON "public"."mail_messages" USING "btree" ("direction", "sent_or_received_at" DESC);



CREATE INDEX "mail_messages_reply_to_mail_id_idx" ON "public"."mail_messages" USING "btree" ("reply_to_mail_id");



CREATE INDEX "mail_messages_sent_by_idx" ON "public"."mail_messages" USING "btree" ("sent_by");



CREATE INDEX "mail_messages_waiting_idx" ON "public"."mail_messages" USING "btree" ("created_at") WHERE (("direction" = 'out'::"public"."mail_direction") AND ("sent_at" IS NULL));



CREATE INDEX "mailbox_holders_member_id_idx" ON "public"."mailbox_holders" USING "btree" ("member_id");



CREATE INDEX "media_created_at_idx" ON "public"."media" USING "btree" ("created_at" DESC);



CREATE INDEX "media_event_id_idx" ON "public"."media" USING "btree" ("event_id");



CREATE INDEX "media_uploaded_by_idx" ON "public"."media" USING "btree" ("uploaded_by");



CREATE INDEX "member_internal_roles_granted_by_idx" ON "public"."member_internal_roles" USING "btree" ("granted_by");



CREATE INDEX "member_links_added_by_idx" ON "public"."member_links" USING "btree" ("added_by");



CREATE INDEX "member_links_member_id_idx" ON "public"."member_links" USING "btree" ("member_id");



CREATE INDEX "member_links_other_member_id_idx" ON "public"."member_links" USING "btree" ("other_member_id");



CREATE INDEX "member_notes_archived_by_idx" ON "public"."member_notes" USING "btree" ("archived_by");



CREATE INDEX "member_notes_member_id_idx" ON "public"."member_notes" USING "btree" ("member_id");



CREATE INDEX "member_notes_written_by_idx" ON "public"."member_notes" USING "btree" ("written_by");



CREATE INDEX "money_years_updated_by_idx" ON "public"."money_years" USING "btree" ("updated_by");



CREATE INDEX "notifications_event_id_idx" ON "public"."notifications" USING "btree" ("event_id");



CREATE INDEX "notifications_member_id_created_at_idx" ON "public"."notifications" USING "btree" ("member_id", "created_at" DESC);



CREATE INDEX "packing_list_event_id_idx" ON "public"."packing_list" USING "btree" ("event_id");



CREATE INDEX "packing_list_staff_id_idx" ON "public"."packing_list" USING "btree" ("staff_id");



CREATE INDEX "packing_nights_day_id_idx" ON "public"."packing_nights" USING "btree" ("day_id");



CREATE INDEX "packing_nights_staff_id_idx" ON "public"."packing_nights" USING "btree" ("staff_id");



CREATE INDEX "page_versions_decided_by_idx" ON "public"."page_versions" USING "btree" ("decided_by");



CREATE INDEX "page_versions_edited_by_idx" ON "public"."page_versions" USING "btree" ("edited_by");



CREATE UNIQUE INDEX "page_versions_one_open_idx" ON "public"."page_versions" USING "btree" ("page_id") WHERE ("status" = ANY (ARRAY['draft'::"public"."page_version_status", 'waiting'::"public"."page_version_status", 'returned'::"public"."page_version_status"]));



CREATE INDEX "page_versions_page_id_idx" ON "public"."page_versions" USING "btree" ("page_id");



CREATE INDEX "page_versions_sent_by_idx" ON "public"."page_versions" USING "btree" ("sent_by");



CREATE INDEX "pages_created_by_idx" ON "public"."pages" USING "btree" ("created_by");



CREATE INDEX "pages_live_version_id_idx" ON "public"."pages" USING "btree" ("live_version_id");



CREATE INDEX "posts_created_by_idx" ON "public"."posts" USING "btree" ("created_by");



CREATE INDEX "posts_event_id_idx" ON "public"."posts" USING "btree" ("event_id");



CREATE INDEX "posts_published_by_idx" ON "public"."posts" USING "btree" ("published_by");



CREATE INDEX "posts_status_published_at_idx" ON "public"."posts" USING "btree" ("status", "published_at" DESC);



CREATE INDEX "programme_items_event_id_idx" ON "public"."programme_items" USING "btree" ("event_id", "starts_at");



CREATE INDEX "programme_items_host_member_id_idx" ON "public"."programme_items" USING "btree" ("host_member_id");



CREATE INDEX "push_subscriptions_member_id_idx" ON "public"."push_subscriptions" USING "btree" ("member_id");



CREATE INDEX "roster_entries_assigned_by_idx" ON "public"."roster_entries" USING "btree" ("assigned_by");



CREATE INDEX "roster_entries_staff_id_idx" ON "public"."roster_entries" USING "btree" ("staff_id");



CREATE INDEX "roster_withdrawals_decided_by_idx" ON "public"."roster_withdrawals" USING "btree" ("decided_by");



CREATE INDEX "roster_withdrawals_staff_id_idx" ON "public"."roster_withdrawals" USING "btree" ("staff_id");



CREATE INDEX "scans_day_id_idx" ON "public"."scans" USING "btree" ("day_id");



CREATE INDEX "scans_event_id_scanned_at_idx" ON "public"."scans" USING "btree" ("event_id", "scanned_at");



CREATE INDEX "scans_member_id_idx" ON "public"."scans" USING "btree" ("member_id");



CREATE INDEX "scans_scanned_by_idx" ON "public"."scans" USING "btree" ("scanned_by");



CREATE INDEX "shift_ask_answers_staff_id_idx" ON "public"."shift_ask_answers" USING "btree" ("staff_id");



CREATE INDEX "shift_asks_block_id_idx" ON "public"."shift_asks" USING "btree" ("block_id");



CREATE UNIQUE INDEX "shift_asks_one_open_per_block" ON "public"."shift_asks" USING "btree" ("block_id") WHERE ("filled_at" IS NULL);



CREATE INDEX "signups_event_id_status_idx" ON "public"."signups" USING "btree" ("event_id", "status", "created_at");



CREATE INDEX "signups_member_id_idx" ON "public"."signups" USING "btree" ("member_id");



CREATE INDEX "signups_offer_expires_at_idx" ON "public"."signups" USING "btree" ("offer_expires_at") WHERE ("offer_expires_at" IS NOT NULL);



CREATE INDEX "staff_added_by_idx" ON "public"."staff" USING "btree" ("added_by");



CREATE INDEX "staff_days_day_id_idx" ON "public"."staff_days" USING "btree" ("day_id");



CREATE INDEX "staff_member_id_idx" ON "public"."staff" USING "btree" ("member_id");



CREATE INDEX "survey_participants_member_id_idx" ON "public"."survey_participants" USING "btree" ("member_id");



CREATE INDEX "survey_responses_member_id_idx" ON "public"."survey_responses" USING "btree" ("member_id");



CREATE INDEX "surveys_created_by_idx" ON "public"."surveys" USING "btree" ("created_by");



CREATE INDEX "surveys_sent_by_idx" ON "public"."surveys" USING "btree" ("sent_by");



CREATE INDEX "warns_given_by_idx" ON "public"."warns" USING "btree" ("given_by");



CREATE INDEX "warns_member_id_idx" ON "public"."warns" USING "btree" ("member_id");



CREATE INDEX "warns_merged_into_idx" ON "public"."warns" USING "btree" ("merged_into");



CREATE INDEX "warns_revoked_by_idx" ON "public"."warns" USING "btree" ("revoked_by");



CREATE OR REPLACE TRIGGER "cancel_signups_of_deleted_account" AFTER UPDATE OF "auth_user_id" ON "public"."members" FOR EACH ROW WHEN ((("old"."auth_user_id" IS NOT NULL) AND ("new"."auth_user_id" IS NULL))) EXECUTE FUNCTION "private"."cancel_signups_of_deleted_account"();



CREATE OR REPLACE TRIGGER "check_page_version_change" BEFORE INSERT OR UPDATE OF "blocks", "title", "path", "description", "share_image_path", "is_visible", "navigation", "footer", "active_menu_url" ON "public"."page_versions" FOR EACH ROW EXECUTE FUNCTION "private"."check_page_version_change"();



CREATE OR REPLACE TRIGGER "clear_bank_details_of_deleted_account" AFTER UPDATE OF "auth_user_id" ON "public"."members" FOR EACH ROW WHEN ((("old"."auth_user_id" IS NOT NULL) AND ("new"."auth_user_id" IS NULL))) EXECUTE FUNCTION "private"."clear_bank_details_of_deleted_account"();



CREATE OR REPLACE TRIGGER "close_filled_ask" AFTER INSERT ON "public"."roster_entries" FOR EACH ROW EXECUTE FUNCTION "private"."close_filled_ask"();



CREATE OR REPLACE TRIGGER "create_con_edition" AFTER INSERT ON "public"."events" FOR EACH ROW WHEN (("new"."kind" = 'con'::"public"."event_kind")) EXECUTE FUNCTION "private"."create_con_edition"();



CREATE OR REPLACE TRIGGER "deploy_after_page_delete" AFTER DELETE ON "public"."pages" FOR EACH STATEMENT EXECUTE FUNCTION "private"."deploy_after_page_delete"();



CREATE OR REPLACE TRIGGER "fill_spots_after_new_limit" AFTER UPDATE OF "signup_limit" ON "public"."events" FOR EACH ROW EXECUTE FUNCTION "private"."fill_spots_after_new_limit"();



CREATE OR REPLACE TRIGGER "keep_con_day_in_use" BEFORE DELETE ON "public"."con_edition_days" FOR EACH ROW EXECUTE FUNCTION "private"."keep_con_day_in_use"();



CREATE OR REPLACE TRIGGER "keep_deleted_member_without_rank" BEFORE UPDATE OF "rank", "deleted_at" ON "public"."members" FOR EACH ROW WHEN (("new"."deleted_at" IS NOT NULL)) EXECUTE FUNCTION "private"."keep_deleted_member_without_rank"();



CREATE OR REPLACE TRIGGER "keep_own_manage_access" BEFORE DELETE ON "public"."member_internal_roles" FOR EACH ROW EXECUTE FUNCTION "private"."keep_own_manage_access"();



CREATE OR REPLACE TRIGGER "keep_roster_way_in_use" BEFORE UPDATE OF "team_fills_roster" ON "public"."con_editions" FOR EACH ROW WHEN (("old"."team_fills_roster" IS DISTINCT FROM "new"."team_fills_roster")) EXECUTE FUNCTION "private"."keep_roster_way_in_use"();



CREATE OR REPLACE TRIGGER "limit_convention_mail_addresses" BEFORE INSERT ON "public"."convention_mail_addresses" FOR EACH ROW EXECUTE FUNCTION "private"."limit_convention_mail_addresses"();



CREATE OR REPLACE TRIGGER "log_event_published" AFTER INSERT OR UPDATE OF "status" ON "public"."events" FOR EACH ROW EXECUTE FUNCTION "private"."log_event_published"();



CREATE OR REPLACE TRIGGER "log_expense_claim_paid" AFTER UPDATE OF "status" ON "public"."expense_claims" FOR EACH ROW EXECUTE FUNCTION "private"."log_expense_claim_paid"();



CREATE OR REPLACE TRIGGER "log_internal_role_change" AFTER INSERT OR DELETE ON "public"."member_internal_roles" FOR EACH ROW EXECUTE FUNCTION "private"."log_internal_role_change"();



CREATE OR REPLACE TRIGGER "log_moderation_step" AFTER INSERT OR UPDATE ON "public"."bans" FOR EACH ROW EXECUTE FUNCTION "private"."log_moderation_step"();



CREATE OR REPLACE TRIGGER "log_moderation_step" AFTER INSERT OR DELETE ON "public"."member_links" FOR EACH ROW EXECUTE FUNCTION "private"."log_moderation_step"();



CREATE OR REPLACE TRIGGER "log_moderation_step" AFTER INSERT ON "public"."member_notes" FOR EACH ROW EXECUTE FUNCTION "private"."log_moderation_step"();



CREATE OR REPLACE TRIGGER "log_moderation_step" AFTER INSERT OR UPDATE ON "public"."warns" FOR EACH ROW EXECUTE FUNCTION "private"."log_moderation_step"();



CREATE OR REPLACE TRIGGER "log_module_access_change" AFTER UPDATE ON "public"."module_access" FOR EACH ROW EXECUTE FUNCTION "private"."log_module_access_change"();



CREATE OR REPLACE TRIGGER "log_note_removed" AFTER DELETE OR UPDATE ON "public"."member_notes" FOR EACH ROW EXECUTE FUNCTION "private"."log_note_removed"();



CREATE OR REPLACE TRIGGER "log_page_version_approved" AFTER UPDATE OF "status" ON "public"."page_versions" FOR EACH ROW EXECUTE FUNCTION "private"."log_page_version_approved"();



CREATE OR REPLACE TRIGGER "log_post_published" AFTER INSERT OR UPDATE OF "status" ON "public"."posts" FOR EACH ROW EXECUTE FUNCTION "private"."log_post_published"();



CREATE OR REPLACE TRIGGER "log_survey_sent" AFTER UPDATE OF "status" ON "public"."surveys" FOR EACH ROW EXECUTE FUNCTION "private"."log_survey_sent"();



CREATE OR REPLACE TRIGGER "notify_changed_address" AFTER UPDATE OF "address" ON "public"."event_addresses" FOR EACH ROW EXECUTE FUNCTION "private"."notify_changed_address"();



CREATE OR REPLACE TRIGGER "notify_changed_event" AFTER UPDATE OF "starts_at", "ends_at", "place" ON "public"."events" FOR EACH ROW EXECUTE FUNCTION "private"."notify_changed_event"();



CREATE OR REPLACE TRIGGER "notify_event_full" AFTER INSERT OR UPDATE OF "status" ON "public"."signups" FOR EACH ROW EXECUTE FUNCTION "private"."notify_event_full"();



CREATE OR REPLACE TRIGGER "notify_internal_role_given" AFTER INSERT ON "public"."member_internal_roles" FOR EACH ROW EXECUTE FUNCTION "private"."notify_internal_role_given"();



CREATE OR REPLACE TRIGGER "notify_new_expense_claim" AFTER INSERT ON "public"."expense_claims" FOR EACH ROW EXECUTE FUNCTION "private"."notify_new_expense_claim"();



CREATE OR REPLACE TRIGGER "notify_new_form" AFTER INSERT ON "public"."form_messages" FOR EACH ROW EXECUTE FUNCTION "private"."notify_new_form"();



CREATE OR REPLACE TRIGGER "notify_new_mail" AFTER INSERT ON "public"."mail_messages" FOR EACH ROW WHEN (("new"."direction" = 'in'::"public"."mail_direction")) EXECUTE FUNCTION "private"."notify_new_mail"();



CREATE OR REPLACE TRIGGER "notify_new_staff" AFTER INSERT ON "public"."staff" FOR EACH ROW EXECUTE FUNCTION "private"."notify_new_staff"();



CREATE OR REPLACE TRIGGER "notify_published_event" AFTER INSERT OR UPDATE OF "status" ON "public"."events" FOR EACH ROW EXECUTE FUNCTION "private"."notify_published_event"();



CREATE OR REPLACE TRIGGER "notify_staff_of_published_con" AFTER UPDATE OF "status" ON "public"."events" FOR EACH ROW WHEN ((("new"."kind" = 'con'::"public"."event_kind") AND ("new"."status" = 'published'::"public"."event_status") AND ("old"."status" IS DISTINCT FROM "new"."status"))) EXECUTE FUNCTION "private"."notify_staff_of_published_con"();



CREATE OR REPLACE TRIGGER "protect_fixed_access_cells" BEFORE INSERT OR DELETE OR UPDATE ON "public"."module_access" FOR EACH ROW EXECUTE FUNCTION "private"."protect_fixed_access_cells"();



CREATE OR REPLACE TRIGGER "put_mail_in_conversation" BEFORE INSERT ON "public"."mail_messages" FOR EACH ROW WHEN (("new"."direction" = 'in'::"public"."mail_direction")) EXECUTE FUNCTION "private"."put_mail_in_conversation"();



CREATE OR REPLACE TRIGGER "queue_mail_server_removal" AFTER DELETE ON "public"."mail_messages" FOR EACH ROW EXECUTE FUNCTION "private"."queue_mail_server_removal"();



CREATE OR REPLACE TRIGGER "read_form_replies" AFTER UPDATE OF "read_at" ON "public"."form_messages" FOR EACH ROW WHEN ((("old"."read_at" IS NULL) AND ("new"."read_at" IS NOT NULL))) EXECUTE FUNCTION "private"."read_form_replies"();



CREATE OR REPLACE TRIGGER "refuse_audit_log_change" BEFORE DELETE OR UPDATE ON "public"."audit_log" FOR EACH ROW EXECUTE FUNCTION "private"."refuse_audit_log_change"();



CREATE OR REPLACE TRIGGER "refuse_audit_log_truncate" BEFORE TRUNCATE ON "public"."audit_log" FOR EACH STATEMENT EXECUTE FUNCTION "private"."refuse_audit_log_change"();



CREATE OR REPLACE TRIGGER "refuse_removing_used_media" BEFORE DELETE ON "public"."media" FOR EACH ROW EXECUTE FUNCTION "private"."refuse_removing_used_media"();



CREATE OR REPLACE TRIGGER "refuse_thank_you_wall_without_support" BEFORE UPDATE OF "show_on_thank_you_wall" ON "public"."members" FOR EACH ROW WHEN (("new"."show_on_thank_you_wall" AND (NOT "old"."show_on_thank_you_wall"))) EXECUTE FUNCTION "private"."refuse_thank_you_wall_without_support"();



CREATE OR REPLACE TRIGGER "remove_convention_documents" BEFORE DELETE ON "public"."conventions" FOR EACH ROW EXECUTE FUNCTION "private"."remove_convention_documents"();



CREATE OR REPLACE TRIGGER "request_mail_sync_for_new_answer" AFTER INSERT ON "public"."mail_messages" FOR EACH ROW WHEN ((("new"."direction" = 'out'::"public"."mail_direction") AND ("new"."sent_at" IS NULL) AND ("new"."send_error" IS NULL))) EXECUTE FUNCTION "private"."request_mail_sync_for_answer"();



CREATE OR REPLACE TRIGGER "request_mail_sync_for_resent_answer" AFTER UPDATE OF "send_error" ON "public"."mail_messages" FOR EACH ROW WHEN ((("new"."direction" = 'out'::"public"."mail_direction") AND ("new"."sent_at" IS NULL) AND ("old"."send_error" IS NOT NULL) AND ("new"."send_error" IS NULL))) EXECUTE FUNCTION "private"."request_mail_sync_for_answer"();



CREATE OR REPLACE TRIGGER "send_push_for_notification" AFTER INSERT ON "public"."notifications" FOR EACH ROW EXECUTE FUNCTION "private"."send_push_for_notification"();



CREATE OR REPLACE TRIGGER "set_mail_topic" BEFORE INSERT OR UPDATE OF "subject" ON "public"."mail_messages" FOR EACH ROW EXECUTE FUNCTION "private"."set_mail_topic"();



CREATE OR REPLACE TRIGGER "tell_moved_part" AFTER UPDATE OF "day", "starts_at", "duration_minutes" ON "public"."programme_items" FOR EACH ROW WHEN ((("old"."day" IS DISTINCT FROM "new"."day") OR ("old"."starts_at" IS DISTINCT FROM "new"."starts_at") OR ("old"."duration_minutes" IS DISTINCT FROM "new"."duration_minutes"))) EXECUTE FUNCTION "private"."tell_moved_part"();



CREATE OR REPLACE TRIGGER "touch_post" BEFORE UPDATE ON "public"."posts" FOR EACH ROW EXECUTE FUNCTION "private"."touch_post"();



CREATE OR REPLACE TRIGGER "touch_practical_part" BEFORE UPDATE ON "public"."convention_practical_parts" FOR EACH ROW EXECUTE FUNCTION "private"."touch_practical_part"();



CREATE OR REPLACE TRIGGER "update_mail_conversation" AFTER INSERT ON "public"."mail_messages" FOR EACH ROW EXECUTE FUNCTION "private"."update_mail_conversation"();



ALTER TABLE ONLY "private"."survey_answers_by_ip"
    ADD CONSTRAINT "survey_answers_by_ip_survey_id_fkey" FOREIGN KEY ("survey_id") REFERENCES "public"."surveys"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."bans"
    ADD CONSTRAINT "bans_banned_by_fkey" FOREIGN KEY ("banned_by") REFERENCES "public"."members"("id");



ALTER TABLE ONLY "public"."bans"
    ADD CONSTRAINT "bans_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id");



ALTER TABLE ONLY "public"."blocks"
    ADD CONSTRAINT "blocks_day_id_fkey" FOREIGN KEY ("day_id") REFERENCES "public"."con_edition_days"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."con_edition_days"
    ADD CONSTRAINT "con_edition_days_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."con_editions"
    ADD CONSTRAINT "con_editions_convention_id_fkey" FOREIGN KEY ("convention_id") REFERENCES "public"."conventions"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."con_editions"
    ADD CONSTRAINT "con_editions_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."convention_agreements"
    ADD CONSTRAINT "convention_agreements_convention_id_fkey" FOREIGN KEY ("convention_id") REFERENCES "public"."conventions"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."convention_agreements"
    ADD CONSTRAINT "convention_agreements_written_by_fkey" FOREIGN KEY ("written_by") REFERENCES "public"."members"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."convention_contacts"
    ADD CONSTRAINT "convention_contacts_added_by_fkey" FOREIGN KEY ("added_by") REFERENCES "public"."members"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."convention_contacts"
    ADD CONSTRAINT "convention_contacts_convention_id_fkey" FOREIGN KEY ("convention_id") REFERENCES "public"."conventions"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."convention_contacts"
    ADD CONSTRAINT "convention_contacts_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."convention_documents"
    ADD CONSTRAINT "convention_documents_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "public"."con_editions"("event_id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."convention_documents"
    ADD CONSTRAINT "convention_documents_uploaded_by_fkey" FOREIGN KEY ("uploaded_by") REFERENCES "public"."members"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."convention_mail_addresses"
    ADD CONSTRAINT "convention_mail_addresses_convention_id_fkey" FOREIGN KEY ("convention_id") REFERENCES "public"."conventions"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."convention_practical_parts"
    ADD CONSTRAINT "convention_practical_parts_convention_id_fkey" FOREIGN KEY ("convention_id") REFERENCES "public"."conventions"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."convention_practical_parts"
    ADD CONSTRAINT "convention_practical_parts_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "public"."members"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."conventions"
    ADD CONSTRAINT "conventions_contact_member_id_fkey" FOREIGN KEY ("contact_member_id") REFERENCES "public"."members"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."costs"
    ADD CONSTRAINT "costs_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."members"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."costs"
    ADD CONSTRAINT "costs_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."costs"
    ADD CONSTRAINT "costs_expense_claim_id_fkey" FOREIGN KEY ("expense_claim_id") REFERENCES "public"."expense_claims"("id");



ALTER TABLE ONLY "public"."discord_actions"
    ADD CONSTRAINT "discord_actions_ban_id_fkey" FOREIGN KEY ("ban_id") REFERENCES "public"."bans"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."discord_actions"
    ADD CONSTRAINT "discord_actions_warn_id_fkey" FOREIGN KEY ("warn_id") REFERENCES "public"."warns"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."edition_practical_parts"
    ADD CONSTRAINT "edition_practical_parts_convention_part_id_fkey" FOREIGN KEY ("convention_part_id") REFERENCES "public"."convention_practical_parts"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."edition_practical_parts"
    ADD CONSTRAINT "edition_practical_parts_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."edition_practical_parts"
    ADD CONSTRAINT "edition_practical_parts_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "public"."members"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."event_addresses"
    ADD CONSTRAINT "event_addresses_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."events"
    ADD CONSTRAINT "events_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."members"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."expense_claims"
    ADD CONSTRAINT "expense_claims_decided_by_fkey" FOREIGN KEY ("decided_by") REFERENCES "public"."members"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."expense_claims"
    ADD CONSTRAINT "expense_claims_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."expense_claims"
    ADD CONSTRAINT "expense_claims_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id");



ALTER TABLE ONLY "public"."expense_claims"
    ADD CONSTRAINT "expense_claims_paid_by_fkey" FOREIGN KEY ("paid_by") REFERENCES "public"."members"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."incomes"
    ADD CONSTRAINT "incomes_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."members"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."incomes"
    ADD CONSTRAINT "incomes_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."kofi_names"
    ADD CONSTRAINT "kofi_names_linked_by_fkey" FOREIGN KEY ("linked_by") REFERENCES "public"."members"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."kofi_names"
    ADD CONSTRAINT "kofi_names_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id");



ALTER TABLE ONLY "public"."late_arrivals"
    ADD CONSTRAINT "late_arrivals_staff_id_fkey" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."mail_attachments"
    ADD CONSTRAINT "mail_attachments_mail_message_id_fkey" FOREIGN KEY ("mail_message_id") REFERENCES "public"."mail_messages"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."mail_closings"
    ADD CONSTRAINT "mail_closings_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."mail_conversations"
    ADD CONSTRAINT "mail_conversations_form_message_id_fkey" FOREIGN KEY ("form_message_id") REFERENCES "public"."form_messages"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."mail_conversations"
    ADD CONSTRAINT "mail_conversations_mailbox_id_fkey" FOREIGN KEY ("mailbox_id") REFERENCES "public"."mailboxes"("id");



ALTER TABLE ONLY "public"."mail_folders"
    ADD CONSTRAINT "mail_folders_mailbox_id_fkey" FOREIGN KEY ("mailbox_id") REFERENCES "public"."mailboxes"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."mail_messages"
    ADD CONSTRAINT "mail_messages_conversation_id_fkey" FOREIGN KEY ("conversation_id") REFERENCES "public"."mail_conversations"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."mail_messages"
    ADD CONSTRAINT "mail_messages_folder_fkey" FOREIGN KEY ("mailbox_id", "folder_id") REFERENCES "public"."mail_folders"("mailbox_id", "id") ON DELETE SET NULL ("folder_id");



ALTER TABLE ONLY "public"."mail_messages"
    ADD CONSTRAINT "mail_messages_form_message_id_fkey" FOREIGN KEY ("form_message_id") REFERENCES "public"."form_messages"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."mail_messages"
    ADD CONSTRAINT "mail_messages_mailbox_id_fkey" FOREIGN KEY ("mailbox_id") REFERENCES "public"."mailboxes"("id");



ALTER TABLE ONLY "public"."mail_messages"
    ADD CONSTRAINT "mail_messages_reply_to_mail_id_fkey" FOREIGN KEY ("reply_to_mail_id") REFERENCES "public"."mail_messages"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."mail_messages"
    ADD CONSTRAINT "mail_messages_sent_by_fkey" FOREIGN KEY ("sent_by") REFERENCES "public"."members"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."mail_server_removals"
    ADD CONSTRAINT "mail_server_removals_mailbox_id_folder_id_fkey" FOREIGN KEY ("mailbox_id", "folder_id") REFERENCES "public"."mail_folders"("mailbox_id", "id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."mailbox_holders"
    ADD CONSTRAINT "mailbox_holders_mailbox_id_fkey" FOREIGN KEY ("mailbox_id") REFERENCES "public"."mailboxes"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."mailbox_holders"
    ADD CONSTRAINT "mailbox_holders_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."media"
    ADD CONSTRAINT "media_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."media"
    ADD CONSTRAINT "media_uploaded_by_fkey" FOREIGN KEY ("uploaded_by") REFERENCES "public"."members"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."member_internal_roles"
    ADD CONSTRAINT "member_internal_roles_granted_by_fkey" FOREIGN KEY ("granted_by") REFERENCES "public"."members"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."member_internal_roles"
    ADD CONSTRAINT "member_internal_roles_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."member_links"
    ADD CONSTRAINT "member_links_added_by_fkey" FOREIGN KEY ("added_by") REFERENCES "public"."members"("id");



ALTER TABLE ONLY "public"."member_links"
    ADD CONSTRAINT "member_links_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id");



ALTER TABLE ONLY "public"."member_links"
    ADD CONSTRAINT "member_links_other_member_id_fkey" FOREIGN KEY ("other_member_id") REFERENCES "public"."members"("id");



ALTER TABLE ONLY "public"."member_notes"
    ADD CONSTRAINT "member_notes_archived_by_fkey" FOREIGN KEY ("archived_by") REFERENCES "public"."members"("id");



ALTER TABLE ONLY "public"."member_notes"
    ADD CONSTRAINT "member_notes_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id");



ALTER TABLE ONLY "public"."member_notes"
    ADD CONSTRAINT "member_notes_written_by_fkey" FOREIGN KEY ("written_by") REFERENCES "public"."members"("id");



ALTER TABLE ONLY "public"."members"
    ADD CONSTRAINT "members_auth_user_id_fkey" FOREIGN KEY ("auth_user_id") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."money_years"
    ADD CONSTRAINT "money_years_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "public"."members"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."notification_preferences"
    ADD CONSTRAINT "notification_preferences_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."notifications"
    ADD CONSTRAINT "notifications_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."notifications"
    ADD CONSTRAINT "notifications_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."packing_list"
    ADD CONSTRAINT "packing_list_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."packing_list"
    ADD CONSTRAINT "packing_list_staff_id_fkey" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."packing_nights"
    ADD CONSTRAINT "packing_nights_day_id_fkey" FOREIGN KEY ("day_id") REFERENCES "public"."con_edition_days"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."packing_nights"
    ADD CONSTRAINT "packing_nights_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "public"."packing_list"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."packing_nights"
    ADD CONSTRAINT "packing_nights_staff_id_fkey" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."page_versions"
    ADD CONSTRAINT "page_versions_decided_by_fkey" FOREIGN KEY ("decided_by") REFERENCES "public"."members"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."page_versions"
    ADD CONSTRAINT "page_versions_edited_by_fkey" FOREIGN KEY ("edited_by") REFERENCES "public"."members"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."page_versions"
    ADD CONSTRAINT "page_versions_page_id_fkey" FOREIGN KEY ("page_id") REFERENCES "public"."pages"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."page_versions"
    ADD CONSTRAINT "page_versions_sent_by_fkey" FOREIGN KEY ("sent_by") REFERENCES "public"."members"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."pages"
    ADD CONSTRAINT "pages_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."members"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."pages"
    ADD CONSTRAINT "pages_live_version_id_fkey" FOREIGN KEY ("live_version_id") REFERENCES "public"."page_versions"("id");



ALTER TABLE ONLY "public"."pictionary_anime"
    ADD CONSTRAINT "pictionary_anime_hints_from_fkey" FOREIGN KEY ("hints_from") REFERENCES "public"."pictionary_anime"("mal_id");



ALTER TABLE ONLY "public"."post_partnerships"
    ADD CONSTRAINT "post_partnerships_income_id_fkey" FOREIGN KEY ("income_id") REFERENCES "public"."incomes"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."post_partnerships"
    ADD CONSTRAINT "post_partnerships_post_id_fkey" FOREIGN KEY ("post_id") REFERENCES "public"."posts"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."posts"
    ADD CONSTRAINT "posts_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."members"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."posts"
    ADD CONSTRAINT "posts_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."posts"
    ADD CONSTRAINT "posts_published_by_fkey" FOREIGN KEY ("published_by") REFERENCES "public"."members"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."programme_items"
    ADD CONSTRAINT "programme_items_day_fkey" FOREIGN KEY ("event_id", "day") REFERENCES "public"."con_edition_days"("event_id", "day") ON UPDATE CASCADE ON DELETE CASCADE;



ALTER TABLE ONLY "public"."programme_items"
    ADD CONSTRAINT "programme_items_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."programme_items"
    ADD CONSTRAINT "programme_items_host_member_id_fkey" FOREIGN KEY ("host_member_id") REFERENCES "public"."members"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."push_subscriptions"
    ADD CONSTRAINT "push_subscriptions_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."roster_entries"
    ADD CONSTRAINT "roster_entries_assigned_by_fkey" FOREIGN KEY ("assigned_by") REFERENCES "public"."members"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."roster_entries"
    ADD CONSTRAINT "roster_entries_block_id_fkey" FOREIGN KEY ("block_id") REFERENCES "public"."blocks"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."roster_entries"
    ADD CONSTRAINT "roster_entries_staff_id_fkey" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."roster_withdrawals"
    ADD CONSTRAINT "roster_withdrawals_decided_by_fkey" FOREIGN KEY ("decided_by") REFERENCES "public"."members"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."roster_withdrawals"
    ADD CONSTRAINT "roster_withdrawals_staff_id_fkey" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."scans"
    ADD CONSTRAINT "scans_day_id_fkey" FOREIGN KEY ("day_id") REFERENCES "public"."con_edition_days"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."scans"
    ADD CONSTRAINT "scans_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."scans"
    ADD CONSTRAINT "scans_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."scans"
    ADD CONSTRAINT "scans_scanned_by_fkey" FOREIGN KEY ("scanned_by") REFERENCES "public"."members"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."shift_ask_answers"
    ADD CONSTRAINT "shift_ask_answers_ask_id_fkey" FOREIGN KEY ("ask_id") REFERENCES "public"."shift_asks"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."shift_ask_answers"
    ADD CONSTRAINT "shift_ask_answers_staff_id_fkey" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."shift_asks"
    ADD CONSTRAINT "shift_asks_asked_by_fkey" FOREIGN KEY ("asked_by") REFERENCES "public"."members"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."shift_asks"
    ADD CONSTRAINT "shift_asks_block_id_fkey" FOREIGN KEY ("block_id") REFERENCES "public"."blocks"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."shift_asks"
    ADD CONSTRAINT "shift_asks_filled_by_fkey" FOREIGN KEY ("filled_by") REFERENCES "public"."staff"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."signups"
    ADD CONSTRAINT "signups_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."signups"
    ADD CONSTRAINT "signups_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."staff"
    ADD CONSTRAINT "staff_added_by_fkey" FOREIGN KEY ("added_by") REFERENCES "public"."members"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."staff_availability"
    ADD CONSTRAINT "staff_availability_staff_id_fkey" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."staff_days"
    ADD CONSTRAINT "staff_days_day_id_fkey" FOREIGN KEY ("day_id") REFERENCES "public"."con_edition_days"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."staff_days"
    ADD CONSTRAINT "staff_days_staff_id_fkey" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."staff"
    ADD CONSTRAINT "staff_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."staff"
    ADD CONSTRAINT "staff_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."survey_participants"
    ADD CONSTRAINT "survey_participants_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."survey_participants"
    ADD CONSTRAINT "survey_participants_survey_id_fkey" FOREIGN KEY ("survey_id") REFERENCES "public"."surveys"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."survey_responses"
    ADD CONSTRAINT "survey_responses_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."survey_responses"
    ADD CONSTRAINT "survey_responses_survey_id_fkey" FOREIGN KEY ("survey_id") REFERENCES "public"."surveys"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."surveys"
    ADD CONSTRAINT "surveys_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."members"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."surveys"
    ADD CONSTRAINT "surveys_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."surveys"
    ADD CONSTRAINT "surveys_sent_by_fkey" FOREIGN KEY ("sent_by") REFERENCES "public"."members"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."warns"
    ADD CONSTRAINT "warns_given_by_fkey" FOREIGN KEY ("given_by") REFERENCES "public"."members"("id");



ALTER TABLE ONLY "public"."warns"
    ADD CONSTRAINT "warns_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id");



ALTER TABLE ONLY "public"."warns"
    ADD CONSTRAINT "warns_merged_into_fkey" FOREIGN KEY ("merged_into") REFERENCES "public"."warns"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."warns"
    ADD CONSTRAINT "warns_revoked_by_fkey" FOREIGN KEY ("revoked_by") REFERENCES "public"."members"("id");



CREATE POLICY "A member reads their own closing" ON "public"."mail_closings" FOR SELECT TO "authenticated" USING (("member_id" = ( SELECT "private"."current_member_id"() AS "current_member_id")));



CREATE POLICY "Beheer gives roles; only the oyabun gives web_developer" ON "public"."member_internal_roles" FOR INSERT TO "authenticated" WITH CHECK (((( SELECT "private"."access_level"('manage'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access") AND ("granted_by" = ( SELECT "private"."current_member_id"() AS "current_member_id")) AND (("internal_role" <> 'web_developer'::"public"."internal_role") OR (( SELECT "private"."current_rank"() AS "current_rank") = 'oyabun'::"public"."member_rank"))));



CREATE POLICY "Beheer reads every member" ON "public"."members" FOR SELECT TO "authenticated" USING ((( SELECT "private"."access_level"('manage'::"public"."dashboard_module") AS "access_level") <> 'none'::"public"."access"));



COMMENT ON POLICY "Beheer reads every member" ON "public"."members" IS 'Beheer gives roles, so it sees who members are. Policies on one table add up, so this stands beside the policy that lets Leden read everyone; the column grants still keep card_token out of reach.';



CREATE POLICY "Beheer reads the access table" ON "public"."module_access" FOR SELECT TO "authenticated" USING ((( SELECT "private"."access_level"('manage'::"public"."dashboard_module") AS "access_level") <> 'none'::"public"."access"));



CREATE POLICY "Beheer reads the audit log" ON "public"."audit_log" FOR SELECT TO "authenticated" USING ((( SELECT "private"."access_level"('manage'::"public"."dashboard_module") AS "access_level") <> 'none'::"public"."access"));



CREATE POLICY "Beheer takes roles away; only the oyabun takes web_developer" ON "public"."member_internal_roles" FOR DELETE TO "authenticated" USING (((( SELECT "private"."access_level"('manage'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access") AND (("internal_role" <> 'web_developer'::"public"."internal_role") OR (( SELECT "private"."current_rank"() AS "current_rank") = 'oyabun'::"public"."member_rank"))));



CREATE POLICY "Cons adds contacts" ON "public"."convention_contacts" FOR INSERT TO "authenticated" WITH CHECK ((( SELECT "private"."access_level"('cons'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access"));



CREATE POLICY "Cons adds documents" ON "public"."convention_documents" FOR INSERT TO "authenticated" WITH CHECK ((( SELECT "private"."access_level"('cons'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access"));



CREATE POLICY "Cons adds parts to Informatie" ON "public"."convention_practical_parts" FOR INSERT TO "authenticated" WITH CHECK ((( SELECT "private"."access_level"('cons'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access"));



CREATE POLICY "Cons changes contacts" ON "public"."convention_contacts" FOR UPDATE TO "authenticated" USING ((( SELECT "private"."access_level"('cons'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access")) WITH CHECK ((( SELECT "private"."access_level"('cons'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access"));



CREATE POLICY "Cons changes conventions" ON "public"."conventions" FOR UPDATE TO "authenticated" USING ((( SELECT "private"."access_level"('cons'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access")) WITH CHECK ((( SELECT "private"."access_level"('cons'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access"));



CREATE POLICY "Cons changes documents" ON "public"."convention_documents" FOR UPDATE TO "authenticated" USING ((( SELECT "private"."access_level"('cons'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access")) WITH CHECK ((( SELECT "private"."access_level"('cons'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access"));



CREATE POLICY "Cons changes parts of Informatie" ON "public"."convention_practical_parts" FOR UPDATE TO "authenticated" USING ((( SELECT "private"."access_level"('cons'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access")) WITH CHECK ((( SELECT "private"."access_level"('cons'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access"));



CREATE POLICY "Cons makes conventions" ON "public"."conventions" FOR INSERT TO "authenticated" WITH CHECK ((( SELECT "private"."access_level"('cons'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access"));



CREATE POLICY "Cons reads documents; the event team and an edition's staff rea" ON "public"."convention_documents" FOR SELECT TO "authenticated" USING (((( SELECT "private"."access_level"('cons'::"public"."dashboard_module") AS "access_level") <> 'none'::"public"."access") OR ("is_for_staff" AND ((( SELECT "private"."access_level"('events'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access") OR "private"."is_con_staff"("event_id")))));



CREATE POLICY "Cons reads the members of DAC; with edit access the people too" ON "public"."convention_contacts" FOR SELECT TO "authenticated" USING (((( SELECT "private"."access_level"('cons'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access") OR (("member_id" IS NOT NULL) AND (( SELECT "private"."access_level"('cons'::"public"."dashboard_module") AS "access_level") <> 'none'::"public"."access"))));



CREATE POLICY "Cons reads what was agreed" ON "public"."convention_agreements" FOR SELECT TO "authenticated" USING ((( SELECT "private"."access_level"('cons'::"public"."dashboard_module") AS "access_level") <> 'none'::"public"."access"));



CREATE POLICY "Cons removes contacts" ON "public"."convention_contacts" FOR DELETE TO "authenticated" USING ((( SELECT "private"."access_level"('cons'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access"));



CREATE POLICY "Cons removes conventions" ON "public"."conventions" FOR DELETE TO "authenticated" USING ((( SELECT "private"."access_level"('cons'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access"));



CREATE POLICY "Cons removes documents" ON "public"."convention_documents" FOR DELETE TO "authenticated" USING ((( SELECT "private"."access_level"('cons'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access"));



CREATE POLICY "Cons removes parts of Informatie" ON "public"."convention_practical_parts" FOR DELETE TO "authenticated" USING ((( SELECT "private"."access_level"('cons'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access"));



CREATE POLICY "Cons with edit access adds mail addresses" ON "public"."convention_mail_addresses" FOR INSERT TO "authenticated" WITH CHECK ((( SELECT "private"."access_level"('cons'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access"));



CREATE POLICY "Cons with edit access reads the mail addresses" ON "public"."convention_mail_addresses" FOR SELECT TO "authenticated" USING ((( SELECT "private"."access_level"('cons'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access"));



CREATE POLICY "Cons with edit access removes mail addresses" ON "public"."convention_mail_addresses" FOR DELETE TO "authenticated" USING ((( SELECT "private"."access_level"('cons'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access"));



CREATE POLICY "Cons writes down what was agreed" ON "public"."convention_agreements" FOR INSERT TO "authenticated" WITH CHECK ((( SELECT "private"."access_level"('cons'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access"));



CREATE POLICY "Cons, the event team and an edition's staff read conventions" ON "public"."conventions" FOR SELECT TO "authenticated" USING (((( SELECT "private"."access_level"('cons'::"public"."dashboard_module") AS "access_level") <> 'none'::"public"."access") OR (( SELECT "private"."access_level"('events'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access") OR "private"."is_convention_staff"("id")));



CREATE POLICY "Cons, the event team and the staff read Informatie" ON "public"."convention_practical_parts" FOR SELECT TO "authenticated" USING (((( SELECT "private"."access_level"('cons'::"public"."dashboard_module") AS "access_level") <> 'none'::"public"."access") OR (( SELECT "private"."access_level"('events'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access") OR "private"."is_convention_staff"("convention_id")));



CREATE POLICY "Cons, the event team and the staff read an edition's Informatie" ON "public"."edition_practical_parts" FOR SELECT TO "authenticated" USING (((( SELECT "private"."access_level"('cons'::"public"."dashboard_module") AS "access_level") <> 'none'::"public"."access") OR "private"."can_see_con"("event_id")));



CREATE POLICY "Geld adds costs" ON "public"."costs" FOR INSERT TO "authenticated" WITH CHECK ((( SELECT "private"."access_level"('money'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access"));



CREATE POLICY "Geld adds incomes, except Ko-fi" ON "public"."incomes" FOR INSERT TO "authenticated" WITH CHECK (((( SELECT "private"."access_level"('money'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access") AND ("kind" <> 'kofi'::"public"."income_kind")));



CREATE POLICY "Geld changes a start balance" ON "public"."money_years" FOR UPDATE TO "authenticated" USING ((( SELECT "private"."access_level"('money'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access")) WITH CHECK ((( SELECT "private"."access_level"('money'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access"));



CREATE POLICY "Geld changes costs" ON "public"."costs" FOR UPDATE TO "authenticated" USING ((( SELECT "private"."access_level"('money'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access")) WITH CHECK ((( SELECT "private"."access_level"('money'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access"));



CREATE POLICY "Geld changes incomes, except Ko-fi" ON "public"."incomes" FOR UPDATE TO "authenticated" USING (((( SELECT "private"."access_level"('money'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access") AND ("kind" <> 'kofi'::"public"."income_kind"))) WITH CHECK (((( SELECT "private"."access_level"('money'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access") AND ("kind" <> 'kofi'::"public"."income_kind")));



CREATE POLICY "Geld links Ko-fi names" ON "public"."kofi_names" FOR INSERT TO "authenticated" WITH CHECK ((( SELECT "private"."access_level"('money'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access"));



CREATE POLICY "Geld re-links Ko-fi names" ON "public"."kofi_names" FOR UPDATE TO "authenticated" USING ((( SELECT "private"."access_level"('money'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access")) WITH CHECK ((( SELECT "private"."access_level"('money'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access"));



CREATE POLICY "Geld reads Ko-fi names" ON "public"."kofi_names" FOR SELECT TO "authenticated" USING ((( SELECT "private"."access_level"('money'::"public"."dashboard_module") AS "access_level") <> 'none'::"public"."access"));



CREATE POLICY "Geld reads costs" ON "public"."costs" FOR SELECT TO "authenticated" USING ((( SELECT "private"."access_level"('money'::"public"."dashboard_module") AS "access_level") <> 'none'::"public"."access"));



CREATE POLICY "Geld reads incomes" ON "public"."incomes" FOR SELECT TO "authenticated" USING ((( SELECT "private"."access_level"('money'::"public"."dashboard_module") AS "access_level") <> 'none'::"public"."access"));



CREATE POLICY "Geld reads the start balances" ON "public"."money_years" FOR SELECT TO "authenticated" USING ((( SELECT "private"."access_level"('money'::"public"."dashboard_module") AS "access_level") <> 'none'::"public"."access"));



CREATE POLICY "Geld removes incomes, except Ko-fi" ON "public"."incomes" FOR DELETE TO "authenticated" USING (((( SELECT "private"."access_level"('money'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access") AND ("kind" <> 'kofi'::"public"."income_kind")));



CREATE POLICY "Geld removes its own costs" ON "public"."costs" FOR DELETE TO "authenticated" USING (((( SELECT "private"."access_level"('money'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access") AND ("expense_claim_id" IS NULL)));



CREATE POLICY "Geld sets a start balance" ON "public"."money_years" FOR INSERT TO "authenticated" WITH CHECK ((( SELECT "private"."access_level"('money'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access"));



CREATE POLICY "Inhoud (edit) reads responses; members read their own" ON "public"."survey_responses" FOR SELECT TO "authenticated" USING (((( SELECT "private"."access_level"('content'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access") OR ("member_id" = ( SELECT "private"."current_member_id"() AS "current_member_id"))));



CREATE POLICY "Inhoud adds media" ON "public"."media" FOR INSERT TO "authenticated" WITH CHECK ((( SELECT "private"."access_level"('content'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access"));



CREATE POLICY "Inhoud adds partnerships" ON "public"."post_partnerships" FOR INSERT TO "authenticated" WITH CHECK ((( SELECT "private"."access_level"('content'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access"));



CREATE POLICY "Inhoud changes an open version" ON "public"."page_versions" FOR UPDATE TO "authenticated" USING (((( SELECT "private"."access_level"('content'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access") AND ("status" = ANY (ARRAY['draft'::"public"."page_version_status", 'waiting'::"public"."page_version_status", 'returned'::"public"."page_version_status"])))) WITH CHECK (((( SELECT "private"."access_level"('content'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access") AND ("status" = ANY (ARRAY['draft'::"public"."page_version_status", 'waiting'::"public"."page_version_status", 'returned'::"public"."page_version_status"]))));



CREATE POLICY "Inhoud changes concepts" ON "public"."surveys" FOR UPDATE TO "authenticated" USING (((( SELECT "private"."access_level"('content'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access") AND ("status" = 'draft'::"public"."survey_status"))) WITH CHECK (((( SELECT "private"."access_level"('content'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access") AND ("status" = 'draft'::"public"."survey_status")));



CREATE POLICY "Inhoud changes media" ON "public"."media" FOR UPDATE TO "authenticated" USING ((( SELECT "private"."access_level"('content'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access")) WITH CHECK ((( SELECT "private"."access_level"('content'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access"));



CREATE POLICY "Inhoud changes partnerships" ON "public"."post_partnerships" FOR UPDATE TO "authenticated" USING ((( SELECT "private"."access_level"('content'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access")) WITH CHECK ((( SELECT "private"."access_level"('content'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access"));



CREATE POLICY "Inhoud changes posts" ON "public"."posts" FOR UPDATE TO "authenticated" USING ((( SELECT "private"."access_level"('content'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access")) WITH CHECK ((( SELECT "private"."access_level"('content'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access"));



CREATE POLICY "Inhoud makes surveys" ON "public"."surveys" FOR INSERT TO "authenticated" WITH CHECK (((( SELECT "private"."access_level"('content'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access") AND ("status" = 'draft'::"public"."survey_status") AND (("event_id" IS NULL) OR (EXISTS ( SELECT 1
   FROM "public"."events" "event"
  WHERE (("event"."id" = "surveys"."event_id") AND ("event"."kind" = 'con'::"public"."event_kind")))))));



CREATE POLICY "Inhoud reads media" ON "public"."media" FOR SELECT TO "authenticated" USING ((( SELECT "private"."access_level"('content'::"public"."dashboard_module") AS "access_level") <> 'none'::"public"."access"));



CREATE POLICY "Inhoud reads pages" ON "public"."pages" FOR SELECT TO "authenticated" USING ((("live_version_id" IS NOT NULL) OR (( SELECT "private"."access_level"('content'::"public"."dashboard_module") AS "access_level") <> 'none'::"public"."access")));



CREATE POLICY "Inhoud reads partnerships" ON "public"."post_partnerships" FOR SELECT TO "authenticated" USING ((( SELECT "private"."access_level"('content'::"public"."dashboard_module") AS "access_level") <> 'none'::"public"."access"));



CREATE POLICY "Inhoud reads posts" ON "public"."posts" FOR SELECT TO "authenticated" USING ((("status" = 'published'::"public"."post_status") OR (( SELECT "private"."access_level"('content'::"public"."dashboard_module") AS "access_level") <> 'none'::"public"."access")));



CREATE POLICY "Inhoud reads versions" ON "public"."page_versions" FOR SELECT TO "authenticated" USING (((EXISTS ( SELECT 1
   FROM "public"."pages" "page"
  WHERE ("page"."live_version_id" = "page_versions"."id"))) OR (( SELECT "private"."access_level"('content'::"public"."dashboard_module") AS "access_level") <> 'none'::"public"."access")));



CREATE POLICY "Inhoud removes media" ON "public"."media" FOR DELETE TO "authenticated" USING ((( SELECT "private"."access_level"('content'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access"));



CREATE POLICY "Inhoud removes partnerships" ON "public"."post_partnerships" FOR DELETE TO "authenticated" USING ((( SELECT "private"."access_level"('content'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access"));



CREATE POLICY "Inhoud starts a draft" ON "public"."page_versions" FOR INSERT TO "authenticated" WITH CHECK ((( SELECT "private"."access_level"('content'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access"));



CREATE POLICY "Inhoud writes posts" ON "public"."posts" FOR INSERT TO "authenticated" WITH CHECK ((( SELECT "private"."access_level"('content'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access"));



CREATE POLICY "Leden adds koppelingen under their own name" ON "public"."member_links" FOR INSERT TO "authenticated" WITH CHECK (((( SELECT "private"."access_level"('members'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access") AND ("added_by" = ( SELECT "private"."current_member_id"() AS "current_member_id"))));



CREATE POLICY "Leden adds notes under their own name" ON "public"."member_notes" FOR INSERT TO "authenticated" WITH CHECK (((( SELECT "private"."access_level"('members'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access") AND ("written_by" = ( SELECT "private"."current_member_id"() AS "current_member_id"))));



CREATE POLICY "Leden reads bans" ON "public"."bans" FOR SELECT TO "authenticated" USING ((( SELECT "private"."access_level"('members'::"public"."dashboard_module") AS "access_level") <> 'none'::"public"."access"));



CREATE POLICY "Leden reads koppelingen" ON "public"."member_links" FOR SELECT TO "authenticated" USING ((( SELECT "private"."access_level"('members'::"public"."dashboard_module") AS "access_level") <> 'none'::"public"."access"));



CREATE POLICY "Leden reads notes" ON "public"."member_notes" FOR SELECT TO "authenticated" USING (((( SELECT "private"."access_level"('members'::"public"."dashboard_module") AS "access_level") <> 'none'::"public"."access") AND (("archived_at" IS NULL) OR ( SELECT "private"."can_delete_notes"() AS "can_delete_notes"))));



CREATE POLICY "Leden reads the moderation steps" ON "public"."audit_log" FOR SELECT TO "authenticated" USING (((( SELECT "private"."access_level"('members'::"public"."dashboard_module") AS "access_level") <> 'none'::"public"."access") AND ("module" = 'members'::"public"."dashboard_module")));



CREATE POLICY "Leden reads warns" ON "public"."warns" FOR SELECT TO "authenticated" USING ((( SELECT "private"."access_level"('members'::"public"."dashboard_module") AS "access_level") <> 'none'::"public"."access"));



CREATE POLICY "Leden removes koppelingen" ON "public"."member_links" FOR DELETE TO "authenticated" USING ((( SELECT "private"."access_level"('members'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access"));



CREATE POLICY "Members add their own notification preferences" ON "public"."notification_preferences" FOR INSERT TO "authenticated" WITH CHECK (("member_id" = ( SELECT "private"."current_member_id"() AS "current_member_id")));



CREATE POLICY "Members add their own push subscriptions" ON "public"."push_subscriptions" FOR INSERT TO "authenticated" WITH CHECK (("member_id" = ( SELECT "private"."current_member_id"() AS "current_member_id")));



CREATE POLICY "Members change their own notification preferences" ON "public"."notification_preferences" FOR UPDATE TO "authenticated" USING (("member_id" = ( SELECT "private"."current_member_id"() AS "current_member_id"))) WITH CHECK (("member_id" = ( SELECT "private"."current_member_id"() AS "current_member_id")));



CREATE POLICY "Members mark their own notifications as read" ON "public"."notifications" FOR UPDATE TO "authenticated" USING (("member_id" = ( SELECT "private"."current_member_id"() AS "current_member_id"))) WITH CHECK (("member_id" = ( SELECT "private"."current_member_id"() AS "current_member_id")));



CREATE POLICY "Members read published events; the event team reads concepts" ON "public"."events" FOR SELECT TO "authenticated" USING ((("status" = 'published'::"public"."event_status") OR (( SELECT "private"."access_level"('events'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access")));



CREATE POLICY "Members read sent surveys; Inhoud reads every survey" ON "public"."surveys" FOR SELECT TO "authenticated" USING ((("status" <> 'draft'::"public"."survey_status") OR (( SELECT "private"."access_level"('content'::"public"."dashboard_module") AS "access_level") <> 'none'::"public"."access")));



CREATE POLICY "Members read the blocks of the cons they see" ON "public"."blocks" FOR SELECT TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."con_edition_days" "day"
  WHERE ("day"."id" = "blocks"."day_id"))));



CREATE POLICY "Members read the days of the cons they see" ON "public"."con_edition_days" FOR SELECT TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."events" "event"
  WHERE ("event"."id" = "con_edition_days"."event_id"))));



CREATE POLICY "Members read the programme, the staff also its own parts" ON "public"."programme_items" FOR SELECT TO "authenticated" USING (((EXISTS ( SELECT 1
   FROM "public"."events" "event"
  WHERE ("event"."id" = "programme_items"."event_id"))) AND ((NOT "is_staff_only") OR (( SELECT "private"."access_level"('events'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access") OR "private"."is_con_staff"("event_id"))));



CREATE POLICY "Members read the settings of the cons they see" ON "public"."con_editions" FOR SELECT TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."events" "event"
  WHERE ("event"."id" = "con_editions"."event_id"))));



CREATE POLICY "Members read their own claims; Geld reads all" ON "public"."expense_claims" FOR SELECT TO "authenticated" USING ((("member_id" = ( SELECT "private"."current_member_id"() AS "current_member_id")) OR (( SELECT "private"."access_level"('money'::"public"."dashboard_module") AS "access_level") <> 'none'::"public"."access")));



CREATE POLICY "Members read their own notification preferences" ON "public"."notification_preferences" FOR SELECT TO "authenticated" USING (("member_id" = ( SELECT "private"."current_member_id"() AS "current_member_id")));



CREATE POLICY "Members read their own notifications" ON "public"."notifications" FOR SELECT TO "authenticated" USING (("member_id" = ( SELECT "private"."current_member_id"() AS "current_member_id")));



CREATE POLICY "Members read their own participation" ON "public"."survey_participants" FOR SELECT TO "authenticated" USING (("member_id" = ( SELECT "private"."current_member_id"() AS "current_member_id")));



CREATE POLICY "Members read their own push subscriptions" ON "public"."push_subscriptions" FOR SELECT TO "authenticated" USING (("member_id" = ( SELECT "private"."current_member_id"() AS "current_member_id")));



CREATE POLICY "Members read their own requests; the event team reads all" ON "public"."roster_withdrawals" FOR SELECT TO "authenticated" USING (((( SELECT "private"."access_level"('events'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access") OR (EXISTS ( SELECT 1
   FROM "public"."staff"
  WHERE (("staff"."id" = "roster_withdrawals"."staff_id") AND ("staff"."member_id" = ( SELECT "private"."current_member_id"() AS "current_member_id")))))));



CREATE POLICY "Members read their own roles; Beheer reads all" ON "public"."member_internal_roles" FOR SELECT TO "authenticated" USING ((("member_id" = ( SELECT "private"."current_member_id"() AS "current_member_id")) OR (( SELECT "private"."access_level"('manage'::"public"."dashboard_module") AS "access_level") <> 'none'::"public"."access")));



CREATE POLICY "Members read their own signups; the event team reads every one" ON "public"."signups" FOR SELECT TO "authenticated" USING (((( SELECT "private"."access_level"('events'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access") OR (("member_id" = ( SELECT "private"."current_member_id"() AS "current_member_id")) AND (EXISTS ( SELECT 1
   FROM "public"."events" "event"
  WHERE ("event"."id" = "signups"."event_id"))))));



COMMENT ON POLICY "Members read their own signups; the event team reads every one" ON "public"."signups" IS 'Who goes is for the event team, whose Aanmeldingen lists it: anyone with a Discord account can sign in, and a member id on another member''s sign-up names them wherever that member hosts or made an event. A member reads only their own sign-ups, of an event they see; everyone counts the list through list_signups().';



CREATE POLICY "Members read themselves; Leden reads everyone" ON "public"."members" FOR SELECT TO "authenticated" USING ((("auth_user_id" = ( SELECT "auth"."uid"() AS "uid")) OR (( SELECT "private"."access_level"('members'::"public"."dashboard_module") AS "access_level") <> 'none'::"public"."access")));



CREATE POLICY "Members remove their own push subscriptions" ON "public"."push_subscriptions" FOR DELETE TO "authenticated" USING (("member_id" = ( SELECT "private"."current_member_id"() AS "current_member_id")));



CREATE POLICY "Members update their own profile" ON "public"."members" FOR UPDATE TO "authenticated" USING (("auth_user_id" = ( SELECT "auth"."uid"() AS "uid"))) WITH CHECK (("auth_user_id" = ( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "Signed-up members and the event team read the address" ON "public"."event_addresses" FOR SELECT TO "authenticated" USING (((( SELECT "private"."access_level"('events'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access") OR (EXISTS ( SELECT 1
   FROM "public"."signups" "signup"
  WHERE (("signup"."event_id" = "event_addresses"."event_id") AND ("signup"."member_id" = ( SELECT "private"."current_member_id"() AS "current_member_id")) AND ("signup"."status" = 'signed_up'::"public"."signup_status"))))));



CREATE POLICY "Staff submit their own claims" ON "public"."expense_claims" FOR INSERT TO "authenticated" WITH CHECK ((("member_id" = ( SELECT "private"."current_member_id"() AS "current_member_id")) AND (( SELECT "private"."current_rank"() AS "current_rank") <> 'member'::"public"."member_rank") AND ("receipt_path" ~~ ((( SELECT "private"."current_member_id"() AS "current_member_id"))::"text" || '/%'::"text"))));



COMMENT ON POLICY "Staff submit their own claims" ON "public"."expense_claims" IS 'Everyone from stand-staff up submits a claim, always in their own name and with a receipt path in their own folder (<member id>/...), so a claim cannot point at someone else''s file. The policy checks that path, not that the file is in the bucket receipts.';



CREATE POLICY "Staff, event team and the member read scans" ON "public"."scans" FOR SELECT TO "authenticated" USING ((("member_id" = ( SELECT "private"."current_member_id"() AS "current_member_id")) OR ( SELECT "private"."can_see_con"("scans"."event_id") AS "can_see_con")));



CREATE POLICY "The Oyabun marks forms read or archived" ON "public"."form_messages" FOR UPDATE TO "authenticated" USING (( SELECT "private"."can_use_forms"() AS "can_use_forms")) WITH CHECK (( SELECT "private"."can_use_forms"() AS "can_use_forms"));



CREATE POLICY "The Oyabun reads forms" ON "public"."form_messages" FOR SELECT TO "authenticated" USING (( SELECT "private"."can_use_forms"() AS "can_use_forms"));



CREATE POLICY "The Oyabun reads the conversations of forms" ON "public"."mail_conversations" FOR SELECT TO "authenticated" USING ((("form_message_id" IS NOT NULL) AND ( SELECT "private"."can_use_forms"() AS "can_use_forms")));



CREATE POLICY "The Oyabun reads the mail of a form's conversation" ON "public"."mail_messages" FOR SELECT TO "authenticated" USING ((( SELECT "private"."can_use_forms"() AS "can_use_forms") AND (EXISTS ( SELECT 1
   FROM "public"."mail_conversations" "conversation"
  WHERE (("conversation"."id" = "mail_messages"."conversation_id") AND ("conversation"."form_message_id" IS NOT NULL))))));



COMMENT ON POLICY "The Oyabun reads the mail of a form's conversation" ON "public"."mail_messages" IS 'This policy lets who may use the forms read the answers to a form and the replies to it by mail, and no other mail of the mailbox; other mail they read only when they may use that mailbox. The policy looks at the conversation, never at mail_messages itself, which would make the policy call itself.';



CREATE POLICY "The Oyabun removes forms" ON "public"."form_messages" FOR DELETE TO "authenticated" USING (( SELECT "private"."can_use_forms"() AS "can_use_forms"));



CREATE POLICY "The event team adds an address" ON "public"."event_addresses" FOR INSERT TO "authenticated" WITH CHECK ((( SELECT "private"."access_level"('events'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access"));



CREATE POLICY "The event team adds costs to an event" ON "public"."costs" FOR INSERT TO "authenticated" WITH CHECK ((("event_id" IS NOT NULL) AND (( SELECT "private"."access_level"('events'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access")));



CREATE POLICY "The event team adds days to a con" ON "public"."con_edition_days" FOR INSERT TO "authenticated" WITH CHECK (((( SELECT "private"."access_level"('events'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access") AND (EXISTS ( SELECT 1
   FROM "public"."events" "event"
  WHERE (("event"."id" = "con_edition_days"."event_id") AND ("event"."kind" = 'con'::"public"."event_kind"))))));



CREATE POLICY "The event team adds programme parts" ON "public"."programme_items" FOR INSERT TO "authenticated" WITH CHECK ((( SELECT "private"."access_level"('events'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access"));



CREATE POLICY "The event team adds staff to a con" ON "public"."staff" FOR INSERT TO "authenticated" WITH CHECK (((( SELECT "private"."access_level"('events'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access") AND (EXISTS ( SELECT 1
   FROM "public"."events" "event"
  WHERE (("event"."id" = "staff"."event_id") AND ("event"."kind" = 'con'::"public"."event_kind"))))));



CREATE POLICY "The event team adds things to bring" ON "public"."packing_list" FOR INSERT TO "authenticated" WITH CHECK (((( SELECT "private"."access_level"('events'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access") AND (EXISTS ( SELECT 1
   FROM "public"."staff"
  WHERE (("staff"."id" = "packing_list"."staff_id") AND ("staff"."event_id" = "packing_list"."event_id"))))));



CREATE POLICY "The event team and Cons add to an edition's Informatie" ON "public"."edition_practical_parts" FOR INSERT TO "authenticated" WITH CHECK ((((( SELECT "private"."access_level"('events'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access") OR (( SELECT "private"."access_level"('cons'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access")) AND (("convention_part_id" IS NULL) OR (EXISTS ( SELECT 1
   FROM ("public"."convention_practical_parts" "convention_part"
     JOIN "public"."con_editions" "edition" ON (("edition"."convention_id" = "convention_part"."convention_id")))
  WHERE (("convention_part"."id" = "edition_practical_parts"."convention_part_id") AND ("edition"."event_id" = "edition_practical_parts"."event_id")))))));



COMMENT ON POLICY "The event team and Cons add to an edition's Informatie" ON "public"."edition_practical_parts" IS 'A row that changes a part of the convention must name a part of this edition''s own convention, so an edition never changes the Informatie of another convention.';



CREATE POLICY "The event team and Cons remove from an edition's Informatie" ON "public"."edition_practical_parts" FOR DELETE TO "authenticated" USING (((( SELECT "private"."access_level"('events'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access") OR (( SELECT "private"."access_level"('cons'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access")));



CREATE POLICY "The event team and the staff read the packing list" ON "public"."packing_list" FOR SELECT TO "authenticated" USING (( SELECT "private"."can_see_con"("packing_list"."event_id") AS "can_see_con"));



CREATE POLICY "The event team and the staff read the staff" ON "public"."staff" FOR SELECT TO "authenticated" USING (( SELECT "private"."can_see_con"("staff"."event_id") AS "can_see_con"));



CREATE POLICY "The event team and the staff read who can come which day" ON "public"."staff_days" FOR SELECT TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."staff"
  WHERE (("staff"."id" = "staff_days"."staff_id") AND ( SELECT "private"."can_see_con"("staff"."event_id") AS "can_see_con")))));



CREATE POLICY "The event team and the staff read who is later" ON "public"."late_arrivals" FOR SELECT TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."staff"
  WHERE (("staff"."id" = "late_arrivals"."staff_id") AND ( SELECT "private"."can_see_con"("staff"."event_id") AS "can_see_con") AND ((( SELECT "private"."access_level"('events'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access") OR (NOT ( SELECT "private"."is_roster_hidden"("staff"."event_id") AS "is_roster_hidden")))))));



CREATE POLICY "The event team and the staff read who takes what home" ON "public"."packing_nights" FOR SELECT TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."packing_list" "item"
  WHERE (("item"."id" = "packing_nights"."item_id") AND ( SELECT "private"."can_see_con"("item"."event_id") AS "can_see_con")))));



CREATE POLICY "The event team and who was asked read the ask" ON "public"."shift_asks" FOR SELECT TO "authenticated" USING (((( SELECT "private"."access_level"('events'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access") OR (EXISTS ( SELECT 1
   FROM ("public"."shift_ask_answers" "answer"
     JOIN "public"."staff" ON (("staff"."id" = "answer"."staff_id")))
  WHERE (("answer"."ask_id" = "shift_asks"."id") AND ("staff"."member_id" = ( SELECT "private"."current_member_id"() AS "current_member_id")) AND (NOT ( SELECT "private"."is_roster_hidden"("staff"."event_id") AS "is_roster_hidden")))))));



CREATE POLICY "The event team changes a con's settings" ON "public"."con_editions" FOR UPDATE TO "authenticated" USING ((( SELECT "private"."access_level"('events'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access")) WITH CHECK ((( SELECT "private"."access_level"('events'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access"));



CREATE POLICY "The event team changes an address" ON "public"."event_addresses" FOR UPDATE TO "authenticated" USING ((( SELECT "private"."access_level"('events'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access")) WITH CHECK ((( SELECT "private"."access_level"('events'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access"));



CREATE POLICY "The event team changes days" ON "public"."con_edition_days" FOR UPDATE TO "authenticated" USING ((( SELECT "private"."access_level"('events'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access")) WITH CHECK ((( SELECT "private"."access_level"('events'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access"));



CREATE POLICY "The event team changes events" ON "public"."events" FOR UPDATE TO "authenticated" USING ((( SELECT "private"."access_level"('events'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access")) WITH CHECK ((( SELECT "private"."access_level"('events'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access"));



CREATE POLICY "The event team changes programme parts" ON "public"."programme_items" FOR UPDATE TO "authenticated" USING ((( SELECT "private"."access_level"('events'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access")) WITH CHECK ((( SELECT "private"."access_level"('events'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access"));



CREATE POLICY "The event team plans events" ON "public"."events" FOR INSERT TO "authenticated" WITH CHECK ((( SELECT "private"."access_level"('events'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access"));



CREATE POLICY "The event team reads every answer, the staff their own" ON "public"."shift_ask_answers" FOR SELECT TO "authenticated" USING (((( SELECT "private"."access_level"('events'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access") OR (EXISTS ( SELECT 1
   FROM "public"."staff"
  WHERE (("staff"."id" = "shift_ask_answers"."staff_id") AND ("staff"."member_id" = ( SELECT "private"."current_member_id"() AS "current_member_id")))))));



CREATE POLICY "The event team reads the costs of events" ON "public"."costs" FOR SELECT TO "authenticated" USING ((("event_id" IS NOT NULL) AND (( SELECT "private"."access_level"('events'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access")));



CREATE POLICY "The event team reads the roster, the staff once it is sent" ON "public"."roster_entries" FOR SELECT TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."staff"
  WHERE (("staff"."id" = "roster_entries"."staff_id") AND ( SELECT "private"."can_see_con"("staff"."event_id") AS "can_see_con") AND ((( SELECT "private"."access_level"('events'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access") OR (NOT ( SELECT "private"."is_roster_hidden"("staff"."event_id") AS "is_roster_hidden")))))));



CREATE POLICY "The event team removes an address" ON "public"."event_addresses" FOR DELETE TO "authenticated" USING ((( SELECT "private"."access_level"('events'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access"));



CREATE POLICY "The event team removes days" ON "public"."con_edition_days" FOR DELETE TO "authenticated" USING ((( SELECT "private"."access_level"('events'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access"));



CREATE POLICY "The event team removes programme parts" ON "public"."programme_items" FOR DELETE TO "authenticated" USING ((( SELECT "private"."access_level"('events'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access"));



CREATE POLICY "The event team removes staff" ON "public"."staff" FOR DELETE TO "authenticated" USING ((( SELECT "private"."access_level"('events'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access"));



CREATE POLICY "The event team removes things to bring" ON "public"."packing_list" FOR DELETE TO "authenticated" USING ((( SELECT "private"."access_level"('events'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access"));



CREATE POLICY "The event team takes someone out while it deals out the roster" ON "public"."roster_entries" FOR DELETE TO "authenticated" USING (((( SELECT "private"."access_level"('events'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access") AND (EXISTS ( SELECT 1
   FROM "public"."staff"
  WHERE (("staff"."id" = "roster_entries"."staff_id") AND "private"."is_roster_hidden"("staff"."event_id"))))));



CREATE POLICY "The site reads live pages" ON "public"."pages" FOR SELECT TO "anon" USING (("live_version_id" IS NOT NULL));



CREATE POLICY "The site reads live versions" ON "public"."page_versions" FOR SELECT TO "anon" USING ((EXISTS ( SELECT 1
   FROM "public"."pages" "page"
  WHERE ("page"."live_version_id" = "page_versions"."id"))));



CREATE POLICY "The site reads partnerships of published posts" ON "public"."post_partnerships" FOR SELECT TO "anon" USING ((EXISTS ( SELECT 1
   FROM "public"."posts" "post"
  WHERE (("post"."id" = "post_partnerships"."post_id") AND ("post"."status" = 'published'::"public"."post_status")))));



CREATE POLICY "The site reads published events" ON "public"."events" FOR SELECT TO "anon" USING (("status" = 'published'::"public"."event_status"));



CREATE POLICY "The site reads published posts" ON "public"."posts" FOR SELECT TO "anon" USING (("status" = 'published'::"public"."post_status"));



CREATE POLICY "The site reads the programme for visitors" ON "public"."programme_items" FOR SELECT TO "anon" USING (((NOT "is_staff_only") AND (EXISTS ( SELECT 1
   FROM "public"."events" "event"
  WHERE ("event"."id" = "programme_items"."event_id")))));



CREATE POLICY "The site reads the ticket of the cons it shows" ON "public"."con_editions" FOR SELECT TO "anon" USING ((EXISTS ( SELECT 1
   FROM "public"."events" "event"
  WHERE ("event"."id" = "con_editions"."event_id"))));



COMMENT ON POLICY "The site reads the ticket of the cons it shows" ON "public"."con_editions" IS 'The build of the site reads as anon, so anon reads the two ticket settings of a con it may see and the event_id that ties them to its event (the column grant), and nothing else of it, such as the staff entrance.';



CREATE POLICY "The web developer adds pages" ON "public"."pages" FOR INSERT TO "authenticated" WITH CHECK (( SELECT "private"."is_web_developer"() AS "is_web_developer"));



CREATE POLICY "The web developer removes pages, except Home" ON "public"."pages" FOR DELETE TO "authenticated" USING ((( SELECT "private"."is_web_developer"() AS "is_web_developer") AND ("path" <> '/'::"text")));



CREATE POLICY "Visitors read sent surveys" ON "public"."surveys" FOR SELECT TO "anon" USING (("status" <> 'draft'::"public"."survey_status"));



CREATE POLICY "Web developers change DAC's closing" ON "public"."mail_closings" FOR UPDATE TO "authenticated" USING ((("member_id" IS NULL) AND ( SELECT "private"."is_web_developer"() AS "is_web_developer"))) WITH CHECK ((("member_id" IS NULL) AND ( SELECT "private"."is_web_developer"() AS "is_web_developer")));



CREATE POLICY "Web developers read who holds each mailbox" ON "public"."mailbox_holders" FOR SELECT TO "authenticated" USING (( SELECT "private"."is_web_developer"() AS "is_web_developer"));



CREATE POLICY "Who asked removes their own request" ON "public"."roster_withdrawals" FOR DELETE TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."staff"
  WHERE (("staff"."id" = "roster_withdrawals"."staff_id") AND ("staff"."member_id" = ( SELECT "private"."current_member_id"() AS "current_member_id"))))));



CREATE POLICY "Who brings a thing ticks it" ON "public"."packing_list" FOR UPDATE TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."staff"
  WHERE (("staff"."id" = "packing_list"."staff_id") AND ("staff"."member_id" = ( SELECT "private"."current_member_id"() AS "current_member_id")))))) WITH CHECK ((EXISTS ( SELECT 1
   FROM "public"."staff"
  WHERE (("staff"."id" = "packing_list"."staff_id") AND ("staff"."member_id" = ( SELECT "private"."current_member_id"() AS "current_member_id"))))));



COMMENT ON POLICY "Who brings a thing ticks it" ON "public"."packing_list" IS 'Only the member on the staff who brings a thing ticks it as packed or taken home: the event team does not tick a thing someone else brings. The column grant lets an update reach nothing but those two ticks.';



CREATE POLICY "Who may change Apps adds Pictionary hints" ON "public"."pictionary_anime" FOR INSERT TO "authenticated" WITH CHECK ((( SELECT "private"."access_level"('apps'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access"));



CREATE POLICY "Who may change Apps changes Pictionary hints" ON "public"."pictionary_anime" FOR UPDATE TO "authenticated" USING ((( SELECT "private"."access_level"('apps'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access")) WITH CHECK ((( SELECT "private"."access_level"('apps'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access"));



CREATE POLICY "Who may open Apps reads the Pictionary hints" ON "public"."pictionary_anime" FOR SELECT TO "authenticated" USING ((( SELECT "private"."access_level"('apps'::"public"."dashboard_module") AS "access_level") <> 'none'::"public"."access"));



CREATE POLICY "Who may use a mailbox reads it" ON "public"."mailboxes" FOR SELECT TO "authenticated" USING ("private"."can_use_mailbox"("id"));



CREATE POLICY "Who may use the mailbox archives its conversations" ON "public"."mail_conversations" FOR UPDATE TO "authenticated" USING ((("form_message_id" IS NULL) AND "private"."can_use_mailbox"("mailbox_id"))) WITH CHECK ((("form_message_id" IS NULL) AND "private"."can_use_mailbox"("mailbox_id")));



CREATE POLICY "Who may use the mailbox deletes its conversations" ON "public"."mail_conversations" FOR DELETE TO "authenticated" USING ((("form_message_id" IS NULL) AND "private"."can_use_mailbox"("mailbox_id")));



CREATE POLICY "Who may use the mailbox marks its mail read" ON "public"."mail_messages" FOR UPDATE TO "authenticated" USING ((("direction" = 'in'::"public"."mail_direction") AND "private"."can_use_mailbox"("mailbox_id"))) WITH CHECK ((("direction" = 'in'::"public"."mail_direction") AND "private"."can_use_mailbox"("mailbox_id")));



CREATE POLICY "Who may use the mailbox reads its conversations" ON "public"."mail_conversations" FOR SELECT TO "authenticated" USING ("private"."can_use_mailbox"("mailbox_id"));



CREATE POLICY "Who may use the mailbox reads its folders" ON "public"."mail_folders" FOR SELECT TO "authenticated" USING ("private"."can_use_mailbox"("mailbox_id"));



CREATE POLICY "Who may use the mailbox reads its mail" ON "public"."mail_messages" FOR SELECT TO "authenticated" USING ("private"."can_use_mailbox"("mailbox_id"));



CREATE POLICY "Who opens Berichten changes their own closing" ON "public"."mail_closings" FOR UPDATE TO "authenticated" USING ((("member_id" = ( SELECT "private"."current_member_id"() AS "current_member_id")) AND (( SELECT "private"."access_level"('messages'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access"))) WITH CHECK ((("member_id" = ( SELECT "private"."current_member_id"() AS "current_member_id")) AND (( SELECT "private"."access_level"('messages'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access")));



CREATE POLICY "Who opens Berichten reads DAC's closing" ON "public"."mail_closings" FOR SELECT TO "authenticated" USING ((("member_id" IS NULL) AND (( SELECT "private"."access_level"('messages'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access")));



CREATE POLICY "Who opens Berichten writes their own closing" ON "public"."mail_closings" FOR INSERT TO "authenticated" WITH CHECK ((("member_id" = ( SELECT "private"."current_member_id"() AS "current_member_id")) AND (( SELECT "private"."access_level"('messages'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access")));



CREATE POLICY "Who passed it on and the event team read it" ON "public"."staff_availability" FOR SELECT TO "authenticated" USING (((( SELECT "private"."access_level"('events'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access") OR (EXISTS ( SELECT 1
   FROM "public"."staff"
  WHERE (("staff"."id" = "staff_availability"."staff_id") AND ("staff"."member_id" = ( SELECT "private"."current_member_id"() AS "current_member_id")))))));



CREATE POLICY "Who reads a mail reads its files" ON "public"."mail_attachments" FOR SELECT TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."mail_messages" "mail"
  WHERE ("mail"."id" = "mail_attachments"."mail_message_id"))));



CREATE POLICY "Who was asked marks the outcome as seen" ON "public"."shift_ask_answers" FOR UPDATE TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."staff"
  WHERE (("staff"."id" = "shift_ask_answers"."staff_id") AND ("staff"."member_id" = ( SELECT "private"."current_member_id"() AS "current_member_id"))))));



ALTER TABLE "public"."audit_log" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."bans" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."blocks" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."con_edition_days" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."con_editions" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."convention_agreements" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."convention_contacts" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."convention_documents" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."convention_mail_addresses" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."convention_practical_parts" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."conventions" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."costs" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."discord_actions" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."discord_rank_roles" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."edition_practical_parts" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."event_addresses" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."events" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."expense_claims" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."form_messages" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."incomes" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."kofi_names" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."late_arrivals" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."mail_attachments" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."mail_closings" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."mail_conversations" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."mail_folders" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."mail_messages" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."mail_server_removals" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."mailbox_holders" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."mailboxes" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."media" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."member_internal_roles" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."member_links" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."member_notes" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."members" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."module_access" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."money_years" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."notification_preferences" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."notifications" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."packing_list" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."packing_nights" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."page_versions" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."pages" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."pictionary_anime" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."post_partnerships" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."posts" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."programme_items" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."push_subscriptions" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."roster_entries" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."roster_withdrawals" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."scans" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."shift_ask_answers" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."shift_asks" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."signups" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."staff" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."staff_availability" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."staff_days" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."survey_participants" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."survey_responses" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."surveys" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."warns" ENABLE ROW LEVEL SECURITY;




ALTER PUBLICATION "supabase_realtime" OWNER TO "postgres";








GRANT USAGE ON SCHEMA "private" TO "authenticated";
GRANT USAGE ON SCHEMA "private" TO "service_role";



GRANT USAGE ON SCHEMA "public" TO "postgres";
GRANT USAGE ON SCHEMA "public" TO "anon";
GRANT USAGE ON SCHEMA "public" TO "authenticated";
GRANT USAGE ON SCHEMA "public" TO "service_role";

















































































































































































REVOKE ALL ON FUNCTION "private"."access_level"("target_module" "public"."dashboard_module") FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."access_level"("target_module" "public"."dashboard_module") TO "authenticated";



REVOKE ALL ON FUNCTION "private"."add_answer_files"("answer_id" bigint, "files" "jsonb") FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."announcement_audience"("ranks" "public"."member_rank"[], "internal_roles" "public"."internal_role"[]) FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."are_pictionary_hint_texts_short"("hints" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."are_pictionary_hint_texts_short"("hints" "jsonb") TO "authenticated";



REVOKE ALL ON FUNCTION "private"."are_pictionary_hints_valid"("hints" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."are_pictionary_hints_valid"("hints" "jsonb") TO "authenticated";



REVOKE ALL ON FUNCTION "private"."are_post_figures_valid"("figures" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."are_post_figures_valid"("figures" "jsonb") TO "authenticated";



REVOKE ALL ON FUNCTION "private"."are_survey_conditions_met"("answers" "jsonb", "conditions" "jsonb") FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."audit_action_module"("action" "text") FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."banned_since"("target_member" bigint) FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."block_stretches"("block_ids" bigint[]) FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."build_at_night"("moment" timestamp with time zone) FROM PUBLIC;



GRANT SELECT ON TABLE "public"."mail_messages" TO "authenticated";
GRANT SELECT,INSERT ON TABLE "public"."mail_messages" TO "service_role";



GRANT UPDATE("message_id") ON TABLE "public"."mail_messages" TO "service_role";



GRANT UPDATE("imap_uid") ON TABLE "public"."mail_messages" TO "service_role";



GRANT UPDATE("read_at") ON TABLE "public"."mail_messages" TO "authenticated";
GRANT UPDATE("read_at") ON TABLE "public"."mail_messages" TO "service_role";



GRANT UPDATE("sent_at") ON TABLE "public"."mail_messages" TO "service_role";



GRANT UPDATE("send_error") ON TABLE "public"."mail_messages" TO "service_role";



GRANT UPDATE("folder_id") ON TABLE "public"."mail_messages" TO "service_role";



GRANT UPDATE("is_seen_on_server") ON TABLE "public"."mail_messages" TO "service_role";



REVOKE ALL ON FUNCTION "private"."build_mail_answer_json"("answer" "public"."mail_messages") FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."can_answer_mail"() FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."can_answer_mail"() TO "authenticated";



REVOKE ALL ON FUNCTION "private"."can_delete_notes"() FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."can_delete_notes"() TO "authenticated";



REVOKE ALL ON FUNCTION "private"."can_scan"("target_event" bigint) FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."can_see_con"("target_event" bigint) FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."can_see_con"("target_event" bigint) TO "authenticated";



REVOKE ALL ON FUNCTION "private"."can_send_announcements"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."can_use_forms"() FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."can_use_forms"() TO "authenticated";



REVOKE ALL ON FUNCTION "private"."can_use_mailbox"("target_mailbox_id" bigint) FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."can_use_mailbox"("target_mailbox_id" bigint) TO "authenticated";



REVOKE ALL ON FUNCTION "private"."cancel_signups_of_deleted_account"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."check_mail_text"("body" "text", "closing" "text", "html" "text") FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."check_page_version_change"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."clean_mail_addresses"("addresses" "text"[]) FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."clear_bank_details_of_deleted_account"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."close_filled_ask"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."con_day_at"("target_event" bigint, "moment" timestamp with time zone) FROM PUBLIC;



GRANT SELECT,DELETE ON TABLE "public"."con_edition_days" TO "authenticated";



GRANT INSERT("event_id") ON TABLE "public"."con_edition_days" TO "authenticated";



GRANT INSERT("day"),UPDATE("day") ON TABLE "public"."con_edition_days" TO "authenticated";



GRANT INSERT("opens_at"),UPDATE("opens_at") ON TABLE "public"."con_edition_days" TO "authenticated";



GRANT INSERT("closes_at"),UPDATE("closes_at") ON TABLE "public"."con_edition_days" TO "authenticated";



REVOKE ALL ON FUNCTION "private"."con_day_closes_at"("con_day" "public"."con_edition_days") FROM PUBLIC;



GRANT SELECT("id") ON TABLE "public"."members" TO "authenticated";
GRANT SELECT("id") ON TABLE "public"."members" TO "service_role";



GRANT SELECT("discord_id") ON TABLE "public"."members" TO "authenticated";
GRANT SELECT("discord_id") ON TABLE "public"."members" TO "service_role";



GRANT SELECT("auth_user_id") ON TABLE "public"."members" TO "authenticated";
GRANT SELECT("auth_user_id") ON TABLE "public"."members" TO "service_role";



GRANT SELECT("discord_name") ON TABLE "public"."members" TO "authenticated";
GRANT UPDATE("discord_name") ON TABLE "public"."members" TO "service_role";



GRANT SELECT("discord_handle") ON TABLE "public"."members" TO "authenticated";
GRANT UPDATE("discord_handle") ON TABLE "public"."members" TO "service_role";



GRANT SELECT("discord_avatar_url") ON TABLE "public"."members" TO "authenticated";
GRANT UPDATE("discord_avatar_url") ON TABLE "public"."members" TO "service_role";



GRANT SELECT("rank") ON TABLE "public"."members" TO "authenticated";
GRANT UPDATE("rank") ON TABLE "public"."members" TO "service_role";



GRANT SELECT("rank_synced_at") ON TABLE "public"."members" TO "authenticated";
GRANT UPDATE("rank_synced_at") ON TABLE "public"."members" TO "service_role";



GRANT SELECT("in_server") ON TABLE "public"."members" TO "authenticated";
GRANT UPDATE("in_server") ON TABLE "public"."members" TO "service_role";



GRANT SELECT("display_name"),UPDATE("display_name") ON TABLE "public"."members" TO "authenticated";



GRANT SELECT("favourite_anime"),UPDATE("favourite_anime") ON TABLE "public"."members" TO "authenticated";



GRANT SELECT("card_photo"),UPDATE("card_photo") ON TABLE "public"."members" TO "authenticated";



GRANT SELECT("show_on_thank_you_wall"),UPDATE("show_on_thank_you_wall") ON TABLE "public"."members" TO "authenticated";



GRANT SELECT("created_at") ON TABLE "public"."members" TO "authenticated";



GRANT SELECT("joined_at") ON TABLE "public"."members" TO "authenticated";



GRANT SELECT("last_seen_at") ON TABLE "public"."members" TO "authenticated";



GRANT SELECT("card_photo_url") ON TABLE "public"."members" TO "authenticated";



GRANT SELECT("about"),UPDATE("about") ON TABLE "public"."members" TO "authenticated";



GRANT SELECT("deleted_at") ON TABLE "public"."members" TO "authenticated";



GRANT SELECT("answered_card_steps"),UPDATE("answered_card_steps") ON TABLE "public"."members" TO "authenticated";



REVOKE ALL ON FUNCTION "private"."count_visit"("target_event" bigint, "visitor" "public"."members", "is_card_scan" boolean) FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."counting_warns"("target_member" bigint, "target_colour" "public"."warn_colour") FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."create_con_edition"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."current_member_id"() FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."current_member_id"() TO "authenticated";
GRANT ALL ON FUNCTION "private"."current_member_id"() TO "service_role";



REVOKE ALL ON FUNCTION "private"."current_rank"() FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."current_rank"() TO "authenticated";



REVOKE ALL ON FUNCTION "private"."deploy_after_page_delete"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."describe_shift_change"("target_staff" bigint, "target_block" bigint) FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."dutch_time_span"("starts_at" timestamp with time zone, "ends_at" timestamp with time zone) FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."end_expired_posts"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."event_page_url"("target_event" bigint) FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."fill_open_spots"("target_event" bigint) FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."fill_spots_after_new_limit"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."find_media_uses"("media_path" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."find_media_uses"("media_path" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "private"."find_shown_survey_pages"("pages" "jsonb", "answers" "jsonb") FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."find_survey_problem"("pages" "jsonb") FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."find_survey_question_problem"("question" "jsonb", "is_follow_up" boolean) FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."first_name"("target_member" bigint) FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."fixed_access"("cell_rank" "public"."member_rank", "cell_internal_role" "public"."internal_role", "cell_module" "public"."dashboard_module") FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."forget_member"("target_member" bigint) FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."format_block_stretches"("block_ids" bigint[]) FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."format_clock_time"("moment" timestamp with time zone) FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."format_euros"("cents" integer) FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."has_unsafe_link"("target" "jsonb", "key" "text") FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."is_banned"("target_member" bigint) FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."is_block_shape"("block" "jsonb") FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."is_con_staff"("target_event" bigint) FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."is_con_staff"("target_event" bigint) TO "authenticated";



REVOKE ALL ON FUNCTION "private"."is_convention_staff"("target_convention" bigint) FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."is_convention_staff"("target_convention" bigint) TO "authenticated";



REVOKE ALL ON FUNCTION "private"."is_in_team"("target_member" bigint) FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."is_mail_address"("address" "text") FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."is_page_address"("address" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."is_page_address"("address" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "private"."is_receipt_used"("path" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."is_receipt_used"("path" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "private"."is_roster_hidden"("target_event" bigint) FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."is_roster_hidden"("target_event" bigint) TO "authenticated";



REVOKE ALL ON FUNCTION "private"."is_survey_condition_met"("answer" "jsonb", "condition" "jsonb") FROM PUBLIC;



GRANT SELECT ON TABLE "public"."surveys" TO "authenticated";



GRANT SELECT("id") ON TABLE "public"."surveys" TO "anon";



GRANT SELECT("title") ON TABLE "public"."surveys" TO "anon";
GRANT INSERT("title"),UPDATE("title") ON TABLE "public"."surveys" TO "authenticated";



GRANT SELECT("status") ON TABLE "public"."surveys" TO "anon";



GRANT SELECT("fill_modes") ON TABLE "public"."surveys" TO "anon";
GRANT INSERT("fill_modes"),UPDATE("fill_modes") ON TABLE "public"."surveys" TO "authenticated";



GRANT SELECT("closes_on") ON TABLE "public"."surveys" TO "anon";
GRANT INSERT("closes_on"),UPDATE("closes_on") ON TABLE "public"."surveys" TO "authenticated";



GRANT INSERT("event_id") ON TABLE "public"."surveys" TO "authenticated";



GRANT SELECT("pages") ON TABLE "public"."surveys" TO "anon";
GRANT INSERT("pages"),UPDATE("pages") ON TABLE "public"."surveys" TO "authenticated";



REVOKE ALL ON FUNCTION "private"."is_survey_open"("survey" "public"."surveys") FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."is_web_developer"() FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."is_web_developer"() TO "authenticated";



REVOKE ALL ON FUNCTION "private"."keep_con_day_in_use"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."keep_deleted_member_without_rank"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."keep_own_manage_access"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."keep_roster_way_in_use"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."limit_convention_mail_addresses"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."limit_survey_answers_by_ip"("target_survey" bigint) FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."link_member_to_auth_user"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."list_survey_answer_places"("question" "jsonb") FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."list_survey_questions"("pages" "jsonb") FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."log_event_published"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."log_expense_claim_paid"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."log_internal_role_change"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."log_moderation_step"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."log_module_access_change"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."log_note_removed"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."log_page_version_approved"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."log_post_published"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."log_survey_sent"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."mail_sync_batch_size"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."may_be_on_thank_you_wall"("target_member" bigint) FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."may_hold_mailbox"("target_member_id" bigint) FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."may_hold_mailbox"("target_member_id" bigint) TO "authenticated";



REVOKE ALL ON FUNCTION "private"."may_open_messages"("target_member_id" bigint) FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."may_use_forms"("target_member_id" bigint) FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."member_access_level"("target_member_id" bigint, "target_module" "public"."dashboard_module") FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."moderation_is_kept"("target_member" bigint) FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."my_blocks_url"("target_event" bigint) FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."notify_changed_address"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."notify_changed_event"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."notify_event_full"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."notify_internal_role_given"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."notify_mail_readers"("target_mailbox_id" bigint, "target_conversation_id" bigint, "title" "text", "body" "text") FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."notify_new_expense_claim"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."notify_new_form"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."notify_new_mail"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."notify_new_staff"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."notify_published_event"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."notify_signups"("target_event" bigint, "title" "text", "body" "text") FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."notify_staff_of_published_con"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."page_editor_url"("target_page" bigint) FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."pass_expired_offers"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."protect_fixed_access_cells"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."put_mail_in_conversation"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."queue_mail_server_removal"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."read_form_replies"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."receipts_kept_from"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."refuse_audit_log_change"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."refuse_removing_used_media"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."refuse_thank_you_wall_without_support"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."remove_convention_documents"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."remove_expired_data"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."remove_site_account"("target_member" bigint) FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."request_deploy"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."request_expired_files_removal"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."request_mail_sync"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."request_mail_sync_for_answer"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."send_event_reminders"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."send_push_for_notification"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."send_shift_reminders"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."set_mail_topic"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."site_roles"("target_member" bigint) FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."supporter_tier"("target_member" bigint) FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."survey_length"("question_count" integer) FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."tell_moved_part"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."tell_staff"("target_event" bigint, "member_ids" bigint[]) FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."tier_for_total"("total_cents" bigint) FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."touch_post"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."touch_practical_part"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."update_mail_conversation"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."answer_ask"("target_ask" bigint, "can_help" boolean) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."answer_ask"("target_ask" bigint, "can_help" boolean) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."approve_expense_claim"("target_claim" bigint) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."approve_expense_claim"("target_claim" bigint) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."approve_page_version"("target_version" bigint, "seen_at" timestamp with time zone) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."approve_page_version"("target_version" bigint, "seen_at" timestamp with time zone) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."arrange_night"("target_day" bigint, "picks" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."arrange_night"("target_day" bigint, "picks" "jsonb") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."ask_staff"("target_block" bigint, "target_staff" bigint[]) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."ask_staff"("target_block" bigint, "target_staff" bigint[]) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."assign_to_block"("target_block" bigint, "target_staff" bigint[]) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."assign_to_block"("target_block" bigint, "target_staff" bigint[]) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."ban_member"("target_member" bigint, "reason" "text", "also_in_discord" boolean) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."ban_member"("target_member" bigint, "reason" "text", "also_in_discord" boolean) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."cancel_signup"("target_event" bigint) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."cancel_signup"("target_event" bigint) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."choose_blocks"("target_day" bigint, "can_come" boolean, "chosen_blocks" bigint[]) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."choose_blocks"("target_day" bigint, "can_come" boolean, "chosen_blocks" bigint[]) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."clear_removed_receipts"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."clear_removed_receipts"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."close_survey"("target_survey" bigint) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."close_survey"("target_survey" bigint) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."con_staff"("target_event" bigint) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."con_staff"("target_event" bigint) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."cons_people"("member_ids" bigint[]) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."cons_people"("member_ids" bigint[]) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."content_people"("member_ids" bigint[]) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."content_people"("member_ids" bigint[]) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."convention_edition_numbers"("target_convention" bigint) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."convention_edition_numbers"("target_convention" bigint) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."convention_mail"("target_convention" bigint) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."convention_mail"("target_convention" bigint) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."count_announcement_audience"("ranks" "public"."member_rank"[], "internal_roles" "public"."internal_role"[]) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."count_announcement_audience"("ranks" "public"."member_rank"[], "internal_roles" "public"."internal_role"[]) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."count_staff"("target_event" bigint) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."count_staff"("target_event" bigint) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."decide_withdrawal"("target_withdrawal" bigint, "remove" boolean, "answer" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."decide_withdrawal"("target_withdrawal" bigint, "remove" boolean, "answer" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."delete_event"("target_event" bigint, "message" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."delete_event"("target_event" bigint, "message" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."delete_my_account"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."delete_my_account"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."delete_my_survey_response"("target_survey" bigint) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."delete_my_survey_response"("target_survey" bigint) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."event_claims"("target_event" bigint) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."event_claims"("target_event" bigint) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."event_hosts"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."event_hosts"() TO "anon";
GRANT ALL ON FUNCTION "public"."event_hosts"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."event_people"("target_event" bigint) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."event_people"("target_event" bigint) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."event_scans"("target_event" bigint) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."event_scans"("target_event" bigint) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."find_mail_sync_work"("target_mailbox_id" bigint) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."find_mail_sync_work"("target_mailbox_id" bigint) TO "service_role";



REVOKE ALL ON FUNCTION "public"."find_message_senders"("addresses" "text"[]) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."find_message_senders"("addresses" "text"[]) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."finish_mail_sync"("results" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."finish_mail_sync"("results" "jsonb") TO "service_role";



REVOKE ALL ON FUNCTION "public"."generate_blocks"("target_day" bigint) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."generate_blocks"("target_day" bigint) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."give_warn"("target_member" bigint, "warn_colour" "public"."warn_colour", "reason" "text", "discord_message_url" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."give_warn"("target_member" bigint, "warn_colour" "public"."warn_colour", "reason" "text", "discord_message_url" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."list_answer_writers"("member_ids" bigint[]) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."list_answer_writers"("member_ids" bigint[]) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."list_cons_editors"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."list_cons_editors"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."list_expired_files"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."list_expired_files"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."list_mail_organisations"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."list_mail_organisations"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."list_mailbox_holders"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."list_mailbox_holders"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."list_own_mail_closing_members"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."list_own_mail_closing_members"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."list_own_mailboxes"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."list_own_mailboxes"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."list_signups"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."list_signups"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."mark_expense_claims_paid"("target_claims" bigint[]) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."mark_expense_claims_paid"("target_claims" bigint[]) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."media_uses"("target_media" bigint) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."media_uses"("target_media" bigint) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."money_people"("member_ids" bigint[]) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."money_people"("member_ids" bigint[]) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."my_access"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."my_access"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."my_badges"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."my_badges"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."my_ban"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."my_ban"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."my_card_token"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."my_card_token"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."my_next_con"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."my_next_con"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."my_role_access"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."my_role_access"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."my_support"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."my_support"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."my_warns"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."my_warns"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."pass_availability"("target_event" bigint, "days" "jsonb", "note" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."pass_availability"("target_event" bigint, "days" "jsonb", "note" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."post_authors"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."post_authors"() TO "anon";
GRANT ALL ON FUNCTION "public"."post_authors"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."publish_post"("target_post" bigint, "new_slug" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."publish_post"("target_post" bigint, "new_slug" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."reject_expense_claim"("target_claim" bigint, "reason" "text", "message" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."reject_expense_claim"("target_claim" bigint, "reason" "text", "message" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."remind_staff"("target_event" bigint, "target_staff" bigint[]) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."remind_staff"("target_event" bigint, "target_staff" bigint[]) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."remove_member_note"("target_note" bigint) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."remove_member_note"("target_note" bigint) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."remove_vanished_mail"("target_folder_id" bigint, "kept_uids" bigint[], "listed_up_to" bigint) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."remove_vanished_mail"("target_folder_id" bigint, "kept_uids" bigint[], "listed_up_to" bigint) TO "service_role";



REVOKE ALL ON FUNCTION "public"."reply_to_message"("form_message_id" bigint, "conversation_id" bigint, "body" "text", "closing" "text", "html" "text", "files" "jsonb", "to_address" "text", "cc_addresses" "text"[], "bcc_addresses" "text"[]) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."reply_to_message"("form_message_id" bigint, "conversation_id" bigint, "body" "text", "closing" "text", "html" "text", "files" "jsonb", "to_address" "text", "cc_addresses" "text"[], "bcc_addresses" "text"[]) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."report_late"("target_event" bigint, "shift_start" timestamp with time zone, "arrival" timestamp with time zone, "note" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."report_late"("target_event" bigint, "shift_start" timestamp with time zone, "arrival" timestamp with time zone, "note" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."report_mail_delivery"("target_mailbox_id" bigint, "original_message_id" "text", "reported_recipient" "text", "problem" "public"."mail_delivery_problem", "note" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."report_mail_delivery"("target_mailbox_id" bigint, "original_message_id" "text", "reported_recipient" "text", "problem" "public"."mail_delivery_problem", "note" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."request_withdrawal"("chosen_blocks" bigint[], "reason" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."request_withdrawal"("chosen_blocks" bigint[], "reason" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."resend_answer"("answer_id" bigint) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."resend_answer"("answer_id" bigint) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."reset_mail_folder"("target_folder_id" bigint, "new_uid_validity" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."reset_mail_folder"("target_folder_id" bigint, "new_uid_validity" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."return_page_version"("target_version" bigint, "message" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."return_page_version"("target_version" bigint, "message" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."revoke_warn"("target_warn" bigint, "reason" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."revoke_warn"("target_warn" bigint, "reason" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."roster_phase"("target_event" bigint) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."roster_phase"("target_event" bigint) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."save_con"("target_event" bigint, "from_status" "public"."event_status", "changes" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."save_con"("target_event" bigint, "from_status" "public"."event_status", "changes" "jsonb") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."save_member_file"("entries" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."save_member_file"("entries" "jsonb") TO "service_role";



REVOKE ALL ON FUNCTION "public"."save_module_access"("changes" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."save_module_access"("changes" "jsonb") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."scan_member"("target_event" bigint, "target_member" bigint) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."scan_member"("target_event" bigint, "target_member" bigint) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."scan_member_card"("target_event" bigint, "card" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."scan_member_card"("target_event" bigint, "card" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."scans_per_hour"("target_event" bigint) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."scans_per_hour"("target_event" bigint) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."search_hosts"("search" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."search_hosts"("search" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."search_money_members"("search" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."search_money_members"("search" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."search_thanks_members"("search" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."search_thanks_members"("search" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."search_visitors"("target_event" bigint, "search" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."search_visitors"("target_event" bigint, "search" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."send_announcement"("title" "text", "body" "text", "href" "text", "ranks" "public"."member_rank"[], "internal_roles" "public"."internal_role"[]) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."send_announcement"("title" "text", "body" "text", "href" "text", "ranks" "public"."member_rank"[], "internal_roles" "public"."internal_role"[]) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."send_new_mail"("target_mailbox_id" bigint, "to_address" "text", "subject" "text", "body" "text", "cc_addresses" "text"[], "bcc_addresses" "text"[], "closing" "text", "html" "text", "files" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."send_new_mail"("target_mailbox_id" bigint, "to_address" "text", "subject" "text", "body" "text", "cc_addresses" "text"[], "bcc_addresses" "text"[], "closing" "text", "html" "text", "files" "jsonb") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."send_page_for_approval"("target_version" bigint, "message" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."send_page_for_approval"("target_version" bigint, "message" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."send_roster"("target_event" bigint) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."send_roster"("target_event" bigint) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."send_survey"("target_survey" bigint, "audience" "public"."survey_audience") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."send_survey"("target_survey" bigint, "audience" "public"."survey_audience") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."set_convention_mail_addresses"("target_convention" bigint, "addresses" "text"[]) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."set_convention_mail_addresses"("target_convention" bigint, "addresses" "text"[]) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."set_convention_practical"("target_convention" bigint, "convention_address" "text", "parts" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."set_convention_practical"("target_convention" bigint, "convention_address" "text", "parts" "jsonb") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."set_edition_practical"("target_event" bigint, "parts" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."set_edition_practical"("target_event" bigint, "parts" "jsonb") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."set_mailbox_holders"("target_mailbox_id" bigint, "holder_ids" bigint[]) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."set_mailbox_holders"("target_mailbox_id" bigint, "holder_ids" bigint[]) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."sign_up"("target_event" bigint) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."sign_up"("target_event" bigint) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."stand_visits"("event_ids" bigint[]) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."stand_visits"("event_ids" bigint[]) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."start_mail_sync"("addresses" "text"[]) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."start_mail_sync"("addresses" "text"[]) TO "service_role";



REVOKE ALL ON FUNCTION "public"."submit_form_message"("topic" "public"."message_topic", "name" "text", "email" "text", "subject" "text", "message" "text", "page" "text", "fields" "jsonb", "website" "text", "discord_handle" "text", "form_name" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."submit_form_message"("topic" "public"."message_topic", "name" "text", "email" "text", "subject" "text", "message" "text", "page" "text", "fields" "jsonb", "website" "text", "discord_handle" "text", "form_name" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."submit_form_message"("topic" "public"."message_topic", "name" "text", "email" "text", "subject" "text", "message" "text", "page" "text", "fields" "jsonb", "website" "text", "discord_handle" "text", "form_name" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."submit_survey_response"("target_survey" bigint, "fill_mode" "public"."survey_fill_mode", "answers" "jsonb", "discord_name" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."submit_survey_response"("target_survey" bigint, "fill_mode" "public"."survey_fill_mode", "answers" "jsonb", "discord_name" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."submit_survey_response"("target_survey" bigint, "fill_mode" "public"."survey_fill_mode", "answers" "jsonb", "discord_name" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."survey_open_answers"("target_survey" bigint, "question_key" "text", "filters" "jsonb", "opened_by" integer, "search" "text", "skip" integer, "size" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."survey_open_answers"("target_survey" bigint, "question_key" "text", "filters" "jsonb", "opened_by" integer, "search" "text", "skip" integer, "size" integer) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."survey_results"("target_survey" bigint, "filters" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."survey_results"("target_survey" bigint, "filters" "jsonb") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."take_offered_spot"("target_event" bigint) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."take_offered_spot"("target_event" bigint) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."team_members"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."team_members"() TO "anon";
GRANT ALL ON FUNCTION "public"."team_members"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."thank_you_wall"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."thank_you_wall"() TO "anon";
GRANT ALL ON FUNCTION "public"."thank_you_wall"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."treasurer_name"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."treasurer_name"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."undo_visit"("target_event" bigint, "target_member" bigint) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."undo_visit"("target_event" bigint, "target_member" bigint) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."web_developer_name"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."web_developer_name"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."who_goes"("target_slugs" "text"[]) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."who_goes"("target_slugs" "text"[]) TO "anon";
GRANT ALL ON FUNCTION "public"."who_goes"("target_slugs" "text"[]) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."year_overview"("target_year" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."year_overview"("target_year" integer) TO "authenticated";
























GRANT SELECT ON TABLE "public"."audit_log" TO "authenticated";



GRANT UPDATE ON SEQUENCE "public"."audit_log_id_seq" TO "anon";
GRANT UPDATE ON SEQUENCE "public"."audit_log_id_seq" TO "authenticated";
GRANT UPDATE ON SEQUENCE "public"."audit_log_id_seq" TO "service_role";



GRANT SELECT ON TABLE "public"."bans" TO "authenticated";



GRANT SELECT("id") ON TABLE "public"."bans" TO "service_role";



GRANT SELECT("member_id") ON TABLE "public"."bans" TO "service_role";



GRANT SELECT("lifted_at"),UPDATE("lifted_at") ON TABLE "public"."bans" TO "service_role";



GRANT UPDATE ON SEQUENCE "public"."bans_id_seq" TO "anon";
GRANT UPDATE ON SEQUENCE "public"."bans_id_seq" TO "authenticated";
GRANT UPDATE ON SEQUENCE "public"."bans_id_seq" TO "service_role";



GRANT SELECT ON TABLE "public"."blocks" TO "authenticated";



GRANT UPDATE ON SEQUENCE "public"."blocks_id_seq" TO "anon";
GRANT UPDATE ON SEQUENCE "public"."blocks_id_seq" TO "authenticated";
GRANT UPDATE ON SEQUENCE "public"."blocks_id_seq" TO "service_role";



GRANT UPDATE ON SEQUENCE "public"."con_edition_days_id_seq" TO "anon";
GRANT UPDATE ON SEQUENCE "public"."con_edition_days_id_seq" TO "authenticated";
GRANT UPDATE ON SEQUENCE "public"."con_edition_days_id_seq" TO "service_role";



GRANT SELECT ON TABLE "public"."con_editions" TO "authenticated";



GRANT SELECT("event_id") ON TABLE "public"."con_editions" TO "anon";



GRANT UPDATE("block_minutes") ON TABLE "public"."con_editions" TO "authenticated";



GRANT UPDATE("min_per_block") ON TABLE "public"."con_editions" TO "authenticated";



GRANT UPDATE("max_per_block") ON TABLE "public"."con_editions" TO "authenticated";



GRANT UPDATE("signup_closes_at") ON TABLE "public"."con_editions" TO "authenticated";



GRANT UPDATE("setup_at") ON TABLE "public"."con_editions" TO "authenticated";



GRANT UPDATE("staff_entrance") ON TABLE "public"."con_editions" TO "authenticated";



GRANT UPDATE("stand") ON TABLE "public"."con_editions" TO "authenticated";



GRANT UPDATE("needs_con_ticket") ON TABLE "public"."con_editions" TO "authenticated";
GRANT SELECT("needs_con_ticket") ON TABLE "public"."con_editions" TO "anon";



GRANT UPDATE("ticket_url") ON TABLE "public"."con_editions" TO "authenticated";
GRANT SELECT("ticket_url") ON TABLE "public"."con_editions" TO "anon";



GRANT UPDATE("convention_id") ON TABLE "public"."con_editions" TO "authenticated";



GRANT UPDATE("team_fills_roster") ON TABLE "public"."con_editions" TO "authenticated";



GRANT UPDATE("roster_sent_at") ON TABLE "public"."con_editions" TO "authenticated";



GRANT SELECT ON TABLE "public"."convention_agreements" TO "authenticated";



GRANT INSERT("convention_id") ON TABLE "public"."convention_agreements" TO "authenticated";



GRANT INSERT("text") ON TABLE "public"."convention_agreements" TO "authenticated";



GRANT UPDATE ON SEQUENCE "public"."convention_agreements_id_seq" TO "anon";
GRANT UPDATE ON SEQUENCE "public"."convention_agreements_id_seq" TO "authenticated";
GRANT UPDATE ON SEQUENCE "public"."convention_agreements_id_seq" TO "service_role";



GRANT SELECT,DELETE ON TABLE "public"."convention_contacts" TO "authenticated";



GRANT INSERT("convention_id") ON TABLE "public"."convention_contacts" TO "authenticated";



GRANT INSERT("member_id") ON TABLE "public"."convention_contacts" TO "authenticated";



GRANT INSERT("name"),UPDATE("name") ON TABLE "public"."convention_contacts" TO "authenticated";



GRANT INSERT("role"),UPDATE("role") ON TABLE "public"."convention_contacts" TO "authenticated";



GRANT INSERT("organisation"),UPDATE("organisation") ON TABLE "public"."convention_contacts" TO "authenticated";



GRANT INSERT("email"),UPDATE("email") ON TABLE "public"."convention_contacts" TO "authenticated";



GRANT INSERT("phone"),UPDATE("phone") ON TABLE "public"."convention_contacts" TO "authenticated";



GRANT INSERT("note"),UPDATE("note") ON TABLE "public"."convention_contacts" TO "authenticated";



GRANT UPDATE ON SEQUENCE "public"."convention_contacts_id_seq" TO "anon";
GRANT UPDATE ON SEQUENCE "public"."convention_contacts_id_seq" TO "authenticated";
GRANT UPDATE ON SEQUENCE "public"."convention_contacts_id_seq" TO "service_role";



GRANT SELECT,DELETE ON TABLE "public"."convention_documents" TO "authenticated";



GRANT INSERT("event_id"),UPDATE("event_id") ON TABLE "public"."convention_documents" TO "authenticated";



GRANT INSERT("name"),UPDATE("name") ON TABLE "public"."convention_documents" TO "authenticated";



GRANT INSERT("storage_path") ON TABLE "public"."convention_documents" TO "authenticated";



GRANT INSERT("size_bytes") ON TABLE "public"."convention_documents" TO "authenticated";



GRANT INSERT("is_for_staff"),UPDATE("is_for_staff") ON TABLE "public"."convention_documents" TO "authenticated";



GRANT UPDATE ON SEQUENCE "public"."convention_documents_id_seq" TO "anon";
GRANT UPDATE ON SEQUENCE "public"."convention_documents_id_seq" TO "authenticated";
GRANT UPDATE ON SEQUENCE "public"."convention_documents_id_seq" TO "service_role";



GRANT SELECT,DELETE ON TABLE "public"."convention_mail_addresses" TO "authenticated";



GRANT INSERT("convention_id") ON TABLE "public"."convention_mail_addresses" TO "authenticated";



GRANT INSERT("address") ON TABLE "public"."convention_mail_addresses" TO "authenticated";



GRANT SELECT,DELETE ON TABLE "public"."convention_practical_parts" TO "authenticated";



GRANT INSERT("convention_id") ON TABLE "public"."convention_practical_parts" TO "authenticated";



GRANT INSERT("position"),UPDATE("position") ON TABLE "public"."convention_practical_parts" TO "authenticated";



GRANT INSERT("title"),UPDATE("title") ON TABLE "public"."convention_practical_parts" TO "authenticated";



GRANT INSERT("facts"),UPDATE("facts") ON TABLE "public"."convention_practical_parts" TO "authenticated";



GRANT INSERT("icon"),UPDATE("icon") ON TABLE "public"."convention_practical_parts" TO "authenticated";



GRANT UPDATE ON SEQUENCE "public"."convention_practical_parts_id_seq" TO "anon";
GRANT UPDATE ON SEQUENCE "public"."convention_practical_parts_id_seq" TO "authenticated";
GRANT UPDATE ON SEQUENCE "public"."convention_practical_parts_id_seq" TO "service_role";



GRANT SELECT,DELETE ON TABLE "public"."conventions" TO "authenticated";



GRANT INSERT("name"),UPDATE("name") ON TABLE "public"."conventions" TO "authenticated";



GRANT INSERT("place"),UPDATE("place") ON TABLE "public"."conventions" TO "authenticated";



GRANT INSERT("address"),UPDATE("address") ON TABLE "public"."conventions" TO "authenticated";



GRANT INSERT("editions_per_year"),UPDATE("editions_per_year") ON TABLE "public"."conventions" TO "authenticated";



GRANT INSERT("website"),UPDATE("website") ON TABLE "public"."conventions" TO "authenticated";



GRANT INSERT("contact_member_id"),UPDATE("contact_member_id") ON TABLE "public"."conventions" TO "authenticated";



GRANT INSERT("short_name"),UPDATE("short_name") ON TABLE "public"."conventions" TO "authenticated";



GRANT INSERT("colour"),UPDATE("colour") ON TABLE "public"."conventions" TO "authenticated";



GRANT INSERT("has_stand"),UPDATE("has_stand") ON TABLE "public"."conventions" TO "authenticated";



GRANT INSERT("has_events"),UPDATE("has_events") ON TABLE "public"."conventions" TO "authenticated";



GRANT INSERT("logo_path"),UPDATE("logo_path") ON TABLE "public"."conventions" TO "authenticated";



GRANT UPDATE ON SEQUENCE "public"."conventions_id_seq" TO "anon";
GRANT UPDATE ON SEQUENCE "public"."conventions_id_seq" TO "authenticated";
GRANT UPDATE ON SEQUENCE "public"."conventions_id_seq" TO "service_role";



GRANT SELECT,DELETE ON TABLE "public"."costs" TO "authenticated";



GRANT INSERT("event_id"),UPDATE("event_id") ON TABLE "public"."costs" TO "authenticated";



GRANT INSERT("description"),UPDATE("description") ON TABLE "public"."costs" TO "authenticated";



GRANT INSERT("category"),UPDATE("category") ON TABLE "public"."costs" TO "authenticated";



GRANT INSERT("amount_cents"),UPDATE("amount_cents") ON TABLE "public"."costs" TO "authenticated";



GRANT INSERT("spent_on"),UPDATE("spent_on") ON TABLE "public"."costs" TO "authenticated";



GRANT INSERT("paid_with"),UPDATE("paid_with") ON TABLE "public"."costs" TO "authenticated";



GRANT INSERT("receipt_path"),UPDATE("receipt_path") ON TABLE "public"."costs" TO "authenticated";



GRANT UPDATE ON SEQUENCE "public"."costs_id_seq" TO "anon";
GRANT UPDATE ON SEQUENCE "public"."costs_id_seq" TO "authenticated";
GRANT UPDATE ON SEQUENCE "public"."costs_id_seq" TO "service_role";



GRANT SELECT ON TABLE "public"."discord_actions" TO "service_role";



GRANT UPDATE("done_at") ON TABLE "public"."discord_actions" TO "service_role";



GRANT UPDATE("failed_reason") ON TABLE "public"."discord_actions" TO "service_role";



GRANT UPDATE ON SEQUENCE "public"."discord_actions_id_seq" TO "anon";
GRANT UPDATE ON SEQUENCE "public"."discord_actions_id_seq" TO "authenticated";
GRANT UPDATE ON SEQUENCE "public"."discord_actions_id_seq" TO "service_role";



GRANT SELECT ON TABLE "public"."discord_rank_roles" TO "service_role";



GRANT SELECT,DELETE ON TABLE "public"."edition_practical_parts" TO "authenticated";



GRANT INSERT("event_id") ON TABLE "public"."edition_practical_parts" TO "authenticated";



GRANT INSERT("convention_part_id") ON TABLE "public"."edition_practical_parts" TO "authenticated";



GRANT INSERT("is_hidden") ON TABLE "public"."edition_practical_parts" TO "authenticated";



GRANT INSERT("position") ON TABLE "public"."edition_practical_parts" TO "authenticated";



GRANT INSERT("title") ON TABLE "public"."edition_practical_parts" TO "authenticated";



GRANT INSERT("icon") ON TABLE "public"."edition_practical_parts" TO "authenticated";



GRANT INSERT("facts") ON TABLE "public"."edition_practical_parts" TO "authenticated";



GRANT UPDATE ON SEQUENCE "public"."edition_practical_parts_id_seq" TO "anon";
GRANT UPDATE ON SEQUENCE "public"."edition_practical_parts_id_seq" TO "authenticated";
GRANT UPDATE ON SEQUENCE "public"."edition_practical_parts_id_seq" TO "service_role";



GRANT SELECT,DELETE ON TABLE "public"."event_addresses" TO "authenticated";



GRANT INSERT("event_id") ON TABLE "public"."event_addresses" TO "authenticated";



GRANT INSERT("address"),UPDATE("address") ON TABLE "public"."event_addresses" TO "authenticated";



GRANT SELECT ON TABLE "public"."events" TO "authenticated";



GRANT SELECT("id") ON TABLE "public"."events" TO "anon";



GRANT INSERT("slug") ON TABLE "public"."events" TO "authenticated";
GRANT SELECT("slug") ON TABLE "public"."events" TO "anon";



GRANT INSERT("kind") ON TABLE "public"."events" TO "authenticated";
GRANT SELECT("kind") ON TABLE "public"."events" TO "anon";



GRANT INSERT("status"),UPDATE("status") ON TABLE "public"."events" TO "authenticated";
GRANT SELECT("status") ON TABLE "public"."events" TO "anon";



GRANT INSERT("photo_path"),UPDATE("photo_path") ON TABLE "public"."events" TO "authenticated";
GRANT SELECT("photo_path") ON TABLE "public"."events" TO "anon";



GRANT INSERT("name"),UPDATE("name") ON TABLE "public"."events" TO "authenticated";
GRANT SELECT("name") ON TABLE "public"."events" TO "anon";



GRANT INSERT("short_description"),UPDATE("short_description") ON TABLE "public"."events" TO "authenticated";
GRANT SELECT("short_description") ON TABLE "public"."events" TO "anon";



GRANT INSERT("description"),UPDATE("description") ON TABLE "public"."events" TO "authenticated";
GRANT SELECT("description") ON TABLE "public"."events" TO "anon";



GRANT INSERT("starts_at"),UPDATE("starts_at") ON TABLE "public"."events" TO "authenticated";
GRANT SELECT("starts_at") ON TABLE "public"."events" TO "anon";



GRANT INSERT("ends_at"),UPDATE("ends_at") ON TABLE "public"."events" TO "authenticated";
GRANT SELECT("ends_at") ON TABLE "public"."events" TO "anon";



GRANT INSERT("place"),UPDATE("place") ON TABLE "public"."events" TO "authenticated";
GRANT SELECT("place") ON TABLE "public"."events" TO "anon";



GRANT INSERT("is_weekly"),UPDATE("is_weekly") ON TABLE "public"."events" TO "authenticated";
GRANT SELECT("is_weekly") ON TABLE "public"."events" TO "anon";



GRANT INSERT("signup_limit"),UPDATE("signup_limit") ON TABLE "public"."events" TO "authenticated";
GRANT SELECT("signup_limit") ON TABLE "public"."events" TO "anon";



GRANT INSERT("contribution"),UPDATE("contribution") ON TABLE "public"."events" TO "authenticated";
GRANT SELECT("contribution") ON TABLE "public"."events" TO "anon";



GRANT INSERT("bring_along"),UPDATE("bring_along") ON TABLE "public"."events" TO "authenticated";
GRANT SELECT("bring_along") ON TABLE "public"."events" TO "anon";



GRANT INSERT("age_note"),UPDATE("age_note") ON TABLE "public"."events" TO "authenticated";
GRANT SELECT("age_note") ON TABLE "public"."events" TO "anon";



GRANT INSERT("has_waitlist"),UPDATE("has_waitlist") ON TABLE "public"."events" TO "authenticated";



GRANT INSERT("contribution_cents"),UPDATE("contribution_cents") ON TABLE "public"."events" TO "authenticated";
GRANT SELECT("contribution_cents") ON TABLE "public"."events" TO "anon";



GRANT UPDATE ON SEQUENCE "public"."events_id_seq" TO "anon";
GRANT UPDATE ON SEQUENCE "public"."events_id_seq" TO "authenticated";
GRANT UPDATE ON SEQUENCE "public"."events_id_seq" TO "service_role";



GRANT SELECT ON TABLE "public"."expense_claims" TO "authenticated";



GRANT INSERT("event_id") ON TABLE "public"."expense_claims" TO "authenticated";



GRANT INSERT("description") ON TABLE "public"."expense_claims" TO "authenticated";



GRANT INSERT("amount_cents") ON TABLE "public"."expense_claims" TO "authenticated";



GRANT INSERT("receipt_date") ON TABLE "public"."expense_claims" TO "authenticated";



GRANT INSERT("receipt_path") ON TABLE "public"."expense_claims" TO "authenticated";



GRANT INSERT("iban") ON TABLE "public"."expense_claims" TO "authenticated";



GRANT INSERT("account_holder") ON TABLE "public"."expense_claims" TO "authenticated";



GRANT UPDATE ON SEQUENCE "public"."expense_claims_id_seq" TO "anon";
GRANT UPDATE ON SEQUENCE "public"."expense_claims_id_seq" TO "authenticated";
GRANT UPDATE ON SEQUENCE "public"."expense_claims_id_seq" TO "service_role";



GRANT SELECT,DELETE ON TABLE "public"."form_messages" TO "authenticated";



GRANT UPDATE("read_at") ON TABLE "public"."form_messages" TO "authenticated";



GRANT UPDATE("archived_at") ON TABLE "public"."form_messages" TO "authenticated";



GRANT UPDATE ON SEQUENCE "public"."form_messages_id_seq" TO "anon";
GRANT UPDATE ON SEQUENCE "public"."form_messages_id_seq" TO "authenticated";
GRANT UPDATE ON SEQUENCE "public"."form_messages_id_seq" TO "service_role";



GRANT SELECT,DELETE ON TABLE "public"."incomes" TO "authenticated";



GRANT INSERT("kind"),UPDATE("kind") ON TABLE "public"."incomes" TO "authenticated";
GRANT INSERT("kind") ON TABLE "public"."incomes" TO "service_role";



GRANT INSERT("source"),UPDATE("source") ON TABLE "public"."incomes" TO "authenticated";
GRANT INSERT("source") ON TABLE "public"."incomes" TO "service_role";



GRANT INSERT("description"),UPDATE("description") ON TABLE "public"."incomes" TO "authenticated";
GRANT INSERT("description") ON TABLE "public"."incomes" TO "service_role";



GRANT INSERT("amount_cents"),UPDATE("amount_cents") ON TABLE "public"."incomes" TO "authenticated";
GRANT INSERT("amount_cents") ON TABLE "public"."incomes" TO "service_role";



GRANT INSERT("received_on"),UPDATE("received_on") ON TABLE "public"."incomes" TO "authenticated";
GRANT INSERT("received_on") ON TABLE "public"."incomes" TO "service_role";



GRANT INSERT("event_id"),UPDATE("event_id") ON TABLE "public"."incomes" TO "authenticated";



GRANT SELECT("kofi_transaction_id"),INSERT("kofi_transaction_id") ON TABLE "public"."incomes" TO "service_role";



GRANT UPDATE ON SEQUENCE "public"."incomes_id_seq" TO "anon";
GRANT UPDATE ON SEQUENCE "public"."incomes_id_seq" TO "authenticated";
GRANT UPDATE ON SEQUENCE "public"."incomes_id_seq" TO "service_role";



GRANT SELECT ON TABLE "public"."kofi_names" TO "authenticated";



GRANT INSERT("name") ON TABLE "public"."kofi_names" TO "authenticated";



GRANT INSERT("member_id"),UPDATE("member_id") ON TABLE "public"."kofi_names" TO "authenticated";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."late_arrivals" TO "service_role";
GRANT SELECT ON TABLE "public"."late_arrivals" TO "authenticated";



GRANT SELECT ON TABLE "public"."mail_attachments" TO "authenticated";
GRANT SELECT,INSERT ON TABLE "public"."mail_attachments" TO "service_role";



GRANT UPDATE("part") ON TABLE "public"."mail_attachments" TO "service_role";



GRANT UPDATE("storage_path") ON TABLE "public"."mail_attachments" TO "service_role";



GRANT UPDATE ON SEQUENCE "public"."mail_attachments_id_seq" TO "anon";
GRANT UPDATE ON SEQUENCE "public"."mail_attachments_id_seq" TO "authenticated";
GRANT UPDATE ON SEQUENCE "public"."mail_attachments_id_seq" TO "service_role";



GRANT SELECT ON TABLE "public"."mail_closings" TO "authenticated";



GRANT INSERT("member_id") ON TABLE "public"."mail_closings" TO "authenticated";



GRANT INSERT("body"),UPDATE("body") ON TABLE "public"."mail_closings" TO "authenticated";



GRANT INSERT("is_used"),UPDATE("is_used") ON TABLE "public"."mail_closings" TO "authenticated";



GRANT UPDATE ON SEQUENCE "public"."mail_closings_id_seq" TO "anon";
GRANT UPDATE ON SEQUENCE "public"."mail_closings_id_seq" TO "authenticated";
GRANT UPDATE ON SEQUENCE "public"."mail_closings_id_seq" TO "service_role";



GRANT SELECT,DELETE ON TABLE "public"."mail_conversations" TO "authenticated";
GRANT SELECT ON TABLE "public"."mail_conversations" TO "service_role";



GRANT UPDATE("archived_at") ON TABLE "public"."mail_conversations" TO "authenticated";
GRANT UPDATE("archived_at") ON TABLE "public"."mail_conversations" TO "service_role";



GRANT UPDATE ON SEQUENCE "public"."mail_conversations_id_seq" TO "anon";
GRANT UPDATE ON SEQUENCE "public"."mail_conversations_id_seq" TO "authenticated";
GRANT UPDATE ON SEQUENCE "public"."mail_conversations_id_seq" TO "service_role";



GRANT SELECT ON TABLE "public"."mail_folders" TO "authenticated";
GRANT SELECT,INSERT,UPDATE ON TABLE "public"."mail_folders" TO "service_role";



GRANT UPDATE ON SEQUENCE "public"."mail_folders_id_seq" TO "anon";
GRANT UPDATE ON SEQUENCE "public"."mail_folders_id_seq" TO "authenticated";
GRANT UPDATE ON SEQUENCE "public"."mail_folders_id_seq" TO "service_role";



GRANT UPDATE ON SEQUENCE "public"."mail_messages_id_seq" TO "anon";
GRANT UPDATE ON SEQUENCE "public"."mail_messages_id_seq" TO "authenticated";
GRANT UPDATE ON SEQUENCE "public"."mail_messages_id_seq" TO "service_role";



GRANT SELECT,INSERT,DELETE ON TABLE "public"."mail_server_removals" TO "service_role";



GRANT UPDATE ON SEQUENCE "public"."mail_server_removals_id_seq" TO "anon";
GRANT UPDATE ON SEQUENCE "public"."mail_server_removals_id_seq" TO "authenticated";
GRANT UPDATE ON SEQUENCE "public"."mail_server_removals_id_seq" TO "service_role";



GRANT SELECT ON TABLE "public"."mailbox_holders" TO "authenticated";



GRANT SELECT ON TABLE "public"."mailboxes" TO "authenticated";
GRANT SELECT ON TABLE "public"."mailboxes" TO "service_role";



GRANT UPDATE("old_mail_swept_on") ON TABLE "public"."mailboxes" TO "service_role";



GRANT UPDATE ON SEQUENCE "public"."mailboxes_id_seq" TO "anon";
GRANT UPDATE ON SEQUENCE "public"."mailboxes_id_seq" TO "authenticated";
GRANT UPDATE ON SEQUENCE "public"."mailboxes_id_seq" TO "service_role";



GRANT SELECT,DELETE ON TABLE "public"."media" TO "authenticated";



GRANT INSERT("path") ON TABLE "public"."media" TO "authenticated";



GRANT INSERT("file_name") ON TABLE "public"."media" TO "authenticated";



GRANT INSERT("alt"),UPDATE("alt") ON TABLE "public"."media" TO "authenticated";



GRANT INSERT("event_id"),UPDATE("event_id") ON TABLE "public"."media" TO "authenticated";



GRANT UPDATE ON SEQUENCE "public"."media_id_seq" TO "anon";
GRANT UPDATE ON SEQUENCE "public"."media_id_seq" TO "authenticated";
GRANT UPDATE ON SEQUENCE "public"."media_id_seq" TO "service_role";



GRANT SELECT,DELETE ON TABLE "public"."member_internal_roles" TO "authenticated";



GRANT INSERT("member_id") ON TABLE "public"."member_internal_roles" TO "authenticated";



GRANT INSERT("internal_role") ON TABLE "public"."member_internal_roles" TO "authenticated";



GRANT SELECT,DELETE ON TABLE "public"."member_links" TO "authenticated";



GRANT INSERT("member_id") ON TABLE "public"."member_links" TO "authenticated";



GRANT INSERT("other_member_id") ON TABLE "public"."member_links" TO "authenticated";



GRANT INSERT("kind") ON TABLE "public"."member_links" TO "authenticated";



GRANT INSERT("note") ON TABLE "public"."member_links" TO "authenticated";



GRANT INSERT("discord_message_url") ON TABLE "public"."member_links" TO "authenticated";



GRANT UPDATE ON SEQUENCE "public"."member_links_id_seq" TO "anon";
GRANT UPDATE ON SEQUENCE "public"."member_links_id_seq" TO "authenticated";
GRANT UPDATE ON SEQUENCE "public"."member_links_id_seq" TO "service_role";



GRANT SELECT ON TABLE "public"."member_notes" TO "authenticated";



GRANT INSERT("member_id") ON TABLE "public"."member_notes" TO "authenticated";



GRANT INSERT("body") ON TABLE "public"."member_notes" TO "authenticated";



GRANT UPDATE ON SEQUENCE "public"."member_notes_id_seq" TO "anon";
GRANT UPDATE ON SEQUENCE "public"."member_notes_id_seq" TO "authenticated";
GRANT UPDATE ON SEQUENCE "public"."member_notes_id_seq" TO "service_role";



GRANT UPDATE ON SEQUENCE "public"."members_id_seq" TO "anon";
GRANT UPDATE ON SEQUENCE "public"."members_id_seq" TO "authenticated";
GRANT UPDATE ON SEQUENCE "public"."members_id_seq" TO "service_role";



GRANT SELECT ON TABLE "public"."module_access" TO "authenticated";



GRANT UPDATE ON SEQUENCE "public"."module_access_id_seq" TO "anon";
GRANT UPDATE ON SEQUENCE "public"."module_access_id_seq" TO "authenticated";
GRANT UPDATE ON SEQUENCE "public"."module_access_id_seq" TO "service_role";



GRANT SELECT ON TABLE "public"."money_years" TO "authenticated";



GRANT INSERT("year") ON TABLE "public"."money_years" TO "authenticated";



GRANT INSERT("start_balance_cents"),UPDATE("start_balance_cents") ON TABLE "public"."money_years" TO "authenticated";



GRANT SELECT ON TABLE "public"."notification_preferences" TO "authenticated";



GRANT SELECT("member_id") ON TABLE "public"."notification_preferences" TO "service_role";



GRANT INSERT("kind") ON TABLE "public"."notification_preferences" TO "authenticated";
GRANT SELECT("kind") ON TABLE "public"."notification_preferences" TO "service_role";



GRANT INSERT("push"),UPDATE("push") ON TABLE "public"."notification_preferences" TO "authenticated";
GRANT SELECT("push") ON TABLE "public"."notification_preferences" TO "service_role";



GRANT SELECT ON TABLE "public"."notifications" TO "authenticated";



GRANT SELECT("id") ON TABLE "public"."notifications" TO "service_role";



GRANT SELECT("member_id") ON TABLE "public"."notifications" TO "service_role";



GRANT SELECT("kind") ON TABLE "public"."notifications" TO "service_role";



GRANT SELECT("title") ON TABLE "public"."notifications" TO "service_role";



GRANT SELECT("body") ON TABLE "public"."notifications" TO "service_role";



GRANT SELECT("href") ON TABLE "public"."notifications" TO "service_role";



GRANT UPDATE("read_at") ON TABLE "public"."notifications" TO "authenticated";



GRANT UPDATE ON SEQUENCE "public"."notifications_id_seq" TO "anon";
GRANT UPDATE ON SEQUENCE "public"."notifications_id_seq" TO "authenticated";
GRANT UPDATE ON SEQUENCE "public"."notifications_id_seq" TO "service_role";



GRANT SELECT,DELETE ON TABLE "public"."packing_list" TO "authenticated";



GRANT INSERT("event_id") ON TABLE "public"."packing_list" TO "authenticated";



GRANT INSERT("name") ON TABLE "public"."packing_list" TO "authenticated";



GRANT INSERT("staff_id") ON TABLE "public"."packing_list" TO "authenticated";



GRANT UPDATE("is_packed") ON TABLE "public"."packing_list" TO "authenticated";



GRANT UPDATE("is_taken_home") ON TABLE "public"."packing_list" TO "authenticated";



GRANT UPDATE ON SEQUENCE "public"."packing_list_id_seq" TO "anon";
GRANT UPDATE ON SEQUENCE "public"."packing_list_id_seq" TO "authenticated";
GRANT UPDATE ON SEQUENCE "public"."packing_list_id_seq" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."packing_nights" TO "service_role";
GRANT SELECT ON TABLE "public"."packing_nights" TO "authenticated";



GRANT SELECT ON TABLE "public"."page_versions" TO "authenticated";



GRANT SELECT("id") ON TABLE "public"."page_versions" TO "anon";



GRANT SELECT("page_id") ON TABLE "public"."page_versions" TO "anon";
GRANT INSERT("page_id") ON TABLE "public"."page_versions" TO "authenticated";



GRANT SELECT("blocks") ON TABLE "public"."page_versions" TO "anon";
GRANT INSERT("blocks"),UPDATE("blocks") ON TABLE "public"."page_versions" TO "authenticated";



GRANT SELECT("status") ON TABLE "public"."page_versions" TO "anon";



GRANT INSERT("title"),UPDATE("title") ON TABLE "public"."page_versions" TO "authenticated";



GRANT INSERT("path"),UPDATE("path") ON TABLE "public"."page_versions" TO "authenticated";



GRANT INSERT("description"),UPDATE("description") ON TABLE "public"."page_versions" TO "authenticated";



GRANT INSERT("share_image_path"),UPDATE("share_image_path") ON TABLE "public"."page_versions" TO "authenticated";



GRANT INSERT("is_visible"),UPDATE("is_visible") ON TABLE "public"."page_versions" TO "authenticated";



GRANT INSERT("navigation"),UPDATE("navigation") ON TABLE "public"."page_versions" TO "authenticated";
GRANT SELECT("navigation") ON TABLE "public"."page_versions" TO "anon";



GRANT INSERT("footer"),UPDATE("footer") ON TABLE "public"."page_versions" TO "authenticated";
GRANT SELECT("footer") ON TABLE "public"."page_versions" TO "anon";



GRANT INSERT("active_menu_url"),UPDATE("active_menu_url") ON TABLE "public"."page_versions" TO "authenticated";



GRANT UPDATE ON SEQUENCE "public"."page_versions_id_seq" TO "anon";
GRANT UPDATE ON SEQUENCE "public"."page_versions_id_seq" TO "authenticated";
GRANT UPDATE ON SEQUENCE "public"."page_versions_id_seq" TO "service_role";



GRANT SELECT,DELETE ON TABLE "public"."pages" TO "authenticated";



GRANT SELECT("id") ON TABLE "public"."pages" TO "anon";



GRANT SELECT("path") ON TABLE "public"."pages" TO "anon";
GRANT INSERT("path") ON TABLE "public"."pages" TO "authenticated";



GRANT SELECT("title") ON TABLE "public"."pages" TO "anon";
GRANT INSERT("title") ON TABLE "public"."pages" TO "authenticated";



GRANT SELECT("icon") ON TABLE "public"."pages" TO "anon";
GRANT INSERT("icon") ON TABLE "public"."pages" TO "authenticated";



GRANT SELECT("live_version_id") ON TABLE "public"."pages" TO "anon";



GRANT SELECT("description") ON TABLE "public"."pages" TO "anon";



GRANT SELECT("share_image_path") ON TABLE "public"."pages" TO "anon";



GRANT SELECT("is_visible") ON TABLE "public"."pages" TO "anon";



GRANT SELECT("old_paths") ON TABLE "public"."pages" TO "anon";



GRANT SELECT("active_menu_url") ON TABLE "public"."pages" TO "anon";



GRANT UPDATE ON SEQUENCE "public"."pages_id_seq" TO "anon";
GRANT UPDATE ON SEQUENCE "public"."pages_id_seq" TO "authenticated";
GRANT UPDATE ON SEQUENCE "public"."pages_id_seq" TO "service_role";



GRANT SELECT ON TABLE "public"."pictionary_anime" TO "authenticated";



GRANT INSERT("mal_id"),UPDATE("mal_id") ON TABLE "public"."pictionary_anime" TO "authenticated";



GRANT INSERT("hints"),UPDATE("hints") ON TABLE "public"."pictionary_anime" TO "authenticated";



GRANT SELECT,DELETE ON TABLE "public"."post_partnerships" TO "authenticated";



GRANT SELECT("post_id") ON TABLE "public"."post_partnerships" TO "anon";
GRANT INSERT("post_id") ON TABLE "public"."post_partnerships" TO "authenticated";



GRANT INSERT("amount_cents"),UPDATE("amount_cents") ON TABLE "public"."post_partnerships" TO "authenticated";



GRANT SELECT("live_until") ON TABLE "public"."post_partnerships" TO "anon";
GRANT INSERT("live_until"),UPDATE("live_until") ON TABLE "public"."post_partnerships" TO "authenticated";



GRANT SELECT ON TABLE "public"."posts" TO "anon";
GRANT SELECT ON TABLE "public"."posts" TO "authenticated";



GRANT INSERT("kind") ON TABLE "public"."posts" TO "authenticated";



GRANT INSERT("title"),UPDATE("title") ON TABLE "public"."posts" TO "authenticated";



GRANT INSERT("intro"),UPDATE("intro") ON TABLE "public"."posts" TO "authenticated";



GRANT INSERT("body"),UPDATE("body") ON TABLE "public"."posts" TO "authenticated";



GRANT INSERT("photo_path"),UPDATE("photo_path") ON TABLE "public"."posts" TO "authenticated";



GRANT INSERT("event_id"),UPDATE("event_id") ON TABLE "public"."posts" TO "authenticated";



GRANT INSERT("is_with_partner"),UPDATE("is_with_partner") ON TABLE "public"."posts" TO "authenticated";



GRANT INSERT("partner_name"),UPDATE("partner_name") ON TABLE "public"."posts" TO "authenticated";



GRANT INSERT("partner_url"),UPDATE("partner_url") ON TABLE "public"."posts" TO "authenticated";



GRANT INSERT("show_figures"),UPDATE("show_figures") ON TABLE "public"."posts" TO "authenticated";



GRANT INSERT("show_photos"),UPDATE("show_photos") ON TABLE "public"."posts" TO "authenticated";



GRANT INSERT("show_thanks"),UPDATE("show_thanks") ON TABLE "public"."posts" TO "authenticated";



GRANT INSERT("figures"),UPDATE("figures") ON TABLE "public"."posts" TO "authenticated";



GRANT INSERT("photo_paths"),UPDATE("photo_paths") ON TABLE "public"."posts" TO "authenticated";



GRANT INSERT("thanks_names"),UPDATE("thanks_names") ON TABLE "public"."posts" TO "authenticated";



GRANT UPDATE ON SEQUENCE "public"."posts_id_seq" TO "anon";
GRANT UPDATE ON SEQUENCE "public"."posts_id_seq" TO "authenticated";
GRANT UPDATE ON SEQUENCE "public"."posts_id_seq" TO "service_role";



GRANT SELECT,DELETE ON TABLE "public"."programme_items" TO "authenticated";



GRANT SELECT("id") ON TABLE "public"."programme_items" TO "anon";



GRANT INSERT("event_id") ON TABLE "public"."programme_items" TO "authenticated";
GRANT SELECT("event_id") ON TABLE "public"."programme_items" TO "anon";



GRANT INSERT("starts_at"),UPDATE("starts_at") ON TABLE "public"."programme_items" TO "authenticated";
GRANT SELECT("starts_at") ON TABLE "public"."programme_items" TO "anon";



GRANT INSERT("duration_minutes"),UPDATE("duration_minutes") ON TABLE "public"."programme_items" TO "authenticated";
GRANT SELECT("duration_minutes") ON TABLE "public"."programme_items" TO "anon";



GRANT INSERT("title"),UPDATE("title") ON TABLE "public"."programme_items" TO "authenticated";
GRANT SELECT("title") ON TABLE "public"."programme_items" TO "anon";



GRANT INSERT("note"),UPDATE("note") ON TABLE "public"."programme_items" TO "authenticated";
GRANT SELECT("note") ON TABLE "public"."programme_items" TO "anon";



GRANT INSERT("host_member_id"),UPDATE("host_member_id") ON TABLE "public"."programme_items" TO "authenticated";



GRANT INSERT("day"),UPDATE("day") ON TABLE "public"."programme_items" TO "authenticated";
GRANT SELECT("day") ON TABLE "public"."programme_items" TO "anon";



GRANT INSERT("is_staff_only"),UPDATE("is_staff_only") ON TABLE "public"."programme_items" TO "authenticated";
GRANT SELECT("is_staff_only") ON TABLE "public"."programme_items" TO "anon";



GRANT UPDATE ON SEQUENCE "public"."programme_items_id_seq" TO "anon";
GRANT UPDATE ON SEQUENCE "public"."programme_items_id_seq" TO "authenticated";
GRANT UPDATE ON SEQUENCE "public"."programme_items_id_seq" TO "service_role";



GRANT SELECT,DELETE ON TABLE "public"."push_subscriptions" TO "authenticated";
GRANT DELETE ON TABLE "public"."push_subscriptions" TO "service_role";



GRANT SELECT("id") ON TABLE "public"."push_subscriptions" TO "service_role";



GRANT SELECT("member_id") ON TABLE "public"."push_subscriptions" TO "service_role";



GRANT INSERT("endpoint") ON TABLE "public"."push_subscriptions" TO "authenticated";
GRANT SELECT("endpoint") ON TABLE "public"."push_subscriptions" TO "service_role";



GRANT INSERT("p256dh_key") ON TABLE "public"."push_subscriptions" TO "authenticated";
GRANT SELECT("p256dh_key") ON TABLE "public"."push_subscriptions" TO "service_role";



GRANT INSERT("auth_secret") ON TABLE "public"."push_subscriptions" TO "authenticated";
GRANT SELECT("auth_secret") ON TABLE "public"."push_subscriptions" TO "service_role";



GRANT UPDATE ON SEQUENCE "public"."push_subscriptions_id_seq" TO "anon";
GRANT UPDATE ON SEQUENCE "public"."push_subscriptions_id_seq" TO "authenticated";
GRANT UPDATE ON SEQUENCE "public"."push_subscriptions_id_seq" TO "service_role";



GRANT SELECT,DELETE ON TABLE "public"."roster_entries" TO "authenticated";



GRANT SELECT,DELETE ON TABLE "public"."roster_withdrawals" TO "authenticated";



GRANT UPDATE ON SEQUENCE "public"."roster_withdrawals_id_seq" TO "anon";
GRANT UPDATE ON SEQUENCE "public"."roster_withdrawals_id_seq" TO "authenticated";
GRANT UPDATE ON SEQUENCE "public"."roster_withdrawals_id_seq" TO "service_role";



GRANT SELECT ON TABLE "public"."scans" TO "authenticated";



GRANT UPDATE ON SEQUENCE "public"."scans_id_seq" TO "anon";
GRANT UPDATE ON SEQUENCE "public"."scans_id_seq" TO "authenticated";
GRANT UPDATE ON SEQUENCE "public"."scans_id_seq" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."shift_ask_answers" TO "service_role";
GRANT SELECT ON TABLE "public"."shift_ask_answers" TO "authenticated";



GRANT UPDATE("read_at") ON TABLE "public"."shift_ask_answers" TO "authenticated";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."shift_asks" TO "service_role";
GRANT SELECT ON TABLE "public"."shift_asks" TO "authenticated";



GRANT UPDATE ON SEQUENCE "public"."shift_asks_id_seq" TO "anon";
GRANT UPDATE ON SEQUENCE "public"."shift_asks_id_seq" TO "authenticated";
GRANT UPDATE ON SEQUENCE "public"."shift_asks_id_seq" TO "service_role";



GRANT SELECT ON TABLE "public"."signups" TO "authenticated";



GRANT UPDATE ON SEQUENCE "public"."signups_id_seq" TO "anon";
GRANT UPDATE ON SEQUENCE "public"."signups_id_seq" TO "authenticated";
GRANT UPDATE ON SEQUENCE "public"."signups_id_seq" TO "service_role";



GRANT SELECT,DELETE ON TABLE "public"."staff" TO "authenticated";



GRANT INSERT("event_id") ON TABLE "public"."staff" TO "authenticated";



GRANT INSERT("member_id") ON TABLE "public"."staff" TO "authenticated";



GRANT INSERT("name") ON TABLE "public"."staff" TO "authenticated";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."staff_availability" TO "service_role";
GRANT SELECT ON TABLE "public"."staff_availability" TO "authenticated";



GRANT SELECT ON TABLE "public"."staff_days" TO "authenticated";



GRANT UPDATE ON SEQUENCE "public"."staff_id_seq" TO "anon";
GRANT UPDATE ON SEQUENCE "public"."staff_id_seq" TO "authenticated";
GRANT UPDATE ON SEQUENCE "public"."staff_id_seq" TO "service_role";



GRANT SELECT ON TABLE "public"."survey_participants" TO "authenticated";



GRANT SELECT ON TABLE "public"."survey_responses" TO "authenticated";



GRANT UPDATE ON SEQUENCE "public"."surveys_id_seq" TO "anon";
GRANT UPDATE ON SEQUENCE "public"."surveys_id_seq" TO "authenticated";
GRANT UPDATE ON SEQUENCE "public"."surveys_id_seq" TO "service_role";



GRANT SELECT ON TABLE "public"."warns" TO "authenticated";



GRANT SELECT("id") ON TABLE "public"."warns" TO "service_role";



GRANT SELECT("colour") ON TABLE "public"."warns" TO "service_role";



GRANT SELECT("counts_until") ON TABLE "public"."warns" TO "service_role";



GRANT UPDATE ON SEQUENCE "public"."warns_id_seq" TO "anon";
GRANT UPDATE ON SEQUENCE "public"."warns_id_seq" TO "authenticated";
GRANT UPDATE ON SEQUENCE "public"."warns_id_seq" TO "service_role";









ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT UPDATE ON SEQUENCES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT UPDATE ON SEQUENCES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT UPDATE ON SEQUENCES TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "postgres";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLES TO "service_role";
































--
-- Dumped schema changes for auth and storage
--

CREATE OR REPLACE TRIGGER "link_member_to_auth_user" AFTER INSERT ON "auth"."users" FOR EACH ROW EXECUTE FUNCTION "private"."link_member_to_auth_user"();



CREATE POLICY "Cons reads the files of logos" ON "storage"."objects" FOR SELECT TO "authenticated" USING ((("bucket_id" = 'convention-logos'::"text") AND (( SELECT "private"."access_level"('cons'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access")));



CREATE POLICY "Cons removes the files of documents" ON "storage"."objects" FOR DELETE TO "authenticated" USING ((("bucket_id" = 'convention-documents'::"text") AND (( SELECT "private"."access_level"('cons'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access")));



CREATE POLICY "Cons removes the files of logos" ON "storage"."objects" FOR DELETE TO "authenticated" USING ((("bucket_id" = 'convention-logos'::"text") AND (( SELECT "private"."access_level"('cons'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access")));



CREATE POLICY "Cons uploads the files of documents" ON "storage"."objects" FOR INSERT TO "authenticated" WITH CHECK ((("bucket_id" = 'convention-documents'::"text") AND (( SELECT "private"."access_level"('cons'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access")));



CREATE POLICY "Cons uploads the files of logos" ON "storage"."objects" FOR INSERT TO "authenticated" WITH CHECK ((("bucket_id" = 'convention-logos'::"text") AND (( SELECT "private"."access_level"('cons'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access")));



CREATE POLICY "Geld removes invoices of its costs" ON "storage"."objects" FOR DELETE TO "authenticated" USING ((("bucket_id" = 'receipts'::"text") AND (("storage"."foldername"("name"))[1] = 'costs'::"text") AND (( SELECT "private"."access_level"('money'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access")));



CREATE POLICY "Inhoud reads media files" ON "storage"."objects" FOR SELECT TO "authenticated" USING ((("bucket_id" = 'media'::"text") AND (( SELECT "private"."access_level"('content'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access")));



CREATE POLICY "Inhoud removes media files no page or post shows" ON "storage"."objects" FOR DELETE TO "authenticated" USING ((("bucket_id" = 'media'::"text") AND (( SELECT "private"."access_level"('content'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access") AND (NOT (EXISTS ( SELECT 1
   FROM "private"."find_media_uses"("regexp_replace"("objects"."name", '-[0-9]{1,5}(\.[a-z0-9]+)$'::"text", '\1'::"text")) "find_media_uses"("kind", "id", "title"))))));



CREATE POLICY "Inhoud replaces media files" ON "storage"."objects" FOR UPDATE TO "authenticated" USING ((("bucket_id" = 'media'::"text") AND (( SELECT "private"."access_level"('content'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access"))) WITH CHECK ((("bucket_id" = 'media'::"text") AND (( SELECT "private"."access_level"('content'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access")));



CREATE POLICY "Inhoud uploads media files" ON "storage"."objects" FOR INSERT TO "authenticated" WITH CHECK ((("bucket_id" = 'media'::"text") AND (( SELECT "private"."access_level"('content'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access")));



CREATE POLICY "Members read the files of the documents they may read" ON "storage"."objects" FOR SELECT TO "authenticated" USING ((("bucket_id" = 'convention-documents'::"text") AND ((( SELECT "private"."access_level"('cons'::"public"."dashboard_module") AS "access_level") <> 'none'::"public"."access") OR (EXISTS ( SELECT 1
   FROM "public"."convention_documents" "document"
  WHERE ("document"."storage_path" = "objects"."name"))))));



CREATE POLICY "Members read their own receipts; Geld reads all" ON "storage"."objects" FOR SELECT TO "authenticated" USING ((("bucket_id" = 'receipts'::"text") AND ((("storage"."foldername"("name"))[1] = (( SELECT "private"."current_member_id"() AS "current_member_id"))::"text") OR (( SELECT "private"."access_level"('money'::"public"."dashboard_module") AS "access_level") <> 'none'::"public"."access"))));



CREATE POLICY "Members remove their own receipt no claim or cost points at" ON "storage"."objects" FOR DELETE TO "authenticated" USING ((("bucket_id" = 'receipts'::"text") AND (("storage"."foldername"("name"))[1] = (( SELECT "private"."current_member_id"() AS "current_member_id"))::"text") AND (NOT "private"."is_receipt_used"("name"))));



CREATE POLICY "Staff upload receipts; Geld uploads invoices" ON "storage"."objects" FOR INSERT TO "authenticated" WITH CHECK ((("bucket_id" = 'receipts'::"text") AND (((("storage"."foldername"("name"))[1] = (( SELECT "private"."current_member_id"() AS "current_member_id"))::"text") AND (( SELECT "private"."current_rank"() AS "current_rank") <> 'member'::"public"."member_rank")) OR ((("storage"."foldername"("name"))[1] = 'costs'::"text") AND (( SELECT "private"."access_level"('money'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access")))));



CREATE POLICY "The event team reads event photos" ON "storage"."objects" FOR SELECT TO "authenticated" USING ((("bucket_id" = 'event-photos'::"text") AND (( SELECT "private"."access_level"('events'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access")));



CREATE POLICY "The event team reads the invoices they uploaded" ON "storage"."objects" FOR SELECT TO "authenticated" USING ((("bucket_id" = 'receipts'::"text") AND (("storage"."foldername"("name"))[1] = 'costs'::"text") AND ("owner_id" = (( SELECT "auth"."uid"() AS "uid"))::"text") AND (( SELECT "private"."access_level"('events'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access")));



CREATE POLICY "The event team removes event photos" ON "storage"."objects" FOR DELETE TO "authenticated" USING ((("bucket_id" = 'event-photos'::"text") AND (( SELECT "private"."access_level"('events'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access")));



CREATE POLICY "The event team replaces event photos" ON "storage"."objects" FOR UPDATE TO "authenticated" USING ((("bucket_id" = 'event-photos'::"text") AND (( SELECT "private"."access_level"('events'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access"))) WITH CHECK ((("bucket_id" = 'event-photos'::"text") AND (( SELECT "private"."access_level"('events'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access")));



CREATE POLICY "The event team uploads event photos" ON "storage"."objects" FOR INSERT TO "authenticated" WITH CHECK ((("bucket_id" = 'event-photos'::"text") AND (( SELECT "private"."access_level"('events'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access")));



CREATE POLICY "The event team uploads invoices for event costs" ON "storage"."objects" FOR INSERT TO "authenticated" WITH CHECK ((("bucket_id" = 'receipts'::"text") AND (("storage"."foldername"("name"))[1] = 'costs'::"text") AND (( SELECT "private"."access_level"('events'::"public"."dashboard_module") AS "access_level") = 'edit'::"public"."access")));



CREATE POLICY "Who answers reads their uploads and the files of answers" ON "storage"."objects" FOR SELECT TO "authenticated" USING ((("bucket_id" = 'mail-answer-files'::"text") AND (((("storage"."foldername"("name"))[1] = (( SELECT "private"."current_member_id"() AS "current_member_id"))::"text") AND ( SELECT "private"."can_answer_mail"() AS "can_answer_mail")) OR (EXISTS ( SELECT 1
   FROM "public"."mail_attachments" "attachment"
  WHERE ("attachment"."storage_path" = "objects"."name"))))));



CREATE POLICY "Who answers uploads files into their own folder" ON "storage"."objects" FOR INSERT TO "authenticated" WITH CHECK ((("bucket_id" = 'mail-answer-files'::"text") AND (("storage"."foldername"("name"))[1] = (( SELECT "private"."current_member_id"() AS "current_member_id"))::"text") AND ( SELECT "private"."can_answer_mail"() AS "can_answer_mail")));




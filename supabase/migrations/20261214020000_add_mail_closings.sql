-- The closing under every answer from "Berichten": one for everyone, which the web developers write, and each member's
-- own. Until now an answer went out as its text alone, and the bubble of an answer someone else wrote said "DAC",
-- because a holder of a mailbox may not read the members table. Now:
--
--   - mail_closings: DAC's closing, the one for everyone (no member), and at most one own closing per member, with
--     whether their answers get it ("Mijn eigen") or DAC's ("Die van DAC"); their own stays saved either way. A closing
--     is a little HTML (lines, bold, italic, links) with {name} where the name of who answers goes. Everyone who answers
--     mail or forms reads DAC's closing; only a web developer changes it; a member reads and writes only their own.
--   - private.can_answer_mail(): who answers mail or forms, the same people the module Berichten opens for.
--   - count_own_mail_closings(): how many members use their own closing, for the web developers on "Berichten ›
--     Afsluiting". A function, so nobody reads another member's closing.
--   - list_answer_writers(): the name of who wrote an answer the caller may read, so the bubble shows "Bram Peters"
--     instead of "DAC". A function and not a policy on members, which would show a holder the whole row. The name is
--     not stored with the answer, so it leaves with a deleted account ("Verwijderd lid").
--   - mail_messages.closing: an answer's closing as it went out, with the name filled in; null for none. mail-sync sends
--     it under the answer, with DAC's logo.
--   - reply_to_message() stores the closing the answer field gives.
--   - removing a site account also removes the member's own closing: only they need it.


-- ---------------------------------------------------------------------------------------------------
-- 1. Who answers
-- ---------------------------------------------------------------------------------------------------

-- Whether the signed-in member answers mail or forms: the Oyabun (the forms), every web developer (every mailbox), and
-- whoever holds a mailbox while they may hold one. getAccess of Berichten in src/lib/dashboardModules.ts opens the
-- module for the same people.
create function private.can_answer_mail()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
	select private.can_use_forms()
		or private.is_web_developer()
		or (
			private.may_hold_mailbox(private.current_member_id())
			and exists (select 1 from public.mailbox_holders as holder where holder.member_id = private.current_member_id())
		);
$$;


-- ---------------------------------------------------------------------------------------------------
-- 2. The closings
-- ---------------------------------------------------------------------------------------------------

create table public.mail_closings (
	id bigint generated always as identity primary key,
	-- Whose own closing it is; null for DAC's, the one for everyone. A member has at most one.
	member_id bigint unique references public.members (id) on delete cascade,
	-- Lines, bold, italic and links (<p>, <br>, <strong>, <em>, <a href>), with {name} where the name of who answers
	-- goes. mail-sync cleans it again before it sends it.
	body text not null check (char_length(body) between 1 and 2000),
	-- A member's own closing: whether their answers get it ("Mijn eigen") or DAC's ("Die van DAC"). DAC's is always used.
	is_used boolean not null default true,
	check (member_id is not null or is_used)
);

-- One closing for everyone: the unique member_id lets any number of rows without a member through.
create unique index mail_closings_one_for_everyone on public.mail_closings ((true)) where member_id is null;

alter table public.mail_closings enable row level security;

insert into public.mail_closings (body)
values ('<p>Groetjes,<br>{name}<br>Dutch Anime Community<br><a href="https://dutchanimecommunity.nl">dutchanimecommunity.nl</a></p>');

-- How many members use their own closing, for the web developers on "Berichten › Afsluiting" ("2 mensen hebben bij
-- Alleen jij een eigen afsluiting"). Only the number: nobody reads another member's closing.
create function public.count_own_mail_closings()
returns integer
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
	if not private.is_web_developer() then
		raise exception 'Only a web developer counts the own closings' using errcode = '42501';
	end if;

	return (select count(*) from public.mail_closings where member_id is not null and is_used);
end;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 3. Who wrote an answer
-- ---------------------------------------------------------------------------------------------------

-- The name the dashboard shows (the display name, else the Discord name) of each given member who wrote an answer the
-- caller may read: one in a mailbox they may use, or an answer to a form for the Oyabun. Nobody else, so it names no
-- member the caller has no answer of. A member who deleted their account is "Verwijderd lid".
create function public.list_answer_writers(member_ids bigint[])
returns table (id bigint, name text)
language sql
stable
security definer
set search_path = ''
as $$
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


-- ---------------------------------------------------------------------------------------------------
-- 4. The closing of an answer
-- ---------------------------------------------------------------------------------------------------

-- As it went out, with the name filled in and HTML-escaped. The table's select grant covers the new column, for the
-- browser and for mail-sync.
alter table public.mail_messages add column closing text check (char_length(closing) <= 2500);

-- Answers a form or a mail conversation in one go, as migration give_mailboxes_several_holders has it, and stores the
-- closing the answer field gives (null for none). A new parameter changes the function's signature, so it is dropped
-- and created again, with its grants.
drop function public.reply_to_message(bigint, bigint, text);

create function public.reply_to_message(
	form_message_id bigint default null,
	conversation_id bigint default null,
	body text default null,
	closing text default null
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
	clean_body text := btrim(reply_to_message.body);
	clean_closing text := nullif(btrim(reply_to_message.closing), '');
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
		where conversation_row.id = (
			select answer.conversation_id from public.mail_messages as answer where answer.form_message_id = form.id limit 1
		);
	else
		select * into conversation from public.mail_conversations where id = reply_to_message.conversation_id;

		if conversation.id is null then
			raise exception 'No such conversation' using errcode = 'P0002';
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

	if conversation.id is null then
		insert into public.mail_conversations (mailbox_id, subject, contact_address, contact_name)
		select mailbox.id, answer_subject, form.email, form.name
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
		answered.message_id,
		answer_references,
		form.id,
		answered.id,
		private.current_member_id()
	)
	returning id into answer_id;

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
-- 5. A removed site account takes its closing along
-- ---------------------------------------------------------------------------------------------------

-- As in migration only_supporters_on_thank_you_wall, with the member's own closing deleted too: only they used it, and
-- it may hold their name or their Discord name. forget_member() and delete_my_account() go through this function.
create or replace function private.remove_site_account(target_member bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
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
		shows_in_who_goes = false,
		card_token = gen_random_uuid(),
		card_banner_path = null,
		shows_card_banner = false
	where id = target_member;

	-- Its sessions and refresh tokens cascade.
	if account is not null then
		delete from auth.users where id = account;
	end if;
end;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 6. Policies and grants
-- ---------------------------------------------------------------------------------------------------

revoke all on table public.mail_closings from public, anon, authenticated, service_role;
revoke all on function
	private.can_answer_mail(),
	public.count_own_mail_closings(),
	public.list_answer_writers(bigint[]),
	public.reply_to_message(bigint, bigint, text, text)
from public, anon, authenticated, service_role;

-- The policies below call it as the signed-in member.
grant execute on function private.can_answer_mail() to authenticated;
-- Each function checks who calls it itself.
grant execute on function
	public.count_own_mail_closings(),
	public.list_answer_writers(bigint[]),
	public.reply_to_message(bigint, bigint, text, text)
to authenticated;

create policy "Who answers reads DAC's closing"
on public.mail_closings for select
to authenticated
using (member_id is null and (select private.can_answer_mail()));

create policy "Web developers change DAC's closing"
on public.mail_closings for update
to authenticated
using (member_id is null and (select private.is_web_developer()))
with check (member_id is null and (select private.is_web_developer()));

create policy "A member reads their own closing"
on public.mail_closings for select
to authenticated
using (member_id = (select private.current_member_id()));

create policy "Who answers writes their own closing"
on public.mail_closings for insert
to authenticated
with check (member_id = (select private.current_member_id()) and (select private.can_answer_mail()));

create policy "Who answers changes their own closing"
on public.mail_closings for update
to authenticated
using (member_id = (select private.current_member_id()) and (select private.can_answer_mail()))
with check (member_id = (select private.current_member_id()) and (select private.can_answer_mail()));

-- No update of member_id: a closing never changes hands, so DAC's never becomes someone's own or the other way round.
grant select on public.mail_closings to authenticated;
grant insert (member_id, body, is_used) on public.mail_closings to authenticated;
grant update (body, is_used) on public.mail_closings to authenticated;

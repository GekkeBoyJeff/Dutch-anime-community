-- A mailbox gets one or more holders, and the access table decides who may be one. Until now a mailbox had a single
-- holder (mailboxes.member_id), whose rank had to be yakuza or higher, and Berichten was a fixed cell for the Oyabun
-- alone because it held the site's forms. Now:
--
--   - mailbox_holders: who holds each mailbox, any number of members. Every holder reads and answers its mail and hears
--     about new mail; a mailbox without a holder tells every web developer, as before. The holder of each mailbox moves
--     here, and mailboxes.member_id goes.
--   - set_mailbox_holders(): a web developer sets the holders of a mailbox in one go, on "Berichten › Mailboxen". A
--     function, so taking some away and adding others happens together or not at all.
--   - who may hold a mailbox: a member who can sign in and has Bewerken on Berichten in the access table
--     (private.may_hold_mailbox), instead of a fixed list of ranks. Berichten gets Bewerken for the yakuza, the hoofd
--     yakuza and the web developer role, as the Oyabun already had; a trial yakuza not yet. The Berichten cells are no
--     longer fixed, so Beheer changes who may hold a mailbox like any other access. A holder who loses that access, or
--     deletes their account, loses the mailbox at once: their row stays, but it gives them nothing and they hear
--     nothing, so the web developers hear about new mail when no other holder does. list_mailbox_holders() follows
--     through may_hold_mailbox.
--   - private.member_access_level(): the access of any member to a module, the highest of the cells of their rank and
--     their internal roles, written once. access_level() (the signed-in member) and may_hold_mailbox() ask it.
--   - the site's forms stay the Oyabun's alone (private.can_use_forms), now a rule of their own: they rode on the
--     Berichten cell, which from now on means "may hold a mailbox".


-- ---------------------------------------------------------------------------------------------------
-- 1. Who may hold a mailbox: the Berichten cell
-- ---------------------------------------------------------------------------------------------------

-- The fixed cells: Start and Jij for every rank, and the Oyabun's Beheer. Berichten is no longer one of them. The
-- trigger protect_fixed_access_cells calls this function, so it applies at once.
create or replace function private.fixed_access(
	cell_rank public.member_rank,
	cell_internal_role public.internal_role,
	cell_module public.dashboard_module
)
returns public.access
language sql
immutable
set search_path = ''
as $$
	select case
		when cell_module in ('start', 'me') and cell_rank is not null then 'edit'
		when cell_module in ('start', 'me') then 'none'
		when cell_module = 'manage' and cell_rank = 'oyabun' then 'edit'
	end::public.access;
$$;

-- Bewerken on Berichten for whoever may hold a mailbox. The trigger log_module_access_change writes each change in the
-- audit log, without an actor, as a change made in the database itself.
update public.module_access
set access = 'edit'
where module = 'messages' and (rank in ('yakuza', 'head_yakuza') or internal_role = 'web_developer');

-- The access a member has to one module: the highest of the cell for their rank and the cells for each of their
-- internal roles; 'none' for a member who does not exist. Security definer, so it reads the member's rank and roles
-- whoever asks. Only other functions call it, as their owner, so nobody else may execute it.
create function private.member_access_level(target_member_id bigint, target_module public.dashboard_module)
returns public.access
language sql
stable
security definer
set search_path = ''
as $$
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
		);
$$;

-- The access the signed-in member has to one module, from member_access_level(): 'none' when nobody is signed in or the
-- user has no members row. Every RLS policy of a module asks this, so a change in module_access works at once.
create or replace function private.access_level(target_module public.dashboard_module)
returns public.access
language sql
stable
security definer
set search_path = ''
as $$
	select private.member_access_level(private.current_member_id(), target_module);
$$;

-- Whether a member may hold a mailbox: they can sign in, and their rank or one of their internal roles gives Bewerken on
-- Berichten. A holder who deleted their account no longer counts, so the web developers hear about new mail.
create or replace function private.may_hold_mailbox(target_member_id bigint)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
	select exists (select 1 from public.members where id = target_member_id and auth_user_id is not null)
		and private.member_access_level(target_member_id, 'messages') = 'edit';
$$;


-- ---------------------------------------------------------------------------------------------------
-- 2. The holders
-- ---------------------------------------------------------------------------------------------------

create table public.mailbox_holders (
	mailbox_id bigint not null references public.mailboxes (id) on delete cascade,
	member_id bigint not null references public.members (id) on delete cascade,
	primary key (mailbox_id, member_id)
);

-- The mailboxes a member holds, for can_use_mailbox, which every policy on mail asks per row.
create index mailbox_holders_member_id_idx on public.mailbox_holders (member_id);

alter table public.mailbox_holders enable row level security;

insert into public.mailbox_holders (mailbox_id, member_id)
select id, member_id
from public.mailboxes
where member_id is not null;

-- Whether the signed-in member may read, answer and archive the mail of a mailbox: whoever holds it while they may hold
-- a mailbox, and every web developer.
create or replace function private.can_use_mailbox(target_mailbox_id bigint)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
	select private.is_web_developer() or (
		private.may_hold_mailbox(private.current_member_id())
		and exists (
			select 1
			from public.mailbox_holders as holder
			where holder.mailbox_id = target_mailbox_id and holder.member_id = private.current_member_id()
		)
	);
$$;

-- Tells about a mail that came in: every holder of the mailbox who may hold it, else every web developer, so someone
-- always hears about a new mail. The trigger send_push_for_notification then pushes it, if the member wants that.
create or replace function private.notify_new_mail()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
	recipient_ids bigint[];
begin
	select array_agg(holder.member_id) into recipient_ids
	from public.mailbox_holders as holder
	where holder.mailbox_id = new.mailbox_id and private.may_hold_mailbox(holder.member_id);

	if recipient_ids is null then
		select array_agg(held.member_id) into recipient_ids
		from public.member_internal_roles as held
		where held.internal_role = 'web_developer';
	end if;

	insert into public.notifications (member_id, kind, title, body, href)
	select
		recipient_id,
		'mail',
		'Nieuwe mail van ' || coalesce(new.from_name, new.from_address),
		nullif(new.subject, ''),
		'/dashboard/berichten/mail/?id=' || new.conversation_id
	from unnest(recipient_ids) as recipient_id;

	return null;
end;
$$;

-- Sets who holds a mailbox, for the choice on "Berichten › Mailboxen": the members given become its holders, and the
-- others stop being one. An empty list leaves it without a holder. Only a web developer sets them, and only members who
-- may hold a mailbox, the ones list_mailbox_holders() gives.
create function public.set_mailbox_holders(target_mailbox_id bigint, holder_ids bigint[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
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

-- The members a web developer can give a mailbox to, for the choice on "Berichten › Mailboxen": whoever may hold one,
-- with the name the dashboard shows and nothing else of their row. may_hold_mailbox() also says whether they can sign
-- in.
create or replace function public.list_mailbox_holders()
returns table (id bigint, name text)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
	if not private.is_web_developer() then
		raise exception 'Only a web developer gives a mailbox to someone' using errcode = '42501';
	end if;

	return query
	select member.id, coalesce(member.display_name, member.discord_name)
	from public.members as member
	where private.may_hold_mailbox(member.id)
	order by 2;
end;
$$;

-- The one holder per mailbox goes, with the policy that gave it away. Its index and its column grant go with the column.
drop policy "Web developers give a mailbox to a yakuza or higher" on public.mailboxes;

alter table public.mailboxes drop column member_id;


-- ---------------------------------------------------------------------------------------------------
-- 3. The forms: the Oyabun alone
-- ---------------------------------------------------------------------------------------------------

-- Whether the signed-in member may read, answer, mark and remove the site's forms: the Oyabun alone. A rule of its own
-- and not the Berichten cell, which says who may hold a mailbox.
create function private.can_use_forms()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
	select coalesce(private.current_rank() = 'oyabun', false);
$$;

drop policy "Berichten reads forms" on public.form_messages;
drop policy "Berichten marks forms read or archived" on public.form_messages;
drop policy "Berichten removes forms" on public.form_messages;
drop policy "Berichten reads the answers to forms" on public.mail_messages;

create policy "The Oyabun reads forms"
on public.form_messages for select
to authenticated
using ((select private.can_use_forms()));

create policy "The Oyabun marks forms read or archived"
on public.form_messages for update
to authenticated
using ((select private.can_use_forms()))
with check ((select private.can_use_forms()));

create policy "The Oyabun removes forms"
on public.form_messages for delete
to authenticated
using ((select private.can_use_forms()));

-- "Berichten › Formulieren" shows the answers under each form.
create policy "The Oyabun reads the answers to forms"
on public.mail_messages for select
to authenticated
using (form_message_id is not null and (select private.can_use_forms()));

-- Answers a form or a mail conversation in one go, as migration create_mailboxes_and_conversations describes. Only the
-- Oyabun answers a form (can_use_forms); a conversation, only who may use its mailbox.
create or replace function public.reply_to_message(
	form_message_id bigint default null,
	conversation_id bigint default null,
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
-- 4. Policies and grants
-- ---------------------------------------------------------------------------------------------------

revoke all on table public.mailbox_holders from public, anon, authenticated, service_role;
revoke all on function
	private.member_access_level(bigint, public.dashboard_module),
	private.can_use_forms(),
	public.set_mailbox_holders(bigint, bigint[])
from public, anon, authenticated, service_role;

-- The policies above call it as the signed-in member.
grant execute on function private.can_use_forms() to authenticated;
-- The function itself checks who sets the holders, and whom.
grant execute on function public.set_mailbox_holders(bigint, bigint[]) to authenticated;

-- mailbox_holders: the web developers read who holds each mailbox, for "Berichten › Mailboxen". They change it only
-- through set_mailbox_holders(); mail-sync never reads or changes it.
create policy "Web developers read who holds each mailbox"
on public.mailbox_holders for select
to authenticated
using ((select private.is_web_developer()));

grant select on public.mailbox_holders to authenticated;

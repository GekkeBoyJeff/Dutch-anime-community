-- Who may hold a mailbox of DAC is now whoever is yakuza or higher, as "Berichten › Mailboxen" says, instead of whoever
-- may edit Berichten. A holder reads and answers the mail of their mailboxes in "Berichten › Mail", writes new mail from
-- them and hears of new mail; the web developers do all of that for every mailbox anyway.
--
-- 1. may_hold_mailbox() checks the rank (yakuza, head yakuza or Oyabun) of a member who can sign in. Everything that
--    asks it follows: who can be chosen as a holder, who may use a mailbox, who gets the notification of new mail.
-- 2. A holder below yakuza is no holder any more: their rows go, so "Mailboxen" shows the mailbox without them.
-- 3. list_own_mailboxes() gives a member only the mailboxes they may hold by this rule, with the names of the others
--    who may, so "Versturen vanaf" offers what send_new_mail() accepts.


-- ---------------------------------------------------------------------------------------------------
-- 1. The rule
-- ---------------------------------------------------------------------------------------------------

create or replace function private.may_hold_mailbox(target_member_id bigint)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
	select exists (
		select 1
		from public.members
		where id = target_member_id
			and auth_user_id is not null
			and rank >= 'yakuza'
	);
$$;


-- ---------------------------------------------------------------------------------------------------
-- 2. The holders below yakuza
-- ---------------------------------------------------------------------------------------------------

delete from public.mailbox_holders as holder
where not private.may_hold_mailbox(holder.member_id);


-- ---------------------------------------------------------------------------------------------------
-- 3. The mailboxes a member sends from
-- ---------------------------------------------------------------------------------------------------

create or replace function public.list_own_mailboxes()
returns table (id bigint, address text, other_holders text[])
language sql
stable
security definer
set search_path = ''
as $$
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

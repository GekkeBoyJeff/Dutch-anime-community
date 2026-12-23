-- The tab "Mail" of a convention: the mail DAC's mailboxes hold from the con's addresses. Who wrote to DAC is contact
-- data, which only who may change Cons sees; read access to Cons, the event team and an edition's staff see none of it.
--
--   convention_mail_addresses            the addresses and whole domains whose mail belongs to a convention, at most 20
--                                        each, for Cons with edit access alone. They were the column
--                                        conventions.mail_addresses, which everyone who reads a convention could read
--                                        and RLS cannot hide; they move here, and the column and the function that
--                                        checked it go.
--   set_convention_mail_addresses()      "Adres" saves the whole list at once: the addresses taken out go and the new
--                                        ones come, together or not at all.
--   convention_mail(target_convention)   the conversations of every mailbox with an address the convention lists, an
--                                        address in one of its domains, or the e-mail of one of its contacts, to
--                                        whoever may change Cons. RLS lets only whoever may use a mailbox read its mail
--                                        (private.can_use_mailbox), and most of Cons holds no mailbox, so this
--                                        function gives it: who may use the conversation's mailbox also gets the start
--                                        of its newest mail and may open it in "Berichten › Mail"; everyone else gets
--                                        only who it is with, its subject, its mailbox and when.
--
-- No mail is stored here: removing a convention or an address only takes its mail off the tab, and the mail stays in
-- Berichten.


-- ---------------------------------------------------------------------------------------------------
-- 1. The addresses of a convention
-- ---------------------------------------------------------------------------------------------------

-- An e-mail address ("pers@dutchcomiccon.com") or a whole domain ("@jaarbeurs.nl"), in lower case, whose mail belongs
-- to the convention; the e-mail of its contacts counts as well.
create table public.convention_mail_addresses (
	convention_id bigint not null references public.conventions (id) on delete cascade,
	address text not null check (char_length(address) <= 200 and address ~ '^[a-z0-9._%+-]*@[a-z0-9-]+(\.[a-z0-9-]+)+$'),
	primary key (convention_id, address)
);

alter table public.convention_mail_addresses enable row level security;

-- Trigger: at most 20 addresses per convention. A check constraint cannot count rows, so this counts the ones already
-- there, those of the same insert included, and refuses the next as a check would (23514). It first locks the
-- convention's row, so two saves at the same moment count one after the other and cannot pass 20 together. Security
-- definer, so it counts every row whoever inserts.
create function private.limit_convention_mail_addresses()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
	perform 1 from public.conventions where id = new.convention_id for update;

	if (select count(*) from public.convention_mail_addresses where convention_id = new.convention_id) >= 20 then
		raise exception 'A convention has at most 20 mail addresses' using errcode = '23514';
	end if;

	return new;
end;
$$;

create trigger limit_convention_mail_addresses
before insert on public.convention_mail_addresses
for each row execute function private.limit_convention_mail_addresses();

insert into public.convention_mail_addresses (convention_id, address)
select convention.id, entry
from public.conventions as convention, unnest(convention.mail_addresses) as entry;

-- The column's check and its column grants go with it.
alter table public.conventions drop column mail_addresses;

drop function private.are_mail_addresses_valid(text[]);

create policy "Cons with edit access reads the mail addresses"
on public.convention_mail_addresses for select
to authenticated
using ((select private.access_level('cons')) = 'edit');

create policy "Cons with edit access adds mail addresses"
on public.convention_mail_addresses for insert
to authenticated
with check ((select private.access_level('cons')) = 'edit');

create policy "Cons with edit access removes mail addresses"
on public.convention_mail_addresses for delete
to authenticated
using ((select private.access_level('cons')) = 'edit');

-- Supabase grants every new table to every role; only the grants below remain.
revoke all on table public.convention_mail_addresses from public, anon, authenticated, service_role;

grant select, delete on public.convention_mail_addresses to authenticated;
grant insert (convention_id, address) on public.convention_mail_addresses to authenticated;

-- RPC: "Adres" under "Mail": the convention's addresses become exactly these. The ones left out go and the new ones
-- come in one go, so a refused address (23514, also for more than 20) leaves the list as it was. Security invoker:
-- the policies above decide, so only Cons with edit access changes them.
create function public.set_convention_mail_addresses(target_convention bigint, addresses text[])
returns void
language sql
security invoker
set search_path = ''
as $$
	delete from public.convention_mail_addresses
	where convention_id = target_convention and address <> all (addresses);

	insert into public.convention_mail_addresses (convention_id, address)
	select distinct target_convention, entry
	from unnest(addresses) as entry
	where entry not in (
		select stored.address from public.convention_mail_addresses as stored where stored.convention_id = target_convention
	);
$$;


-- ---------------------------------------------------------------------------------------------------
-- 2. The mail of a convention
-- ---------------------------------------------------------------------------------------------------

-- RPC: the mail of one convention, newest first, for its tab "Mail" and "Laatste mail" on its "Overzicht". A conversation
-- belongs to the convention when who it is with has one of its mail addresses, an address in one of its domains (an
-- entry that starts with @), or the e-mail of one of its contacts, whatever its capitals. A domain is compared with
-- right(), not like, because % and _ may stand in an address. Like "Berichten › Mail", a conversation that holds only
-- the answers to a form is left out until they reply by mail. A caller without edit access to Cons gets nothing.
create function public.convention_mail(target_convention bigint)
returns table (
	conversation_id bigint,
	mailbox_name text,
	contact_name text,
	contact_address text,
	subject text,
	last_message_at timestamptz,
	preview text,
	can_open boolean
)
language sql
stable
security definer
set search_path = ''
as $$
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


-- ---------------------------------------------------------------------------------------------------
-- 3. Function grants
-- ---------------------------------------------------------------------------------------------------

revoke all on function
	private.limit_convention_mail_addresses(),
	public.set_convention_mail_addresses(bigint, text[]),
	public.convention_mail(bigint)
from public, anon, authenticated, service_role;

grant execute on function public.set_convention_mail_addresses(bigint, text[]), public.convention_mail(bigint)
to authenticated;

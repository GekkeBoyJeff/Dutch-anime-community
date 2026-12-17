-- Mail finds the organisations of the cons by their name: "Zoeken" in "Berichten › Mail" and the fields Aan, Cc and Bcc
-- show "Jaarbeurs Utrecht" with its addresses, and the list shows the organisation of whoever wrote. The organisations
-- and their addresses are the contacts of the cons in Cons: someone at a con with an organisation and an e-mail.
--
-- Until now only who may change Cons read those contacts (migration show_con_contacts_to_editors). Now whoever answers
-- mail or forms (private.can_answer_mail: the holders of a mailbox, the web developers and the Oyabun, who answers the
-- forms) also reads, of each such contact, the organisation, the address, the name and the role: what they need to find
-- someone to write to. Their phone and the note on them stay in Cons.
--
--   list_mail_organisations()   every organisation with each of its addresses once, with the name and role of the
--                               contact behind it.


create function public.list_mail_organisations()
returns table (organisation text, address text, name text, role text)
language sql
stable
security definer
set search_path = ''
as $$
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

revoke all on function public.list_mail_organisations() from public, anon, authenticated, service_role;
grant execute on function public.list_mail_organisations() to authenticated;

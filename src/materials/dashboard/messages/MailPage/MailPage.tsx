'use client';

// MailPage is "Berichten › Mail", at /dashboard/berichten/mail/: the mailboxes of DAC as chats, one per conversation,
// for whoever holds a mailbox and for the web developers, with a choice of mailbox for whoever may use more than one.
// The Edge Function mail-sync copies new mail here every minute over IMAP, and sends the answers. Mail is not forwarded
// from here.

import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { mailQuery, useMarkMailRead } from '@/data/messages/mail';
import { useChangeMessage } from '@/data/messages/messages';
import { useDashboard } from '@/hooks/useDashboard';
import { useMarkReadOnOpen } from '@/hooks/useMarkReadOnOpen';
import { matchesSearch } from '@/lib/matchesSearch';
import { MAIL_URL } from '@/lib/messages/buildMessageUrls';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import { buildChangeItems } from '@/materials/dashboard/messages/MessageConversation/MessageConversation';
import MessageInbox, { sortIntoViews } from '@/materials/dashboard/messages/MessageInbox/MessageInbox';
import type { InboxFilter } from '@/materials/dashboard/messages/MessageInbox/MessageInbox';

// What the list, the open conversation and its name for a screen reader show for a conversation without a subject.
const NO_SUBJECT = '(geen onderwerp)';

// The choice of mailbox that shows all of them.
const ALL_MAILBOXES = 'all';

const MailPage = () => {
	const searchParams = useSearchParams();
	const { own } = useDashboard();
	const mail = useQuery(mailQuery(own.id));
	const changeMessage = useChangeMessage();
	const { mutate: markMailRead } = useMarkMailRead();
	const [mailboxId, setMailboxId] = useState(ALL_MAILBOXES);
	const [filter, setFilter] = useState<InboxFilter>('inbox');
	const [query, setQuery] = useState('');
	const idInUrl = Number(searchParams.get('id'));

	const mailboxes = mail.data?.mailboxes ?? [];
	// The choice above the list, for whoever may use more than one mailbox.
	const mailboxItems = [
		{
			value: ALL_MAILBOXES,
			label: 'Alle mailboxen',
		},
		...mailboxes.map((mailbox) => ({
			value: String(mailbox.id),
			label: mailbox.address,
		})),
	];
	const all = mail.data?.conversations ?? [];
	const inMailbox = all.filter((conversation) => mailboxId === ALL_MAILBOXES || String(conversation.mailbox_id) === mailboxId);
	// The views sort on the [Topic] in the subject of a conversation's first mail, plus "Archief" for what was put
	// away.
	const views = sortIntoViews(inMailbox, filter);
	const visibleConversations = views.chosen.filter((conversation) => matchesSearch(
		[conversation.contact_name, conversation.contact_address, conversation.subject, ...conversation.items.map((item) => item.text)],
		query,
	));
	const openedFromUrl = all.find((conversation) => conversation.id === idInUrl);
	// On a computer a conversation is always open beside the list: the one in the address, else the first in the list.
	const open = openedFromUrl ?? visibleConversations[0];

	useMarkReadOnOpen(openedFromUrl?.id, openedFromUrl?.isUnread === true, markMailRead);

	const handleMailboxChange = (value: string | null) => {
		if (value) {
			setMailboxId(value);
		}
	};

	return (
		<DashboardPage
			query={mail}
			failedText="De mail is niet geladen."
		>
			{() => (
				<MessageInbox
					choice={mailboxes.length > 1
						? {
							ariaLabel: 'Welke mailbox',
							items: mailboxItems,
							value: mailboxId,
							onValueChange: handleMailboxChange,
						}
						: undefined}
					filters={{
						items: views.filters,
						value: filter,
						ariaLabel: 'Welke mail',
						onValueChange: setFilter,
					}}
					search={{
						value: query,
						placeholder: 'Zoek in de mail',
						ariaLabel: 'Zoek in de mail op afzender, onderwerp of tekst',
						onValueChange: setQuery,
					}}
					emptyText={query.trim() ? `Geen mail gevonden voor "${query.trim()}".` : 'Hier staat geen mail.'}
					items={visibleConversations.map((conversation) => ({
						id: conversation.id,
						sender: conversation.contact_name ?? conversation.contact_address,
						at: conversation.last_message_at,
						title: conversation.subject || NO_SUBJECT,
						topic: conversation.topic,
						preview: conversation.items.at(-1)?.text ?? '',
						isNew: conversation.isUnread,
					}))}
					openId={open?.id}
					hasOpen={openedFromUrl !== undefined}
					pageUrl={MAIL_URL}
					backLabel="Mail"
					conversation={open && {
						tag: {
							value: 'Mail',
							icon: 'mail',
						},
						topic: open.topic,
						place: open.address,
						title: open.subject || NO_SUBJECT,
						contactName: open.contact_name ?? undefined,
						contactAddress: open.contact_address,
						menuLabel: `Meer acties voor ${open.subject || 'dit gesprek'}`,
						menuItems: buildChangeItems(open.archived_at !== null, (change) => changeMessage.mutate({
							change,
							target: {
								kind: 'conversation',
								id: open.id,
							},
						})),
						items: open.items,
						target: {
							kind: 'conversation',
							id: open.id,
						},
					}}
				/>
			)}
		</DashboardPage>
	);
};

export default MailPage;

'use client';

// 'use client' makes this page also run in the browser: it loads the mail there, with your session.

import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';

import { useChangeMessage } from '../_data/useChangeMessage';
import Conversation, { buildChangeItems } from '../_parts/Conversation';
import Inbox, { sortIntoViews } from '../_parts/Inbox';
import type { InboxFilter } from '../_parts/Inbox';
import { useMarkReadOnOpen } from '../_parts/useMarkReadOnOpen';

import { mailQuery } from './_data/loadMail';
import type { MailConversation } from './_data/loadMail';
import { useMarkMailRead } from './_data/useMarkMailRead';

import '../messages.scss';

// "Berichten › Mail", at /dashboard/berichten/mail/: the mailboxes of DAC as chats, one per conversation, for whoever
// holds a mailbox and for the web developers, with a choice of mailbox for whoever may use more than one. The Edge
// Function mail-sync copies new mail here every minute over IMAP, and sends the answers.

// The views sort on the [Topic] in the subject of a conversation's first mail, plus "Archief" for what was put away.
// Mail is not forwarded from here.

const PAGE_URL = '/dashboard/berichten/mail/';

// What the list, the open conversation and its name for a screen reader show for a conversation without a subject.
const NO_SUBJECT = '(geen onderwerp)';

// The choice of mailbox that shows all of them.
const ALL_MAILBOXES = 'all';

// What the search looks in: who it is with, the subject and every mail.
const buildSearchText = (conversation: MailConversation): string => {
	const texts = conversation.items.map((item) => item.text).join(' ');
	const text = `${conversation.contact_name ?? ''} ${conversation.contact_address} ${conversation.subject} ${texts}`;

	return text.toLowerCase();
};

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
	const views = sortIntoViews(inMailbox, filter);
	const search = query.trim().toLowerCase();
	const visibleConversations = views.chosen.filter((conversation) => !search || buildSearchText(conversation).includes(search));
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
				<Inbox
					mailboxChoice={mailboxes.length > 1
						? {
							items: mailboxItems,
							value: mailboxId,
							onValueChange: handleMailboxChange,
						}
						: undefined}
					filters={views.filters}
					filter={filter}
					filterLabel="Welke mail"
					onFilterChange={setFilter}
					search={query}
					searchPlaceholder="Zoek in de mail"
					searchLabel="Zoek in de mail op afzender, onderwerp of tekst"
					onSearchChange={setQuery}
					emptyText={search ? `Geen mail gevonden voor "${query.trim()}".` : 'Hier staat geen mail.'}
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
					pageUrl={PAGE_URL}
					backLabel="Mail"
				>
					{open && (
						<Conversation
							key={open.id}
							tag={{
								value: 'Mail',
								icon: 'mail',
							}}
							topic={open.topic}
							place={open.address}
							title={open.subject || NO_SUBJECT}
							contactName={open.contact_name ?? undefined}
							contactAddress={open.contact_address}
							menuLabel={`Meer acties voor ${open.subject || 'dit gesprek'}`}
							menuItems={buildChangeItems(open.archived_at !== null, (change) => changeMessage.mutate({
								change,
								target: {
									kind: 'conversation',
									id: open.id,
								},
							}))}
							items={open.items}
							target={{
								kind: 'conversation',
								id: open.id,
							}}
						/>
					)}
				</Inbox>
			)}
		</DashboardPage>
	);
};

// useSearchParams needs a Suspense boundary in a static export: the page is built without an address, and reads ?id=
// in the browser.
const MailPageWithSearchParams = () => (
	<Suspense>
		<MailPage />
	</Suspense>
);

export default MailPageWithSearchParams;

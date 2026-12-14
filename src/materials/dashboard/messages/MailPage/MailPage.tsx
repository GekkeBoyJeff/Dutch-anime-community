'use client';

// MailPage is "Berichten › Mail", at /dashboard/berichten/mail/: the mailboxes of DAC as chats, one per conversation,
// for whoever holds a mailbox and for the web developers, with a choice of mailbox for whoever may use more than one,
// who then also sees in the list which mailbox each conversation came in at. The header says how many conversations
// are in the inbox and holds the search over them.
// The Edge Function mail-sync keeps it in step with the mailboxes every minute, both ways (reading, archiving,
// deleting), and sends the answers. Mail is not forwarded from here.

import { useQuery } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { mailQuery, useDeleteConversation, useMarkMailRead } from '@/data/messages/mail';
import type { MailConversation } from '@/data/messages/mail';
import { useChangeMessage } from '@/data/messages/messages';
import type { MessageChange } from '@/data/messages/messages';
import { PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import { useDashboard } from '@/hooks/useDashboard';
import { useMarkReadOnOpen } from '@/hooks/useMarkReadOnOpen';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { matchesSearch } from '@/lib/matchesSearch';
import { MAIL_URL } from '@/lib/messages/buildMessageUrls';
import { CLOSING_HEADER_ACTION } from '@/lib/messages/closingHeaderAction';
import { NO_SUBJECT } from '@/lib/messages/noSubject';
import Modal from '@/materials/components/Modal/Modal';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import { buildConversationActions } from '@/materials/dashboard/messages/MessageConversation/MessageConversation';
import type { ConversationActions } from '@/materials/dashboard/messages/MessageConversation/MessageConversation';
import MessageInbox, { sortIntoViews } from '@/materials/dashboard/messages/MessageInbox/MessageInbox';
import type { InboxFilter } from '@/materials/dashboard/messages/MessageInbox/MessageInbox';
import type { SelectOption } from '@/materials/forms/Select/Select';

// The choice of mailbox that shows all of them.
const ALL_MAILBOXES = 'all';

const MailPage = () => {
	const router = useRouter();
	const searchParams = useSearchParams();
	const { own } = useDashboard();
	const isPhone = useMediaQuery(PHONE_QUERY);
	const mail = useQuery(mailQuery(own.id));
	const changeMessage = useChangeMessage();
	const { mutate: markMailRead } = useMarkMailRead();
	const deleteConversation = useDeleteConversation();
	const [conversationToDelete, setConversationToDelete] = useState<MailConversation>();
	const [mailboxId, setMailboxId] = useState(ALL_MAILBOXES);
	const [filter, setFilter] = useState<InboxFilter>('inbox');
	const [query, setQuery] = useState('');
	const idInUrl = Number(searchParams.get('id'));

	const mailboxes = mail.data?.mailboxes ?? [];
	const hasMailboxChoice = mailboxes.length > 1;
	// The choice above the list, for whoever may use more than one mailbox.
	const mailboxItems: SelectOption[] = [
		{
			value: ALL_MAILBOXES,
			label: 'Alle mailboxen',
			icon: 'at-sign',
		},
		...mailboxes.map((mailbox): SelectOption => ({
			value: String(mailbox.id),
			label: mailbox.address,
			icon: 'at-sign',
		})),
	];
	const all = mail.data?.conversations ?? [];
	const inMailbox = all.filter((conversation) => mailboxId === ALL_MAILBOXES || String(conversation.mailbox_id) === mailboxId);
	// The views sort on the [Topic] in the subject of a conversation's first mail, plus "Archief" for what was put
	// away.
	const views = sortIntoViews(inMailbox, filter, (conversation) => conversation.isUnread);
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

	// A conversation put in the archive leaves the address, out of the inbox: on a computer the first conversation of the
	// list then opens beside it, on a phone and a tablet the list shows again.
	const handleChange = (conversation: MailConversation, change: MessageChange) => changeMessage.mutate({
		change,
		target: {
			kind: 'conversation',
			id: conversation.id,
		},
		title: conversation.subject || NO_SUBJECT,
	}, {
		onSuccess: () => {
			if (change === 'archive') {
				router.replace(MAIL_URL);
			}
		},
	});

	// The button and the ⋯ menu of the open conversation: into the archive or back to the inbox, unread again, and
	// deleting it.
	const buildMailActions = (conversation: MailConversation): ConversationActions => {
		const { action, menuItems } = buildConversationActions(conversation.archived_at !== null, isPhone, (change) => handleChange(conversation, change));

		return {
			action: action && {
				...action,
				isPending: changeMessage.isPending,
			},
			menuItems: [
				...menuItems,
				{
					label: 'Verwijderen',
					icon: 'trash',
					isDanger: true,
					onClick: () => setConversationToDelete(conversation),
				},
			],
		};
	};

	const handleDelete = () => {
		if (!conversationToDelete) {
			return;
		}

		deleteConversation.mutate(conversationToDelete, {
			onSuccess: () => {
				setConversationToDelete(undefined);
				router.replace(MAIL_URL);
			},
		});
	};

	return (
		<>
			<DashboardPage
				// The open conversation keeps the room in the tab bar for its answer field.
				actions={openedFromUrl ? undefined : [CLOSING_HEADER_ACTION]}
				// On a phone and a tablet the open conversation is a page of its own, with its own way back to the list.
				isDesktopOnly={openedFromUrl !== undefined}
				facts={mail.data ? views.facts : undefined}
				search={{
					value: query,
					placeholder: 'Zoek in de mail',
					ariaLabel: 'Zoek in de mail op afzender, onderwerp of tekst',
					onValueChange: setQuery,
				}}
				query={mail}
				failedText="De mail is niet geladen."
			>
				{() => (
					<MessageInbox
						choice={hasMailboxChoice
							? {
								ariaLabel: 'Welke mailbox',
								variant: 'chip',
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
						emptyText={query.trim() ? `Geen mail gevonden voor "${query.trim()}".` : 'Hier staat geen mail.'}
						items={visibleConversations.map((conversation) => ({
							id: conversation.id,
							sender: conversation.contact_name ?? conversation.contact_address,
							avatar: conversation.member?.avatar,
							at: conversation.last_message_at,
							title: conversation.subject || NO_SUBJECT,
							topic: conversation.topic,
							mailbox: hasMailboxChoice ? conversation.address.split('@')[0] : undefined,
							preview: conversation.items.at(-1)?.text ?? '',
							isNew: conversation.isUnread,
						}))}
						openId={open?.id}
						hasOpen={openedFromUrl !== undefined}
						pageUrl={MAIL_URL}
						conversation={open && {
							...buildMailActions(open),
							back: {
								value: 'Mail',
								url: MAIL_URL,
							},
							topic: open.topic,
							place: `Mail op ${open.address}`,
							archivedAt: open.archived_at ?? undefined,
							title: open.subject || NO_SUBJECT,
							contactName: open.contact_name ?? undefined,
							contactAddress: open.contact_address,
							mailboxAddress: open.address,
							member: open.member,
							earlierContactCount: open.earlierContactCount,
							menuLabel: `Meer acties voor ${open.subject || 'dit gesprek'}`,
							items: open.items,
							target: {
								kind: 'conversation',
								id: open.id,
							},
						}}
					/>
				)}
			</DashboardPage>
			<Modal
				open={conversationToDelete !== undefined}
				onClose={() => setConversationToDelete(undefined)}
				title="Gesprek verwijderen?"
				text={`Het gesprek met ${conversationToDelete?.contact_name ?? conversationToDelete?.contact_address ?? ''} verdwijnt uit Berichten. De mails gaan in de mailbox naar de prullenbak, waar ze nog 30 dagen staan.`}
				variant="danger"
				confirmLabel="Verwijderen"
				isConfirmPending={deleteConversation.isPending}
				onConfirm={handleDelete}
			/>
		</>
	);
};

export default MailPage;

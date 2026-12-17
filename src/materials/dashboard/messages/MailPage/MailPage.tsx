'use client';

// MailPage is "Berichten › Mail", at /dashboard/berichten/mail/: the mail of DAC's mailboxes, one conversation per
// thread, for whoever holds a mailbox and for the web developers. The Filter chooses by mailbox (for whoever may use more
// than one, who then also sees in the list which mailbox each conversation came in at), by topic, the unread ones and
// the ones with a file; the archive shows what was put away. The header holds the search over them.
// The Edge Function mail-sync keeps it in step with the mailboxes every minute, both ways (reading, archiving,
// deleting), and sends the answers. Mail is not forwarded from here.

import { useQuery } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { mailQuery, useDeleteConversation, useMarkMailRead } from '@/data/messages/mail';
import type { MailConversation } from '@/data/messages/mail';
import { useChangeMessage } from '@/data/messages/messages';
import type { MessageChange } from '@/data/messages/messages';
import { useDashboard } from '@/hooks/useDashboard';
import { useMarkReadOnOpen } from '@/hooks/useMarkReadOnOpen';
import { filterByChoices } from '@/lib/filterByChoices';
import type { FilterChoiceSection } from '@/lib/filterByChoices';
import { matchesSearch } from '@/lib/matchesSearch';
import { MAIL_URL } from '@/lib/messages/buildMessageUrls';
import { CLOSING_HEADER_ACTION } from '@/lib/messages/closingHeaderAction';
import { formatMailboxName } from '@/lib/messages/formatMailboxName';
import { buildTopicChoices } from '@/lib/messages/messageTopics';
import { NO_SUBJECT } from '@/lib/messages/noSubject';
import Modal from '@/materials/components/Modal/Modal';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import { buildConversationActions } from '@/materials/dashboard/messages/MessageConversation/MessageConversation';
import type { ConversationActions } from '@/materials/dashboard/messages/MessageConversation/MessageConversation';
import MessageInbox from '@/materials/dashboard/messages/MessageInbox/MessageInbox';

// The choices of the Filter: the mailboxes, for whoever may use more than one; the topics; and only the unread ones or
// the ones with a file.
const buildMailChoices = (mailboxes: { id: number; address: string }[]): FilterChoiceSection<MailConversation>[] => {
	const mailboxSection: FilterChoiceSection<MailConversation> = {
		heading: 'Mailbox',
		items: mailboxes.map((mailbox) => ({
			value: `mailbox-${mailbox.id}`,
			label: mailbox.address,
			matches: (conversation) => conversation.mailbox_id === mailbox.id,
		})),
	};
	const onlySection: FilterChoiceSection<MailConversation> = {
		heading: 'Laat alleen zien',
		items: [
			{
				value: 'unread',
				label: 'Ongelezen',
				matches: (conversation) => conversation.isUnread,
			},
			{
				value: 'files',
				label: 'Met een bestand',
				matches: (conversation) => conversation.items.some((item) => (item.attachments?.length ?? 0) > 0),
			},
		],
	};

	return [...(mailboxes.length > 1 ? [mailboxSection] : []), buildTopicChoices<MailConversation>(), onlySection];
};

// What the inbox says when nothing is in the list: what was searched for or filtered on, or that the inbox or the
// archive is empty.
const getEmptyText = (query: string, isFiltered: boolean, isArchiveOpen: boolean): string => {
	if (query.trim()) {
		return `Geen mail gevonden voor "${query.trim()}".`;
	}

	if (isFiltered) {
		return 'Geen mail met dit filter.';
	}

	return isArchiveOpen ? 'Het archief is leeg.' : 'De inbox is leeg: alles is gearchiveerd.';
};

const MailPage = () => {
	const router = useRouter();
	const searchParams = useSearchParams();
	const { own } = useDashboard();
	const mail = useQuery(mailQuery(own.id));
	const changeMessage = useChangeMessage();
	const { mutate: markMailRead } = useMarkMailRead();
	const deleteConversation = useDeleteConversation();
	const [conversationToDelete, setConversationToDelete] = useState<MailConversation>();
	const [filterValue, setFilterValue] = useState<string[]>([]);
	const [isArchiveOpen, setIsArchiveOpen] = useState(false);
	const [query, setQuery] = useState('');
	const idInUrl = Number(searchParams.get('id'));

	const mailboxes = mail.data?.mailboxes ?? [];
	const hasMailboxChoice = mailboxes.length > 1;
	const all = mail.data?.conversations ?? [];
	const archived = all.filter((conversation) => conversation.archived_at !== null);
	const inView = all.filter((conversation) => (conversation.archived_at !== null) === isArchiveOpen);
	// The Filter counts and chooses within the inbox, or within the archive while that is open.
	const filtered = filterByChoices(inView, buildMailChoices(mailboxes), filterValue);
	const visibleConversations = filtered.chosen.filter((conversation) => matchesSearch(
		[conversation.contact_name, conversation.contact_address, conversation.subject, ...conversation.items.map((item) => item.text)],
		query,
	));
	const openedFromUrl = all.find((conversation) => conversation.id === idInUrl);
	// On a computer a conversation is always open beside the list: the one in the address, else the first in the list.
	const open = openedFromUrl ?? visibleConversations[0];

	useMarkReadOnOpen(openedFromUrl?.id, openedFromUrl?.isUnread === true, markMailRead);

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
		const { action, menuItems } = buildConversationActions(conversation.archived_at !== null, (change) => handleChange(conversation, change));

		return {
			action: {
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
						filter={{
							sections: filtered.sections,
							value: filterValue,
							onValueChange: setFilterValue,
							searchPlaceholder: 'Zoek een mailbox of onderwerp',
							resultCount: filtered.chosen.length,
						}}
						archive={{
							count: archived.length,
							open: isArchiveOpen,
							onOpenChange: setIsArchiveOpen,
						}}
						emptyText={getEmptyText(query, filterValue.length > 0, isArchiveOpen)}
						items={visibleConversations.map((conversation) => {
							const newest = conversation.items.at(-1);

							return {
								id: conversation.id,
								sender: conversation.contact_name ?? conversation.contact_address,
								at: conversation.last_message_at,
								title: conversation.subject || NO_SUBJECT,
								mailbox: hasMailboxChoice ? formatMailboxName(conversation.address) : undefined,
								preview: newest?.text ?? '',
								previewAuthor: newest && newest.state !== 'received' ? newest.author : undefined,
								isNew: conversation.isUnread,
							};
						})}
						openId={open?.id}
						hasOpen={openedFromUrl !== undefined}
						pageUrl={MAIL_URL}
						conversation={open && {
							...buildMailActions(open),
							back: {
								value: 'Mail',
								url: MAIL_URL,
							},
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

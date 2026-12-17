'use client';

// MailPage is "Berichten › Mail", at /dashboard/berichten/mail/: the mail of DAC's mailboxes, one conversation per
// thread, for whoever holds a mailbox and for the web developers. The Filter chooses by mailbox (for whoever may use more
// than one, who then also sees in the list which mailbox each conversation came in at), by topic, the unread ones and
// the ones with a file; the archive shows what was put away. The search in the header finds organisations of the cons,
// addresses and mails as you type, through the inbox and the archive, under the field; the list changes only when "Alle
// … mails" puts every match in it, or a chosen organisation or address narrows it to all of its mail.
// The Edge Function mail-sync keeps it in step with the mailboxes every minute, both ways (reading, archiving,
// deleting), and sends the answers. Mail is not forwarded from here.

import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

import type { MailOrganisation } from '@/data/cons/contacts';
import { useDeleteConversation, useMailFrame, useMarkMailRead, useSendNewMail } from '@/data/messages/mail';
import type { MailConversation, MailFrame } from '@/data/messages/mail';
import { useChangeMessage } from '@/data/messages/messages';
import type { MessageChange } from '@/data/messages/messages';
import { useDashboard } from '@/hooks/useDashboard';
import { useMarkReadOnOpen } from '@/hooks/useMarkReadOnOpen';
import { filterByChoices } from '@/lib/filterByChoices';
import type { FilterChoiceSection } from '@/lib/filterByChoices';
import { formatWhen } from '@/lib/formatDates';
import { formatList } from '@/lib/formatList';
import { matchesSearch } from '@/lib/matchesSearch';
import { MAIL_URL, NEW_MAIL_PARAM, NEW_MAIL_URL } from '@/lib/messages/buildMessageUrls';
import { formatMailboxName } from '@/lib/messages/formatMailboxName';
import { buildTopicChoices } from '@/lib/messages/messageTopics';
import { NO_SUBJECT } from '@/lib/messages/noSubject';
import { removeGreeting } from '@/lib/messages/removeGreeting';
import type { AlertProps } from '@/materials/basics/Alert/Alert';
import type { IconName } from '@/materials/basics/Icon/Icon';
import type { EmptyStateProps } from '@/materials/components/EmptyState/EmptyState';
import Modal from '@/materials/components/Modal/Modal';
import type { AddressChoice } from '@/materials/dashboard/AddressField/AddressField';
import type { HeaderAction } from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import { buildFilterMenuHeaderAction } from '@/materials/dashboard/FilterMenu/FilterMenu';
import type { FilterMenuProps } from '@/materials/dashboard/FilterMenu/FilterMenu';
import type { MessageDraft } from '@/materials/dashboard/messages/MessageComposer/MessageComposer';
import { buildConversationActions } from '@/materials/dashboard/messages/MessageConversation/MessageConversation';
import type { ConversationActions } from '@/materials/dashboard/messages/MessageConversation/MessageConversation';
import MessageInbox from '@/materials/dashboard/messages/MessageInbox/MessageInbox';
import type { InboxArchive } from '@/materials/dashboard/messages/MessageInbox/MessageInbox';
import type { SearchFieldResult, SearchFieldResults } from '@/materials/dashboard/SearchField/SearchField';

// The choices of the Filter: the mailboxes, for whoever may use more than one; the topics; and only the unread ones or
// the ones with a file.
const buildMailChoices = (mailboxes: { id: number; address: string }[]): FilterChoiceSection<MailConversation>[] => {
	const mailboxSection: FilterChoiceSection<MailConversation> = {
		heading: 'Mailbox',
		items: mailboxes.map((mailbox) => ({
			value: `mailbox-${mailbox.id}`,
			label: mailbox.address,
			chip: formatMailboxName(mailbox.address),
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

// What the search narrowed the list to: an organisation of the cons with its addresses, or one address with its name.
type MailScope = {
	icon: IconName;
	title: string;
	text: string;
	addresses: string[];
};

// What choosing in the search does: narrowing the list to an organisation or an address, opening a mail, or putting
// every mail it found in the list.
type MailSearchHandlers = {
	handleScopeChoose: (scope: MailScope) => void;
	handleConversationChoose: (conversationId: number) => void;
	handleShowAll: () => void;
};

// What the search in the header looks through, under "Niets gevonden".
const SEARCH_REACH = 'Mail zoekt in namen, mailadressen, organisaties, onderwerpen en de tekst, in alle mailboxen die je hebt, ook in Archief.';

// The most addresses and mails the search shows while typing; "Alle … mails" puts every mail it found in the list.
const SEARCH_SHOWN = 4;

// "1 mail" or "6 mails".
const formatMailCount = (count: number): string => `${count} ${count === 1 ? 'mail' : 'mails'}`;

// The addresses of an organisation in a sentence, the shared domain written once: "events@, planning@ en
// facturen@jaarbeurs.nl"; addresses at different domains each in full.
const formatAddresses = (addresses: string[]): string => {
	const domain = addresses[0]?.split('@')[1];
	const isOneDomain = addresses.length > 1 && addresses.every((address) => address.split('@')[1] === domain);

	if (!isOneDomain) {
		return formatList(addresses);
	}

	const names = addresses.map((address) => `${address.split('@')[0]}@`);

	return formatList([...names.slice(0, -1), `${names.at(-1)}${domain}`]);
};

// Whether a conversation holds what was typed: who it is with, its subject or the text of a mail.
const matchesConversation = (conversation: MailConversation, query: string): boolean => matchesSearch(
	[conversation.contact_name, conversation.contact_address, conversation.subject, ...conversation.items.map((item) => item.text)],
	query,
);

// The organisations whose name or an address holds what was typed, each with how many addresses and mails it has.
const findOrganisationResults = (
	query: string,
	organisations: MailOrganisation[],
	conversations: MailConversation[],
	onScope: (scope: MailScope) => void,
): SearchFieldResult[] => {
	const found = organisations.filter((organisation) => matchesSearch([organisation.name, ...organisation.addresses.map((entry) => entry.address)], query));

	return found.map((organisation) => {
		const addresses = organisation.addresses.map((entry) => entry.address);
		const mailCount = conversations.filter((conversation) => addresses.includes(conversation.contact_address)).length;

		return {
			key: `organisation-${organisation.name}`,
			icon: 'building',
			title: organisation.name,
			text: `${addresses.length} ${addresses.length === 1 ? 'adres' : 'adressen'} · ${formatMailCount(mailCount)}`,
			kind: 'Organisatie',
			onClick: () => onScope({
				icon: 'building',
				title: organisation.name,
				text: formatAddresses(addresses),
				addresses,
			}),
		};
	});
};

// The addresses (of a con's contacts and of who wrote) whose address or name holds what was typed.
const findAddressResults = (query: string, knownAddresses: Map<string, string>, onScope: (scope: MailScope) => void): SearchFieldResult[] => {
	const found = [...knownAddresses].filter(([address, name]) => matchesSearch([address, name], query));

	return found.slice(0, SEARCH_SHOWN).map(([address, name]) => ({
		key: `address-${address}`,
		icon: 'at-sign',
		title: address,
		text: name || undefined,
		onClick: () => onScope({
			icon: 'at-sign',
			title: address,
			text: name,
			addresses: [address],
		}),
	}));
};

// The most letters of a mail's text that a search result shows before the typed word.
const SNIPPET_LEAD = 40;

// The text of a mail around the typed word, so a result shows why it was found: from the start of its sentence, or from
// the last few words before it. Undefined when the text does not hold it.
const findSnippet = (text: string, query: string): string | undefined => {
	const found = text.toLowerCase().indexOf(query.trim().toLowerCase());

	if (found === -1) {
		return undefined;
	}

	const before = text.slice(0, found);
	const sentenceStarts = ['. ', '! ', '? ', '\n'].map((end) => {
		const index = before.lastIndexOf(end);

		return index === -1 ? 0 : index + end.length;
	});
	const sentenceStart = Math.max(...sentenceStarts);

	if (found - sentenceStart <= SNIPPET_LEAD) {
		return text.slice(sentenceStart).trim();
	}

	const wordStart = text.indexOf(' ', found - SNIPPET_LEAD) + 1;

	return `…${text.slice(wordStart)}`;
};

// The line under a mail the search found: who it is with (their address when that is what was found), then the text
// around the typed word, or the start of the newest text; and "in Archief" for one in the archive.
const describeFoundMail = (conversation: MailConversation, query: string): string => {
	const name = conversation.contact_name ?? undefined;
	const isFoundByAddress = matchesSearch([conversation.contact_address], query) && !matchesSearch([name], query);
	const who = isFoundByAddress || !name ? conversation.contact_address : name;
	const snippets = conversation.items.map((item) => findSnippet(item.text, query));
	const snippet = snippets.findLast((found) => found !== undefined);
	const isArchived = conversation.archived_at !== null;
	const newestText = isArchived ? undefined : conversation.items.at(-1)?.text;

	return [who, snippet ?? newestText, isArchived ? 'in Archief' : undefined].filter(Boolean).join(' · ');
};

// The mails that hold what was typed, the newest first.
const findMailResults = (found: MailConversation[], query: string, onOpen: (conversationId: number) => void): SearchFieldResult[] => found.slice(0, SEARCH_SHOWN).map((conversation) => ({
	key: `mail-${conversation.id}`,
	icon: 'mail',
	title: conversation.subject || NO_SUBJECT,
	text: describeFoundMail(conversation, query),
	detail: formatWhen(conversation.last_message_at, 'time'),
	onClick: () => onOpen(conversation.id),
}));

// What the search finds as you type, through the inbox and the archive, and the line that puts every mail it found in
// the list. Nothing while nothing is typed.
const buildSearchResults = (query: string, frame: MailFrame, handlers: MailSearchHandlers): SearchFieldResults => {
	if (!query.trim()) {
		return {
			sections: [],
			emptyText: SEARCH_REACH,
		};
	}

	const foundMails = frame.conversations.filter((conversation) => matchesConversation(conversation, query));
	const sections = [
		{
			heading: 'Organisaties en adressen',
			items: [
				...findOrganisationResults(query, frame.organisations, frame.conversations, handlers.handleScopeChoose),
				...findAddressResults(query, frame.knownAddresses, handlers.handleScopeChoose),
			],
		},
		{
			heading: 'Mails',
			items: findMailResults(foundMails, query, handlers.handleConversationChoose),
		},
	];
	const showAllText = foundMails.length === 1 ? `De mail met ‘${query.trim()}’` : `Alle ${foundMails.length} mails met ‘${query.trim()}’`;

	return {
		sections,
		emptyText: SEARCH_REACH,
		action: foundMails.length > 0
			? {
				value: showAllText,
				onClick: handlers.handleShowAll,
			}
			: undefined,
	};
};

// The line above the list: how many mails a chosen organisation or address has, also in the archive, or how many the
// archive holds. None for the inbox.
const buildCaption = (count: number, isScoped: boolean, isArchive: boolean): string | undefined => {
	if (isScoped) {
		return `${formatMailCount(count)}, ook uit Archief`;
	}

	return isArchive ? `${count} in het archief, nieuwste eerst` : undefined;
};

// What the inbox shows where no mail is in the list (EmptyState): what the search found nothing for, with where it
// looked and a way to empty the field; that the filter leaves nothing; or that the archive or the inbox is empty.
type MailEmptyChoice = {
	// The word the search found nothing for; empty while nothing was searched.
	searched: string;
	isFiltered: boolean;
	isArchiveOpen: boolean;
	onClearSearch: () => void;
	onOpenArchive: () => void;
};

const buildEmptyState = ({ searched, isFiltered, isArchiveOpen, onClearSearch, onOpenArchive }: MailEmptyChoice): EmptyStateProps => {
	if (searched) {
		return {
			icon: 'search',
			title: `Niets gevonden voor ‘${searched}’`,
			text: SEARCH_REACH,
			action: {
				value: 'Zoekterm wissen',
				icon: 'close',
				variant: 'outline',
				onClick: onClearSearch,
			},
		};
	}

	if (isFiltered) {
		return {
			amelia: 'peeking',
			text: 'Geen mail met dit filter.',
		};
	}

	if (isArchiveOpen) {
		return {
			amelia: 'peeking',
			text: 'Het archief is leeg.',
		};
	}

	return {
		amelia: 'waving',
		title: 'Alles is gedaan',
		text: 'Nieuwe mail komt hier binnen. Je krijgt een melding bij de bel.',
		action: {
			value: 'Naar het archief',
			icon: 'archive',
			variant: 'outline',
			onClick: onOpenArchive,
		},
	};
};

// What Mail shows a member who may hold a mailbox but holds none yet.
const NO_MAILBOX_STATE: EmptyStateProps = {
	icon: 'mail',
	title: 'Je hebt nog geen mailbox',
	text: 'Een web-developer kan je er een geven, in Berichten › Mailboxen. Tot die tijd zie je hier geen mail en kun je geen mail sturen.',
};

// A warning above the list for every mailbox whose mail mail-sync cannot fetch, because signing in to it fails: since
// when it last fetched it, and that the web developers hear of it.
const buildPausedAlerts = (mailboxes: MailFrame['mailboxes']): AlertProps[] => {
	const now = new Date();
	const pausedMailboxes = mailboxes.filter((mailbox) => mailbox.paused_until !== null && new Date(mailbox.paused_until) > now);

	return pausedMailboxes.map((mailbox) => ({
		variant: 'error',
		icon: 'warning',
		title: `${formatMailboxName(mailbox.address)} haalt geen nieuwe mail op`,
		value: [mailbox.last_synced_at && `Sinds ${formatWhen(mailbox.last_synced_at, 'dayTime').toLowerCase()}.`, 'De web-developers weten het.'].filter(Boolean).join(' '),
	}));
};

const MailPage = () => {
	const router = useRouter();
	const searchParams = useSearchParams();
	const { own } = useDashboard();
	const frame = useMailFrame(own.id);
	const changeMessage = useChangeMessage();
	// "Nieuwe mail" offers only the mailboxes the member holds; the database lets whoever may use a mailbox send from
	// it, so a web developer who holds none answers every mailbox but starts no new mail here.
	const canWriteMail = (frame.data?.ownMailboxes.length ?? 0) > 0;
	const { mutate: markMailRead } = useMarkMailRead();
	const deleteConversation = useDeleteConversation();
	const [conversationToDelete, setConversationToDelete] = useState<MailConversation>();
	const [filterValue, setFilterValue] = useState<string[]>([]);
	const [isFilterOpen, setIsFilterOpen] = useState(false);
	const [isArchiveOpen, setIsArchiveOpen] = useState(false);
	const [query, setQuery] = useState('');
	// What "Alle … mails" put in the list; empty while the list is the inbox or the archive.
	const [listQuery, setListQuery] = useState('');
	const [scope, setScope] = useState<MailScope>();
	// "Mail sturen" on the card of a chosen organisation or address writes to its first address.
	const scopeAddress = scope?.addresses[0];
	// Who a new mail goes to at first, once "Nieuwe mail" or "Mail sturen" opened one; undefined until then, and again
	// once it is sent or thrown away. While it is set, the mail stays as written also when ?nieuw leaves the address (the
	// back button, a conversation chosen in the list): opening it again shows it as it was. There are no drafts beyond
	// that.
	const [newMailTo, setNewMailTo] = useState<AddressChoice[]>();
	const isNewMailOpen = searchParams.has(NEW_MAIL_PARAM) && canWriteMail;
	const sendNewMail = useSendNewMail();

	// Opens the new mail in the address, so the back button closes it; a mail already started keeps what was written.
	const handleOpenNewMail = (to: AddressChoice[]) => {
		setNewMailTo(to);
		router.push(NEW_MAIL_URL);
	};

	// Thrown away (after "Mail weggooien?") or sent: the new mail is gone, and the address goes back to the list.
	const handleCloseNewMail = () => {
		setNewMailTo(undefined);
		router.replace(MAIL_URL);
	};

	// Below the desktop width "Nieuwe mail" is a button of its own width that floats at the right above the tab bar.
	const newMailAction: HeaderAction = {
		value: 'Nieuwe mail',
		icon: 'edit',
		isWide: false,
		onClick: () => handleOpenNewMail(newMailTo ?? []),
	};
	// A member who may hold a mailbox but holds none yet sees no mail, and only the page that says so.
	const hasNoMailbox = frame.data !== undefined && frame.data.mailboxes.length === 0;
	// The Filter and the archive above the list, with the Filter's button beside the title on a phone: not while the
	// search narrowed the list to an organisation or an address, which then holds all of its mail, nor without a
	// mailbox. The Filter's choices narrow the list only while it shows.
	const hasListControls = !hasNoMailbox && scope === undefined;
	const chosenFilters = hasListControls ? filterValue : [];
	const idInUrl = Number(searchParams.get('id'));

	const mailboxes = frame.data?.mailboxes ?? [];
	const hasMailboxChoice = mailboxes.length > 1;
	const all = frame.data?.conversations ?? [];
	const archived = all.filter((conversation) => conversation.archived_at !== null);
	// A search or a chosen organisation or address looks through the inbox and the archive together; otherwise the list
	// is the inbox, or the archive while that is open.
	const isSearching = listQuery !== '' || scope !== undefined;
	const inView = isSearching ? all : all.filter((conversation) => (conversation.archived_at !== null) === isArchiveOpen);
	// The Filter counts and chooses within what the list shows.
	const filtered = filterByChoices(inView, buildMailChoices(mailboxes), chosenFilters);
	const visibleConversations = filtered.chosen.filter((conversation) => (
		(!scope || scope.addresses.includes(conversation.contact_address)) && matchesConversation(conversation, listQuery)
	));
	const filter: FilterMenuProps | undefined = hasListControls
		? {
			open: isFilterOpen,
			onOpenChange: setIsFilterOpen,
			sections: filtered.sections,
			value: filterValue,
			onValueChange: setFilterValue,
			searchPlaceholder: 'Zoek een mailbox of onderwerp',
			resultCount: filtered.chosen.length,
		}
		: undefined;
	const archive: InboxArchive | undefined = hasListControls
		? {
			count: archived.length,
			open: isArchiveOpen,
			onOpenChange: setIsArchiveOpen,
		}
		: undefined;
	const filterActions = filter ? [buildFilterMenuHeaderAction(() => setIsFilterOpen(true))] : [];
	const writeActions = canWriteMail ? [newMailAction] : [];
	const searchHandlers: MailSearchHandlers = {
		handleScopeChoose: (chosen) => {
			setScope(chosen);
			setQuery('');
		},
		handleConversationChoose: (conversationId) => {
			setQuery('');
			router.push(`${MAIL_URL}?id=${conversationId}`);
		},
		handleShowAll: () => setListQuery(query.trim()),
	};
	const searchResults = frame.data
		? buildSearchResults(query, frame.data, searchHandlers)
		: {
			sections: [],
			emptyText: SEARCH_REACH,
		};

	// An empty field also takes what "Alle … mails" put in the list off again.
	const handleQueryChange = (typed: string) => {
		setQuery(typed);

		if (!typed.trim()) {
			setListQuery('');
		}
	};
	// While what is typed finds nothing, the list says so in its place; the open conversation stays.
	const isNothingFound = query.trim() !== '' && searchResults.sections.every((section) => section.items.length === 0);
	const listedConversations = isNothingFound ? [] : visibleConversations;
	const openedFromUrl = all.find((conversation) => conversation.id === idInUrl);
	// A conversation in the address, or a new mail, stands alone on a phone and a tablet, as a page of its own.
	const isOpenAlone = openedFromUrl !== undefined || isNewMailOpen;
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
		const { action, menuItems } = buildConversationActions(conversation.archived_at !== null, (change) => handleChange(conversation, change), () => setConversationToDelete(conversation));

		return {
			action: {
				...action,
				isPending: changeMessage.isPending,
			},
			menuItems,
		};
	};

	// The new mail is sent from the mailbox chosen in it, which "Versturen" waits for; once stored, its conversation
	// opens in its place.
	const handleSendNewMail = async (draft: MessageDraft) => {
		if (draft.mailboxId === undefined) {
			throw new Error('A new mail goes from a mailbox.');
		}

		const conversationId = await sendNewMail.mutateAsync({
			mailboxId: draft.mailboxId,
			ownMemberId: own.id,
			draft,
		});

		setNewMailTo(undefined);
		router.replace(`${MAIL_URL}?id=${conversationId}`);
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
				actions={[...filterActions, ...writeActions]}
				// The open conversation keeps the room in the tab bar for its answer field.
				isDesktopOnly={isOpenAlone}
				search={hasNoMailbox ? undefined : {
					value: query,
					placeholder: 'Zoek in mail, namen en organisaties',
					ariaLabel: 'Zoek in de mail op naam, mailadres, organisatie, onderwerp of tekst',
					onValueChange: handleQueryChange,
					results: searchResults,
					chip: scope && {
						value: scope.title,
						icon: scope.icon,
						onRemove: () => setScope(undefined),
					},
				}}
				query={frame}
				failedText="De mail is niet geladen."
				loadingShape="inbox"
			>
				{(data) => {
					if (hasNoMailbox) {
						return (
							<MessageInbox
								empty={NO_MAILBOX_STATE}
								items={[]}
								hasOpen={false}
								pageUrl={MAIL_URL}
							/>
						);
					}

					return (
						<MessageInbox
							filter={filter}
							archive={archive}
							alerts={buildPausedAlerts(data.mailboxes)}
							summary={scope && {
								icon: scope.icon,
								title: scope.title,
								text: scope.text,
								action: canWriteMail && scopeAddress
									? {
										value: 'Mail sturen',
										icon: 'edit',
										onClick: () => handleOpenNewMail([{
											address: scopeAddress,
											name: data.knownAddresses.get(scopeAddress) || undefined,
										}]),
									}
									: undefined,
							}}
							caption={buildCaption(visibleConversations.length, scope !== undefined, isArchiveOpen && !isSearching)}
							empty={buildEmptyState({
								searched: isNothingFound ? query.trim() : listQuery,
								isFiltered: chosenFilters.length > 0,
								isArchiveOpen,
								onClearSearch: () => handleQueryChange(''),
								onOpenArchive: () => setIsArchiveOpen(true),
							})}
							items={listedConversations.map((conversation) => {
								const newest = conversation.items.at(-1);
								// Narrowed to an organisation or an address, each row is named after the person or address it is with.
								const contact = data.knownAddresses.get(conversation.contact_address) || conversation.contact_name || conversation.contact_address;

								return {
									id: conversation.id,
									sender: scope ? contact : conversation.organisation ?? conversation.contact_name ?? conversation.contact_address,
									at: conversation.last_message_at,
									title: conversation.subject || NO_SUBJECT,
									mailbox: hasMailboxChoice && !scope ? formatMailboxName(conversation.address) : undefined,
									tag: isSearching && conversation.archived_at !== null ? { value: 'Archief' } : undefined,
									preview: removeGreeting(newest?.text ?? ''),
									previewAuthor: conversation.previewAuthor,
									isNew: conversation.isUnread,
								};
							})}
							// While a new mail is open in its place, no conversation in the list is marked as open.
							openId={isNewMailOpen ? undefined : open?.id}
							hasOpen={isOpenAlone}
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
								menuLabel: `Meer acties voor ${open.subject || 'dit gesprek'}`,
								items: open.items,
								target: {
									kind: 'conversation',
									id: open.id,
								},
								addressSections: data.addressSections,
							}}
							newMail={newMailTo !== undefined || isNewMailOpen ? {
								open: isNewMailOpen,
								to: newMailTo ?? [],
								mailboxes: data.ownMailboxes,
								addressSections: data.addressSections,
								onSend: handleSendNewMail,
								onClose: handleCloseNewMail,
							} : undefined}
						/>
					);
				}}
			</DashboardPage>
			<Modal
				open={conversationToDelete !== undefined}
				onClose={() => setConversationToDelete(undefined)}
				title="Gesprek verwijderen?"
				text={`Het gesprek met ${conversationToDelete?.organisation ?? conversationToDelete?.contact_name ?? conversationToDelete?.contact_address ?? ''} verdwijnt uit Mail, met alle mails en antwoorden erin. Dit kan niet terug.`}
				variant="danger"
				confirmLabel="Verwijderen"
				isConfirmPending={deleteConversation.isPending}
				onConfirm={handleDelete}
			/>
		</>
	);
};

export default MailPage;

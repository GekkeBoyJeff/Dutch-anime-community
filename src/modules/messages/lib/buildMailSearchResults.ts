// What: what the search in the header of "Berichten › Mail" finds as you type, through the inbox and the archive:
// organisations of the cons and addresses that narrow the list to all of their mail, and mails with the text around the
// typed word; and the line that puts every mail it found in the list.
// Why: finding is a job of its own beside the page that shows the list, and the list ("Alle … mails") must match a mail
// the same way the search does.
// Use: results: buildMailSearchResults(query, frame.data, { onScopeChoose, onConversationChoose, onShowAll })

import { formatWhen } from '@/lib/formatDates';
import { formatList } from '@/lib/formatList';
import { matchesSearch } from '@/lib/matchesSearch';
import type { IconName } from '@/materials/basics/Icon/Icon';
import type { SearchFieldResult, SearchFieldResults } from '@/materials/dashboard/SearchField/SearchField';
import type { MailOrganisation } from '@/modules/cons/data/contacts';
import type { MailConversation, MailFrame } from '@/modules/messages/data/mail';
import { NO_SUBJECT } from '@/modules/messages/lib/noSubject';
import { removeGreeting } from '@/modules/messages/lib/removeGreeting';

// What the search narrowed the list to: an organisation of the cons with its addresses, or one address with its name.
export type MailScope = {
	icon: IconName;
	title: string;
	text: string;
	addresses: string[];
};

// What choosing in the search does: narrowing the list to an organisation or an address, opening a mail, or putting
// every mail it found in the list.
export type MailSearchHandlers = {
	onScopeChoose: (scope: MailScope) => void;
	onConversationChoose: (conversationId: number) => void;
	onShowAll: () => void;
};

// What the search in the header looks through, under "Niets gevonden".
export const MAIL_SEARCH_REACH = 'Mail zoekt in namen, mailadressen, organisaties, onderwerpen en de tekst, in alle mailboxen die je hebt, ook in Archief.';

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
export const matchesMailConversation = (conversation: MailConversation, query: string): boolean => matchesSearch(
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
// around the typed word, or the start of the newest text without its greeting, as the list shows it; and "in Archief" for
// one in the archive.
const describeFoundMail = (conversation: MailConversation, query: string): string => {
	const name = conversation.contact_name ?? undefined;
	const isFoundByAddress = matchesSearch([conversation.contact_address], query) && !matchesSearch([name], query);
	const who = isFoundByAddress || !name ? conversation.contact_address : name;
	const snippets = conversation.items.map((item) => findSnippet(item.text, query));
	const snippet = snippets.findLast((found) => found !== undefined);
	const isArchived = conversation.archived_at !== null;
	const newestText = isArchived ? undefined : removeGreeting(conversation.items.at(-1)?.text ?? '');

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
// the list. Nothing while nothing is typed, or while the mail has not loaded.
export const buildMailSearchResults = (query: string, frame: MailFrame | undefined, handlers: MailSearchHandlers): SearchFieldResults => {
	if (!query.trim() || !frame) {
		return {
			sections: [],
			emptyText: MAIL_SEARCH_REACH,
		};
	}

	const foundMails = frame.conversations.filter((conversation) => matchesMailConversation(conversation, query));
	const sections = [
		{
			heading: 'Organisaties en adressen',
			items: [
				...findOrganisationResults(query, frame.organisations, frame.conversations, handlers.onScopeChoose),
				...findAddressResults(query, frame.knownAddresses, handlers.onScopeChoose),
			],
		},
		{
			heading: 'Mails',
			items: findMailResults(foundMails, query, handlers.onConversationChoose),
		},
	];
	const showAllText = foundMails.length === 1 ? `De mail met ‘${query.trim()}’` : `Alle ${foundMails.length} mails met ‘${query.trim()}’`;

	return {
		sections,
		emptyText: MAIL_SEARCH_REACH,
		action: foundMails.length > 0
			? {
				value: showAllText,
				onClick: handlers.onShowAll,
			}
			: undefined,
	};
};

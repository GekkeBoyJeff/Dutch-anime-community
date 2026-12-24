// The mail of a convention, under its tab "Mail" and in "Laatste mail" on its "Overzicht": the conversations in DAC's
// mailboxes with the con's addresses, its domains and its contacts' e-mail, and which addresses and domains count. Who
// wrote to DAC is contact data, so all of it is for Cons with edit access alone: RLS gives only them the addresses, and
// convention_mail() only them the conversations, which RLS otherwise gives only whoever may use the mailbox. The mail
// stays in "Berichten › Mail", where it opens.

import { hasErrorCode } from '@/data/hasErrorCode';
import { getSupabase } from '@/data/supabase';
import { SAVE_FAILURE, useSave } from '@/data/useSave';
import { formatWhen } from '@/lib/formatDates';
import { MAIL_URL } from '@/lib/urls/buildMessageUrls';
import type { KeyedListItem } from '@/materials/components/ListItem/ListItem';
import { NO_SUBJECT } from '@/modules/messages/lib/formatMessageText';
import { removeTopicMarker } from '@/modules/messages/lib/messageTopics';

// The convention's newest mail, at most 50, newest first, a row each: who it is with, its subject and the start of its
// newest mail (the subject without its [Topic], as "Berichten" writes it), its mailbox as a tag and when. Who may use a conversation's mailbox gets the start of the mail and a link
// to it in "Berichten › Mail", with an arrow; for anyone else a row shows its subject and does not open. The
// convention's own loader calls it, so the tab's count and "Laatste mail" come with the page.
export const loadConventionMail = async (conventionId: number): Promise<KeyedListItem[]> => {
	const { data } = await getSupabase().rpc('convention_mail', { target_convention: conventionId }).throwOnError();

	return data.map((conversation): KeyedListItem => {
		const sender = conversation.contact_name ?? conversation.contact_address;
		const url = conversation.can_open ? `${MAIL_URL}?id=${conversation.conversation_id}` : undefined;

		return {
			key: String(conversation.conversation_id),
			avatar: { name: sender },
			title: sender,
			sub: [removeTopicMarker(conversation.subject) || NO_SUBJECT, conversation.preview].filter(Boolean).join(' · '),
			url,
			tag: {
				value: conversation.mailbox_name,
				icon: 'at-sign',
			},
			value: formatWhen(conversation.last_message_at, 'day'),
			trailingIcon: url ? 'chevron-right' : undefined,
		};
	});
};

// The convention's addresses and whole domains ("@jaarbeurs.nl"), in alphabetical order, for the tags on its tab "Mail".
// The convention's own loader calls it, with its mail.
export const loadConventionMailAddresses = async (conventionId: number): Promise<string[]> => {
	const { data } = await getSupabase()
		.from('convention_mail_addresses')
		.select('address')
		.eq('convention_id', conventionId)
		.order('address')
		.throwOnError();

	return data.map((row) => row.address);
};

// The addresses and domains typed for a convention.
type ConventionMailAddressesChange = {
	conventionId: number;
	addresses: string[];
};

// The toast when the addresses were not saved: the database refuses an entry that is not an address or a domain in
// lower case, and more than 20 of them (23514), or something else failed.
const describeAddressesFailure = (error: Error): string => {
	if (hasErrorCode(error, '23514')) {
		return 'Een van de adressen klopt niet, of het zijn er meer dan 20.';
	}

	return SAVE_FAILURE;
};

// "Adres" under "Mail": the addresses and whole domains whose mail belongs to the convention, besides its contacts'
// e-mail. set_convention_mail_addresses() takes out the ones left out and adds the new ones together, so a refused
// entry changes nothing. The convention loads again, with its mail.
export const useChangeConventionMailAddresses = () => useSave({
	save: ({ conventionId, addresses }: ConventionMailAddressesChange) => getSupabase()
		.rpc('set_convention_mail_addresses', {
			target_convention: conventionId,
			addresses,
		})
		.throwOnError(),
	success: 'Opgeslagen.',
	failure: describeAddressesFailure,
	refresh: [['cons']],
});

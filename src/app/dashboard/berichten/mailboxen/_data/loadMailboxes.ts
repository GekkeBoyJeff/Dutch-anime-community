// What: loads every mailbox with who holds it and how the Edge Function mail-sync last did, and the members a mailbox
// can go to, as a query.
// Why: "Berichten › Mailboxen", for the web developers alone: RLS shows them every mailbox, and list_mailbox_holders()
// gives the members of rank yakuza or higher with only their name.
// Use: const mailboxes = useQuery(mailboxesQuery());

import { queryOptions } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';

// A mailbox as the page shows it.
export type ManagedMailbox = {
	id: number;
	address: string;
	// Who holds it; null for nobody.
	member_id: number | null;
	// When mail-sync last went through it without an error; null when it never did.
	last_synced_at: string | null;
	// Until when mail-sync skips it after a failed sign-in, and what the mail server said.
	paused_until: string | null;
	last_error: string | null;
};

// A member a mailbox can go to.
export type MailboxHolder = {
	id: number;
	name: string;
};

export type LoadedMailboxes = {
	mailboxes: ManagedMailbox[];
	holders: MailboxHolder[];
};

const loadMailboxes = async (): Promise<LoadedMailboxes> => {
	const supabase = getSupabase();
	const [mailboxResult, holderResult] = await Promise.all([
		supabase
			.from('mailboxes')
			.select('id, address, member_id, last_synced_at, paused_until, last_error')
			.order('address'),
		supabase.rpc('list_mailbox_holders'),
	]);

	if (mailboxResult.error) {
		throw mailboxResult.error;
	}

	if (holderResult.error) {
		throw holderResult.error;
	}

	return {
		mailboxes: mailboxResult.data,
		holders: holderResult.data,
	};
};

// The mailboxes under ['messages', 'mailboxes'], so giving one to someone loads them again.
export const mailboxesQuery = () => queryOptions({
	queryKey: ['messages', 'mailboxes'],
	queryFn: loadMailboxes,
});

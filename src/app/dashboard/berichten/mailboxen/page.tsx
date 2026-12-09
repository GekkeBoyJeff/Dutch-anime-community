'use client';

// 'use client' makes this page also run in the browser: it loads and saves the mailboxes there, with your session.

import { useQuery } from '@tanstack/react-query';
import { Fragment } from 'react';

import { formatWhen } from '@/lib/formatDates';
import Alert from '@/materials/basics/Alert/Alert';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Card from '@/materials/components/Card/Card';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import Field from '@/materials/forms/Field/Field';
import Select from '@/materials/forms/Select/Select';

import { mailboxesQuery } from './_data/loadMailboxes';
import type { ManagedMailbox } from './_data/loadMailboxes';
import { useAssignMailbox } from './_data/useAssignMailbox';

// "Berichten › Mailboxen", at /dashboard/berichten/mailboxen/, for the web developers alone: who holds each mailbox of
// DAC, when the Edge Function mail-sync last fetched it, and whether signing in to it fails. The holder reads and
// answers its mail in "Berichten › Mail" and hears about new mail; without a holder, the web developers do.

// The choice for a mailbox without a holder.
const NOBODY = 'none';

// When mail-sync last fetched the mailbox, under its address.
const formatSynced = (mailbox: ManagedMailbox): string => {
	if (!mailbox.last_synced_at) {
		return 'Nog nooit opgehaald';
	}

	return `Laatst opgehaald ${formatWhen(mailbox.last_synced_at, 'dayTime').toLowerCase()}`;
};

// Whether mail-sync skips the mailbox for now, after signing in failed.
const isPaused = (mailbox: ManagedMailbox): boolean => mailbox.paused_until !== null && new Date(mailbox.paused_until) > new Date();

// Since when signing in fails: since the last time it worked.
const formatPauseTitle = (mailbox: ManagedMailbox): string => {
	if (!mailbox.last_synced_at) {
		return 'Inloggen lukt niet';
	}

	return `Inloggen lukt niet sinds ${formatWhen(mailbox.last_synced_at, 'dayTime').toLowerCase()}`;
};

const MailboxesPage = () => {
	const mailboxes = useQuery(mailboxesQuery());
	const assignMailbox = useAssignMailbox();

	return (
		<DashboardPage
			query={mailboxes}
			failedText="De mailboxen zijn niet geladen."
		>
			{(loaded) => (
				<Columns>
					<Column
						span={{
							default: 12,
							desktop: 7,
						}}
					>
						<Card>
							{loaded.mailboxes.map((mailbox) => {
								// A holder who dropped below yakuza is no longer one of the choices: nobody may use the mailbox then.
								const holder = loaded.holders.find((item) => item.id === mailbox.member_id);

								return (
									<Fragment key={mailbox.id}>
										<Field
											label={mailbox.address}
											description={formatSynced(mailbox)}
										>
											<Select
												size="small"
												items={[
													{
														value: NOBODY,
														label: 'Niemand',
													},
													...loaded.holders.map((item) => ({
														value: String(item.id),
														label: item.name,
													})),
												]}
												value={holder ? String(holder.id) : NOBODY}
												disabled={assignMailbox.isPending}
												onValueChange={(value) => assignMailbox.mutate({
													mailbox,
													holder: loaded.holders.find((item) => String(item.id) === value),
												})}
											/>
										</Field>
										{isPaused(mailbox) && (
											<Alert
												variant="error"
												title={formatPauseTitle(mailbox)}
												value={mailbox.last_error ?? undefined}
											/>
										)}
									</Fragment>
								);
							})}
						</Card>
					</Column>
				</Columns>
			)}
		</DashboardPage>
	);
};

export default MailboxesPage;

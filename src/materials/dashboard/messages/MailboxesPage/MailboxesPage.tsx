'use client';

// MailboxesPage is "Berichten › Mailboxen", at /dashboard/berichten/mailboxen/, for the web developers alone: who holds
// each mailbox of DAC, one or more members or nobody, when the Edge Function mail-sync last fetched it, and whether
// signing in to it fails. Every holder reads and answers its mail in "Berichten › Mail" and hears about new mail;
// without a holder, the web developers do.

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { mailboxesQuery, useSetMailboxHolders } from '@/data/messages/mailboxes';
import type { ManagedMailbox, PossibleMailboxHolder } from '@/data/messages/mailboxes';
import { formatWhen } from '@/lib/formatDates';
import { formatList } from '@/lib/formatList';
import Alert from '@/materials/basics/Alert/Alert';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Card from '@/materials/components/Card/Card';
import Modal from '@/materials/components/Modal/Modal';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import CheckboxGroup from '@/materials/forms/CheckboxGroup/CheckboxGroup';
import Field from '@/materials/forms/Field/Field';

// The mailbox whose holders are being chosen, with the members ticked so far.
type MailboxHolderChoice = {
	mailbox: ManagedMailbox;
	chosenIds: string[];
};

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

// The holders of a mailbox among the members who may hold one: a holder who lost that access holds it no more, and
// leaves the choice when it is saved.
const findMailboxHolders = (mailbox: ManagedMailbox, possibleHolders: PossibleMailboxHolder[]): PossibleMailboxHolder[] => possibleHolders
	.filter((possibleHolder) => mailbox.holders.some((holder) => holder.member_id === possibleHolder.id));

type MailboxFieldProps = {
	// The mailbox, with who holds it and how mail-sync last did.
	mailbox: ManagedMailbox;
	// Who holds it now.
	holders: PossibleMailboxHolder[];
	// Opens the choice of who holds the mailbox.
	onChoose: () => void;
};

// One mailbox: its address and when mail-sync last fetched it, who holds it, which opens the choice, and a red line when
// signing in to it fails.
const MailboxField = ({
	mailbox,
	holders,
	onChoose,
}: MailboxFieldProps) => {
	const holderNames = holders.length > 0 ? formatList(holders.map((holder) => holder.name)) : 'Niemand';

	return (
		<>
			<Field
				label={mailbox.address}
				description={formatSynced(mailbox)}
			>
				<Button
					variant="outline"
					icon="users"
					iconPosition="start"
					value={holderNames}
					ariaLabel={`Houders van ${mailbox.address}: ${holderNames}. Kies wie hem houdt.`}
					onClick={onChoose}
				/>
			</Field>
			{isPaused(mailbox) && (
				<Alert
					variant="error"
					title={formatPauseTitle(mailbox)}
					value={mailbox.last_error ?? undefined}
				/>
			)}
		</>
	);
};

const MailboxesPage = () => {
	const mailboxes = useQuery(mailboxesQuery());
	const setMailboxHolders = useSetMailboxHolders();
	const [choice, setChoice] = useState<MailboxHolderChoice>();
	const possibleHolders = mailboxes.data?.possibleHolders ?? [];

	const handleChoose = (mailbox: ManagedMailbox) => setChoice({
		mailbox,
		chosenIds: findMailboxHolders(mailbox, possibleHolders).map((holder) => String(holder.id)),
	});

	const handleChosenIdsChange = (chosenIds: string[]) => {
		if (!choice) {
			return;
		}

		setChoice({
			mailbox: choice.mailbox,
			chosenIds,
		});
	};

	const handleConfirm = () => {
		if (!choice) {
			return;
		}

		setMailboxHolders.mutate({
			mailbox: choice.mailbox,
			holders: possibleHolders.filter((possibleHolder) => choice.chosenIds.includes(String(possibleHolder.id))),
		}, {
			onSuccess: () => setChoice(undefined),
		});
	};

	return (
		<>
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
								{loaded.mailboxes.map((mailbox) => (
									<MailboxField
										key={mailbox.id}
										mailbox={mailbox}
										holders={findMailboxHolders(mailbox, loaded.possibleHolders)}
										onChoose={() => handleChoose(mailbox)}
									/>
								))}
							</Card>
						</Column>
					</Columns>
				)}
			</DashboardPage>
			<Modal
				open={choice !== undefined}
				onClose={() => setChoice(undefined)}
				title={`Houders van ${choice?.mailbox.address ?? ''}`}
				text="Kies een of meer. Zonder houder krijgen de web-developers de meldingen van nieuwe mail."
				confirmLabel="Klaar"
				isConfirmPending={setMailboxHolders.isPending}
				onConfirm={handleConfirm}
			>
				<CheckboxGroup
					ariaLabel="Houders"
					items={possibleHolders.map((possibleHolder) => ({
						value: String(possibleHolder.id),
						label: possibleHolder.name,
					}))}
					value={choice?.chosenIds ?? []}
					onValueChange={handleChosenIdsChange}
				/>
			</Modal>
		</>
	);
};

export default MailboxesPage;

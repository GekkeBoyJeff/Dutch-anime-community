'use client';

// MailboxesPage is "Berichten › Mailboxen", at /dashboard/berichten/mailboxen/, for the web developers alone: who holds
// each mailbox of DAC, one or more members or nobody, how the Edge Function mail-sync last did with it and what is in
// its inbox, and beside them how mail-sync is doing and how it works. Every holder reads and answers its mail in
// "Berichten › Mail" and hears about new mail; without a holder, the web developers do. The holders are ticked in a list
// that opens under the box that names them.

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { mailboxesQuery, useSetMailboxHolders } from '@/data/messages/mailboxes';
import type { ManagedMailbox, PossibleMailboxHolder } from '@/data/messages/mailboxes';
import { classNames } from '@/lib/classNames';
import { RANK_LABELS } from '@/lib/dashboardModules';
import { formatDate, formatWhen } from '@/lib/formatDates';
import { formatList } from '@/lib/formatList';
import { getFirstName } from '@/lib/members/getFirstName';
import { FORMS_MAILBOX_ADDRESS } from '@/lib/messages/formsMailbox';
import Alert from '@/materials/basics/Alert/Alert';
import Avatar from '@/materials/basics/Avatar/Avatar';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import type { MetaItem } from '@/materials/basics/Meta/Meta';
import Stack from '@/materials/basics/Stack/Stack';
import Card from '@/materials/components/Card/Card';
import FactList from '@/materials/components/FactList/FactList';
import Popover from '@/materials/components/Popover/Popover';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import Checkbox from '@/materials/forms/Checkbox/Checkbox';

// The mailbox whose holders are being chosen, with the members ticked so far.
type MailboxHolderChoice = {
	mailbox: ManagedMailbox;
	chosenIds: string[];
};

// How mail-sync last did with a mailbox: it fetched it, signing in fails, or it never got through.
type MailboxStatus = 'good' | 'failed' | 'never';

// What mail-sync does after a refused sign-in, under the server's answer.
const FAILED_SIGN_IN_TEXT = 'Mail-sync slaat deze mailbox over tot het wachtwoord in de instellingen van de mailserver klopt, en probeert het elk half uur opnieuw.';

// Whether mail-sync skips the mailbox for now, after signing in failed.
const isPaused = (mailbox: ManagedMailbox): boolean => mailbox.paused_until !== null && new Date(mailbox.paused_until) > new Date();

const getMailboxStatus = (mailbox: ManagedMailbox): MailboxStatus => {
	if (isPaused(mailbox)) {
		return 'failed';
	}

	return mailbox.last_synced_at ? 'good' : 'never';
};

// When mail-sync last did something: "Vandaag om 11:03", "Gisteren om 22:14" or "9 dec om 08:15".
const formatSyncTime = (value: string): string => `${formatWhen(value, 'day')} om ${formatDate(value, 'time')}`;

// The line under the address: when mail-sync last fetched the mailbox, or since when signing in fails (since the last
// time it worked).
const formatStatus = (mailbox: ManagedMailbox): string => {
	const lastSynced = mailbox.last_synced_at ? formatSyncTime(mailbox.last_synced_at).toLowerCase() : undefined;

	if (isPaused(mailbox)) {
		return lastSynced ? `Inloggen lukt niet sinds ${lastSynced}` : 'Inloggen lukt niet';
	}

	return lastSynced ? `Laatst opgehaald ${lastSynced}` : 'Nog nooit opgehaald';
};

// The line under that: what is in the inbox. The answers to the site's forms go out from one mailbox, whose own
// conversations "Formulieren" holds, so that mailbox says so instead.
const formatInbox = (mailbox: ManagedMailbox): string => {
	if (mailbox.address === FORMS_MAILBOX_ADDRESS) {
		return 'Antwoorden op formulieren gaan hiervandaan';
	}

	if (mailbox.inboxCount === 0) {
		return mailbox.last_synced_at ? 'De inbox is leeg' : 'Nieuw, nog leeg';
	}

	const conversations = mailbox.inboxCount === 1 ? '1 gesprek' : `${mailbox.inboxCount} gesprekken`;

	return mailbox.newCount > 0 ? `${conversations} in de inbox · ${mailbox.newCount} nieuw` : `${conversations} in de inbox`;
};

// The facts under the title: how many mailboxes there are, and how many of them cannot sign in.
const buildMailboxFacts = (mailboxes: ManagedMailbox[]): MetaItem[] => {
	const count = mailboxes.length === 1 ? '1 mailbox' : `${mailboxes.length} mailboxen`;
	const failedCount = mailboxes.filter(isPaused).length;

	return [{
		icon: 'at-sign',
		text: failedCount > 0 ? `${count} · ${failedCount} lukt niet` : count,
	}];
};

// When mail-sync last fetched any mailbox, how often it runs, and for how many mailboxes signing in works.
const buildSyncFacts = (mailboxes: ManagedMailbox[]) => {
	const syncedTimes = mailboxes.flatMap((mailbox) => (mailbox.last_synced_at ? [mailbox.last_synced_at] : []));
	const lastSynced = syncedTimes.toSorted().at(-1);
	const workingCount = mailboxes.filter((mailbox) => !isPaused(mailbox)).length;

	return [
		{
			label: 'Laatste ronde',
			value: lastSynced ? formatSyncTime(lastSynced) : 'Nog nooit',
		},
		{
			label: 'Hoe vaak',
			value: 'Elke minuut',
		},
		{
			label: 'Gelukt',
			value: `${workingCount} van de ${mailboxes.length} mailboxen`,
		},
	];
};

// The holders of a mailbox among the members who may hold one: a holder who lost that access holds it no more, and
// leaves the choice when it is saved.
const findMailboxHolders = (mailbox: ManagedMailbox, possibleHolders: PossibleMailboxHolder[]): PossibleMailboxHolder[] => possibleHolders
	.filter((possibleHolder) => mailbox.holders.some((holder) => holder.member_id === possibleHolder.id));

// Who holds a mailbox, in the box that opens the choice: one holder by their full name with their rank under it, more
// by their first names with how many they are, and nobody with who hears about new mail instead.
const describeHolders = (holders: PossibleMailboxHolder[]) => {
	const [firstHolder] = holders;

	if (!firstHolder) {
		return {
			names: 'Niemand',
			sub: 'De web-developers krijgen de meldingen',
		};
	}

	if (holders.length === 1) {
		return {
			names: firstHolder.name,
			sub: RANK_LABELS[firstHolder.rank],
		};
	}

	return {
		names: formatList(holders.map((holder) => getFirstName(holder.name))),
		sub: `${holders.length} houders`,
	};
};

// How many members are ticked, at the bottom of the list of holders.
const formatChosenCount = (count: number): string => (count === 1 ? '1 gekozen' : `${count} gekozen`);

type MailboxRowProps = {
	// The mailbox, with who holds it, how mail-sync last did and what is in its inbox.
	mailbox: ManagedMailbox;
	// Who holds it now.
	holders: PossibleMailboxHolder[];
	// Every member who may hold a mailbox, to tick in the list.
	possibleHolders: PossibleMailboxHolder[];
	// The ids of the members ticked so far while the list is open; undefined while it is closed.
	chosenIds: string[] | undefined;
	// Whether the holders being ticked are saved.
	isSaving: boolean;
	// Called when the list opens or closes without saving.
	onOpenChange: (isOpen: boolean) => void;
	// Called with the ids of the members ticked.
	onChosenIdsChange: (chosenIds: string[]) => void;
	// Saves the ticked members as the holders ("Klaar").
	onConfirm: () => void;
};

// One mailbox: its address with how mail-sync last did and what is in its inbox, who holds it in a box that opens the
// list to tick them in, and under it what goes wrong when signing in to it fails.
const MailboxRow = ({
	mailbox,
	holders,
	possibleHolders,
	chosenIds,
	isSaving,
	onOpenChange,
	onChosenIdsChange,
	onConfirm,
}: MailboxRowProps) => {
	const { names, sub } = describeHolders(holders);
	const isOpen = chosenIds !== undefined;

	const handleCheckedChange = (holderId: string, isChecked: boolean) => {
		const otherIds = (chosenIds ?? []).filter((chosenId) => chosenId !== holderId);

		onChosenIdsChange(isChecked ? [...otherIds, holderId] : otherIds);
	};

	return (
		<li className="mailboxes-row">
			<div className="mailboxes-row-main">
				<span className="mailboxes-row-icon">
					<Icon name="at-sign" />
				</span>
				<div className="mailboxes-row-text">
					<p className="body is-small mailboxes-row-address">{mailbox.address}</p>
					<p className={classNames('body is-small mailboxes-row-status', `is-${getMailboxStatus(mailbox)}`)}>{formatStatus(mailbox)}</p>
					<p className="body is-caption mailboxes-row-inbox">{formatInbox(mailbox)}</p>
				</div>
				<div className="mailboxes-row-holders">
					<p className="body is-caption mailboxes-row-holders-label">{holders.length > 1 ? 'Houders' : 'Houder'}</p>
					<Popover
						open={isOpen}
						onOpenChange={onOpenChange}
						variant="list"
						title="Kies een of meer · yakuza en hoger"
						note={formatChosenCount(chosenIds?.length ?? 0)}
						confirmLabel="Klaar"
						cancelLabel=""
						isConfirmPending={isSaving}
						onConfirm={onConfirm}
						className="mailboxes-holders"
						trigger={(
							<Interactive
								ariaLabel={`Houders van ${mailbox.address}: ${names}. Kies wie hem houdt.`}
								ariaExpanded={isOpen}
							>
								{holders.length === 0 && (
									<span className="mailboxes-row-holders-nobody">
										<Icon name="user" />
									</span>
								)}
								{holders.length > 0 && (
									<span className="mailboxes-row-holders-faces">
										{holders.map((holder) => (
											<Avatar
												key={holder.id}
												src={holder.avatar_url || undefined}
												name={holder.name}
												size={32}
											/>
										))}
									</span>
								)}
								<span className="mailboxes-row-holders-text">
									<span className="body is-small mailboxes-row-holders-names">{names}</span>
									<span className="body is-caption mailboxes-row-holders-sub">{sub}</span>
								</span>
								<Icon name="chevron-down" />
							</Interactive>
						)}
					>
						<div
							role="group"
							aria-label={`Houders van ${mailbox.address}`}
							className="mailboxes-holders-options"
						>
							{possibleHolders.map((possibleHolder) => {
								const holderId = String(possibleHolder.id);
								const isChosen = chosenIds?.includes(holderId) ?? false;

								return (
									<label
										key={possibleHolder.id}
										className={classNames('mailboxes-holders-option', isChosen && 'is-chosen')}
									>
										<Checkbox
											checked={isChosen}
											ariaLabel={possibleHolder.name}
											onCheckedChange={(isChecked) => handleCheckedChange(holderId, isChecked)}
										/>
										<Avatar
											src={possibleHolder.avatar_url || undefined}
											name={possibleHolder.name}
											size={24}
										/>
										<span className="mailboxes-holders-option-text">
											<span className="body is-small mailboxes-holders-option-name">{possibleHolder.name}</span>
											<span className="body is-caption mailboxes-holders-option-rank">{RANK_LABELS[possibleHolder.rank]}</span>
										</span>
									</label>
								);
							})}
						</div>
					</Popover>
				</div>
			</div>
			{isPaused(mailbox) && (
				<Alert
					variant="error"
					icon="warning"
					title="De mailserver weigert het wachtwoord"
					value={mailbox.last_error ? `${mailbox.last_error} ${FAILED_SIGN_IN_TEXT}` : FAILED_SIGN_IN_TEXT}
				/>
			)}
		</li>
	);
};

const MailboxesPage = () => {
	const mailboxes = useQuery(mailboxesQuery());
	const setMailboxHolders = useSetMailboxHolders();
	const [choice, setChoice] = useState<MailboxHolderChoice>();
	const possibleHolders = mailboxes.data?.possibleHolders ?? [];

	// Opening the list ticks who holds the mailbox now; closing it without "Klaar" leaves the holders as they are.
	const handleOpenChange = (mailbox: ManagedMailbox, isOpen: boolean) => {
		if (!isOpen) {
			setChoice(undefined);
			return;
		}

		setChoice({
			mailbox,
			chosenIds: findMailboxHolders(mailbox, possibleHolders).map((holder) => String(holder.id)),
		});
	};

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
		<div className="mailboxes">
			<DashboardPage
				facts={mailboxes.data ? buildMailboxFacts(mailboxes.data.mailboxes) : undefined}
				query={mailboxes}
				failedText="De mailboxen zijn niet geladen."
			>
				{(loaded) => (
					<Columns>
						<Column
							span={{
								default: 12,
								desktop: 8,
							}}
						>
							<ul className="mailboxes-list">
								{loaded.mailboxes.map((mailbox) => (
									<MailboxRow
										key={mailbox.id}
										mailbox={mailbox}
										holders={findMailboxHolders(mailbox, loaded.possibleHolders)}
										possibleHolders={loaded.possibleHolders}
										chosenIds={choice?.mailbox.id === mailbox.id ? choice.chosenIds : undefined}
										isSaving={setMailboxHolders.isPending}
										onOpenChange={(isOpen) => handleOpenChange(mailbox, isOpen)}
										onChosenIdsChange={handleChosenIdsChange}
										onConfirm={handleConfirm}
									/>
								))}
							</ul>
						</Column>
						<Column
							span={{
								default: 12,
								desktop: 4,
							}}
						>
							<Stack>
								<Card
									variant="filled"
									title="Mail-sync"
								>
									<FactList
										variant="end-value"
										items={buildSyncFacts(loaded.mailboxes)}
									/>
								</Card>
								<Card
									variant="filled"
									title="Hoe het werkt"
								>
									<p className="body is-small mailboxes-note">Mail-sync haalt elke minuut de nieuwe mail van elke mailbox op.</p>
									<p className="body is-small mailboxes-note">Een mailbox heeft een of meer houders. Zij lezen en beantwoorden de mail in Berichten › Mail en krijgen een melding bij nieuwe mail. Zonder houder krijgen de web-developers de meldingen.</p>
									<p className="body is-small mailboxes-note">Houder kan iemand zijn die yakuza of hoger is. Zakt iemand onder yakuza, dan is die geen houder meer.</p>
								</Card>
							</Stack>
						</Column>
					</Columns>
				)}
			</DashboardPage>
		</div>
	);
};

export default MailboxesPage;

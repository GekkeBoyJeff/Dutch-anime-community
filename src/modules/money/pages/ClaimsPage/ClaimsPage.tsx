'use client';

// ClaimsPage is "Geld › Declaraties", at /dashboard/geld/declaraties/: claims from receipt to paid. Open claims are
// approved or rejected; approved ones are exported as a pdf and marked paid after paying in the bank app or in cash
// (the site never moves money); paid ones are listed for the record. Only "Geld" reads every claim.

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { BELOW_DESKTOP_QUERY } from '@/design-system/breakpoints.mjs';
import { useDashboard } from '@/hooks/useDashboard';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { formatDate, formatWhen } from '@/lib/formatDates';
import { formatEuros } from '@/lib/formatEuros';
import { formatList } from '@/lib/formatList';
import { getFirstName } from '@/lib/getFirstName';
import { notify } from '@/lib/notify';
import { buildClaimUrl } from '@/lib/urls/buildMoneyUrls';
import Avatar from '@/materials/basics/Avatar/Avatar';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Interactive from '@/materials/basics/Interactive/Interactive';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import ListItem from '@/materials/components/ListItem/ListItem';
import Modal from '@/materials/components/Modal/Modal';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import FilterBar from '@/materials/dashboard/FilterBar/FilterBar';
import Hint from '@/materials/dashboard/Hint/Hint';
import PrintSheet from '@/materials/dashboard/PrintSheet/PrintSheet';
import Checkbox from '@/materials/forms/Checkbox/Checkbox';
import ClaimPanel from '@/modules/money/components/ClaimPanel/ClaimPanel';
import ClaimsPrint from '@/modules/money/components/ClaimsPrint/ClaimsPrint';
import RejectClaimDialog from '@/modules/money/components/RejectClaimDialog/RejectClaimDialog';
import type { ClaimRejection } from '@/modules/money/components/RejectClaimDialog/RejectClaimDialog';
import type { MoneyClaim } from '@/modules/money/data/claims';
import { claimsQuery, loadReceiptUrl, useApproveClaim, usePayClaims, useRejectClaim } from '@/modules/money/data/claims';
import type { MoneyPerson } from '@/modules/money/data/moneyPeople';
import type { ClaimStatus } from '@/modules/money/lib/claimStatuses';
import { maskIban } from '@/modules/money/lib/maskIban';

// The three lists: waiting for a decision, approved and waiting to be paid, and paid.
type ClaimTab = Extract<ClaimStatus, 'open' | 'approved' | 'paid'>;

const TABS: { value: ClaimTab; label: string }[] = [
	{
		value: 'open',
		label: 'Open',
	},
	{
		value: 'approved',
		label: 'Te betalen',
	},
	{
		value: 'paid',
		label: 'Uitbetaald',
	},
];

type OpenClaimListProps = {
	// The open claims, newest first.
	items: MoneyClaim[];
	// The people the claims point at, for their faces.
	people: Map<number, MoneyPerson>;
	// The claim open in the side panel. Defaults to none.
	selectedId?: number;
	// Opens a claim in the side panel.
	onSelect: (claim: MoneyClaim) => void;
};

// The list of "Open": who, what, how much and when, each row opening its claim in the side panel.
const OpenClaimList = ({
	items,
	people,
	selectedId,
	onSelect,
}: OpenClaimListProps) => (
	<div className="claims-list">
		<div className="claims-head body is-caption">
			<span className="claims-who">Wie</span>
			<span className="claims-what">Wat</span>
			<span className="claims-amount">Bedrag</span>
			<span className="claims-when">Ingediend</span>
		</div>
		{items.map((claim) => (
			<Interactive
				key={claim.id}
				ariaPressed={claim.id === selectedId}
				onClick={() => onSelect(claim)}
			>
				<span className="claims-who">
					<Avatar
						src={claim.claimant?.avatarUrl}
						size={32}
					/>
					<span className="body">{claim.claimantName}</span>
				</span>
				<span className="claims-what body is-small">{claim.description}</span>
				<span className="claims-amount body is-small">{formatEuros(claim.amount_cents)}</span>
				<span className="claims-when body is-small">{formatWhen(claim.submitted_at, 'day')}</span>
			</Interactive>
		))}
	</div>
);

type PayableClaimListProps = {
	// The claims of "Te betalen" or "Uitbetaald", newest first.
	items: MoneyClaim[];
	// The people the claims point at, for their faces.
	people: Map<number, MoneyPerson>;
	// Whether the claims wait to be paid ("Te betalen"): then each has a box to tick, and the account instead of the
	// day it was paid.
	isPayable: boolean;
	// The ticked claims.
	tickedIds: number[];
	// Ticks or unticks one claim.
	onTick: (claim: MoneyClaim, isTicked: boolean) => void;
	// Ticks or unticks every claim ("Alles aanvinken").
	onTickAll: (isTicked: boolean) => void;
};

// The list of "Te betalen" or "Uitbetaald": who, what, for which event, the account or the day it was paid, and the
// amount. The link of a row's chevron covers the whole row, so tapping anywhere opens the claim; the box to tick lies
// above it.
const PayableClaimList = ({
	items,
	people,
	isPayable,
	tickedIds,
	onTick,
	onTickAll,
}: PayableClaimListProps) => {
	const tickedCount = items.filter((claim) => tickedIds.includes(claim.id)).length;

	return (
		<div className="claims-list">
			<div className="claims-head body is-caption">
				{isPayable && (
					<Checkbox
						ariaLabel="Alles aanvinken"
						checked={tickedCount === items.length}
						indeterminate={tickedCount > 0 && tickedCount < items.length}
						onCheckedChange={onTickAll}
					/>
				)}
				<span className="claims-who">Wie</span>
				<span className="claims-what">Wat</span>
				<span className="claims-for">Waarvoor</span>
				<span className="claims-account">{isPayable ? 'Rekening' : 'Betaald'}</span>
				<span className="claims-amount">Bedrag</span>
				<span className="claims-chevron" />
			</div>
			{items.map((claim) => (
				<div
					key={claim.id}
					className="claims-row"
				>
					{isPayable && (
						<Checkbox
							ariaLabel={`${claim.claimantName}, ${claim.description}`}
							checked={tickedIds.includes(claim.id)}
							onCheckedChange={(isChecked) => onTick(claim, isChecked)}
						/>
					)}
					<span className="claims-who">
						<Avatar
							src={claim.claimant?.avatarUrl}
							size={32}
						/>
						<span className="claims-text">
							<span className="body">{claim.claimantName}</span>
							<span className="claims-sub body is-caption">
								{`${claim.description} · ${claim.iban ? maskIban(claim.iban) : 'Niet opgegeven'}`}
							</span>
						</span>
					</span>
					<span className="claims-what body is-small">{claim.description}</span>
					<span className="claims-for body is-small">{claim.eventName}</span>
					<span className="claims-account body is-small">
						{!isPayable && claim.paid_at && formatDate(claim.paid_at, 'shortDay')}
						{isPayable && (claim.iban ? maskIban(claim.iban) : 'Niet opgegeven')}
					</span>
					<span className="claims-amount body">{formatEuros(claim.amount_cents)}</span>
					<Interactive
						icon="chevron-right"
						ariaLabel={`${claim.description} van ${claim.claimantName} openen`}
						url={buildClaimUrl(claim.id)}
					/>
				</div>
			))}
		</div>
	);
};

type ClaimSelectionBarProps = {
	// How many claims are ticked.
	count: number;
	// What the ticked claims add up to, in cents.
	totalCents: number;
	// Exports the ticked claims with their receipts as a pdf.
	onExport: () => void;
	// Opens the question before marking them paid.
	onPay: () => void;
};

// The bar under the list while claims are ticked: how many and how much, "Exporteren als pdf" and "Op betaald zetten".
const ClaimSelectionBar = ({
	count,
	totalCents,
	onExport,
	onPay,
}: ClaimSelectionBarProps) => (
	<div className="claims-selection">
		<span className="body is-small is-hidden">
			{`${count} geselecteerd · ${formatEuros(totalCents)}`}
		</span>
		<Button
			variant="secondary"
			value="Exporteren als pdf"
			icon="download"
			onClick={onExport}
			className="is-hidden"
		/>
		<Button
			value="Op betaald zetten"
			icon="check"
			onClick={onPay}
			className="claims-selection-pay"
		/>
	</div>
);

type PayClaimsDialogProps = {
	// Whether the dialog is open.
	open: boolean;
	// The ticked claims to mark paid.
	items: MoneyClaim[];
	// The people the claims point at, for their faces.
	people: Map<number, MoneyPerson>;
	// Shows a spinner on the confirm button while the claims are marked paid.
	isPending: boolean;
	// Closes the dialog without marking anything paid.
	onClose: () => void;
	// Marks the claims paid.
	onConfirm: () => void;
};

// "<n> declaraties op betaald zetten?": who gets a notification, which events the amounts go to, and each claim.
const PayClaimsDialog = ({
	open,
	items,
	people,
	isPending,
	onClose,
	onConfirm,
}: PayClaimsDialogProps) => {
	const names = [...new Set(items.map((claim) => getFirstName(claim.claimantName)))];
	const events = formatList([...new Set(items.map((claim) => claim.eventName))]);
	const claimWord = items.length === 1 ? 'declaratie' : 'declaraties';
	const receiveWord = names.length === 1 ? 'krijgt' : 'krijgen';
	const amountWords = items.length === 1 ? 'Het bedrag komt' : 'De bedragen komen';

	return (
		<Modal
			open={open}
			onClose={onClose}
			title={`${items.length} ${claimWord} op betaald zetten?`}
			text={`${formatList(names)} ${receiveWord} een melding. ${amountWords} bij de kosten van ${events}.`}
			confirmLabel="Op betaald zetten"
			isConfirmPending={isPending}
			onConfirm={onConfirm}
		>
			<ul>
				{items.map((claim) => (
					<ListItem
						key={claim.id}
						avatar={{ src: claim.claimant?.avatarUrl }}
						title={claim.claimantName}
						sub={`${claim.description} · ${formatEuros(claim.amount_cents)}${claim.iban ? '' : ' · contant'}`}
					/>
				))}
			</ul>
		</Modal>
	);
};

// Open claims are checked in the side panel (ClaimPanel); approved ones are ticked, then exported with their receipts
// (ClaimsPrint) or marked paid.
const ClaimsPage = () => {
	const { own } = useDashboard();
	const isBelowDesktop = useMediaQuery(BELOW_DESKTOP_QUERY);
	const loadedClaims = useQuery(claimsQuery());
	const approveClaim = useApproveClaim();
	const payClaims = usePayClaims();
	const rejectClaim = useRejectClaim();
	const [tab, setTab] = useState<ClaimTab>('open');
	const [selectedId, setSelectedId] = useState<number>();
	const [tickedIds, setTickedIds] = useState<number[]>([]);
	const [claimToReject, setClaimToReject] = useState<MoneyClaim>();
	const [isPayDialogOpen, setIsPayDialogOpen] = useState(false);
	const [receiptUrls, setReceiptUrls] = useState<Map<string, string>>();

	const handlePrinted = () => setReceiptUrls(undefined);

	const claims = loadedClaims.data?.claims ?? [];
	const people = loadedClaims.data?.people ?? new Map<number, MoneyPerson>();
	const inTab = claims.filter((claim) => claim.status === tab);
	const chosen = inTab.find((claim) => claim.id === selectedId);
	// Beside the list the first claim is open from the start; as a sheet over it only the one that was pressed.
	const selected = chosen ?? (tab === 'open' && !isBelowDesktop ? inTab[0] : undefined);
	const ticked = claims.filter((claim) => claim.status === 'approved' && tickedIds.includes(claim.id));
	let tickedCents = 0;

	for (const claim of ticked) {
		tickedCents += claim.amount_cents;
	}

	const handleApprove = (claim: MoneyClaim) => approveClaim.mutate({
		claimId: claim.id,
		successTitle: `Goedgekeurd. ${claim.description} staat nu onder Te betalen.`,
	}, {
		onSuccess: () => setTab('approved'),
	});

	const handleReject = (rejection: ClaimRejection) => rejectClaim.mutate(rejection, {
		onSuccess: () => setClaimToReject(undefined),
	});

	const handleTick = (claim: MoneyClaim, isTicked: boolean) => {
		setTickedIds(isTicked ? [...tickedIds, claim.id] : tickedIds.filter((id) => id !== claim.id));
	};

	// Loads a signed link for every ticked receipt, then mounts the print sheet, which opens the print dialog.
	const handleExport = async () => {
		try {
			const paths = ticked.flatMap((claim) => (claim.receipt_path === null ? [] : [claim.receipt_path]));
			const links = await Promise.all(paths.map(async (path): Promise<[string, string]> => [
				path,
				await loadReceiptUrl(path),
			]));

			setReceiptUrls(new Map(links));
		} catch {
			notify({
				type: 'error',
				title: 'De bonnen voor de pdf zijn niet geladen.',
			});
		}
	};

	const handlePay = () => payClaims.mutate({
		claimIds: ticked.map((claim) => claim.id),
		successTitle: `Op betaald gezet. ${ticked.length === 1 ? 'Het bedrag staat' : 'De bedragen staan'} nu bij de kosten.`,
	}, {
		onSuccess: () => {
			setIsPayDialogOpen(false);
			setTickedIds([]);
		},
	});

	return (
		<div className="claims">
			<DashboardPage
				query={loadedClaims}
				failedText="De declaraties zijn niet geladen."
			>
				{() => (
					<>
						<FilterBar
							filters={{
								items: TABS.map((option) => ({
									value: option.value,
									label: option.label,
									count: claims.filter((claim) => claim.status === option.value).length,
								})),
								value: tab,
								ariaLabel: 'Declaraties',
								onValueChange: setTab,
							}}
						/>

						{inTab.length === 0 && (
							<EmptyState
								amelia="waving"
								text={tab === 'open' ? 'Geen declaraties die op je wachten.' : 'Hier staat nu niets.'}
							/>
						)}

						{tab === 'open' && inTab.length > 0 && (
							<Columns>
								<Column
									span={{
										default: 12,
										desktop: 7,
									}}
								>
									<OpenClaimList
										items={inTab}
										people={people}
										selectedId={selected?.id}
										onSelect={(claim) => setSelectedId(claim.id)}
									/>
								</Column>
								{selected && !(isBelowDesktop && claimToReject) && (
									<Column
										span={{
											default: 12,
											desktop: 5,
										}}
									>
										<ClaimPanel
											claim={selected}
											people={people}
											viewerMemberId={own.id}
											isPending={approveClaim.isPending}
											onApprove={() => handleApprove(selected)}
											onReject={() => setClaimToReject(selected)}
											isSheet={isBelowDesktop}
											onClose={() => setSelectedId(undefined)}
										/>
									</Column>
								)}
							</Columns>
						)}

						{tab !== 'open' && inTab.length > 0 && (
							<PayableClaimList
								items={inTab}
								people={people}
								isPayable={tab === 'approved'}
								tickedIds={tickedIds}
								onTick={handleTick}
								onTickAll={(isTicked) => setTickedIds(isTicked ? inTab.map((claim) => claim.id) : [])}
							/>
						)}

						{tab === 'approved' && inTab.length > 0 && (
							<Hint
								icon="info"
								text="Betaal ze in de bank-app (of contant, zonder rekeningnummer) en zet ze hier op betaald. De website maakt zelf geen geld over."
							/>
						)}

						{tab === 'approved' && ticked.length > 0 && (
							<ClaimSelectionBar
								count={ticked.length}
								totalCents={tickedCents}
								onExport={handleExport}
								onPay={() => setIsPayDialogOpen(true)}
							/>
						)}

						{claimToReject && (
							<RejectClaimDialog
								claim={claimToReject}
								isPending={rejectClaim.isPending}
								onClose={() => setClaimToReject(undefined)}
								onConfirm={handleReject}
							/>
						)}

						<PayClaimsDialog
							open={isPayDialogOpen}
							items={ticked}
							people={people}
							isPending={payClaims.isPending}
							onClose={() => setIsPayDialogOpen(false)}
							onConfirm={handlePay}
						/>

						{receiptUrls && (
							<PrintSheet onDone={handlePrinted}>
								<ClaimsPrint
									items={ticked}
									receiptUrls={receiptUrls}
									makerName={own.name}
								/>
							</PrintSheet>
						)}
					</>
				)}
			</DashboardPage>
		</div>
	);
};

export default ClaimsPage;

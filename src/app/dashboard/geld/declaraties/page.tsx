'use client';

// 'use client' makes this page also run in the browser: it loads the claims there, with your session.

import { useQuery } from '@tanstack/react-query';
import { useCallback, useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { formatDate, formatWhen } from '@/lib/formatDates';
import { formatEuros } from '@/lib/formatEuros';
import type { ClaimStatus, MoneyPerson } from '@/lib/loadMoney';
import {
	buildClaimUrl,
	getFirstName,
	maskIban,
} from '@/lib/loadMoney';
import Avatar from '@/materials/basics/Avatar/Avatar';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Interactive from '@/materials/basics/Interactive/Interactive';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import Modal from '@/materials/components/Modal/Modal';
import { notify } from '@/materials/components/Notification/Notification';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import Hint from '@/materials/dashboard/Hint/Hint';
import PrintSheet from '@/materials/dashboard/PrintSheet/PrintSheet';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import Checkbox from '@/materials/forms/Checkbox/Checkbox';

import { claimsQuery } from './_data/loadClaims';
import type { MoneyClaim } from './_data/loadClaims';
import { loadReceiptUrl } from './_data/loadReceiptUrl';
import { useApproveClaim } from './_data/useApproveClaim';
import { usePayClaims } from './_data/usePayClaims';
import { useRejectClaim } from './_data/useRejectClaim';
import type { ClaimRejection } from './_data/useRejectClaim';
import ClaimPanel from './_parts/ClaimPanel';
import ClaimsPrint from './_parts/ClaimsPrint';
import RejectDialog from './_parts/RejectDialog';

import '../money.scss';
import './claims.scss';

// "Geld › Declaraties", at /dashboard/geld/declaraties/: claims from receipt to paid. Open claims are approved or
// rejected; approved ones are exported as a pdf and marked paid after paying in the bank app or in cash (the site never
// moves money); paid ones are listed for the record. Only "Geld" reads every claim.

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

const NAMES = new Intl.ListFormat('nl-NL', {
	style: 'long',
	type: 'conjunction',
});

// Open claims are checked in the side panel (ClaimPanel); approved ones are ticked, then exported with their receipts
// (ClaimsPrint) or marked paid.
const ClaimsPage = () => {
	const { own } = useDashboard();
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

	// Kept the same between renders (useCallback): PrintSheet listens for the end of printing in an effect that
	// depends on it, and would add its listener again on every render otherwise.
	const handlePrinted = useCallback(() => setReceiptUrls(undefined), []);

	const claims = loadedClaims.data?.claims ?? [];
	const people = loadedClaims.data?.people ?? new Map<number, MoneyPerson>();
	const inTab = claims.filter((claim) => claim.status === tab);
	const selected = inTab.find((claim) => claim.id === selectedId) ?? (tab === 'open' ? inTab[0] : undefined);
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
			const links = await Promise.all(ticked.map(async (claim): Promise<[string, string]> => [
				claim.receipt_path,
				await loadReceiptUrl(claim.receipt_path),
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

	const tickedNames = [...new Set(ticked.map((claim) => getFirstName(claim.claimantName)))];
	const tickedEvents = NAMES.format([...new Set(ticked.map((claim) => claim.eventName))]);

	return (
		<div className="claims">
			<DashboardPage
				query={loadedClaims}
				failedText="De declaraties zijn niet geladen."
			>
				{() => (
					<>
						<div className="money-filters">
							<SegmentedControl
								items={TABS.map((option) => ({
									value: option.value,
									label: option.label,
									count: claims.filter((claim) => claim.status === option.value).length,
								}))}
								value={tab}
								ariaLabel="Declaraties"
								onValueChange={setTab}
							/>
						</div>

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
									<div className="claims-list">
										<div className="claims-head body is-caption">
											<span className="claims-who">Wie</span>
											<span className="claims-what">Wat</span>
											<span className="claims-amount">Bedrag</span>
											<span className="claims-when">Ingediend</span>
										</div>
										{inTab.map((claim) => (
											<Interactive
												key={claim.id}
												ariaPressed={claim.id === selected?.id}
												onClick={() => setSelectedId(claim.id)}
											>
												<span className="claims-who">
													<Avatar
														src={people.get(claim.member_id)?.avatarUrl}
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
								</Column>
								{selected && (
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
										/>
									</Column>
								)}
							</Columns>
						)}

						{tab !== 'open' && inTab.length > 0 && (
							<div className="claims-list">
								<div className="claims-head body is-caption">
									{tab === 'approved' && (
										<Checkbox
											ariaLabel="Alles aanvinken"
											checked={ticked.length === inTab.length}
											indeterminate={ticked.length > 0 && ticked.length < inTab.length}
											onCheckedChange={(isChecked) => setTickedIds(isChecked ? inTab.map((claim) => claim.id) : [])}
										/>
									)}
									<span className="claims-who">Wie</span>
									<span className="claims-what">Wat</span>
									<span className="claims-for">Waarvoor</span>
									<span className="claims-account">{tab === 'approved' ? 'Rekening' : 'Betaald'}</span>
									<span className="claims-amount">Bedrag</span>
									<span className="claims-chevron" />
								</div>
								{inTab.map((claim) => (
									<div
										key={claim.id}
										className="claims-row"
									>
										{tab === 'approved' && (
											<Checkbox
												ariaLabel={`${claim.claimantName}, ${claim.description}`}
												checked={tickedIds.includes(claim.id)}
												onCheckedChange={(isChecked) => handleTick(claim, isChecked)}
											/>
										)}
										<span className="claims-who">
											<Avatar
												src={people.get(claim.member_id)?.avatarUrl}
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
											{tab === 'paid' && claim.paid_at && formatDate(claim.paid_at, 'shortDay')}
											{tab === 'approved' && (claim.iban ? maskIban(claim.iban) : 'Niet opgegeven')}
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
						)}

						{tab === 'approved' && inTab.length > 0 && (
							<Hint
								icon="info"
								text="Betaal ze in de bank-app (of contant, zonder rekeningnummer) en zet ze hier op betaald. De website maakt zelf geen geld over."
							/>
						)}

						{tab === 'approved' && ticked.length > 0 && (
							<div className="claims-selection">
								<span className="body is-small is-hidden">
									{`${ticked.length} geselecteerd · ${formatEuros(tickedCents)}`}
								</span>
								<Button
									variant="secondary"
									size="small"
									value="Exporteren als pdf"
									icon="download"
									iconPosition="end"
									onClick={handleExport}
									className="is-hidden"
								/>
								<Button
									size="small"
									value="Op betaald zetten"
									icon="check"
									iconPosition="end"
									onClick={() => setIsPayDialogOpen(true)}
									className="claims-selection-pay"
								/>
							</div>
						)}

						{claimToReject && (
							<RejectDialog
								claim={claimToReject}
								isPending={rejectClaim.isPending}
								onClose={() => setClaimToReject(undefined)}
								onConfirm={handleReject}
							/>
						)}

						<Modal
							open={isPayDialogOpen}
							onOpenChange={setIsPayDialogOpen}
							title={`${ticked.length} ${ticked.length === 1 ? 'declaratie' : 'declaraties'} op betaald zetten?`}
							text={`${NAMES.format(tickedNames)} ${tickedNames.length === 1 ? 'krijgt' : 'krijgen'} een melding. ${ticked.length === 1 ? 'Het bedrag komt' : 'De bedragen komen'} bij de kosten van ${tickedEvents}.`}
							confirmLabel="Op betaald zetten"
							isConfirmDisabled={payClaims.isPending}
							onConfirm={handlePay}
						>
							<ul className="claims-pay-list">
								{ticked.map((claim) => (
									<li
										key={claim.id}
										className="claims-pay-list-row"
									>
										<Avatar
											src={people.get(claim.member_id)?.avatarUrl}
											size={32}
										/>
										<span className="claims-pay-list-text">
											<span className="body">{claim.claimantName}</span>
											<span className="claims-pay-list-sub body is-caption">
												{`${claim.description} · ${formatEuros(claim.amount_cents)}${claim.iban ? '' : ' · contant'}`}
											</span>
										</span>
									</li>
								))}
							</ul>
						</Modal>

						{receiptUrls && (
							<PrintSheet
								className="money-print"
								onDone={handlePrinted}
							>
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

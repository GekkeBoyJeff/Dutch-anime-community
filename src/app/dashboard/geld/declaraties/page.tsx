'use client';

// 'use client' makes this page also run in the browser: it loads the claims there, with your session.

import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import type { ClaimRow, ClaimStatus, MoneyEvent, MoneyPerson } from '@/lib/loadMoney';
import {
	EUROS,
	SHORT_DAY,
	getFirstName,
	loadMoneyEvents,
	loadMoneyPeople,
	loadReceiptUrl,
	maskIban,
	formatMoneyWhen,
} from '@/lib/loadMoney';
import { getSupabase } from '@/lib/supabase';
import Avatar from '@/materials/basics/Avatar/Avatar';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Icon from '@/materials/basics/Icon/Icon';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import InlineError from '@/materials/components/InlineError/InlineError';
import Modal from '@/materials/components/Modal/Modal';
import { notify } from '@/materials/components/Notification/Notification';
import DashboardHeader from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import Hint from '@/materials/dashboard/Hint/Hint';
import PrintSheet from '@/materials/dashboard/PrintSheet/PrintSheet';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import Checkbox from '@/materials/forms/Checkbox/Checkbox';

import { buildClaimUrl } from '../buildClaimUrl';

import ClaimPanel from './ClaimPanel';
import ClaimsPrint from './ClaimsPrint';
import RejectDialog from './RejectDialog';

import '../geld.scss';

// "Geld › Declaraties", at /dashboard/geld/declaraties/: claims from receipt to paid. Open claims are approved or
// rejected; approved ones are exported as a pdf and marked paid after paying in the bank app or in cash (the site never
// moves money); paid ones are listed for the record. Only "Geld" reads every claim.

// Everything "Declaraties" shows.
type LoadedClaims = {
	claims: ClaimRow[];
	events: Map<number, MoneyEvent>;
	people: Map<number, MoneyPerson>;
	// Who looks: their members row and name, to keep them from deciding on their own claim and to sign the pdf.
	viewerMemberId: number;
	viewerName: string;
};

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

// Loads the claims "Geld" works with (a rejected one is done and only its member follows it), with their events and
// people, and who is looking.
const loadClaims = async (): Promise<LoadedClaims> => {
	const supabase = getSupabase();
	const { data: { session } } = await supabase.auth.getSession();

	if (!session) {
		throw new Error('Declaraties needs a session; the dashboard layout sends you to /login/ without one.');
	}

	const [claimsResult, viewerResult, events] = await Promise.all([
		supabase
			.from('expense_claims')
			.select('*')
			.in('status', ['open', 'approved', 'paid'])
			.order('submitted_at', { ascending: false }),
		supabase
			.from('members')
			.select('id, display_name, discord_name')
			// Filtered on the own user: with access to "Leden" the same select would return every member.
			.eq('auth_user_id', session.user.id)
			.single(),
		loadMoneyEvents(),
	]);

	if (claimsResult.error) {
		throw claimsResult.error;
	}

	if (viewerResult.error) {
		throw viewerResult.error;
	}

	const claims = claimsResult.data;

	return {
		claims,
		events,
		people: await loadMoneyPeople(claims.flatMap((claim) => [claim.member_id, claim.decided_by])),
		viewerMemberId: viewerResult.data.id,
		viewerName: viewerResult.data.display_name ?? viewerResult.data.discord_name,
	};
};

// Open claims are checked in the side panel (ClaimPanel); approved ones are ticked, then exported with their receipts
// (ClaimsPrint) or marked paid.
const ClaimsPage = () => {
	const pathname = usePathname();
	const router = useRouter();
	const { modules, ownModule } = useDashboard();
	const [loaded, setLoaded] = useState<LoadedClaims>();
	const [hasFailed, setHasFailed] = useState(false);
	const [tab, setTab] = useState<ClaimTab>('open');
	const [selectedId, setSelectedId] = useState<number>();
	const [tickedIds, setTickedIds] = useState<number[]>([]);
	const [claimToReject, setClaimToReject] = useState<ClaimRow>();
	const [isPayDialogOpen, setIsPayDialogOpen] = useState(false);
	const [receiptUrls, setReceiptUrls] = useState<Map<string, string>>();

	const showClaims = useCallback(() => {
		loadClaims()
			.then(setLoaded)
			.catch(() => setHasFailed(true));
	}, []);

	useEffect(() => {
		showClaims();
	}, [showClaims]);

	// Kept the same between renders (useCallback): PrintSheet listens for the end of printing in an effect that
	// depends on it, and would add its listener again on every render otherwise.
	const handlePrinted = useCallback(() => setReceiptUrls(undefined), []);

	const claims = loaded?.claims ?? [];
	const people = loaded?.people ?? new Map<number, MoneyPerson>();
	const inTab = claims.filter((claim) => claim.status === tab);
	const selected = inTab.find((claim) => claim.id === selectedId) ?? (tab === 'open' ? inTab[0] : undefined);
	const ticked = claims.filter((claim) => claim.status === 'approved' && tickedIds.includes(claim.id));
	let tickedCents = 0;

	for (const claim of ticked) {
		tickedCents += claim.amount_cents;
	}

	const getClaimantName = (claim: ClaimRow): string => people.get(claim.member_id)?.name ?? 'Verwijderd lid';
	const getClaimEventName = (claim: ClaimRow): string => (claim.event_id === null
		? 'Algemeen'
		: loaded?.events.get(claim.event_id)?.name ?? 'Algemeen');

	const handleApprove = async (claim: ClaimRow) => {
		const { error } = await getSupabase().rpc('approve_expense_claim', { target_claim: claim.id });

		if (error) {
			notify({
				type: 'error',
				title: 'Niet goedgekeurd. Probeer het opnieuw.',
			});
			return;
		}

		notify({ title: `Goedgekeurd. ${claim.description} staat nu onder Te betalen.` });
		setTab('approved');
		showClaims();
	};

	const handleTick = (claim: ClaimRow, isTicked: boolean) => {
		setTickedIds(isTicked ? [...tickedIds, claim.id] : tickedIds.filter((id) => id !== claim.id));
	};

	// Loads a signed link for every ticked receipt, then mounts the print sheet, which opens the print dialog.
	const handleExport = async () => {
		const urls = new Map<string, string>();

		for (const claim of ticked) {
			const url = await loadReceiptUrl(claim.receipt_path);

			if (url) {
				urls.set(claim.receipt_path, url);
			}
		}

		setReceiptUrls(urls);
	};

	const handlePay = async () => {
		const { error } = await getSupabase().rpc('mark_expense_claims_paid', { target_claims: ticked.map((claim) => claim.id) });

		if (error) {
			notify({
				type: 'error',
				title: 'Niet op betaald gezet. Probeer het opnieuw.',
			});
			return;
		}

		notify({ title: `Op betaald gezet. ${ticked.length === 1 ? 'Het bedrag staat' : 'De bedragen staan'} nu bij de kosten.` });
		setIsPayDialogOpen(false);
		setTickedIds([]);
		showClaims();
	};

	const tickedNames = [...new Set(ticked.map((claim) => getFirstName(getClaimantName(claim))))];
	const tickedEvents = NAMES.format([...new Set(ticked.map(getClaimEventName))]);

	return (
		<>
			<DashboardHeader
				modules={modules}
				ownModule={ownModule}
				currentPath={pathname}
			/>

			{hasFailed && (
				<InlineError
					text="De declaraties zijn niet geladen."
					onRetry={() => {
						setHasFailed(false);
						showClaims();
					}}
				/>
			)}

			{loaded && (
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
			)}

			{loaded && inTab.length === 0 && (
				<EmptyState
					amelia="waving"
					text={tab === 'open' ? 'Geen declaraties die op je wachten.' : 'Hier staat nu niets.'}
				/>
			)}

			{loaded && tab === 'open' && inTab.length > 0 && (
				<Columns className="money-cards">
					<Column
						span={{
							default: 12,
							desktop: 7,
						}}
					>
						<div className="money-claims">
							<div className="money-claims-head body is-caption">
								<span className="money-claim-who">Wie</span>
								<span className="money-claim-what">Wat</span>
								<span className="money-claim-amount">Bedrag</span>
								<span className="money-claim-when">Ingediend</span>
							</div>
							{inTab.map((claim) => (
								<button
									key={claim.id}
									type="button"
									className={claim.id === selected?.id ? 'money-claim is-selected' : 'money-claim'}
									aria-pressed={claim.id === selected?.id}
									onClick={() => setSelectedId(claim.id)}
								>
									<span className="money-claim-who">
										<Avatar
											src={people.get(claim.member_id)?.avatarUrl}
											size={32}
										/>
										<span className="body">{getClaimantName(claim)}</span>
									</span>
									<span className="money-claim-what body is-small">{claim.description}</span>
									<span className="money-claim-amount body is-small">{EUROS.format(claim.amount_cents / 100)}</span>
									<span className="money-claim-when body is-small">{formatMoneyWhen(claim.submitted_at, false)}</span>
								</button>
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
								eventName={getClaimEventName(selected)}
								viewerMemberId={loaded.viewerMemberId}
								onApprove={() => handleApprove(selected)}
								onReject={() => setClaimToReject(selected)}
							/>
						</Column>
					)}
				</Columns>
			)}

			{loaded && tab !== 'open' && inTab.length > 0 && (
				<div className="money-claims">
					<div className="money-claims-head body is-caption">
						{tab === 'approved' && (
							<Checkbox
								ariaLabel="Alles aanvinken"
								checked={ticked.length === inTab.length}
								indeterminate={ticked.length > 0 && ticked.length < inTab.length}
								onCheckedChange={(isChecked) => setTickedIds(isChecked ? inTab.map((claim) => claim.id) : [])}
							/>
						)}
						<span className="money-claim-who">Wie</span>
						<span className="money-claim-what">Wat</span>
						<span className="money-claim-for">Waarvoor</span>
						<span className="money-claim-account">{tab === 'approved' ? 'Rekening' : 'Betaald'}</span>
						<span className="money-claim-amount">Bedrag</span>
						<span className="money-claim-chevron" />
					</div>
					{inTab.map((claim) => (
						<div
							key={claim.id}
							className="money-claim"
						>
							{tab === 'approved' && (
								<Checkbox
									ariaLabel={`${getClaimantName(claim)}, ${claim.description}`}
									checked={tickedIds.includes(claim.id)}
									onCheckedChange={(isChecked) => handleTick(claim, isChecked)}
								/>
							)}
							<span className="money-claim-who">
								<Avatar
									src={people.get(claim.member_id)?.avatarUrl}
									size={32}
								/>
								<span className="money-claim-name">
									<span className="body">{getClaimantName(claim)}</span>
									<span className="money-claim-sub body is-caption">
										{`${claim.description} · ${claim.iban ? maskIban(claim.iban) : 'Niet opgegeven'}`}
									</span>
								</span>
							</span>
							<span className="money-claim-what body is-small">{claim.description}</span>
							<span className="money-claim-for body is-small">{getClaimEventName(claim)}</span>
							<span className="money-claim-account body is-small">
								{tab === 'paid' && claim.paid_at && SHORT_DAY.format(new Date(claim.paid_at))}
								{tab === 'approved' && (claim.iban ? maskIban(claim.iban) : 'Niet opgegeven')}
							</span>
							<span className="money-claim-amount body">{EUROS.format(claim.amount_cents / 100)}</span>
							<button
								type="button"
								aria-label={`${claim.description} van ${getClaimantName(claim)} openen`}
								onClick={() => router.push(buildClaimUrl(claim.id))}
								className="money-claim-chevron"
							>
								<Icon name="chevron-right" />
							</button>
						</div>
					))}
				</div>
			)}

			{loaded && tab === 'approved' && inTab.length > 0 && (
				<Hint
					icon="info"
					text="Betaal ze in de bank-app (of contant, zonder rekeningnummer) en zet ze hier op betaald. De website maakt zelf geen geld over."
				/>
			)}

			{tab === 'approved' && ticked.length > 0 && (
				<div
					className="money-selection"
					data-colorset="plum"
				>
					<span className="money-selection-count body is-small">
						{`${ticked.length} geselecteerd · ${EUROS.format(tickedCents / 100)}`}
					</span>
					<Button
						variant="secondary"
						size="small"
						value="Exporteren als pdf"
						icon="download"
						iconPosition="end"
						onClick={handleExport}
						className="money-selection-export"
					/>
					<Button
						size="small"
						value="Op betaald zetten"
						icon="check"
						iconPosition="end"
						onClick={() => setIsPayDialogOpen(true)}
						className="money-selection-pay"
					/>
				</div>
			)}

			{claimToReject && (
				<RejectDialog
					claim={claimToReject}
					claimantName={getClaimantName(claimToReject)}
					eventName={getClaimEventName(claimToReject)}
					onClose={() => setClaimToReject(undefined)}
					onRejected={() => {
						setClaimToReject(undefined);
						showClaims();
					}}
				/>
			)}

			<Modal
				open={isPayDialogOpen}
				onOpenChange={setIsPayDialogOpen}
				title={`${ticked.length} ${ticked.length === 1 ? 'declaratie' : 'declaraties'} op betaald zetten?`}
				text={`${NAMES.format(tickedNames)} ${tickedNames.length === 1 ? 'krijgt' : 'krijgen'} een melding. ${ticked.length === 1 ? 'Het bedrag komt' : 'De bedragen komen'} bij de kosten van ${tickedEvents}.`}
				confirmLabel="Op betaald zetten"
				onConfirm={handlePay}
				content={(
					<ul className="money-pay-list">
						{ticked.map((claim) => (
							<li key={claim.id}>
								<Avatar
									src={people.get(claim.member_id)?.avatarUrl}
									size={32}
								/>
								<span className="money-claim-name">
									<span className="body">{getClaimantName(claim)}</span>
									<span className="body is-caption">
										{`${claim.description} · ${EUROS.format(claim.amount_cents / 100)}${claim.iban ? '' : ' · contant'}`}
									</span>
								</span>
							</li>
						))}
					</ul>
				)}
			/>

			{receiptUrls && loaded && (
				<PrintSheet
					className="money-print"
					onDone={handlePrinted}
					content={(
						<ClaimsPrint
							items={ticked}
							people={people}
							receiptUrls={receiptUrls}
							makerName={loaded.viewerName}
						/>
					)}
				/>
			)}
		</>
	);
};

export default ClaimsPage;

'use client';

// 'use client' makes this page also run in the browser: it loads the year's costs there, with your session.

import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import type { ClaimRow, CostRow, MoneyEvent, MoneyPerson } from '@/lib/loadMoney';
import {
	getCostGroup,
	EUROS,
	loadMoneyEvents,
	loadMoneyPeople,
	toClaimRow,
	toCostRow,
} from '@/lib/loadMoney';
import { removeCost, saveCost } from '@/lib/saveCost';
import { getSupabase } from '@/lib/supabase';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Progress from '@/materials/basics/Progress/Progress';
import { notify } from '@/materials/components/Notification/Notification';
import CostDrawer from '@/materials/dashboard/CostDrawer/CostDrawer';
import DashboardHeader from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import EmptyState from '@/materials/dashboard/EmptyState/EmptyState';
import InlineError from '@/materials/dashboard/InlineError/InlineError';
import MoneyList from '@/materials/dashboard/MoneyList/MoneyList';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import TextInput from '@/materials/forms/TextInput/TextInput';

import { buildClaimUrl } from './buildClaimUrl';

import '../moneyCard.scss';
import './geld.scss';

// "Geld › Kosten", at /dashboard/geld/: where the money went this year, as bars per con, "Meetups" and "Algemeen", the
// year in four numbers beside it, then every cost in a list. Only "Geld" opens it (the hoofd yakuza, the Oyabun and the
// treasurer); the database gives the costs to nobody else.

// Loads the file of a mail's attachment ("Berichten › Mail", "Als kosten toevoegen") from the private bucket mail, as a
// file the panel can upload as the invoice. Only the Oyabun can read that bucket.
const loadMailAttachment = async (attachmentId: number): Promise<File> => {
	const supabase = getSupabase();
	const { data: attachment, error } = await supabase
		.from('mail_attachments')
		.select('file_name, content_type, storage_path')
		.eq('id', attachmentId)
		.single();

	if (error) {
		throw error;
	}

	const { data: blob, error: downloadError } = await supabase.storage.from('mail').download(attachment.storage_path);

	if (downloadError) {
		throw downloadError;
	}

	return new File([blob], attachment.file_name, { type: attachment.content_type });
};

// Everything "Kosten" shows for one year.
type CostsOfYear = {
	costs: CostRow[];
	// The claims of the year that are open or approved, not paid yet: in the list, but in no total.
	pendingClaims: ClaimRow[];
	events: Map<number, MoneyEvent>;
	people: Map<number, MoneyPerson>;
	receivedCents: number;
	claimsToPayCents: number;
};

// One bar: a con, "Meetups" or "Algemeen", with what it cost and the con's id to open its own costs.
type CostBar = {
	label: string;
	cents: number;
	eventId?: number;
};

// The list shows this many costs, and "Meer laden" this many more.
const PAGE_SIZE = 20;

const JAAROVERZICHT_URL = '/dashboard/geld/jaaroverzicht/';

// Loads the costs of one year, with who claimed the paid claims among them; the claims of the year that are not paid
// yet, by the date on their receipt; and the year's incomes and the claims still to pay for "Dit jaar".
const loadCostsOfYear = async (year: number): Promise<CostsOfYear> => {
	const supabase = getSupabase();
	const [costsResult, claimsResult, overviewResult, events] = await Promise.all([
		supabase
			.from('costs')
			.select('*, expense_claims (member_id)')
			.gte('spent_on', `${year}-01-01`)
			.lte('spent_on', `${year}-12-31`)
			.order('spent_on', { ascending: false })
			.order('id', { ascending: false }),
		supabase
			.from('expense_claims')
			.select('*')
			.in('status', ['open', 'approved'])
			.gte('receipt_date', `${year}-01-01`)
			.lte('receipt_date', `${year}-12-31`),
		supabase.rpc('year_overview', { target_year: year }).single(),
		loadMoneyEvents(),
	]);

	if (costsResult.error) {
		throw costsResult.error;
	}

	if (claimsResult.error) {
		throw claimsResult.error;
	}

	if (overviewResult.error) {
		throw overviewResult.error;
	}

	const people = await loadMoneyPeople([
		...costsResult.data.map((cost) => cost.expense_claims?.member_id ?? null),
		...claimsResult.data.map((claim) => claim.member_id),
	]);

	return {
		costs: costsResult.data,
		pendingClaims: claimsResult.data,
		events,
		people,
		receivedCents: overviewResult.data.received_cents,
		claimsToPayCents: overviewResult.data.claims_to_pay_cents,
	};
};

// The bars of "Waar het heen ging": one per con, "Meetups" and "Algemeen", the most expensive first.
const buildCostBars = (costs: CostRow[], events: Map<number, MoneyEvent>): CostBar[] => {
	const bars = new Map<string, CostBar>();

	for (const cost of costs) {
		const label = getCostGroup(cost.event_id, events);
		const event = cost.event_id === null ? undefined : events.get(cost.event_id);
		const bar = bars.get(label) ?? {
			label,
			cents: 0,
			eventId: event?.kind === 'con' ? event.id : undefined,
		};

		bar.cents += cost.amount_cents;
		bars.set(label, bar);
	}

	return [...bars.values()].toSorted((first, second) => second.cents - first.cents);
};

// A paid claim shows here by itself as a cost. An open or approved claim shows in the list too, so "Geld" sees what is
// coming, but it counts in no total: a claim becomes a cost only when it is paid.
const CostsPage = () => {
	const pathname = usePathname();
	const router = useRouter();
	const { modules, ownModule } = useDashboard();
	const thisYear = new Date().getFullYear();
	const [year, setYear] = useState(thisYear);
	const [loaded, setLoaded] = useState<CostsOfYear>();
	const [hasFailed, setHasFailed] = useState(false);
	const [group, setGroup] = useState('Alles');
	const [query, setQuery] = useState('');
	// The cost in the panel: a new one (null), one to change, or none (undefined: closed).
	const [costInPanel, setCostInPanel] = useState<CostRow | null>();
	// The invoice a new cost starts with, from a mail.
	const [mailInvoice, setMailInvoice] = useState<File>();
	// The mail attachment this page already took up. In development React runs every effect twice (Strict Mode), and
	// the address still has ?bijlage= the second time; this keeps it to one load and one message.
	const takenAttachmentId = useRef<number>(undefined);

	const showYear = useCallback((visibleYear: number) => {
		loadCostsOfYear(visibleYear)
			.then(setLoaded)
			.catch(() => setHasFailed(true));
	}, []);

	useEffect(() => {
		showYear(year);
	}, [showYear, year]);

	// "Berichten › Mail" opens this page with ?bijlage=<attachment id>: the panel opens with that invoice in it. When
	// the invoice cannot be loaded the panel opens all the same, empty, and a message says to add the file yourself. The
	// address loses ?bijlage= at once, so going back or reloading does not open it again. Read once from the address
	// instead of with useSearchParams, so the page needs no Suspense boundary for it.
	useEffect(() => {
		const attachmentId = Number(new URLSearchParams(window.location.search).get('bijlage'));

		if (!attachmentId || takenAttachmentId.current === attachmentId) {
			return;
		}

		takenAttachmentId.current = attachmentId;
		router.replace(pathname);
		loadMailAttachment(attachmentId)
			.then(setMailInvoice)
			.catch(() => notify({
				type: 'error',
				title: 'De factuur uit de mail is niet geladen. Voeg hem zelf toe.',
			}))
			.finally(() => setCostInPanel(null));
	}, [router, pathname]);

	const handleRetry = () => {
		setHasFailed(false);
		showYear(year);
	};

	const handleSaved = () => {
		setCostInPanel(undefined);
		setMailInvoice(undefined);
		showYear(year);
	};

	// A paid claim opens its own page; a cost DAC paid itself opens the panel to change it.
	const handleSelect = (cost: CostRow) => {
		if (cost.expense_claim_id !== null) {
			router.push(buildClaimUrl(cost.expense_claim_id));
			return;
		}

		setCostInPanel(cost);
	};

	const costs = loaded?.costs ?? [];
	const events = loaded?.events ?? new Map<number, MoneyEvent>();
	const people = loaded?.people ?? new Map<number, MoneyPerson>();
	const bars = buildCostBars(costs, events);
	const largestBar = bars[0]?.cents ?? 0;
	let paidCents = 0;

	for (const cost of costs) {
		paidCents += cost.amount_cents;
	}

	const resultCents = (loaded?.receivedCents ?? 0) - paidCents;
	const search = query.trim().toLowerCase();
	// A cost or claim is in the list when it is in the chosen group and matches the search.
	const isShown = (eventId: number | null, description: string): boolean => {
		const isInGroup = group === 'Alles' || getCostGroup(eventId, events) === group;

		return isInGroup && description.toLowerCase().includes(search);
	};
	const costRows = costs
		.filter((cost) => isShown(cost.event_id, cost.description))
		.map((cost) => toCostRow(cost, events, people, true, () => handleSelect(cost)));
	const claimRows = (loaded?.pendingClaims ?? [])
		.filter((claim) => isShown(claim.event_id, claim.description))
		.map((claim) => toClaimRow(claim, events, people, true, () => router.push(buildClaimUrl(claim.id))));
	// Newest first; on the same day the costs come before the claims still on their way.
	const rows = [...costRows, ...claimRows].toSorted((first, second) => second.date.getTime() - first.date.getTime());
	const lastDay = year === thisYear ? 'tot vandaag' : 'tot 31 december';

	return (
		<>
			<DashboardHeader
				modules={modules}
				ownModule={ownModule}
				currentPath={pathname}
				actions={[
					{
						value: 'Kosten toevoegen',
						icon: 'plus',
						iconPosition: 'end',
						onClick: () => setCostInPanel(null),
					},
				]}
			/>

			{hasFailed && (
				<InlineError
					text="De kosten zijn niet geladen."
					onRetry={handleRetry}
				/>
			)}

			{loaded && (
				<Columns>
					<Column
						span={{
							default: 12,
							desktop: 8,
						}}
					>
						<section className="money-card">
							<div className="money-card-head">
								<h2 className="title is-h4">{`Kosten ${year}`}</h2>
								<SegmentedControl
									items={[thisYear, thisYear - 1].map((option) => ({
										value: String(option),
										label: String(option),
									}))}
									value={String(year)}
									ariaLabel="Jaar"
									onValueChange={(option) => setYear(Number(option))}
								/>
							</div>
							<p className="money-total">
								<span className="title is-h1">{EUROS.format(paidCents / 100)}</span>
								<span className="body is-small">{`${costs.length} ${costs.length === 1 ? 'kost' : 'kosten'} · 1 januari ${lastDay}`}</span>
							</p>
							{bars.length > 0 && (
								<ul className="money-bars">
									{bars.map((bar) => (
										<li key={bar.label}>
											<button
												type="button"
												className="money-bar"
												onClick={() => {
													if (bar.eventId) {
														router.push(`/dashboard/geld/evenement/?id=${bar.eventId}`);
														return;
													}

													setGroup(bar.label);
												}}
											>
												<span className="money-bar-label body is-small">{bar.label}</span>
												<Progress
													value={bar.cents}
													max={largestBar}
													ariaLabel={bar.label}
													className="money-bar-track"
												/>
												<span className="money-bar-amount body is-small">{EUROS.format(bar.cents / 100)}</span>
											</button>
										</li>
									))}
								</ul>
							)}
						</section>
					</Column>
					<Column
						span={{
							default: 12,
							desktop: 4,
						}}
					>
						<section className="money-card money-this-year">
							<h2 className="title is-h4">Dit jaar</h2>
							<dl className="money-facts">
								<div>
									<dt>Kosten</dt>
									<dd>{EUROS.format(paidCents / 100)}</dd>
								</div>
								<div>
									<dt>Inkomsten</dt>
									<dd>{EUROS.format(loaded.receivedCents / 100)}</dd>
								</div>
								<div className="is-strong">
									<dt>Resultaat</dt>
									<dd className={resultCents >= 0 ? 'is-positive' : 'is-negative'}>
										{`${resultCents >= 0 ? '+ ' : '− '}${EUROS.format(Math.abs(resultCents) / 100)}`}
									</dd>
								</div>
								<div>
									<dt>Declaraties te betalen</dt>
									<dd>{EUROS.format(loaded.claimsToPayCents / 100)}</dd>
								</div>
							</dl>
							<Button
								variant="outline"
								value="Jaaroverzicht"
								url={JAAROVERZICHT_URL}
								isWide
							/>
						</section>
					</Column>
					<Column span={{ default: 12 }}>
						<section className="money-card">
							<h2 className="title is-h4">Alle kosten</h2>
							<div className="money-filters">
								<SegmentedControl
									items={['Alles', ...bars.map((bar) => bar.label)].map((option) => ({
										value: option,
										label: option,
									}))}
									value={group}
									ariaLabel="Waarvoor"
									onValueChange={setGroup}
								/>
								<TextInput
									type="search"
									size="small"
									icon="search"
									placeholder="Zoek een kost"
									aria-label="Zoek een kost"
									value={query}
									onChange={(change) => setQuery(change.target.value)}
									className="money-search"
								/>
							</div>
							{rows.length > 0 && (
								<MoneyList
									key={`${year}-${group}-${search}`}
									items={rows}
									pageSize={PAGE_SIZE}
								/>
							)}
							{rows.length === 0 && (
								<EmptyState
									icon="euro"
									text={costs.length === 0 && loaded.pendingClaims.length === 0 ? `Nog geen kosten in ${year}.` : 'Geen kosten die hierbij passen.'}
								/>
							)}
						</section>
					</Column>
				</Columns>
			)}

			{costInPanel !== undefined && loaded && (
				<CostDrawer
					key={costInPanel?.id ?? 'new'}
					open
					cost={costInPanel ?? undefined}
					events={loaded.events}
					file={costInPanel === null ? mailInvoice : undefined}
					onSave={saveCost}
					onRemove={removeCost}
					onClose={() => {
						setCostInPanel(undefined);
						setMailInvoice(undefined);
					}}
					onSaved={handleSaved}
				/>
			)}
		</>
	);
};

export default CostsPage;

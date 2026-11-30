'use client';

// 'use client' makes this page also run in the browser: it loads the member's Start there, with their session.

import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import { breakpoints } from '@/design-system/breakpoints.mjs';
import { useDashboard } from '@/hooks/useDashboard';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { classNames } from '@/lib/classNames';
import type { DashboardModule, ModuleKey } from '@/lib/dashboardModules';
import { OWN_PAGE_URLS, filterModulesByKeys } from '@/lib/dashboardModules';
import { getStandingTag } from '@/lib/getStanding';
import type { ConventionDay, LoadedConvention } from '@/lib/loadConvention';
import {
	getDutchDay,
	loadConvention,
	findNextOwnShift,
	countOwnPacking,
	buildPackingUrl,
	formatWeekday,
} from '@/lib/loadConvention';
import type { LoadedEvent } from '@/lib/loadEvents';
import { buildEventPageUrl, loadEvents, toEventListItem } from '@/lib/loadEvents';
import type { OwnCard } from '@/lib/loadOwnCard';
import { loadOwnCard } from '@/lib/loadOwnCard';
import { getSupabase } from '@/lib/supabase';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import ListItem from '@/materials/basics/ListItem/ListItem';
import Progress from '@/materials/basics/Progress/Progress';
import Tag from '@/materials/basics/Tag/Tag';
import Card from '@/materials/components/Card/Card';
import CardPanel from '@/materials/components/CardPanel/CardPanel';
import DashboardHeader from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import EventList from '@/materials/dashboard/EventList/EventList';
import InlineError from '@/materials/dashboard/InlineError/InlineError';

import type { TodayScans } from './ConDay';
import ConDay, { isOwnDayDone } from './ConDay';
import LeadersStart from './LeadersStart';
import type { LeadersAccess, LeadersStartData } from './loadLeadersStart';
import { loadLeadersStart } from './loadLeadersStart';
import type { UpcomingShift } from './StartCards';
import { CardHead, EVENTS_URL, EventsCard, NextShiftCard } from './StartCards';

import './eventPlaces.scss';
import './start.scss';

// "Start", at /dashboard/: "what do I need to do now?". Everyone gets their own version, built from blocks that follow
// their access: a member's, an event planner's, the yakuza's and the Oyabun's (LeadersStart), and on a con day the
// shift of someone on the con's staff (ConDay).

// How many coming events the agenda lists; the rest are one click away on "Evenementen".
const AGENDA_LENGTH = 4;

const DAY = 24 * 60 * 60 * 1000;

// How long "Nieuw voor jou" shows the modules a new internal role opened: two weeks after the role was given.
const NEW_ROLE_DAYS = 14;

// How long "Te doen" says a declaration was paid out: two weeks after the treasurer paid it.
const PAID_CLAIM_DAYS = 14;

// "16 nov.", for the receipt date of a paid declaration.
const RECEIPT_DATE_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	day: 'numeric',
	month: 'short',
});

// Below the tablet width is a phone (breakpoints.mjs). Start greets there with "Hoi" and, on a con day, puts what
// matters now first. "not all and (min-width: …)" matches exactly where "(min-width: …)" does not. The static export
// renders as a desktop; Start itself only shows once its data has loaded in the browser.
const PHONE_QUERY = `not all and (min-width: ${breakpoints.tablet})`;

const LIST_FORMAT = new Intl.ListFormat('nl', { type: 'conjunction' });

const DATE_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	weekday: 'long',
	day: 'numeric',
	month: 'long',
});

// A con whose day is today, with that day and what was scanned so far.
type ConToday = {
	convention: LoadedConvention;
	day: ConventionDay;
	scans: TodayScans;
};

// A declaration of the member's own that the treasurer paid out lately, for "Te doen".
type PaidClaim = {
	id: number;
	description: string;
	// The date on the receipt, as the database writes it ("2026-11-16").
	receipt_date: string;
};

// What "Start" shows: the member's own card, the events that are still to come, the cons they are on the staff of, and
// the con of today when there is one.
type StartData = {
	own: OwnCard;
	events: LoadedEvent[];
	conventions: LoadedConvention[];
	conToday?: ConToday;
	// The member's declarations paid in the last two weeks. The yakuza and the Oyabun see them under "Van jou" instead.
	paidClaims: PaidClaim[];
	// The modules an internal role opened in the last two weeks.
	newModuleKeys: ModuleKey[];
	// What the yakuza and the Oyabun see on top: only loaded with access to "Leden".
	leaders?: LeadersStartData;
};

// What the page has loaded: nothing yet, the data, or a failure.
type LoadState =
	| { status: 'loading' }
	| { status: 'failed' }
	| { status: 'ready'; data: StartData };

// The coming cons the member is on the staff of, each loaded whole. RLS shows a member their own staff rows.
const loadOwnConventions = async (events: LoadedEvent[]): Promise<LoadedConvention[]> => {
	const conIds = events.filter((loaded) => loaded.event.kind === 'con').map((loaded) => loaded.event.id);
	const ownMemberId = events[0]?.ownMemberId;

	if (conIds.length === 0 || ownMemberId === undefined) {
		return [];
	}

	const { data, error } = await getSupabase()
		.from('staff')
		.select('event_id')
		.eq('member_id', ownMemberId)
		.in('event_id', conIds);

	if (error) {
		throw error;
	}

	const conventions = await Promise.all(data.map((row) => loadConvention(row.event_id)));

	return conventions.filter((convention) => convention !== undefined);
};

// How many cards were scanned on a con day and how many of them for the first time, in all and by the member
// themselves (scanned_by). head: true only counts. The con's staff and the event team may read its scans (RLS).
const loadTodayScans = async (dayId: number, ownMemberId: number): Promise<TodayScans> => {
	const supabase = getSupabase();
	const countScans = () => supabase.from('scans').select('id', {
		count: 'exact',
		head: true,
	}).eq('day_id', dayId);
	const [scanned, firstTime, scannedByMe, firstTimeByMe] = await Promise.all([
		countScans(),
		countScans().eq('is_first_visit', true),
		countScans().eq('scanned_by', ownMemberId),
		countScans().eq('scanned_by', ownMemberId).eq('is_first_visit', true),
	]);

	for (const result of [scanned, firstTime, scannedByMe, firstTimeByMe]) {
		if (result.error) {
			throw result.error;
		}
	}

	return {
		scanned: scanned.count ?? 0,
		firstTime: firstTime.count ?? 0,
		scannedByMe: scannedByMe.count ?? 0,
		firstTimeByMe: firstTimeByMe.count ?? 0,
	};
};

// The member's own declarations that were paid out in the last PAID_CLAIM_DAYS days, newest first. Filtered on the
// member's own row: with access to "Geld" the same select would return everyone's.
const loadPaidClaims = async (): Promise<PaidClaim[]> => {
	const supabase = getSupabase();
	const { data: { session } } = await supabase.auth.getSession();
	const own = await supabase.from('members').select('id').eq('auth_user_id', session?.user.id ?? '').single();

	if (own.error) {
		throw own.error;
	}

	const since = new Date(Date.now() - PAID_CLAIM_DAYS * DAY).toISOString();
	const { data, error } = await supabase
		.from('expense_claims')
		.select('id, description, receipt_date')
		.eq('member_id', own.data.id)
		.eq('status', 'paid')
		.gte('paid_at', since)
		.order('paid_at', { ascending: false });

	if (error) {
		throw error;
	}

	return data;
};

// The modules the member's internal roles opened in the last NEW_ROLE_DAYS days. module_access itself is only for
// "Beheer"; my_role_access() returns just the cells of the member's own roles, with when each role was given.
const loadNewModuleKeys = async (): Promise<ModuleKey[]> => {
	const { data, error } = await getSupabase().rpc('my_role_access');

	if (error) {
		throw error;
	}

	const since = Date.now() - NEW_ROLE_DAYS * DAY;
	const keys: ModuleKey[] = [];

	for (const cell of data) {
		if (new Date(cell.granted_at).getTime() >= since && !keys.includes(cell.module)) {
			keys.push(cell.module);
		}
	}

	return keys;
};

// Loads the own card and the events side by side, then the cons the member helps at and, with access to "Leden", the
// blocks of the yakuza and the Oyabun. Which events come back is up to the database: a concept only for the event team
// (RLS on events).
const loadStart = async (leadersAccess?: LeadersAccess): Promise<StartData> => {
	const [own, allEvents, newModuleKeys] = await Promise.all([loadOwnCard(), loadEvents(), loadNewModuleKeys()]);
	const events = allEvents.filter((loaded) => !loaded.isPast);
	const [conventions, leaders, paidClaims] = await Promise.all([
		loadOwnConventions(events),
		leadersAccess ? loadLeadersStart(leadersAccess, events) : undefined,
		leadersAccess ? [] : loadPaidClaims(),
	]);
	const data: StartData = {
		own,
		events,
		conventions,
		paidClaims,
		newModuleKeys,
		leaders,
	};
	const today = getDutchDay(new Date());

	for (const convention of conventions) {
		const day = convention.days.find((item) => item.day === today);

		if (day) {
			data.conToday = {
				convention,
				day,
				scans: await loadTodayScans(day.id, convention.loaded.ownMemberId),
			};

			return data;
		}
	}

	return data;
};

// The member's first shift still to come over all their cons, or undefined without one.
const findFirstShift = (conventions: LoadedConvention[], now: Date): UpcomingShift | undefined => {
	let first: UpcomingShift | undefined;

	for (const convention of conventions) {
		const shift = findNextOwnShift(convention, now);

		if (shift && (!first || shift.startsAt < first.shift.startsAt)) {
			first = {
				convention,
				shift,
			};
		}
	}

	return first;
};

// The greeting for the time of day ("Goedemiddag").
const getGreeting = (now: Date): string => {
	const hour = now.getHours();

	if (hour < 12) {
		return 'Goedemorgen';
	}

	if (hour < 18) {
		return 'Goedemiddag';
	}

	return 'Goedenavond';
};

// What a module opens, from its pages in the menu: "Pagina’s, posts, media en enquêtes". With read access only, the
// line says so first.
const formatModulePages = (module: DashboardModule): string => {
	const pages = (module.pages ?? []).map((page, index) => (index === 0 ? page.label : page.label.toLowerCase()));
	const list = LIST_FORMAT.format(pages);

	return module.access === 'read' ? `Alleen lezen · ${list}` : list;
};

type NewForYouCardProps = {
	// The modules a new internal role opened, in menu order.
	items: DashboardModule[];
};

// "Nieuw voor jou": for two weeks after "Beheer" gives the member an internal role, the modules it opened, each with
// what is in it and a link there.
const NewForYouCard = ({ items }: NewForYouCardProps) => (
	<Columns>
		<Column
			span={{
				default: 12,
				desktop: 7,
			}}
		>
			<Card header={<h2 className="title is-h4">Nieuw voor jou</h2>}>
				{items.map((module) => (
					<ListItem
						key={module.url}
						title={module.label}
						sub={formatModulePages(module)}
						icon={module.icon}
						url={module.url}
						trailingIcon="arrow-right"
					/>
				))}
			</Card>
		</Column>
	</Columns>
);

type TodoCardProps = {
	// The con of the member's next shift, for "Meenemen voor zaterdag". Defaults to none: no coming shift.
	convention?: LoadedConvention;
	// The member's declarations paid out lately.
	paidClaims: PaidClaim[];
};

// "Te doen": before a con how many of the member's own things to bring are packed, and each declaration the treasurer
// paid out lately. Hidden when there is neither.
const TodoCard = ({
	convention,
	paidClaims,
}: TodoCardProps) => {
	const packing = convention ? countOwnPacking(convention) : undefined;
	const firstDay = convention?.days[0];
	const hasPacking = convention !== undefined && firstDay !== undefined && packing !== undefined && packing.total > 0;

	if (!hasPacking && paidClaims.length === 0) {
		return null;
	}

	return (
		<Card header={<h2 className="title is-h4">Te doen</h2>}>
			{hasPacking && (
				<ListItem
					title={`Meenemen voor ${formatWeekday(firstDay).toLowerCase()}`}
					sub={`${packing.packed} van ${packing.total} klaar`}
					icon="list"
					url={buildPackingUrl(convention.loaded.event.id)}
					trailingIcon="arrow-right"
				/>
			)}
			{paidClaims.map((claim) => (
				<ListItem
					key={claim.id}
					title="Declaratie"
					sub={`${claim.description} van ${RECEIPT_DATE_FORMAT.format(new Date(`${claim.receipt_date}T12:00:00`)).replace('.', '')} is uitbetaald`}
					icon="file"
					url={`/dashboard/jij/declaraties/declaratie/?id=${claim.id}`}
					trailingIcon="arrow-right"
				/>
			))}
		</Card>
	);
};

type NextEventCardProps = {
	// The first coming event the member signed up for or waits for. Defaults to none: the card links to the agenda.
	next?: LoadedEvent;
	// Extra classes, to hide the card on a phone. Defaults to none.
	className?: string;
};

// "Je volgende evenement": the member's next event as one row, and for an event with a limit how full it is.
const NextEventCard = ({
	next,
	className,
}: NextEventCardProps) => {
	const limit = next?.event.signup_limit ?? null;

	return (
		<Card
			className={className}
			header={(
				<CardHead
					title="Je volgende evenement"
					linkLabel={next ? 'Bekijken' : 'Agenda'}
					url={next ? buildEventPageUrl(next.event.id) : EVENTS_URL}
				/>
			)}
		>
			{!next && <p className="body is-small">Je hebt je nog nergens voor aangemeld.</p>}
			{next && (
				<EventList
					layout="rows"
					items={[toEventListItem(next, true)]}
				/>
			)}
			{next && limit !== null && (
				<div className="event-places">
					<p className="event-places-count">
						<span className="body is-small">Plekken bezet</span>
						<span>
							<strong>{next.signedUp}</strong>
							{` / ${limit}`}
						</span>
					</p>
					<Progress
						value={Math.min(next.signedUp, limit)}
						max={limit}
						ariaLabel={`${next.signedUp} van ${limit} plekken bezet`}
					/>
				</div>
			)}
		</Card>
	);
};

const STATUS_DATE_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	day: 'numeric',
	month: 'long',
	year: 'numeric',
});

// The line under the status pill: no warns, until when the last warn counts, or since when the member is banned.
const formatStatusLine = (own: OwnCard): string => {
	if (own.ban) {
		return `Gebannen sinds ${STATUS_DATE_FORMAT.format(new Date(own.ban.since))}.`;
	}

	if (own.countingWarns.length === 0) {
		return 'Geen warns.';
	}

	let lastEnd = own.countingWarns[0]?.countsUntil ?? '';

	for (const warn of own.countingWarns) {
		if (warn.countsUntil > lastEnd) {
			lastEnd = warn.countsUntil;
		}
	}

	return `Telt tot ${STATUS_DATE_FORMAT.format(new Date(lastEnd))}.`;
};

type OwnColumnProps = {
	// The signed-in member's card.
	own: OwnCard;
	// Their next shift, on top of the column with "Te doen" under it. Defaults to none: it stands elsewhere or there is
	// none.
	upcoming?: UpcomingShift;
	// The member's declarations paid out lately, for "Te doen". Defaults to none: "Te doen" stands elsewhere.
	paidClaims?: PaidClaim[];
	// The moment the page shows, for the next shift.
	now: Date;
	// Extra classes, to hide the column on a phone. Defaults to none.
	className?: string;
};

// The member's own things, on the right on a desktop: their next shift with what to do before it, their card, which
// tilts, turns and opens on the full screen as under "Jij", and their status.
const OwnColumn = ({
	own,
	upcoming,
	paidClaims,
	now,
	className,
}: OwnColumnProps) => (
	<Column
		span={{
			default: 12,
			desktop: 5,
		}}
		className={classNames('start-page-stack start-page-own', className)}
	>
		{upcoming && (
			<NextShiftCard
				upcoming={upcoming}
				now={now}
			/>
		)}
		{paidClaims && (
			<TodoCard
				convention={upcoming?.convention}
				paidClaims={paidClaims}
			/>
		)}
		<Card
			header={(
				<CardHead
					title="Je kaart"
					linkLabel="Naar je kaart"
					url={OWN_PAGE_URLS.card}
				/>
			)}
		>
			<CardPanel card={own.card} />
		</Card>
		<Card
			header={(
				<CardHead
					title="Je status"
					linkLabel="Huisregels"
					url="/regels/"
				/>
			)}
		>
			<div className="start-page-status">
				<Tag
					value={getStandingTag(own.standing, 'Alles in orde').value}
					tone={getStandingTag(own.standing, 'Alles in orde').tone}
					isPill
				/>
				<p className="body">{formatStatusLine(own)}</p>
			</div>
		</Card>
	</Column>
);

// A member sees their next event, the agenda, their card and their status; whoever plans events (edit access to
// "Evenementen") sees the coming events with the concepts and how many signed up, beside their card and status. With
// access to "Leden" (the yakuza) and to "Berichten" (the Oyabun) Start becomes LeadersStart: what they can arrange.
// Someone on a con's staff sees their next shift and what to do before it ("Te doen"); on the con day itself the shift
// is the page (ConDay). The events and cons come from the same loaders as "Evenementen", so the numbers agree.
const StartPage = () => {
	const pathname = usePathname();
	const map = useDashboard();
	const { modules, ownModule, openSearch } = map;
	const isPhone = useMediaQuery(PHONE_QUERY);
	const [state, setState] = useState<LoadState>({ status: 'loading' });
	// Which blocks show follows the access that my_access() gives per module, never a rank name. Access to "Leden"
	// makes the yakuza's version; access to "Berichten", which only the Oyabun has, the Oyabun's. The database still
	// decides what each block may read.
	const getModuleAccess = (url: string) => modules.find((module) => module.url === url)?.access ?? 'none';
	const hasMembers = getModuleAccess('/dashboard/leden/') !== 'none';
	const hasMoney = getModuleAccess('/dashboard/geld/') !== 'none';
	const hasMessages = getModuleAccess('/dashboard/berichten/') !== 'none';
	const hasContent = getModuleAccess('/dashboard/inhoud/') !== 'none';

	const load = useCallback(() => {
		loadStart(hasMembers
			? {
				canOpenMembers: hasMembers,
				canOpenMoney: hasMoney,
				canOpenMessages: hasMessages,
				canOpenContent: hasContent,
			}
			: undefined)
			.then((data) => setState({
				status: 'ready',
				data,
			}))
			.catch(() => setState({ status: 'failed' }));
	}, [hasMembers, hasMoney, hasMessages, hasContent]);

	useEffect(() => {
		load();
	}, [load]);

	const handleRetry = () => {
		setState({ status: 'loading' });
		load();
	};

	if (state.status === 'loading') {
		return null;
	}

	if (state.status === 'failed') {
		return (
			<InlineError
				text="Start is niet geladen."
				onRetry={handleRetry}
			/>
		);
	}

	const { own, events, conventions, conToday, paidClaims, newModuleKeys, leaders } = state.data;
	const now = new Date();
	const today = DATE_FORMAT.format(now);
	const firstName = own.name.split(' ')[0];
	// Whoever may change "Evenementen" plans events, so sees the concepts and the numbers.
	const isEventTeam = getModuleAccess(EVENTS_URL) === 'edit';
	// The page wishes luck on a con day, and once the member's own shifts of the day are over, says well done. On other
	// days it greets by the time of day; a phone keeps it short.
	let title = isPhone ? `Hoi ${firstName}` : `${getGreeting(now)}, ${firstName}`;

	if (conToday && !isEventTeam && isOwnDayDone(conToday.convention, conToday.day, now)) {
		title = `Goed gedaan, ${firstName}!`;
	} else if (conToday) {
		title = `Succes vandaag, ${firstName}!`;
	}
	const next = events.find((loaded) => loaded.ownStatus !== undefined);
	const agenda = events.filter((loaded) => loaded !== next).slice(0, AGENDA_LENGTH);
	const upcoming = findFirstShift(conventions, now);
	// Only modules the member can open: the access comes from my_access(), through the map of the layout.
	const newModules = filterModulesByKeys(map, newModuleKeys).filter((module) => module.access !== 'none');

	return (
		<>
			{/* Start has no pages, so the header shows no breadcrumb. */}
			<DashboardHeader
				modules={modules}
				ownModule={ownModule}
				currentPath={pathname}
				title={title}
				facts={[
					{
						text: today.charAt(0).toUpperCase() + today.slice(1),
						icon: 'calendar',
					},
				]}
			/>
			{/* On a con day where the member is on the staff, the shift is the page. */}
			{conToday && (
				<ConDay
					convention={conToday.convention}
					today={conToday.day}
					scans={conToday.scans}
					isEventTeam={isEventTeam}
					isPhone={isPhone}
				/>
			)}
			{!conToday && newModules.length > 0 && <NewForYouCard items={newModules} />}
			{/* With access to "Leden": the yakuza's and the Oyabun's version, with "Geld", "Berichten" and "Enquêtes" in
			    it. */}
			{!conToday && leaders && (
				<LeadersStart
					data={leaders}
					events={events}
					upcoming={upcoming}
					now={now}
					canPlanEvents={isEventTeam}
					isOyabun={hasMessages}
					agendaLength={AGENDA_LENGTH}
					onSearchMember={openSearch}
					isPhone={isPhone}
				/>
			)}
			{!conToday && !leaders && isEventTeam && (
				<Columns className="start-page">
					<Column
						span={{
							default: 12,
							desktop: 7,
						}}
					>
						<EventsCard
							title="Komend"
							linkLabel="Evenementen"
							items={events.slice(0, AGENDA_LENGTH)}
						/>
					</Column>
					<OwnColumn
						own={own}
						upcoming={upcoming}
						paidClaims={paidClaims}
						now={now}
					/>
				</Columns>
			)}
			{/* On a phone the cards stand one under the other in this order: next shift, "Te doen", next event, card,
			    status, agenda; with a coming shift only the shift, "Te doen" and the agenda. On a desktop the own column stands on the
			    right beside both event cards (has-agenda). */}
			{!conToday && !leaders && !isEventTeam && (
				<Columns className="start-page has-agenda">
					<Column
						span={{
							default: 12,
							desktop: 7,
						}}
						className="start-page-stack"
					>
						{upcoming && (
							<NextShiftCard
								upcoming={upcoming}
								now={now}
							/>
						)}
						<TodoCard
							convention={upcoming?.convention}
							paidClaims={paidClaims}
						/>
						<NextEventCard
							next={next}
							className={upcoming && 'start-page-not-on-phone'}
						/>
					</Column>
					<OwnColumn
						own={own}
						now={now}
						className={upcoming && 'start-page-not-on-phone'}
					/>
					<Column
						span={{
							default: 12,
							desktop: 7,
						}}
					>
						<EventsCard
							title="Agenda"
							linkLabel="Alle evenementen"
							items={agenda}
						/>
					</Column>
				</Columns>
			)}
		</>
	);
};

export default StartPage;

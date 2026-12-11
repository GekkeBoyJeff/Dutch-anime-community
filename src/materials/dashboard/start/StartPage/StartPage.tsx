'use client';

import { useQuery } from '@tanstack/react-query';

import type { LoadedConvention } from '@/data/events/convention';
import type { LoadedEvent } from '@/data/events/events';
import { toEventListItem } from '@/data/events/events';
import type { OwnCard } from '@/data/me/ownCard';
import type { OwnMember } from '@/data/me/viewer';
import type { StartData } from '@/data/start/start';
import { startQuery } from '@/data/start/start';
import { PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import { useDashboard } from '@/hooks/useDashboard';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { classNames } from '@/lib/classNames';
import type { DashboardModule } from '@/lib/dashboardModules';
import { OWN_PAGE_URLS, filterModulesByKeys, getModuleAccess, hasEditAccess, isClosedToViewer } from '@/lib/dashboardModules';
import { buildEventPageUrl, buildPackingUrl, EVENTS_URL } from '@/lib/events/buildEventUrls';
import { findNextOwnShift } from '@/lib/events/calculateRoster';
import { countOwnPacking } from '@/lib/events/countOwnPacking';
import { isOwnDayDone } from '@/lib/events/isOwnDayDone';
import { formatDate, formatWeekday } from '@/lib/formatDates';
import { getFirstName } from '@/lib/members/getFirstName';
import { getStandingTag } from '@/lib/members/getStanding';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import ListItem from '@/materials/basics/ListItem/ListItem';
import Stack from '@/materials/basics/Stack/Stack';
import Tag from '@/materials/basics/Tag/Tag';
import Card from '@/materials/components/Card/Card';
import CardPanel from '@/materials/components/CardPanel/CardPanel';
import CountBar from '@/materials/dashboard/CountBar/CountBar';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import type { DashboardPageHeader } from '@/materials/dashboard/DashboardPage/DashboardPage';
import EventList from '@/materials/dashboard/EventList/EventList';
import ConDay from '@/materials/dashboard/start/ConDay/ConDay';
import EventsCard from '@/materials/dashboard/start/EventsCard/EventsCard';
import LeadersStart from '@/materials/dashboard/start/LeadersStart/LeadersStart';
import NextShiftCard from '@/materials/dashboard/start/NextShiftCard/NextShiftCard';
import type { UpcomingShift } from '@/materials/dashboard/start/NextShiftCard/NextShiftCard';
import type { Tables } from '@/types/database.types';

// "Start", at /dashboard/: "what do I need to do now?". Everyone gets their own version, built from blocks that follow
// their access: a member's, an event planner's, the yakuza's and the Oyabun's (LeadersStart), and on a con day the
// shift of someone on the con's staff (ConDay).

// "Berichten › Formulieren", the forms of the site.
const FORMS_URL = '/dashboard/berichten/';

const LIST_FORMAT = new Intl.ListFormat('nl', { type: 'conjunction' });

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

// The header: a greeting by the time of day, kept short on a phone, with today's date. On a con day, once Start has
// loaded, the page wishes luck, and once the member's own shifts of the day are over, says well done. The name comes
// from the member's card once it has loaded, which follows a new name at once; the layout's only after reloading.
const getStartHeader = (own: OwnMember, data: StartData | undefined, canEditEvents: boolean, isPhone: boolean, now: Date): DashboardPageHeader => {
	const today = formatDate(now, 'weekdayShortDay');
	const firstName = getFirstName(data?.own.name ?? own.name);
	const conToday = data?.conToday;
	let title = isPhone ? `Hoi ${firstName}` : `${getGreeting(now)}, ${firstName}`;

	if (conToday && !canEditEvents && isOwnDayDone(conToday.convention, conToday.day, now)) {
		title = `Goed gedaan, ${firstName}!`;
	} else if (conToday) {
		title = `Succes vandaag, ${firstName}!`;
	}

	return {
		title,
		facts: [
			{
				text: today.charAt(0).toUpperCase() + today.slice(1),
				icon: 'calendar',
			},
		],
	};
};

// What a module opens, from its pages in the menu: "Pagina’s, posts, media en enquêtes". With read access only, the
// line says so first.
const formatModulePages = (module: DashboardModule): string => {
	const pages = module.pages.map((page, index) => (index === 0 ? page.label : page.label.toLowerCase()));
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
			<Card title="Nieuw voor jou">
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
	paidClaims: Tables<'expense_claims'>[];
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
		<Card title="Te doen">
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
					sub={`${claim.description} van ${formatDate(claim.receipt_date, 'shortDay')} is uitbetaald`}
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
	// Whether the card stays away on a phone, where the member's next shift comes first.
	isHiddenOnPhone: boolean;
};

// "Je volgende evenement": the member's next event as one row, and for an event with a limit how full it is.
const NextEventCard = ({
	next,
	isHiddenOnPhone,
}: NextEventCardProps) => {
	const limit = next?.event.signup_limit ?? null;

	return (
		<Card
			className={classNames('start-next-event', isHiddenOnPhone && 'is-hidden')}
			title="Je volgende evenement"
			link={{
				value: next ? 'Bekijken' : 'Agenda',
				url: next ? buildEventPageUrl(next.event.id) : EVENTS_URL,
			}}
		>
			{!next && <p className="body is-small">Je hebt je nog nergens voor aangemeld.</p>}
			{next && (
				<EventList
					layout="rows"
					items={[toEventListItem(next, true)]}
				/>
			)}
			{next && limit !== null && (
				<CountBar
					label="Plekken bezet"
					value={next.signedUp}
					max={limit}
					ariaLabel={`${next.signedUp} van ${limit} plekken bezet`}
				/>
			)}
		</Card>
	);
};

// The line under the status pill: no warns, until when the last warn counts, or since when the member is banned.
const formatStatusLine = (own: OwnCard): string => {
	if (own.ban) {
		return `Gebannen sinds ${formatDate(own.ban.since, 'dayWithYear')}.`;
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

	return `Telt tot ${formatDate(lastEnd, 'dayWithYear')}.`;
};

type OwnColumnProps = {
	// The signed-in member's card.
	own: OwnCard;
	// Their next shift, on top of the column with "Te doen" under it. Defaults to none: it stands elsewhere or there is
	// none.
	upcoming?: UpcomingShift;
	// The member's declarations paid out lately, for "Te doen". Defaults to none: "Te doen" stands elsewhere.
	paidClaims?: Tables<'expense_claims'>[];
	// The moment the page shows, for the next shift.
	now: Date;
	// Whether the column stays away on a phone, where the member's next shift comes first. Defaults to false.
	isHiddenOnPhone?: boolean;
};

// The member's own things, on the right on a desktop: their next shift with what to do before it, their card, which
// tilts, turns and opens on the full screen as under "Jij", and their status.
const OwnColumn = ({
	own,
	upcoming,
	paidClaims,
	now,
	isHiddenOnPhone,
}: OwnColumnProps) => (
	<Column
		span={{
			default: 12,
			desktop: 5,
		}}
		className={classNames('start-own', isHiddenOnPhone && 'is-hidden')}
	>
		<Stack>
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
				title="Je kaart"
				link={{
					value: 'Naar je kaart',
					url: OWN_PAGE_URLS.card,
				}}
			>
				<CardPanel card={own.card} />
			</Card>
			<Card
				title="Je status"
				link={{
					value: 'Huisregels',
					url: '/regels/',
				}}
			>
				<div className="start-status">
					<Tag
						value={getStandingTag(own.standing, 'Alles in orde').value}
						tone={getStandingTag(own.standing, 'Alles in orde').tone}
						isPill
					/>
					<p className="body">{formatStatusLine(own)}</p>
				</div>
			</Card>
		</Stack>
	</Column>
);

type EventTeamStartProps = {
	// The signed-in member's card.
	own: OwnCard;
	// The coming events, in the order they happen.
	events: LoadedEvent[];
	// The member's next shift. Defaults to none.
	upcoming?: UpcomingShift;
	// The member's declarations paid out lately, for "Te doen".
	paidClaims: Tables<'expense_claims'>[];
	// The moment the page shows.
	now: Date;
};

// Start for whoever plans events: the coming events with the drafts and how many signed up, beside their own column.
const EventTeamStart = ({
	own,
	events,
	upcoming,
	paidClaims,
	now,
}: EventTeamStartProps) => (
	<Columns className="start-grid">
		<Column
			span={{
				default: 12,
				desktop: 7,
			}}
		>
			<EventsCard
				title="Komend"
				link={{
					value: 'Evenementen',
					url: EVENTS_URL,
				}}
				items={events}
			/>
		</Column>
		<OwnColumn
			own={own}
			upcoming={upcoming}
			paidClaims={paidClaims}
			now={now}
		/>
	</Columns>
);

type MemberStartProps = {
	// The signed-in member's card.
	own: OwnCard;
	// The coming events, in the order they happen.
	events: LoadedEvent[];
	// The member's next shift. Defaults to none.
	upcoming?: UpcomingShift;
	// The member's declarations paid out lately, for "Te doen".
	paidClaims: Tables<'expense_claims'>[];
	// The moment the page shows.
	now: Date;
};

// Start for a member: their next shift and what to do before it, their next event, their card and status, and the
// agenda. On a phone, with a shift coming, the shift comes first and the next event and the own column stay away.
const MemberStart = ({
	own,
	events,
	upcoming,
	paidClaims,
	now,
}: MemberStartProps) => {
	const next = events.find((loaded) => loaded.ownStatus !== undefined);
	const agenda = events.filter((loaded) => loaded !== next);

	return (
		<Columns className="start-grid has-agenda">
			<Column
				span={{
					default: 12,
					desktop: 7,
				}}
			>
				<Stack>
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
						isHiddenOnPhone={upcoming !== undefined}
					/>
				</Stack>
			</Column>
			<OwnColumn
				own={own}
				now={now}
				isHiddenOnPhone={upcoming !== undefined}
			/>
			<Column
				span={{
					default: 12,
					desktop: 7,
				}}
			>
				<EventsCard
					title="Agenda"
					link={{
						value: 'Alle evenementen',
						url: EVENTS_URL,
					}}
					items={agenda}
				/>
			</Column>
		</Columns>
	);
};

// A member sees their next event, the agenda, their card and their status; whoever plans events (edit access to
// "Evenementen") sees the coming events with the drafts and how many signed up, beside their card and status. With
// access to "Leden" (the yakuza) and to "Berichten" (the Oyabun) Start becomes LeadersStart: what they can arrange.
// Someone on a con's staff sees their next shift and what to do before it ("Te doen"); on the con day itself the shift
// is the page (ConDay). The events and cons come from the same loaders as "Evenementen", so the numbers agree.
const StartPage = () => {
	const dashboard = useDashboard();
	const { modules, own, openSearch } = dashboard;
	// On a phone Start greets with "Hoi" and, on a con day, puts what matters now first. The dashboard draws a page only
	// in the browser, once it knows who is signed in, so the width is known at the first render.
	const isPhone = useMediaQuery(PHONE_QUERY);
	// Which blocks show follows the access that my_access() gives per module, never a rank name. Access to "Leden"
	// makes the yakuza's version; "Berichten › Formulieren", which only the Oyabun opens, the Oyabun's. That is the
	// page, not the module: whoever holds a mailbox opens "Berichten" for its mail alone. The database still decides
	// what each block may read.
	const canOpenMembers = getModuleAccess(modules, 'members') !== 'none';
	const canOpenMessages = !isClosedToViewer(dashboard, FORMS_URL);
	const start = useQuery(startQuery(own, canOpenMembers
		? {
			canOpenMembers,
			canOpenMoney: getModuleAccess(modules, 'money') !== 'none',
			canOpenMessages,
			canOpenContent: getModuleAccess(modules, 'content') !== 'none',
		}
		: undefined));
	const now = new Date();
	// Whoever may change "Evenementen" plans events, so sees the drafts and the numbers.
	const canEditEvents = hasEditAccess(modules, 'events');

	return (
		<div className="start">
			<DashboardPage
				{...getStartHeader(own, start.data, canEditEvents, isPhone, now)}
				query={start}
				failedText="Start is niet geladen."
			>
				{({ own: ownCard, events, conventions, conToday, paidClaims, newModuleKeys, leaders }) => {
					const upcoming = findFirstShift(conventions, now);
					// Only modules the member can open: the access comes from my_access(), through the map of the layout.
					const newModules = filterModulesByKeys(dashboard, newModuleKeys).filter((module) => module.access !== 'none');

					// On a con day the shift is the page.
					if (conToday) {
						return (
							<ConDay
								convention={conToday.convention}
								today={conToday.day}
								scans={conToday.scans}
								canEditEvents={canEditEvents}
								isPhone={isPhone}
								now={now}
							/>
						);
					}

					return (
						<>
							{newModules.length > 0 && <NewForYouCard items={newModules} />}
							{leaders && (
								<LeadersStart
									data={leaders}
									events={events}
									upcoming={upcoming}
									now={now}
									canEditEvents={canEditEvents}
									canOpenMessages={canOpenMessages}
									onSearchMember={openSearch}
									isPhone={isPhone}
								/>
							)}
							{!leaders && canEditEvents && (
								<EventTeamStart
									own={ownCard}
									events={events}
									upcoming={upcoming}
									paidClaims={paidClaims}
									now={now}
								/>
							)}
							{!leaders && !canEditEvents && (
								<MemberStart
									own={ownCard}
									events={events}
									upcoming={upcoming}
									paidClaims={paidClaims}
									now={now}
								/>
							)}
						</>
					);
				}}
			</DashboardPage>
		</div>
	);
};

export default StartPage;

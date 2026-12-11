'use client';

import { useQuery } from '@tanstack/react-query';

import type { LoadedConvention } from '@/data/events/convention';
import type { LoadedEvent } from '@/data/events/events';
import { toEventListItem } from '@/data/events/events';
import { ownCardQuery } from '@/data/me/ownCard';
import { newModuleKeysQuery, paidClaimsQuery, useStartFrame } from '@/data/start/start';
import { PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import { useDashboard } from '@/hooks/useDashboard';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { classNames } from '@/lib/classNames';
import type { DashboardModule } from '@/lib/dashboardModules';
import { filterModulesByKeys, getModuleAccess, hasEditAccess, isClosedToViewer } from '@/lib/dashboardModules';
import { buildEventPageUrl, EVENTS_URL } from '@/lib/events/buildEventUrls';
import { findNextOwnShift } from '@/lib/events/calculateRoster';
import { isOwnDayDone } from '@/lib/events/isOwnDayDone';
import { formatDate } from '@/lib/formatDates';
import { getFirstName } from '@/lib/members/getFirstName';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import ListItem from '@/materials/basics/ListItem/ListItem';
import Stack from '@/materials/basics/Stack/Stack';
import Card from '@/materials/components/Card/Card';
import CountBar from '@/materials/dashboard/CountBar/CountBar';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import type { DashboardPageHeader } from '@/materials/dashboard/DashboardPage/DashboardPage';
import EventList from '@/materials/dashboard/EventList/EventList';
import QueryContent from '@/materials/dashboard/QueryContent/QueryContent';
import ConDay from '@/materials/dashboard/start/ConDay/ConDay';
import type { ConToday } from '@/materials/dashboard/start/ConDay/ConDay';
import EventsCard from '@/materials/dashboard/start/EventsCard/EventsCard';
import LeadersStart from '@/materials/dashboard/start/LeadersStart/LeadersStart';
import type { LeadersAccess } from '@/materials/dashboard/start/LeadersStart/LeadersStart';
import NextShiftCard from '@/materials/dashboard/start/NextShiftCard/NextShiftCard';
import type { UpcomingShift } from '@/materials/dashboard/start/NextShiftCard/NextShiftCard';
import OwnCardStatus from '@/materials/dashboard/start/OwnCardStatus/OwnCardStatus';
import TodoCard from '@/materials/dashboard/start/TodoCard/TodoCard';

// "Start", at /dashboard/: "what do I need to do now?". Everyone gets their own version, built from blocks that follow
// their access: a member's, an event planner's, the yakuza's and the Oyabun's (LeadersStart), and on a con day the
// shift of someone on the con's staff (ConDay). The frame waits for what decides the page's shape (the coming events
// and the member's cons); every other block reads the query of its own subject and shows once that has loaded.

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
const getStartHeader = (name: string, conToday: ConToday | undefined, canEditEvents: boolean, isPhone: boolean, now: Date): DashboardPageHeader => {
	const today = formatDate(now, 'weekdayShortDay');
	const firstName = getFirstName(name);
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

type OwnColumnProps = {
	// Their next shift, on top of the column. Defaults to none: it stands elsewhere or there is none.
	upcoming?: UpcomingShift;
	// Whether "Te doen" stands in the column, under the next shift. Defaults to false: it stands elsewhere.
	hasTodo?: boolean;
	// The moment the page shows, for the next shift.
	now: Date;
	// Whether the column stays away on a phone, where the member's next shift comes first. Defaults to false.
	isHiddenOnPhone?: boolean;
};

// The member's own things, on the right on a desktop: their next shift with what to do before it, their card, which
// tilts, turns and opens on the full screen as under "Jij", and their status.
const OwnColumn = ({
	upcoming,
	hasTodo,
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
			{hasTodo && <TodoCard convention={upcoming?.convention} />}
			<OwnCardStatus />
		</Stack>
	</Column>
);

type EventTeamStartProps = {
	// The coming events, in the order they happen.
	events: LoadedEvent[];
	// The member's next shift. Defaults to none.
	upcoming?: UpcomingShift;
	// The moment the page shows.
	now: Date;
};

// Start for whoever plans events: the coming events with the drafts and how many signed up, beside their own column.
const EventTeamStart = ({
	events,
	upcoming,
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
			upcoming={upcoming}
			hasTodo
			now={now}
		/>
	</Columns>
);

type MemberStartProps = {
	// The coming events, in the order they happen.
	events: LoadedEvent[];
	// The member's next shift. Defaults to none.
	upcoming?: UpcomingShift;
	// The moment the page shows.
	now: Date;
};

// Start for a member: their next shift and what to do before it, their next event, their card and status, and the
// agenda. On a phone, with a shift coming, the shift comes first and the next event and the own column stay away.
const MemberStart = ({
	events,
	upcoming,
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
					<TodoCard convention={upcoming?.convention} />
					<NextEventCard
						next={next}
						isHiddenOnPhone={upcoming !== undefined}
					/>
				</Stack>
			</Column>
			<OwnColumn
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
// is the page (ConDay). The events and cons come from the same queries as "Evenementen", so the numbers agree.
const StartPage = () => {
	const dashboard = useDashboard();
	const { modules, own } = dashboard;
	// On a phone Start greets with "Hoi" and, on a con day, puts what matters now first. The dashboard draws a page only
	// in the browser, once it knows who is signed in, so the width is known at the first render.
	const isPhone = useMediaQuery(PHONE_QUERY);
	// Which blocks show follows the access that my_access() gives per module, never a rank name. Access to "Leden"
	// makes the yakuza's version; "Berichten › Formulieren", which only the Oyabun opens, the Oyabun's. That is the
	// page, not the module: whoever holds a mailbox opens "Berichten" for its mail alone. The database still decides
	// what each block may read.
	const canOpenMembers = getModuleAccess(modules, 'members') !== 'none';
	const leadersAccess: LeadersAccess | undefined = canOpenMembers
		? {
			canOpenMembers,
			canOpenMoney: getModuleAccess(modules, 'money') !== 'none',
			canOpenMessages: !isClosedToViewer(dashboard, FORMS_URL),
			canOpenContent: getModuleAccess(modules, 'content') !== 'none',
		}
		: undefined;
	const frame = useStartFrame(own);
	// The card "Jij" shows, which "Je kaart" reads too, for the name in the header.
	const ownCard = useQuery(ownCardQuery(own));
	// Starts loading the member's claims together with the frame, so "Te doen" and a leader's "Van jou", which read the
	// same claims, find them in the cache instead of waiting for the frame first.
	useQuery(paidClaimsQuery(own.id));
	const newModuleKeys = useQuery(newModuleKeysQuery());
	const now = new Date();
	// Whoever may change "Evenementen" plans events, so sees the drafts and the numbers.
	const canEditEvents = hasEditAccess(modules, 'events');

	return (
		<div className="start">
			<DashboardPage
				{...getStartHeader(ownCard.data?.name ?? own.name, frame.data?.conToday, canEditEvents, isPhone, now)}
				query={frame}
				failedText="Start is niet geladen."
			>
				{({ events, conventions, conToday }) => {
					const upcoming = findFirstShift(conventions, now);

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
							<QueryContent
								query={newModuleKeys}
								failedText="Nieuw voor jou is niet geladen."
							>
								{(keys) => {
									// Only modules the member can open: the access comes from my_access(), through the map of the
									// layout.
									const newModules = filterModulesByKeys(dashboard, keys).filter((module) => module.access !== 'none');

									return newModules.length > 0 && <NewForYouCard items={newModules} />;
								}}
							</QueryContent>
							{leadersAccess && (
								<LeadersStart
									access={leadersAccess}
									events={events}
									upcoming={upcoming}
									now={now}
									canEditEvents={canEditEvents}
									isPhone={isPhone}
								/>
							)}
							{!leadersAccess && canEditEvents && (
								<EventTeamStart
									events={events}
									upcoming={upcoming}
									now={now}
								/>
							)}
							{!leadersAccess && !canEditEvents && (
								<MemberStart
									events={events}
									upcoming={upcoming}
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

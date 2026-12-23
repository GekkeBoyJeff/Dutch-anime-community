'use client';

// StartPage is "Start", at /dashboard/: "what do I need to do now?". Everyone is greeted on the page colour above the
// white panel, with what is planned ("Op de planning") under the greeting; the panel holds what belongs to their role,
// built from parts that follow their access: a member's status, the next shift of someone on a con's staff, the yakuza's
// and the Oyabun's (LeadersStart). On a con day the greeting wishes luck, with the con's numbers under it for the event
// team (ConDayNumbers), and the day is the panel (ConDay). The page loads in one round and enters at once
// (useStartFrame).

import { useQuery } from '@tanstack/react-query';

import { PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import { useDashboard } from '@/hooks/useDashboard';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import type { DashboardModule } from '@/lib/dashboardModules';
import { filterModulesByKeys, getModuleAccess, hasEditAccess, isClosedToViewer } from '@/lib/dashboardModules';
import { MILLISECONDS_PER_DAY } from '@/lib/durations';
import { countDaysBetween, formatDate, formatDateTitle } from '@/lib/formatDates';
import { formatList } from '@/lib/formatList';
import { getFirstName } from '@/lib/getFirstName';
import { PLAN_EVENT_URL } from '@/lib/urls/buildEventUrls';
import { FORMS_URL } from '@/lib/urls/buildMessageUrls';
import { buildSurveyAnswersUrl, buildSurveyPageUrl } from '@/lib/urls/buildSurveyUrls';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Card from '@/materials/components/Card/Card';
import ListItem from '@/materials/components/ListItem/ListItem';
import type { HeaderAction } from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import type { DashboardPageHeader } from '@/materials/dashboard/DashboardPage/DashboardPage';
import QueryContent from '@/materials/dashboard/QueryContent/QueryContent';
import type { ConEditionDay, LoadedConEdition } from '@/modules/events/data/conEdition';
import { toEventCard } from '@/modules/events/data/events';
import type { LoadedEvent } from '@/modules/events/data/events';
import { findNextOwnShift } from '@/modules/events/lib/calculateRoster';
import { isOwnDayDone } from '@/modules/events/lib/isOwnDayDone';
import BadgeStamps from '@/modules/me/components/BadgeStamps/BadgeStamps';
import CardStepsLeft from '@/modules/me/components/CardStepsLeft/CardStepsLeft';
import OwnStatus from '@/modules/me/components/OwnStatus/OwnStatus';
import SupporterTier from '@/modules/me/components/SupporterTier/SupporterTier';
import type { OwnSupport } from '@/modules/me/data/ownCard';
import { ownCardQuery } from '@/modules/me/data/ownCard';
import { getCardSteps, getStepsLeft } from '@/modules/me/lib/cardSteps';
import ConDay from '@/modules/start/components/ConDay/ConDay';
import ConDayNumbers from '@/modules/start/components/ConDayNumbers/ConDayNumbers';
import type { LeadersAccess } from '@/modules/start/components/LeadersStart/LeadersStart';
import LeadersStart from '@/modules/start/components/LeadersStart/LeadersStart';
import NextShiftCard from '@/modules/start/components/NextShiftCard/NextShiftCard';
import type { UpcomingShift } from '@/modules/start/components/NextShiftCard/NextShiftCard';
import PlannedEvents from '@/modules/start/components/PlannedEvents/PlannedEvents';
import TodoCard from '@/modules/start/components/TodoCard/TodoCard';
import type { StartFrame } from '@/modules/start/data/start';
import { useStartFrame } from '@/modules/start/data/start';
import type { MembersWish } from '@/modules/surveys/data/surveys';

// How many days ahead a con makes a week busy for the yakuza.
const QUIET_WEEK_DAYS = 7;

// The most coming events "Op de planning" shows; "Alles" leads to the rest.
const MAX_PLANNED_EVENTS = 10;

// The member's first shift still to come over all their cons, or undefined without one.
const findFirstShift = (editions: LoadedConEdition[], now: Date): UpcomingShift | undefined => {
	let first: UpcomingShift | undefined;

	for (const edition of editions) {
		const shift = findNextOwnShift(edition, now);

		if (shift && (!first || shift.startsAt < first.shift.startsAt)) {
			first = {
				edition,
				shift,
			};
		}
	}

	return first;
};

// Whether the yakuza have a quiet week: no shift of their own to come and no con in the coming seven days.
const hasNothingThisWeek = (events: LoadedEvent[], upcoming: UpcomingShift | undefined, now: Date): boolean => {
	const weekEnd = now.getTime() + QUIET_WEEK_DAYS * MILLISECONDS_PER_DAY;
	const hasConThisWeek = events.some((loaded) => loaded.event.kind === 'con' && loaded.startsAt.getTime() < weekEnd);

	return !upcoming && !hasConThisWeek;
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

// Whether the member has a place on an event's list: a spot, an offered spot or the waiting list.
const isOwnEvent = (loaded: LoadedEvent): boolean => loaded.ownStatus !== undefined;

// Where "Ideeën uit de enquête" leads: the answers to the newest survey's open question, or else the survey's results.
// Undefined without a survey.
const findIdeasUrl = (wish: MembersWish | undefined): string | undefined => {
	if (wish?.openQuestionKey) {
		return buildSurveyAnswersUrl(wish.surveyId, wish.openQuestionKey);
	}

	if (wish) {
		return buildSurveyPageUrl(wish.surveyId);
	}

	return undefined;
};

// Who Start is for, which decides how it greets.
type StartViewer = {
	// Whether they may change "Evenementen": the event team's numbers on the cards, and their own greeting on a con day.
	canEditEvents: boolean;
	// Whether it is a member's Start (not the event team's, not a leader's): "Hoi" at every width, and how many events
	// they go to.
	isMember: boolean;
	// Whether the screen is a phone, where every Start greets with "Hoi".
	isPhone: boolean;
	// Whether it is the yakuza's quiet week (hasNothingThisWeek): then the greeting asks them to organise something.
	isQuietWeek: boolean;
};

// When the viewer is back at the stand on a later day of the con: "morgen weer om 10:00", "zondag weer om 12:00".
// Undefined when they have no shift left on a later day.
const formatBackAgain = (edition: LoadedConEdition, today: ConEditionDay, now: Date): string | undefined => {
	const shift = findNextOwnShift(edition, now);

	if (!shift || shift.day.id === today.id) {
		return undefined;
	}

	const when = countDaysBetween(today.day, shift.day.day) === 1 ? 'morgen' : formatDate(shift.day.date, 'weekday');

	return `${when} weer om ${formatDate(shift.startsAt, 'time')}`;
};

// When the con opens on its next day, from the start of its first block to the end of its last: "morgen open van 10:00
// tot 17:00". Undefined on its last day, or when that day has no blocks yet.
const formatNextOpening = (edition: LoadedConEdition, today: ConEditionDay): string | undefined => {
	const { days } = edition;
	const nextDay = days[days.findIndex((day) => day.id === today.id) + 1];
	const opensAt = nextDay?.blocks[0]?.startsAt;
	const closesAt = nextDay?.blocks.at(-1)?.endsAt;

	if (!nextDay || !opensAt || !closesAt) {
		return undefined;
	}

	const when = countDaysBetween(today.day, nextDay.day) === 1 ? 'morgen' : formatDate(nextDay.date, 'weekday');

	return `${when} open van ${formatDate(opensAt, 'time')} tot ${formatDate(closesAt, 'time')}`;
};

// The header on the page colour above the white panel: the title large, its facts as one line, and its buttons.
const buildHeroHeader = (title: string, facts: string[], actions?: HeaderAction[]): DashboardPageHeader => ({
	title,
	facts: facts.map((text) => ({ text })),
	actions,
	variant: 'hero',
});

// The header on a con day: luck while the day runs ("Succes vandaag, Daan!"); well done once the viewer's own shifts of
// the day are over ("Goed gedaan, Daan!"), with when they are back; and for the event team, once the doors have closed,
// that the day is done ("Dag 1 zit erop, Fleur"), with when the con opens next. While the day runs the line says which
// day of the con it is and when the doors open, or until when they are open; on a computer the event team, whose
// numbers say how long it is still open, reads where the stand is instead. The day runs from the start of its first
// block to the end of its last, as the con's numbers count it.
const getConDayHeader = (firstName: string, today: string, edition: LoadedConEdition, day: ConEditionDay, viewer: StartViewer, now: Date): DashboardPageHeader => {
	const dayNumber = edition.days.findIndex((item) => item.id === day.id) + 1;
	const isMultiDay = edition.days.length > 1;
	const opensAt = day.blocks[0]?.startsAt;
	const closesAt = day.blocks.at(-1)?.endsAt;
	const facts = [today];

	if (viewer.canEditEvents && closesAt && now >= closesAt) {
		const nextOpening = formatNextOpening(edition, day);

		if (nextOpening) {
			facts.push(nextOpening);
		}

		return buildHeroHeader(isMultiDay ? `Dag ${dayNumber} zit erop, ${firstName}` : `De dag zit erop, ${firstName}`, facts);
	}

	if (!viewer.canEditEvents && isOwnDayDone(edition, day, now)) {
		const backAgain = formatBackAgain(edition, day, now);

		if (backAgain) {
			facts.push(backAgain);
		}

		return buildHeroHeader(`Goed gedaan, ${firstName}!`, facts);
	}

	if (isMultiDay) {
		facts.push(`dag ${dayNumber} van ${edition.days.length}`);
	}

	const stand = [edition.loaded.event.place, edition.settings.stand && `stand ${edition.settings.stand}`].filter(Boolean).join(', ');

	if (!opensAt || !closesAt) {
		return buildHeroHeader(`Succes vandaag, ${firstName}!`, facts);
	}

	if (now < opensAt) {
		facts.push(`de deuren gaan om ${formatDate(opensAt, 'time')} open`);
	} else if (now >= closesAt) {
		facts.push(`dicht sinds ${formatDate(closesAt, 'time')}`);
	} else if (viewer.canEditEvents && !viewer.isPhone && stand) {
		facts.push(stand);
	} else {
		facts.push(`open tot ${formatDate(closesAt, 'time')}`);
	}

	return buildHeroHeader(`Succes vandaag, ${firstName}!`, facts);
};

// The buttons of the yakuza's quiet week: "Nieuw evenement" for whoever may plan events, and "Ideeën uit de enquête"
// once there is a survey.
const buildQuietWeekActions = (wish: MembersWish | undefined, canEditEvents: boolean): HeaderAction[] => {
	const actions: HeaderAction[] = [];
	const ideasUrl = findIdeasUrl(wish);

	if (canEditEvents) {
		actions.push({
			value: 'Nieuw evenement',
			variant: 'primary',
			url: PLAN_EVENT_URL,
		});
	}

	if (ideasUrl) {
		actions.push({
			value: 'Ideeën uit de enquête',
			variant: 'outline',
			url: ideasUrl,
		});
	}

	return actions;
};

// The header, on the page colour above the white panel: a greeting with today's date ("Donderdag 19 november"). A
// member is greeted with "Hoi" at every width, and once Start has loaded the line says how many coming events they have
// a place on; the others are greeted by the time of day with how many events are planned, kept short on a phone, and
// in the yakuza's quiet week asked to organise something, with the buttons for it. On a con day the con's own greeting
// (getConDayHeader). The name comes from the member's card once it has loaded, which follows a new name at once; the
// layout's only after reloading.
const getStartHeader = (name: string, frame: StartFrame | undefined, viewer: StartViewer, now: Date): DashboardPageHeader => {
	const today = formatDateTitle(now, 'weekdayDay');
	const firstName = getFirstName(name);

	if (frame?.conToday) {
		return getConDayHeader(firstName, today, frame.conToday.edition, frame.conToday.day, viewer, now);
	}

	const title = viewer.isMember || viewer.isPhone ? `Hoi ${firstName}` : `${getGreeting(now)}, ${firstName}`;
	const facts = [today];

	if (!frame) {
		return buildHeroHeader(title, facts);
	}

	if (viewer.isQuietWeek) {
		facts.push('geen con en geen shift voor jou. Zin om iets te organiseren?');

		return buildHeroHeader(title, facts, buildQuietWeekActions(frame.leaders.data?.wish, viewer.canEditEvents));
	}

	const ownEventCount = frame.events.filter(isOwnEvent).length;
	const eventCount = frame.events.length;

	if (viewer.isMember && ownEventCount > 0) {
		facts.push(ownEventCount === 1 ? 'je gaat naar 1 event' : `je gaat naar ${ownEventCount} events`);
	}

	if (!viewer.isMember && !viewer.isPhone && eventCount > 0) {
		facts.push(eventCount === 1 ? '1 event op de planning' : `${eventCount} events op de planning`);
	}

	return buildHeroHeader(title, facts);
};

// What a module opens, from its pages in the menu: "Pagina’s, posts, media en enquêtes". With read access only, the
// line says so first.
const formatModulePages = (module: DashboardModule): string => {
	const pages = module.pages.map((page, index) => (index === 0 ? page.label : page.label.toLowerCase()));
	const list = formatList(pages);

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
			}}
		>
			<Card title="Nieuw voor jou">
				<ul>
					{items.map((module) => (
						<ListItem
							key={module.url}
							title={module.label}
							sub={formatModulePages(module)}
							mark={{ icon: module.icon }}
							url={module.url}
							trailingIcon="arrow-right"
						/>
					))}
				</ul>
			</Card>
		</Column>
	</Columns>
);

type MemberStatusRowProps = {
	// What the member gave on Ko-fi, for "Supporter". Defaults to none while their card has not loaded, or when it
	// failed, which "Je status" beside it says.
	support?: OwnSupport;
};

// The member's status, supporter tier and badges, side by side on a computer and under each other on a tablet; on a
// phone only their status.
const MemberStatusRow = ({ support }: MemberStatusRowProps) => (
	<Columns className="start-own">
		<Column
			span={{
				default: 12,
				desktop: 4,
			}}
		>
			<OwnStatus />
		</Column>
		<Column
			span={{
				default: 12,
				desktop: 4,
			}}
			className="is-hidden"
		>
			{support && (
				<SupporterTier
					support={support}
					layout="row"
				/>
			)}
		</Column>
		<Column
			span={{
				default: 12,
				desktop: 4,
			}}
			className="is-hidden"
		>
			<BadgeStamps layout="row" />
		</Column>
	</Columns>
);

type OwnStartProps = {
	// The member's next shift. Defaults to none.
	upcoming?: UpcomingShift;
	// The moment the page shows.
	now: Date;
	// What the member gave on Ko-fi, for "Supporter" (MemberStatusRow). Defaults to none.
	support?: OwnSupport;
};

// The panel of a member and of the event team: with a shift coming, that shift beside what to do before it ("Te
// doen"); otherwise their status, supporter tier and badges, with "Te doen" under them when something waits.
const OwnStart = ({
	upcoming,
	now,
	support,
}: OwnStartProps) => {
	if (upcoming) {
		return (
			<Columns className="start-own">
				<Column
					span={{
						default: 12,
						desktop: 4,
					}}
				>
					<NextShiftCard
						upcoming={upcoming}
						now={now}
					/>
				</Column>
				<Column
					span={{
						default: 12,
						desktop: 8,
					}}
				>
					<TodoCard edition={upcoming.edition} />
				</Column>
			</Columns>
		);
	}

	return (
		<>
			<MemberStatusRow support={support} />
			<TodoCard />
		</>
	);
};

// Everyone is greeted on the page colour with what is planned under the greeting, the event team's numbers on the
// cards for whoever plans events (edit access to "Evenementen"), otherwise the member's own events first. In the
// panel a member and the event team see their next shift and "Te doen", or their status; with access to "Leden" (the
// yakuza) and to "Berichten" (the Oyabun) the panel is LeadersStart: what they can arrange. On the con day itself the
// event team sees the con's numbers under the greeting, and the day is the panel (ConDay). The events and cons come from the same queries as "Evenementen", so the numbers agree.
const StartPage = () => {
	const dashboard = useDashboard();
	const { modules, own } = dashboard;
	// On a phone Start greets with "Hoi" and keeps its words short. The dashboard draws a page only in the browser, once
	// it knows who is signed in, so the width is known at the first render.
	const isPhone = useMediaQuery(PHONE_QUERY);
	// Which parts show follows the access that my_access() gives per module, never a rank name. Access to "Leden" makes
	// the yakuza's version; "Berichten › Formulieren", which only the Oyabun opens, the Oyabun's. That is the page, not
	// the module: whoever may hold a mailbox, and every web developer, opens "Berichten" without "Formulieren". The
	// database still decides what each part may read.
	const canOpenMembers = getModuleAccess(modules, 'members') !== 'none';
	const leadersAccess: LeadersAccess | undefined = canOpenMembers
		? {
			canOpenMembers,
			canOpenMoney: getModuleAccess(modules, 'money') !== 'none',
			canOpenMessages: !isClosedToViewer(dashboard, FORMS_URL),
			canOpenContent: getModuleAccess(modules, 'content') !== 'none',
		}
		: undefined;
	const frame = useStartFrame(own, leadersAccess);
	// The card "Jij" shows, which "Je status" reads too, for the name in the header and the member's "Supporter".
	const ownCard = useQuery(ownCardQuery(own));
	const isInTeam = own.teamGroup !== undefined;
	// The steps of their card a member still has to do; none while the card loads.
	const stepsLeft = ownCard.data ? getStepsLeft(isInTeam, ownCard.data.answeredSteps) : [];
	const now = new Date();
	// Whoever may change "Evenementen" plans events, so sees the drafts and the numbers.
	const canEditEvents = hasEditAccess(modules, 'events');
	const upcoming = frame.data && findFirstShift(frame.data.editions, now);
	const isYakuza = leadersAccess !== undefined && !leadersAccess.canOpenMessages;
	const viewer: StartViewer = {
		canEditEvents,
		isMember: !leadersAccess && !canEditEvents,
		isPhone,
		isQuietWeek: isYakuza && frame.data !== undefined && hasNothingThisWeek(frame.data.events, upcoming, now),
	};
	const header = getStartHeader(ownCard.data?.name ?? own.name, frame.data, viewer, now);

	// What stands on the page colour under the greeting: on a con day the con's numbers for the event team; on any other
	// day first the steps of their card still to do, then what is planned, the event team's in date order with their
	// numbers, a member's with their own events first and their shift on a con of theirs.
	const renderBand = ({ events, editions, conToday }: StartFrame) => {
		if (conToday && canEditEvents) {
			return (
				<ConDayNumbers
					edition={conToday.edition}
					today={conToday.day}
					scans={conToday.scans}
					isPhone={isPhone}
					now={now}
				/>
			);
		}

		if (conToday) {
			return null;
		}

		const ownEvents = canEditEvents ? [] : events.filter(isOwnEvent);
		const otherEvents = events.filter((loaded) => !ownEvents.includes(loaded));
		const plannedEvents = [...ownEvents, ...otherEvents].slice(0, MAX_PLANNED_EVENTS);

		return (
			<>
				{stepsLeft.length > 0 && (
					<CardStepsLeft
						items={stepsLeft}
						count={getCardSteps(isInTeam).length}
					/>
				)}
				<PlannedEvents
					items={plannedEvents.map((loaded) => {
						const edition = editions.find((item) => item.loaded.event.id === loaded.event.id);

						return toEventCard(loaded, now, {
							isEventTeam: canEditEvents,
							ownShift: edition && findNextOwnShift(edition, now),
						});
					})}
				/>
			</>
		);
	};

	return (
		<div className="start">
			<DashboardPage
				{...header}
				query={frame}
				failedText="Start is niet geladen."
				heroContent={renderBand}
			>
				{({ events, conToday, newModuleKeys, leaders }) => {
					// On a con day the shift is the page.
					if (conToday) {
						return (
							<ConDay
								edition={conToday.edition}
								today={conToday.day}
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
								<QueryContent
									query={leaders}
									failedText="Start is niet geladen."
								>
									{(data) => (
										<LeadersStart
											access={leadersAccess}
											data={data}
											events={events}
											upcoming={upcoming}
											now={now}
											canEditEvents={canEditEvents}
											isQuietWeek={viewer.isQuietWeek}
											isPhone={isPhone}
										/>
									)}
								</QueryContent>
							)}
							{!leadersAccess && (
								<OwnStart
									upcoming={upcoming}
									now={now}
									support={ownCard.data?.support}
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

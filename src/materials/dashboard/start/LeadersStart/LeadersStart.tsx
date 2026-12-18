// LeadersStart is the white sheet of "Start" for the yakuza and the Oyabun, under the band with the greeting and "Op de
// planning" (StartPage): what they can arrange, each part a heading over plain rows on a cream surface. Which version
// shows follows the access per module (StartPage), never a rank name. Start loads what its parts show together with the
// rest of its first screen (useLeadersStart) and passes it in as `data`.

import type { LoadedEvent } from '@/data/events/events';
import type { ClaimRow } from '@/data/money/claims';
import type { MoneyPerson } from '@/data/money/moneyPeople';
import type { LeadersStartData } from '@/data/start/leadersStart';
import type { MembersWish } from '@/data/surveys/surveys';
import { useDashboard } from '@/hooks/useDashboard';
import { buildEventPageUrl, PLAN_EVENT_URL } from '@/lib/events/buildEventUrls';
import { formatDate, formatWhen } from '@/lib/formatDates';
import { formatEuros } from '@/lib/formatEuros';
import { OWN_CLAIMS_URL } from '@/lib/me/buildOwnUrls';
import { MEMBERS_URL } from '@/lib/members/buildMemberUrls';
import { FORMS_URL } from '@/lib/messages/buildMessageUrls';
import { TOPICS } from '@/lib/messages/messageTopics';
import type { MessageTopic } from '@/lib/messages/messageTopics';
import { CLAIMS_URL } from '@/lib/money/buildMoneyUrls';
import { CLAIM_STATUSES } from '@/lib/money/claimStatuses';
import { buildSurveyPageUrl } from '@/lib/surveys/buildSurveyUrls';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import ListItem from '@/materials/basics/ListItem/ListItem';
import type { TagProps } from '@/materials/basics/Tag/Tag';
import Card from '@/materials/components/Card/Card';
import AnswerBars from '@/materials/dashboard/AnswerBars/AnswerBars';
import type { AnswerBar } from '@/materials/dashboard/AnswerBars/AnswerBars';
import NumberTile from '@/materials/dashboard/NumberTile/NumberTile';
import type { NumberTileProps } from '@/materials/dashboard/NumberTile/NumberTile';
import PeopleList from '@/materials/dashboard/PeopleList/PeopleList';
import NextShiftCard from '@/materials/dashboard/start/NextShiftCard/NextShiftCard';
import type { UpcomingShift } from '@/materials/dashboard/start/NextShiftCard/NextShiftCard';

// How many rows the lists on "Start" show; the rest is one click away.
const LIST_LENGTH = 3;

const NUMBER_FORMAT = new Intl.NumberFormat('nl-NL');

type QuickLinksCardProps = {
	// The number of members, for the row "Leden".
	memberCount: number;
	// Whether the second row is "Nieuw evenement" instead of "Leden": for whoever may plan events, except in a quiet
	// week, when that button stands in the band.
	canPlanEvent: boolean;
	// Opens the search (⌘K), for "Een lid zoeken".
	onSearchMember: () => void;
};

// "Snel naar": "Een lid zoeken", which opens the dashboard's search, then "Nieuw evenement" or "Leden" with how many
// there are.
const QuickLinksCard = ({
	memberCount,
	canPlanEvent,
	onSearchMember,
}: QuickLinksCardProps) => (
	<Card
		variant="inset"
		title="Snel naar"
		className="leaders-start-list"
	>
		<ListItem
			title="Een lid zoeken"
			sub="Op naam of Discord-naam"
			value="⌘K"
			trailingIcon="chevron-right"
			onClick={onSearchMember}
		/>
		{canPlanEvent && (
			<ListItem
				title="Nieuw evenement"
				sub="Meetup of online"
				trailingIcon="chevron-right"
				url={PLAN_EVENT_URL}
			/>
		)}
		{!canPlanEvent && (
			<ListItem
				title="Leden"
				sub="Iedereen bij DAC"
				value={NUMBER_FORMAT.format(memberCount)}
				trailingIcon="chevron-right"
				url={MEMBERS_URL}
			/>
		)}
	</Card>
);

// One of the member's own things: a declaration on its way, or a coming event they host a part of.
export type OwnThing =
	| { kind: 'claim'; claim: ClaimRow }
	| { kind: 'host'; event: LoadedEvent; time: string };

// Where a hosted event stands: "Live" once it is published, otherwise "Concept".
const buildHostTag = (event: LoadedEvent): TagProps => {
	if (event.event.status === 'published') {
		return {
			value: 'Live',
			tone: 'good',
		};
	}

	return {
		value: 'Concept',
		tone: 'expired',
	};
};

type OwnThingsCardProps = {
	// The member's declarations on their way and the events they host a part of.
	items: OwnThing[];
};

// "Van jou": the member's own things, each with where it stands.
const OwnThingsCard = ({ items }: OwnThingsCardProps) => (
	<Card
		variant="inset"
		title="Van jou"
		link={{
			value: 'Jij',
			url: OWN_CLAIMS_URL,
		}}
		className="leaders-start-list"
	>
		{items.length === 0 && <p className="body is-small leaders-start-empty">Niets dat op je wacht.</p>}
		{items.map((thing) => {
			if (thing.kind === 'claim') {
				const status = CLAIM_STATUSES[thing.claim.status];

				return (
					<ListItem
						key={`claim-${thing.claim.id}`}
						title={thing.claim.description}
						sub={`Declaratie · ${formatEuros(thing.claim.amount_cents)}`}
						tag={{
							value: status.label,
							tone: status.tone,
						}}
						trailingIcon="chevron-right"
						url={OWN_CLAIMS_URL}
					/>
				);
			}

			return (
				<ListItem
					key={`host-${thing.event.event.id}`}
					title={thing.event.event.name}
					sub={`Jij bent host · ${formatDate(thing.event.startsAt, 'weekday')} ${thing.time}`}
					tag={buildHostTag(thing.event)}
					trailingIcon="chevron-right"
					url={buildEventPageUrl(thing.event.event.id)}
				/>
			);
		})}
	</Card>
);

// The most picked choices of a question, highest first, as many as Start shows.
const findTopChoices = (wish: MembersWish): AnswerBar[] => {
	const bars = wish.choices.map((label, place) => ({
		label,
		count: wish.counts[place] ?? 0,
	}));

	return bars.toSorted((first, second) => second.count - first.count).slice(0, LIST_LENGTH);
};

type MembersWishCardProps = {
	// The first choice question of the newest survey, with its numbers.
	wish: MembersWish;
};

// "Wat leden willen": the three most picked choices of the newest survey's first choice question, as bars, in a quiet
// week, when the band asks the yakuza to organise something.
const MembersWishCard = ({ wish }: MembersWishCardProps) => (
	<Card
		variant="inset"
		title="Wat leden willen"
		link={{
			value: 'Resultaten',
			url: buildSurveyPageUrl(wish.surveyId),
		}}
	>
		<AnswerBars
			items={findTopChoices(wish)}
			total={wish.answered}
		/>
		<p className="body is-small leaders-start-note">
			{`Uit de enquête ${wish.surveyTitle} · ${NUMBER_FORMAT.format(wish.responses)} antwoorden`}
		</p>
	</Card>
);

// The tile of the next event: its day ("Za 21 nov", shorter on a phone), and its name with the gaps in its roster (not
// on a phone).
const buildNextEventTile = (nextEvent: LoadedEvent | undefined, isPhone: boolean): NumberTileProps => {
	const label = isPhone ? 'Volgende' : 'Volgende evenement';

	if (!nextEvent) {
		return {
			label,
			value: '–',
			context: 'Niets gepland',
		};
	}

	const day = formatDate(nextEvent.startsAt, isPhone ? 'shortDay' : 'shortWeekdayShortDay');
	const gaps = nextEvent.conCounts?.gaps;
	const gapsWord = gaps === 1 ? 'gat' : 'gaten';

	return {
		label,
		value: `${day.charAt(0).toUpperCase()}${day.slice(1)}`,
		context: [
			nextEvent.event.name,
			!isPhone && gaps && `${gaps} ${gapsWord}`,
		].filter(Boolean).join(' · '),
	};
};

// The Oyabun's four numbers, in the order they stand: "Leden", "Volgende evenement", "Declaraties" and "Berichten" on a
// computer, with "Volgende" last on a phone, where they stand two by two. On a phone the words are shorter: "+3" instead
// of "+3 deze maand", "Te betalen" instead of "Te betalen · samen € 112,40", and no "Help mee".
const buildOyabunNumbers = (data: LeadersStartData, events: LoadedEvent[], isPhone: boolean): NumberTileProps[] => {
	const claims = data.claimsToPay ?? [];
	const forms = data.newForms ?? [];
	const helpOutCount = forms.filter((form) => form.topic === 'help_mee').length;
	const newMembers = `+${NUMBER_FORMAT.format(data.newMembersThisMonth ?? 0)}`;
	let claimsTotal = 0;
	let claimsContext = 'Niets te betalen';

	for (const { claim } of claims) {
		claimsTotal += claim.amount_cents;
	}

	if (claims.length > 0) {
		claimsContext = isPhone ? 'Te betalen' : `Te betalen · samen ${formatEuros(claimsTotal)}`;
	}

	const members: NumberTileProps = {
		label: 'Leden',
		value: NUMBER_FORMAT.format(data.memberCount ?? 0),
		change: data.newMembersThisMonth
			? {
				value: isPhone ? newMembers : `${newMembers} deze maand`,
				tone: 'good',
			}
			: undefined,
	};
	const nextEvent = buildNextEventTile(events[0], isPhone);
	const claimsTile: NumberTileProps = {
		label: 'Declaraties',
		value: NUMBER_FORMAT.format(claims.length),
		context: claimsContext,
	};
	const messages: NumberTileProps = {
		label: 'Berichten',
		value: NUMBER_FORMAT.format(forms.length),
		context: helpOutCount > 0 && !isPhone ? `Nieuw · ${helpOutCount} voor Help mee` : 'Nieuw',
	};

	return isPhone ? [members, claimsTile, messages, nextEvent] : [members, nextEvent, claimsTile, messages];
};

// A form from the site that is not read yet and still in the inbox.
export type NewForm = {
	id: number;
	name: string;
	message: string;
	topic: MessageTopic;
	created_at: string;
};

type NewMessagesCardProps = {
	// The forms not read yet, newest first.
	items: NewForm[];
};

// "Berichten": the newest forms not read yet, each with what they ask, its topic and who sent it, and when.
const NewMessagesCard = ({ items }: NewMessagesCardProps) => (
	<Card
		variant="inset"
		title="Berichten"
		link={{
			value: 'Berichten',
			url: FORMS_URL,
		}}
		className="leaders-start-list"
	>
		{items.length === 0 && <p className="body is-small leaders-start-empty">Geen nieuwe berichten.</p>}
		{items.slice(0, LIST_LENGTH).map((form) => (
			<ListItem
				key={form.id}
				title={form.message}
				sub={`${TOPICS.find((topic) => topic.value === form.topic)?.label ?? ''} · ${form.name}`}
				value={formatWhen(form.created_at, 'time')}
				trailingIcon="chevron-right"
				url={`${FORMS_URL}?id=${form.id}`}
			/>
		))}
	</Card>
);

// A declaration waiting to be paid, with who asked for it and where it was for.
export type ClaimToPay = {
	claim: ClaimRow;
	person?: MoneyPerson;
	// The event it was for ("Dutch Comic Con winter"), or "Algemeen".
	group: string;
};

type ClaimsToPayCardProps = {
	// The declarations approved and waiting to be paid.
	items: ClaimToPay[];
};

// "Declaraties": the first declarations waiting to be paid, each with who paid, what for and how much.
const ClaimsToPayCard = ({ items }: ClaimsToPayCardProps) => (
	<Card
		variant="inset"
		title="Declaraties"
		link={{
			value: 'Declaraties',
			url: CLAIMS_URL,
		}}
	>
		{items.length === 0 && <p className="body is-small leaders-start-note">Er wacht niets op betaling.</p>}
		{items.length > 0 && (
			<PeopleList
				items={items.slice(0, LIST_LENGTH).map(({ claim, person, group }) => ({
					key: String(claim.id),
					avatar: {
						src: person?.avatarUrl,
						name: person?.name,
					},
					name: person?.name ?? 'Onbekend',
					sub: `${claim.description} · ${group}`,
					value: formatEuros(claim.amount_cents),
					url: CLAIMS_URL,
				}))}
			/>
		)}
	</Card>
);

type OyabunStartProps = {
	// What the parts show (useLeadersStart).
	data: LeadersStartData;
	// The coming events, in the order they happen, for the next one.
	events: LoadedEvent[];
	// Whether the screen is a phone: shorter words in the numbers, and no declarations, which wait for a computer.
	isPhone: boolean;
};

// The Oyabun's sheet: four numbers on top, then the declarations to pay beside the new messages. It shows no shift: the
// Oyabun's shift is on the con day itself and under "Evenementen".
const OyabunStart = ({
	data,
	events,
	isPhone,
}: OyabunStartProps) => (
	<Columns className="leaders-start">
		{buildOyabunNumbers(data, events, isPhone).map((tile) => (
			<Column
				key={tile.label}
				span={{
					default: 6,
					desktop: 3,
				}}
			>
				<NumberTile {...tile} />
			</Column>
		))}
		{!isPhone && (
			<Column
				span={{
					default: 12,
					desktop: 8,
				}}
			>
				<ClaimsToPayCard items={data.claimsToPay ?? []} />
			</Column>
		)}
		<Column
			span={{
				default: 12,
				desktop: 4,
			}}
		>
			<NewMessagesCard items={data.newForms ?? []} />
		</Column>
	</Columns>
);

type YakuzaStartProps = {
	// What the parts show (useLeadersStart).
	data: LeadersStartData;
	// The member's next shift. Defaults to none.
	upcoming?: UpcomingShift;
	// The moment the page shows.
	now: Date;
	// Whether the viewer has edit access to "Evenementen": then "Snel naar" offers "Nieuw evenement".
	canEditEvents: boolean;
	// Whether it is a quiet week, without a con or a shift (StartPage): then the band asks to organise something, and the
	// sheet shows what members want.
	isQuietWeek: boolean;
	// Opens the search (⌘K), for "Een lid zoeken" in "Snel naar".
	onSearchMember: () => void;
};

// The yakuza's sheet: their next shift, their own things ("Van jou") and quick ways in ("Snel naar"), side by side on a
// computer and one under the other below it. In a quiet week what members want according to the newest survey comes
// first, beside "Snel naar" with "Leden", and "Van jou" under it.
const YakuzaStart = ({
	data,
	upcoming,
	now,
	canEditEvents,
	isQuietWeek,
	onSearchMember,
}: YakuzaStartProps) => {
	if (isQuietWeek) {
		return (
			<Columns className="leaders-start">
				{data.wish && (
					<Column
						span={{
							default: 12,
							desktop: 8,
						}}
					>
						<MembersWishCard wish={data.wish} />
					</Column>
				)}
				<Column
					span={{
						default: 12,
						desktop: 4,
					}}
				>
					<QuickLinksCard
						memberCount={data.memberCount ?? 0}
						canPlanEvent={false}
						onSearchMember={onSearchMember}
					/>
				</Column>
				<Column
					span={{
						default: 12,
						desktop: 4,
					}}
				>
					<OwnThingsCard items={data.ownThings} />
				</Column>
			</Columns>
		);
	}

	return (
		<Columns className="leaders-start">
			{upcoming && (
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
			)}
			<Column
				span={{
					default: 12,
					desktop: 4,
				}}
			>
				<OwnThingsCard items={data.ownThings} />
			</Column>
			<Column
				span={{
					default: 12,
					desktop: 4,
				}}
			>
				<QuickLinksCard
					memberCount={data.memberCount ?? 0}
					canPlanEvent={canEditEvents}
					onSearchMember={onSearchMember}
				/>
			</Column>
		</Columns>
	);
};

// Which modules the member may open, from my_access().
export type LeadersAccess = {
	canOpenMembers: boolean;
	canOpenMoney: boolean;
	canOpenMessages: boolean;
	canOpenContent: boolean;
};

export type LeadersStartProps = {
	// Which modules the viewer may open: access to "Berichten › Formulieren" (canOpenMessages), which only the Oyabun has,
	// makes the version with the four numbers.
	access: LeadersAccess;
	// What the parts show (useLeadersStart): a part without access to its module is undefined.
	data: LeadersStartData;
	// The coming events, in the order they happen, for the Oyabun's next event.
	events: LoadedEvent[];
	// The member's next shift, for the yakuza. Defaults to none.
	upcoming?: UpcomingShift;
	// The moment the page shows.
	now: Date;
	// Whether the viewer has edit access to "Evenementen": then "Nieuw evenement" shows.
	canEditEvents: boolean;
	// Whether it is a quiet week for the yakuza, without a con or a shift (StartPage).
	isQuietWeek: boolean;
	// Whether the screen is a phone, where the Oyabun's numbers use shorter words ("Te betalen" instead of "Te betalen ·
	// samen € 112,40") and the declarations stay away.
	isPhone: boolean;
};

const LeadersStart = ({
	access,
	data,
	events,
	upcoming,
	now,
	canEditEvents,
	isQuietWeek,
	isPhone,
}: LeadersStartProps) => {
	const { openSearch } = useDashboard();

	if (access.canOpenMessages) {
		return (
			<OyabunStart
				data={data}
				events={events}
				isPhone={isPhone}
			/>
		);
	}

	return (
		<YakuzaStart
			data={data}
			upcoming={upcoming}
			now={now}
			canEditEvents={canEditEvents}
			isQuietWeek={isQuietWeek}
			onSearchMember={openSearch}
		/>
	);
};

export default LeadersStart;

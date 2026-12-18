// EventPreview is the side of the event form: how the event will look in the agenda while it is being filled in (the
// photo, the date in words above the name, where, the short description and "Goed om te weten"; for a con the
// con-ticket note and its blocks per day), then what is still needed before it can be published.

import { getStoredAgeNote, getStoredContribution } from '@/data/events/eventDraft';
import type { EventDraft } from '@/data/events/eventDraft';
import { getEventPlaceholder } from '@/lib/events/eventKinds';
import { formatContribution } from '@/lib/events/formatContribution';
import { formatDate, formatWeekdaysWithMonth, parseDutchDateTime } from '@/lib/formatDates';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Media from '@/materials/basics/Media/Media';
import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';
import PhotoPlaceholder from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';
import { countBlocksInDay } from '@/materials/dashboard/events/ConPlanning/ConPlanning';
import type { ConDraft } from '@/materials/dashboard/events/ConPlanning/ConPlanning';
import EventPublishChecklist from '@/materials/dashboard/events/EventPublishChecklist/EventPublishChecklist';

// What is still missing before the event can be published.
export type MissingEventFields = {
	// The name, the date, the time or the place.
	whenAndWhere: boolean;
	// The photo, for a meetup or a con (an online event needs none).
	photo: boolean;
};

export type EventPreviewProps = {
	// The form as it is filled in now, with a con's dates and times taken from its days.
	draft: EventDraft;
	// A con's part of the form: its days with their blocks, and whether visitors need their own con ticket. Only read for
	// a con.
	conDraft: ConDraft;
	// What is still missing before it can be published, under "Nog nodig om te publiceren". Defaults to none: the list is
	// left out, for an event that is published and for the steps of a new edition, which say it themselves.
	missing?: MissingEventFields;
	// Shows the blocks of each day of a con under the card. Defaults to true.
	hasBlocks?: boolean;
};

// One day of a con in the preview: its short weekday ("Vr") and how many blocks it gets.
type EventPreviewDay = {
	// A key that stays the same for the day: its date.
	key: string;
	// The short weekday ("Vr").
	weekday: string;
	// How many blocks the day gets.
	blocks: number;
};

// A con's days for the preview: each day that has a date, with its short weekday and its number of blocks.
const buildPreviewDays = (conDraft: ConDraft): EventPreviewDay[] => {
	const datedDays = conDraft.days.filter((day) => day.day);

	return datedDays.map((day) => ({
		key: day.day,
		weekday: formatDate(day.day, 'shortWeekday'),
		blocks: countBlocksInDay(day, conDraft.blockMinutes),
	}));
};

// The days of a con in words, or that they are still to choose.
const formatConDays = ({ days }: ConDraft): string => {
	const datedDays = days.filter((day) => day.day).map((day) => `${day.day}T12:00:00Z`).toSorted();
	const first = datedDays[0];
	const last = datedDays.at(-1);

	return first && last ? formatWeekdaysWithMonth(first, last) : 'Nog geen datum';
};

// One line under "Goed om te weten", with its icon.
type GoodToKnowLine = {
	// The icon before the line.
	icon: IconName;
	// The words.
	text: string;
};

// The lines under "Goed om te weten" that are filled in: what to bring, the age, what it costs.
const buildGoodToKnow = (bringAlong: string, ageNote: string, contribution: string): GoodToKnowLine[] => {
	const lines: GoodToKnowLine[] = [
		{
			icon: 'ticket',
			text: bringAlong.trim(),
		},
		{
			icon: 'user',
			text: ageNote.trim(),
		},
		{
			icon: 'euro',
			text: contribution.trim(),
		},
	];

	return lines.filter((line) => line.text);
};

type ConDaysPreviewProps = {
	// The con's days, each with its blocks.
	items: EventPreviewDay[];
	// Whether the event team fills the roster, instead of the staff choosing its own blocks.
	isTeamFillingRoster: boolean;
};

// "Het rooster" under a con's preview: per day a small bar per block and how many there are.
const ConDaysPreview = ({
	items,
	isTeamFillingRoster,
}: ConDaysPreviewProps) => (
	<section className="event-preview-roster">
		<p className="body is-caption event-preview-roster-label">Het rooster</p>
		<ul className="event-preview-roster-list">
			{items.map((day) => (
				<li
					key={day.key}
					className="event-preview-roster-row"
				>
					<span className="body is-small event-preview-roster-day">{day.weekday}</span>
					<span
						className="event-preview-roster-blocks"
						aria-hidden="true"
					>
						{Array.from({ length: day.blocks }, (_, index) => (
							<span
								key={index}
								className="event-preview-roster-block"
							/>
						))}
					</span>
					<span className="body is-caption event-preview-roster-count">{day.blocks === 1 ? '1 blok' : `${day.blocks} blokken`}</span>
				</li>
			))}
		</ul>
		<p className="body is-caption event-preview-roster-note">
			{`Na het publiceren krijgt de staff een melding en ${isTeamFillingRoster ? 'geeft door wanneer ze kunnen' : 'kiest zelf blokken'}.`}
		</p>
	</section>
);

const EventPreview = ({
	draft,
	conDraft,
	missing,
	hasBlocks = true,
}: EventPreviewProps) => {
	const { kind } = draft;
	const isCon = kind === 'con';
	const startsAt = draft.date ? parseDutchDateTime(`${draft.date}T${draft.startTime || '00:00'}`) : undefined;
	// The start time as the site writes it ("9:30"), once the day is filled in too.
	const startTime = startsAt && draft.startTime ? formatDate(startsAt, 'time') : '';
	const startDay = startsAt ? formatDate(startsAt, 'weekdayDay') : '';
	// "Zondag 6 december · 14:30", or the days of a con: "za 11 – zo 12 december".
	const when = isCon
		? formatConDays(conDraft)
		: [startDay.charAt(0).toUpperCase() + startDay.slice(1), startTime].filter(Boolean).join(' · ');
	const limit = draft.hasLimit ? draft.limit : null;
	const where = [
		draft.place,
		isCon && conDraft.stand ? `stand ${conDraft.stand}` : '',
		limit !== null && !isCon ? `${limit} plekken` : '',
	].filter(Boolean).join(' · ');
	// What it costs, as the site will show it once saved; nothing while no contribution is filled in.
	const stored = getStoredContribution(draft);
	const goodToKnow = buildGoodToKnow(draft.bringAlong, getStoredAgeNote(draft) ?? '', stored.contribution ? formatContribution(stored.contribution, stored.contribution_cents) : '');
	const days = isCon && hasBlocks ? buildPreviewDays(conDraft) : [];

	return (
		<Card
			variant="filled"
			className="event-preview"
		>
			<p className="body is-caption event-preview-caption">{isCon ? 'Zo staat het in de agenda' : 'Zo staat het op de site'}</p>

			<article className="event-preview-card">
				{draft.photo?.previewUrl ? (
					<Media
						src={draft.photo.previewUrl}
						alt=""
						ratio="16by10"
					/>
				) : (
					<PhotoPlaceholder
						name={getEventPlaceholder(kind)}
						ratio="16by10"
					/>
				)}

				<div className="event-preview-head">
					{when && <p className="body is-caption event-preview-when">{when}</p>}
					<Title
						value={draft.name.trim() || 'Naam van het evenement'}
						size={4}
						element="p"
					/>
					{where && <p className="body is-small event-preview-where">{where}</p>}
				</div>

				{draft.shortDescription.trim() && <p className="body is-small event-preview-description">{draft.shortDescription}</p>}

				{isCon && conDraft.isConTicketNeeded && (
					<p className="body is-small event-preview-note">
						<Icon name="ticket" />
						Neem je eigen conticket mee.
					</p>
				)}

				{goodToKnow.length > 0 && (
					<div className="event-preview-facts">
						<p className="body is-small event-preview-facts-label">Goed om te weten</p>
						<ul className="event-preview-facts-list">
							{goodToKnow.map((fact) => (
								<li
									key={fact.icon}
									className="body is-small event-preview-fact"
								>
									<Icon name={fact.icon} />
									{fact.text}
								</li>
							))}
						</ul>
					</div>
				)}
			</article>

			{days.length > 0 && (
				<ConDaysPreview
					items={days}
					isTeamFillingRoster={conDraft.isTeamFillingRoster}
				/>
			)}

			{missing && (
				<EventPublishChecklist
					kind={kind}
					hasWhenAndWhere={!missing.whenAndWhere}
					hasPhoto={!missing.photo}
					photoName={draft.photo?.file?.name ?? (draft.photo ? 'De huidige foto' : undefined)}
					layout="list"
				/>
			)}
		</Card>
	);
};

export default EventPreview;

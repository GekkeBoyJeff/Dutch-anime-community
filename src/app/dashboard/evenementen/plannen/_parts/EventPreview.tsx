import DateTile from '@/materials/basics/DateTile/DateTile';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Media from '@/materials/basics/Media/Media';
import Title from '@/materials/basics/Title/Title';
import PhotoPlaceholder from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';
import type { Database } from '@/types/database.types';

import PublishChecklist from '../../_parts/PublishChecklist';

// The side of the event form: how the event will look in the agenda while it is being filled in (the photo, a
// DateTile, the name with where and when, the short description and "Goed om te weten"; for a con the con-ticket note
// and its blocks per day), then what is still needed before it can be published.

type EventKind = Database['public']['Enums']['event_kind'];

// One day of a con in the preview: its short weekday ("Vr") and how many blocks it gets.
type PreviewDay = {
	key: string;
	weekday: string;
	blocks: number;
};

type EventPreviewProps = {
	// The kind: online and a meetup show where and at what time, a con the days it runs.
	kind: EventKind;
	// The name; while it is empty the preview says "Naam van het evenement".
	name: string;
	// The line for lists, under the name. Left out while empty.
	shortDescription: string;
	// The picked photo. Defaults to none: then the placeholder for the kind shows (a TV for online, else Amelia).
	photoUrl?: string;
	// The first day, once a date is chosen. Defaults to none: then there is no DateTile.
	startsAt?: Date;
	// For a con: the last day, for "vr t/m zo". Defaults to none.
	endsAt?: Date;
	// The start time as the time field writes it ("14:30"), or empty.
	startTime: string;
	// Where it is, as everyone sees it, or empty.
	place: string;
	// The number of spots, or null without a limit.
	limit: number | null;
	// "Goed om te weten": what it costs. Left out while empty.
	contribution: string;
	// "Goed om te weten": what to bring. Left out while empty.
	bringAlong: string;
	// "Goed om te weten": for which ages. Left out while empty.
	ageNote: string;
	// For a con: whether visitors need their own con ticket.
	isConTicketNeeded: boolean;
	// For a con: its days with their blocks. Empty for any other kind.
	days: PreviewDay[];
	// Whether it is published already; then "Nog nodig om te publiceren" is left out.
	isPublished: boolean;
	// Whether the name, the date or the place is still missing.
	isMissingWhenAndWhere: boolean;
	// Whether the photo is still missing (an online event needs none).
	isMissingPhoto: boolean;
	// The file name of the photo, under "Een foto" once there is one. Defaults to none.
	photoName?: string;
};

const SHORT_WEEKDAY_FORMAT = new Intl.DateTimeFormat('nl-NL', { weekday: 'short' });
const SHORT_MONTH_FORMAT = new Intl.DateTimeFormat('nl-NL', { month: 'short' });

// "za en zo" for two days, "vr t/m zo" for more, as the lists write the days of a con.
const formatConDays = (startsAt: Date, endsAt: Date): string => {
	const dayCount = Math.round((endsAt.getTime() - startsAt.getTime()) / (24 * 60 * 60 * 1000));
	const joiner = dayCount > 1 ? 't/m' : 'en';

	return `${SHORT_WEEKDAY_FORMAT.format(startsAt)} ${joiner} ${SHORT_WEEKDAY_FORMAT.format(endsAt)}`;
};

const EventPreview = ({
	kind,
	name,
	shortDescription,
	photoUrl,
	startsAt,
	endsAt,
	startTime,
	place,
	limit,
	contribution,
	bringAlong,
	ageNote,
	isConTicketNeeded,
	days,
	isPublished,
	isMissingWhenAndWhere,
	isMissingPhoto,
	photoName,
}: EventPreviewProps) => {
	const isCon = kind === 'con';
	// Without a photo the event shows the placeholder picture of its kind.
	const placeholderName = kind === 'online' ? 'online' : 'creative';
	const isConOverDays = isCon && startsAt && endsAt && startsAt.toDateString() !== endsAt.toDateString();
	const whenAndWhere = [
		place,
		isConOverDays ? formatConDays(startsAt, endsAt) : startTime,
		limit !== null && !isCon ? `${limit} plekken` : '',
	].filter(Boolean).join(' · ');
	// The lines under "Goed om te weten": what to bring, the age, what it costs.
	const facts: { icon: IconName; text: string }[] = [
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
	const goodToKnow = facts.filter((fact) => fact.text);

	return (
		<div className="event-preview">
			<p className="body is-caption event-preview-caption">{isCon ? 'Zo staat het in de agenda' : 'Zo staat het op de site'}</p>

			<article className="event-preview-card">
				{photoUrl ? (
					<Media
						src={photoUrl}
						alt=""
						ratio="16by10"
					/>
				) : (
					<PhotoPlaceholder
						name={placeholderName}
						ratio="16by10"
					/>
				)}

				<div className="event-preview-head">
					{startsAt && (
						<DateTile
							day={String(startsAt.getDate())}
							month={SHORT_MONTH_FORMAT.format(startsAt).replace('.', '')}
							weekday={SHORT_WEEKDAY_FORMAT.format(startsAt)}
						/>
					)}
					<div className="event-preview-text">
						<Title
							value={name.trim() || 'Naam van het evenement'}
							size={4}
							element="p"
						/>
						{whenAndWhere && <p className="body is-small event-preview-when">{whenAndWhere}</p>}
					</div>
				</div>

				{shortDescription.trim() && <p className="body is-small event-preview-description">{shortDescription}</p>}

				{isCon && isConTicketNeeded && (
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

			{isCon && days.length > 0 && (
				<section className="event-preview-roster">
					<p className="body is-caption event-preview-roster-label">Het rooster</p>
					<ul className="event-preview-roster-list">
						{days.map((day) => (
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
					<p className="body is-caption event-preview-roster-note">Na het publiceren krijgt de staff een melding en kiest zelf blokken.</p>
				</section>
			)}

			{!isPublished && (
				<PublishChecklist
					kind={kind}
					hasWhenAndWhere={!isMissingWhenAndWhere}
					hasPhoto={!isMissingPhoto}
					photoName={photoName}
					isInForm
				/>
			)}
		</div>
	);
};

export default EventPreview;

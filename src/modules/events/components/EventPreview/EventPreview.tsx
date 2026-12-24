import { formatDate, formatDateTitle, parseDutchDateTime } from '@/lib/formatDates';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Media from '@/materials/basics/Media/Media';
import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';
import PhotoPlaceholder from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';
import EventPublishChecklist from '@/modules/events/components/EventPublishChecklist/EventPublishChecklist';
import type { ConDraft } from '@/modules/events/data/editionDraft';
import type { EventDraft } from '@/modules/events/data/eventDraft';
import { getStoredContribution } from '@/modules/events/data/eventDraft';
import { getEventPlaceholder } from '@/modules/events/lib/eventKinds';
import { formatConDays } from '@/modules/events/lib/formatConDays';
import { formatContribution } from '@/modules/events/lib/formatContribution';
import { getStoredAgeNote } from '@/modules/events/lib/getStoredAgeNote';

// What is still missing before the event can be published.
export type MissingEventFields = {
	// The name, the date, the time or the place.
	whenAndWhere: boolean;
	// The photo, for a meetup or a con (an online event needs none).
	photo: boolean;
};

export type EventPreviewProps = {
	// The form as it is filled in now.
	draft: EventDraft;
	// For a con: its days, its stand, and whether visitors need their own con ticket. Defaults to none: another event.
	conDraft?: ConDraft;
	// What is still missing before it can be published, under "Nog nodig om te publiceren". Defaults to none: the list is
	// left out, for an event that is published and for the steps of a new edition, which say it themselves.
	missing?: MissingEventFields;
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

/**
 * EventPreview is the side of the event form: how the event will look in the agenda while it is being filled in (the
 * photo, the date in words above the name, where, the short description and "Goed om te weten"; for a con the
 * con-ticket note), then what is still needed before it can be published.
 */
const EventPreview = ({
	draft,
	conDraft,
	missing,
}: EventPreviewProps) => {
	const { kind } = draft;
	const startsAt = draft.date ? parseDutchDateTime(`${draft.date}T${draft.startTime || '00:00'}`) : undefined;
	// The start time as the site writes it ("9:30"), once the day is filled in too.
	const startTime = startsAt && draft.startTime ? formatDate(startsAt, 'time') : '';
	const startDay = startsAt && formatDateTitle(startsAt, 'weekdayDay');
	// "Zondag 6 december · 14:30", or the days of a con: "za 11 – zo 12 december".
	const when = conDraft
		? formatConDays(conDraft.days) ?? 'Nog geen datum'
		: [startDay, startTime].filter(Boolean).join(' · ');
	const limit = draft.hasLimit ? draft.limit : null;
	const where = [
		draft.place,
		conDraft?.stand ? `stand ${conDraft.stand}` : '',
		limit !== null && !conDraft ? `${limit} plekken` : '',
	].filter(Boolean).join(' · ');
	// What it costs, as the site will show it once saved; nothing while no contribution is filled in.
	const stored = getStoredContribution(draft);
	const goodToKnow = buildGoodToKnow(draft.bringAlong, getStoredAgeNote(draft) ?? '', stored.contribution ? formatContribution(stored.contribution, stored.contribution_cents) : '');

	return (
		<Card
			variant="filled"
			className="event-preview"
		>
			<p className="body is-caption event-preview-caption">{conDraft ? 'Zo staat het in de agenda' : 'Zo staat het op de site'}</p>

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

				{conDraft?.isConTicketNeeded && (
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

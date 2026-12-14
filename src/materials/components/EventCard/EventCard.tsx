// EventCard is one event in an agenda: a photo with how soon it is and the cost as tags, the date, what happens, time
// and place, who comes, who hosts it, and a link to add it to your calendar. It is a card in the card colour of the
// section around it. With a url the whole card is the link and lifts on hover; the calendar link stays clickable on its
// own.

import { classNames } from '@/lib/classNames';
import Avatar from '@/materials/basics/Avatar/Avatar';
import DateLine from '@/materials/basics/DateLine/DateLine';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Link from '@/materials/basics/Link/Link';
import Media from '@/materials/basics/Media/Media';
import type { MediaProps, MediaSize } from '@/materials/basics/Media/Media';
import Meta from '@/materials/basics/Meta/Meta';
import type { MetaItem } from '@/materials/basics/Meta/Meta';
import Tag from '@/materials/basics/Tag/Tag';
import type { TagProps } from '@/materials/basics/Tag/Tag';
import PhotoPlaceholder from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';
import type { PhotoPlaceholderName } from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';

// The looks a card can have (see EventCardProps).
type EventCardVariant = 'full-bleed';

export type EventCardProps = {
	// The look. Leave it out for the standard card: the photo in 16:10 inside the card, with a margin and its own round
	// corners, and how soon it is and the cost as see-through tags on it; 'full-bleed' runs the photo in 16:9 to the
	// card's top and sides, with how soon it is as a round pill in the tag colour of the surface around the card.
	variant?: EventCardVariant;
	// The name of the event.
	title: string;
	// The date, written out, e.g. "21 november".
	dateLabel?: string;
	// The day of the week after the date, e.g. "zaterdag".
	weekdayLabel?: string;
	// What happens, in a sentence or two.
	text?: string;
	// When, e.g. "Za en zo, hele dag" or "19:30".
	timeLabel?: string;
	// Where, e.g. "Jaarbeurs Utrecht" or "Discord, #cinema".
	placeLabel?: string;
	// What it costs, shown as a tag on the photo, e.g. "Gratis" or "Eigen conticket".
	tag?: string;
	// How soon it is, shown as a tag on the photo before the cost, e.g. "Over 10 dagen". Defaults to none.
	countdown?: string;
	// Who comes, as a round tag under the time and place: "Aangemeld" (good, with a check), "Wachtlijst · plek 3"
	// (yellow, with a clock) or "23 aangemeld" with an icon. Defaults to none.
	status?: TagProps;
	// The photo at the top. Defaults to none.
	media?: MediaProps;
	// What shows at the top when there is no photo (see PhotoPlaceholder): Amelia on a soft colour, or a TV for
	// something online. Defaults to the grey frame.
	placeholder?: PhotoPlaceholderName;
	// Who hosts it, e.g. "Het standteam" or "Name Surname organiseert".
	hostLabel?: string;
	// The host's photo beside that line, or the DAC logo for the team.
	hostAvatarUrl?: string;
	// Where the card leads. The whole card becomes the link.
	url?: string;
	// A link that adds the event to your calendar ("In je agenda").
	calendarUrl?: string;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

// The largest the photo is drawn: a card in a row of the agenda, measured on the site.
const IMAGE_SIZE: MediaSize = {
	default: 688,
	tablet: 560,
	desktop: 384,
};

const EventCard = ({
	variant,
	title,
	dateLabel,
	weekdayLabel,
	text,
	timeLabel,
	placeLabel,
	tag,
	countdown,
	status,
	media,
	placeholder,
	hostLabel,
	hostAvatarUrl,
	url,
	calendarUrl,
	className,
}: EventCardProps) => {
	const isFullBleed = variant === 'full-bleed';
	const ratio = isFullBleed ? '16by9' : '16by10';
	const facts: MetaItem[] = [];

	if (timeLabel) {
		facts.push({
			icon: 'clock',
			text: timeLabel,
		});
	}

	if (placeLabel) {
		facts.push({
			icon: 'map-pin',
			text: placeLabel,
		});
	}

	return (
		<article className={classNames('event-card', variant && `is-${variant}`, url && 'is-linked', className)}>
			<div className="event-card-photo">
				{media?.src ? (
					<Media
						{...media}
						size={IMAGE_SIZE}
						ratio={ratio}
					/>
				) : (
					<PhotoPlaceholder
						name={placeholder}
						size={IMAGE_SIZE}
						ratio={ratio}
					/>
				)}
				{(countdown || tag) && (
					<div className="event-card-tags">
						{countdown && (
							<Tag
								value={countdown}
								tone={isFullBleed ? 'default' : 'glass'}
								isPill={isFullBleed}
							/>
						)}
						{tag && (
							<Tag
								value={tag}
								tone="glass"
								icon="ticket"
							/>
						)}
					</div>
				)}
			</div>

			<div className="event-card-body">
				{dateLabel && (
					<DateLine
						date={dateLabel}
						day={weekdayLabel}
					/>
				)}
				<h3 className="title is-h3 event-card-title">
					{url ? (
						<Interactive
							url={url}
							value={title}
						/>
					) : (
						title
					)}
				</h3>
				{text && (
					<p className="body is-small event-card-description">{text}</p>
				)}
				{facts.length > 0 && (
					<Meta items={facts} />
				)}
				{status && (
					<Tag
						value={status.value}
						tone={status.tone}
						icon={status.icon}
					/>
				)}

				{(hostLabel || calendarUrl) && (
					<div className="event-card-foot">
						{hostLabel && (
							<span className="body is-small event-card-host">
								<Avatar
									size={32}
									src={hostAvatarUrl}
								/>
								{hostLabel}
							</span>
						)}
						{calendarUrl && (
							<Link
								url={calendarUrl}
								value="In je agenda"
								icon="calendar-plus"
								iconPosition="start"
							/>
						)}
					</div>
				)}
			</div>
		</article>
	);
};

export default EventCard;

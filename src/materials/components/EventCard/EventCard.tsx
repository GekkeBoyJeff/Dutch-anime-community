// EventCard is one event in an agenda: a photo with the cost as a tag, the date, what happens, time and place, who
// hosts it, and a link to add it to your calendar. It is a card in the card colour of the section around it. With a url
// the whole card is the link and lifts on hover; the calendar link stays clickable on its own.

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
import PhotoPlaceholder from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';
import type { PhotoPlaceholderName } from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';

export type EventCardProps = {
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
	title,
	dateLabel,
	weekdayLabel,
	text,
	timeLabel,
	placeLabel,
	tag,
	media,
	placeholder,
	hostLabel,
	hostAvatarUrl,
	url,
	calendarUrl,
	className,
}: EventCardProps) => {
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
		<article className={classNames('event-card', url && 'is-linked', className)}>
			<div className="event-card-photo">
				{media?.src ? (
					<Media
						{...media}
						size={IMAGE_SIZE}
						ratio="16by10"
						className="event-card-media"
					/>
				) : (
					<PhotoPlaceholder
						name={placeholder}
						size={IMAGE_SIZE}
						ratio="16by10"
						className="event-card-media"
					/>
				)}
				{tag && (
					<Tag
						value={tag}
						tone="glass"
						icon="ticket"
						className="event-card-tag"
					/>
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
					{/* The title's link is stretched over the whole card in the stylesheet, so the card is one click
					    target and a screen reader reads the title as the link's name. */}
					{url ? (
						<Interactive
							url={url}
							className="event-card-link"
						>
							{title}
						</Interactive>
					) : (
						title
					)}
				</h3>
				{text && (
					<p className="body is-small event-card-description">{text}</p>
				)}
				{facts.length > 0 && (
					<Meta
						items={facts}
						className="event-card-facts"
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
								className="event-card-calendar"
							/>
						)}
					</div>
				)}
			</div>
		</article>
	);
};

export default EventCard;

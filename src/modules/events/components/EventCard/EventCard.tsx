import { classNames } from '@/lib/classNames';
import Avatar from '@/materials/basics/Avatar/Avatar';
import DateLine from '@/materials/basics/DateLine/DateLine';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Link from '@/materials/basics/Link/Link';
import Meta from '@/materials/basics/Meta/Meta';
import type { MetaItem } from '@/materials/basics/Meta/Meta';
import Tag from '@/materials/basics/Tag/Tag';
import PhotoPlaceholder from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';
import type { EventCardProps } from '@/modules/events/data/events';
import type { MediaSize } from '@/types/shapes';

// The largest the photo is drawn: a card in a row of the agenda, measured on the site.
const IMAGE_SIZE: MediaSize = {
	default: 688,
	tablet: 560,
	desktop: 384,
};

/**
 * EventCard is one event in an agenda: a photo with how soon it is and the cost as tags, the date, what happens, time
 * and place, who comes, who hosts it, and a link to add it to your calendar. It is a card in the card colour of the
 * section around it. With a url the whole card is the link and lifts on hover; the calendar link stays clickable on its
 * own.
 */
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
		<article className={classNames('event-card', variant && `is-${variant}`, url && 'is-linked')}>
			<div className="event-card-photo">
				<PhotoPlaceholder
					media={media}
					name={placeholder}
					size={IMAGE_SIZE}
					ratio={ratio}
				/>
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

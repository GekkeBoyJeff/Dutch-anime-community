// FeaturedEvent is the next meetup, large, at the top of the agenda: a full photo with the date, the name, what happens,
// time and place on it, and two buttons to sign up or read more. The photo is darker at the bottom, so the words stay
// readable on any photo.

import { classNames } from '@/lib/classNames';
import type { Responsive } from '@/lib/responsive';
import Button from '@/materials/basics/Button/Button';
import Media from '@/materials/basics/Media/Media';
import type { MediaProps, MediaRatio, MediaSize } from '@/materials/basics/Media/Media';
import Meta from '@/materials/basics/Meta/Meta';
import type { MetaItem } from '@/materials/basics/Meta/Meta';
import Tag from '@/materials/basics/Tag/Tag';
import PhotoPlaceholder from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';
import type { PhotoPlaceholderName } from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';

export type FeaturedEventProps = {
	// The name of the event.
	title: string;
	// The small tag in the corner of the photo, e.g. "Eerstvolgende meetup".
	label?: string;
	// The date with its weekday, written out, e.g. "Zaterdag 29 november".
	dateLabel?: string;
	// What happens, in a sentence or two. Shown from a tablet up; a phone keeps only the facts.
	text?: string;
	// When, e.g. "13:00 – 18:00".
	timeLabel?: string;
	// Where, e.g. "Den Haag".
	placeLabel?: string;
	// The photo that fills the whole block. Defaults to none.
	media?: MediaProps;
	// What fills the block when there is no photo (see PhotoPlaceholder): Amelia on a soft colour, or a TV for
	// something online. Defaults to the grey frame.
	placeholder?: PhotoPlaceholderName;
	// Where "Ik ga ook" leads: signing up for the event.
	signUpUrl?: string;
	// Where "Meer info" leads: the event's own page.
	url?: string;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

// The photo fills the card, which is as wide as the page and has its own shape per screen (FeaturedEvent.scss).
const IMAGE_SIZE: MediaSize = {
	default: 704,
	tablet: 1168,
	desktop: 1248,
};
const IMAGE_RATIO: Responsive<MediaRatio> = {
	default: '3by4',
	tablet: '4by3',
	desktop: '16by7',
};

const FeaturedEvent = ({
	title,
	label,
	dateLabel,
	text,
	timeLabel,
	placeLabel,
	media,
	placeholder,
	signUpUrl,
	url,
	className,
}: FeaturedEventProps) => {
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
		<article className={classNames('featured-event', className)}>
			{media?.src ? (
				<Media
					{...media}
					size={IMAGE_SIZE}
					ratio={IMAGE_RATIO}
					className="featured-event-photo"
				/>
			) : (
				<PhotoPlaceholder
					name={placeholder}
					size={IMAGE_SIZE}
					ratio={IMAGE_RATIO}
					className="featured-event-photo"
				/>
			)}
			{label && (
				<Tag
					value={label}
					tone="glass"
					className="featured-event-label"
				/>
			)}

			<div className="featured-event-content">
				<div className="featured-event-text">
					{dateLabel && (
						<p className="featured-event-date">{dateLabel}</p>
					)}
					<h3 className="featured-event-title">{title}</h3>
					{text && (
						<p className="body featured-event-description">{text}</p>
					)}
					{facts.length > 0 && (
						<Meta
							items={facts}
							className="featured-event-facts"
						/>
					)}
				</div>

				{(signUpUrl || url) && (
					// The buttons always take the dark colorset, so "Ik ga ook" stays yellow on the dark photo, also when
					// the block sits in a yellow (primary) section, where the main button would otherwise turn dark.
					<div
						className="featured-event-actions"
						data-colorset="dark"
					>
						{signUpUrl && (
							<Button
								url={signUpUrl}
								value="Ik ga ook"
								icon="arrow-up-right"
							/>
						)}
						{url && (
							<Button
								url={url}
								value="Meer info"
								variant="outline-on-photo"
							/>
						)}
					</div>
				)}
			</div>
		</article>
	);
};

export default FeaturedEvent;

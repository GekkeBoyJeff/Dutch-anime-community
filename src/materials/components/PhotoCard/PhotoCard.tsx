// PhotoCard is a tall photo with a small line and a title on it, for what happens at the stand, past meetups, where DAC
// stood and what DAC does. The words sit at the bottom, or at the top with an arrow; that side of the photo is darker,
// so they stay readable on any picture.

import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import type { MediaProps, MediaSize } from '@/materials/basics/Media/Media';
import PhotoPlaceholder from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';
import type { PhotoPlaceholderName } from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';

export type PhotoCardProps = {
	// What the photo is of, e.g. "De DAC Meet" or "Spelletjesmiddag".
	title: string;
	// The small line above the title: where or when, e.g. "Za 25 oktober · Den Haag", or the scene, e.g. "Elke week op
	// Discord.". Defaults to none.
	line?: string;
	// The photo that fills the card. Without one the placeholder fills it and the words are dark. Defaults to none.
	media?: MediaProps;
	// What fills the card when there is no photo (see PhotoPlaceholder): a TV for something online, or Amelia. Defaults
	// to the grey frame.
	placeholder?: PhotoPlaceholderName;
	// Where the card leads. The whole card becomes the link. Defaults to none.
	url?: string;
	// Puts the words at the top in body size, the title with an arrow, as for what DAC does on "Home". Defaults to
	// false: a small line and a title at the bottom.
	isTextOnTop?: boolean;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

// The photo fills the card (4 by 5, PhotoCard.scss); the largest card is in a row of the agenda, measured on the site.
const IMAGE_SIZE: MediaSize = {
	default: 520,
	tablet: 456,
	desktop: 296,
};

const PhotoCard = ({
	title,
	line,
	media,
	placeholder,
	url,
	isTextOnTop = false,
	className,
}: PhotoCardProps) => {
	return (
		<article
			className={classNames(
				'photo-card',
				isTextOnTop && 'is-text-on-top',
				!media?.src && 'has-placeholder',
				url && 'is-linked',
				className,
			)}
		>
			{media?.src ? (
				<Media
					{...media}
					size={IMAGE_SIZE}
					ratio="4by5"
					className="photo-card-media"
				/>
			) : (
				<PhotoPlaceholder
					name={placeholder}
					size={IMAGE_SIZE}
					ratio="4by5"
					className="photo-card-media"
				/>
			)}
			<div className="photo-card-text">
				{line && (
					<p className={classNames('body', isTextOnTop ? 'is-large' : 'is-caption', 'photo-card-line')}>{line}</p>
				)}
				<h3 className={classNames(isTextOnTop ? 'body is-large' : 'title is-h4', 'photo-card-title')}>
					{url ? (
						<Interactive
							url={url}
							className="photo-card-link"
						>
							{title}
							{isTextOnTop && (
								<Icon name="arrow-right" />
							)}
						</Interactive>
					) : (
						title
					)}
				</h3>
			</div>
		</article>
	);
};

export default PhotoCard;

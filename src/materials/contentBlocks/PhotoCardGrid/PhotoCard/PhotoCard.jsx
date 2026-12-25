import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import PhotoPlaceholder from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';

// The photo fills the card (4 by 5, PhotoCard.scss); the largest card is in a row of the agenda, measured on the site.
const IMAGE_SIZE = {
	default: 520,
	tablet: 456,
	desktop: 296,
};

/**
 * PhotoCard is a tall photo with a small line and a title on it, for what happens at the stand, past meetups, where DAC
 * stood and what DAC does. The words sit at the bottom, or at the top with an arrow; that side of the photo is darker,
 * so they stay readable on any picture.
 */
const PhotoCard = ({
	title,
	line,
	media,
	placeholder,
	url,
	isTextOnTop = false,
	className,
}) => {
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
			<PhotoPlaceholder
				media={media}
				name={placeholder}
				size={IMAGE_SIZE}
				ratio="4by5"
			/>
			<div className="photo-card-text">
				{line && (
					<p className={classNames('body', isTextOnTop ? 'is-large' : 'is-caption', 'photo-card-line')}>{line}</p>
				)}
				<h3 className={classNames(isTextOnTop ? 'body is-large' : 'title is-h4', 'photo-card-title')}>
					{url ? (
						<Interactive url={url}>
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

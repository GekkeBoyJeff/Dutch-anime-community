// Card is the shared card shell: an image, a heading, a body, a meta line and a footer on one surface. Card grids put
// their own content inside it instead of writing their own card markup.
// A consumer can set --card-padding on the card for other space inside the body and the footer; otherwise the design
// system's card padding applies.

import type { ReactNode } from 'react';

import { classNames } from '@/lib/classNames';
import Content from '@/materials/basics/Content/Content';
import Interactive from '@/materials/basics/Interactive/Interactive';

export type CardProps = {
	// The surface. Leave it out for the standard card. 'flat' has no background and no shadow; 'panel' is a tinted
	// surface with a thin border; 'polaroid' is a padded frame around the image with a floating shadow; 'bare' keeps the
	// layout but draws no surface.
	variant?: 'flat' | 'panel' | 'polaroid' | 'bare';
	// A small label above the body.
	tagline?: string;
	// A small line under the body, such as a date or a count.
	meta?: string;
	// Makes the whole card one link to this address.
	url?: string;
	// The name a screen reader reads for that link, usually the card's title. Needed with `url`,
	// because the link has no visible text of its own.
	linkLabel?: string;
	// The image at the top.
	image?: ReactNode;
	// The heading area, under the tagline.
	header?: ReactNode;
	// The bottom row. Its buttons stay clickable on their own inside a clickable card.
	footer?: ReactNode;
	// The body: the card's own text and content.
	children?: ReactNode;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

const Card = ({
	variant,
	tagline,
	meta,
	url,
	linkLabel,
	image,
	header,
	footer,
	children,
	className,
}: CardProps) => {
	const hasBody = Boolean(tagline || header || children || meta);

	return (
		<article
			className={classNames(
				'card',
				variant && `is-${variant}`,
				Boolean(image) && 'has-media',
				url && 'is-clickable',
				className,
			)}
		>
			{image && <div className="card-media">{image}</div>}

			{hasBody && (
				<div className="card-body">
					{tagline && (
						<Content
							element="p"
							className="card-tagline"
							value={tagline}
						/>
					)}
					{header && <div className="card-header">{header}</div>}
					{children && <div className="card-content">{children}</div>}
					{meta && (
						<Content
							element="p"
							className="card-meta"
							value={meta}
						/>
					)}
				</div>
			)}

			{footer && <div className="card-footer">{footer}</div>}

			{/* A link stretched over the whole card, so the card is one click target. */}
			{url && (
				<Interactive
					url={url}
					ariaLabel={linkLabel}
				/>
			)}
		</article>
	);
};

export default Card;

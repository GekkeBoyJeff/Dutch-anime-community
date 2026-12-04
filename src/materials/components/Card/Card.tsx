// Card is one surface for a part of a page: a head with its title and a link or one button beside it, and under it
// what the page puts in. With `url` the whole card is one link.
// A consumer can set --card-padding on the card for other space inside it, --card-content-gap for other space between
// the things it holds, and --card-head-display (none) to hide the head at a width where the page does not want it;
// otherwise the design system's card padding and Card's own gap apply, and the head shows.

import type { ReactNode } from 'react';

import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Link from '@/materials/basics/Link/Link';
import Title from '@/materials/basics/Title/Title';
import type { SectionHeadLink } from '@/materials/components/SectionHead/SectionHead';

export type CardProps = {
	// The surface. Leave it out for the standard card, filled and with a shadow; 'outline' is only a thin line around
	// it, with no fill or shadow of its own.
	variant?: 'outline';
	// The title in the head, an h2 in the size of an item's title. Defaults to none.
	title?: string;
	// A text link with an arrow on the right of the head, to where the card's subject continues ("Agenda"). A card has
	// a link or an action, not both. Defaults to none.
	link?: SectionHeadLink;
	// One button on the right of the head ("Exporteren"). Card draws it as an outline button: small with a word, round
	// with only an icon, which then needs an ariaLabel. A card has a link or an action, not both. Defaults to none.
	action?: ButtonProps;
	// Makes the whole card one link to this address.
	url?: string;
	// The name a screen reader reads for that link, usually the card's title. Needed with `url`, because the link has
	// no visible text of its own.
	linkLabel?: string;
	// What the card holds under its head.
	children?: ReactNode;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

const Card = ({
	variant,
	title,
	link,
	action,
	url,
	linkLabel,
	children,
	className,
}: CardProps) => (
	<article
		className={classNames(
			'card',
			variant && `is-${variant}`,
			url && 'is-clickable',
			className,
		)}
	>
		<div className="card-body">
			{(title || link || action) && (
				<div className="card-head">
					{title && (
						<Title
							value={title}
							size={4}
							element="h2"
						/>
					)}
					{link && (
						<Link
							value={link.value}
							url={link.url}
							icon="arrow-right"
						/>
					)}
					{action && (
						<Button
							{...action}
							variant="outline"
							size={action.value ? 'small' : 'nav'}
						/>
					)}
				</div>
			)}
			{children && <div className="card-content">{children}</div>}
		</div>

		{url && (
			<Interactive
				url={url}
				ariaLabel={linkLabel}
			/>
		)}
	</article>
);

export default Card;

import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import Link from '@/materials/basics/Link/Link';
import Title from '@/materials/basics/Title/Title';

// How the head's button looks: outlined on a card with a line; a text button on the filled card and on the plain one,
// there strong when it adds one more.
const getActionVariant = (cardVariant, action) => {
	if (cardVariant === 'filled') {
		return 'text';
	}

	if (cardVariant !== 'plain') {
		return 'outline';
	}

	return action.variant === 'text-strong' ? 'text-strong' : 'text';
};

// The look of the title in the head: small over a plain card, larger and semibold over an inset one, and a card's own
// heading, semibold in the size of running text, on the standard and the outline card.
const getHeadSize = (variant) => {
	if (variant === 'plain') {
		return 'section';
	}

	if (variant === 'inset') {
		return 'part';
	}

	return 'card';
};

/**
 * Card is one part of a page: a head with its title, a short grey note, and a link or one button beside it, and under
 * it what the page puts in, on a surface of its own or, plain, without one. Alone in a Column, or alone in a Stack that
 * stands alone in one, it fills the column's height, so cards side by side end level.
 * A consumer can set --card-padding on the card for other space inside it, --card-content-gap for other space between
 * the things it holds, --card-content-flex (1) to let what it holds fill the card's height, so a line can stand at its
 * bottom, --card-head-display (none) to hide the head at a width where the page does not want it,
 * --card-head-padding for space around the head alone (a card whose content runs to its edges), --card-background
 * for another surface of the standard card, such as the colorset's card colour (white) where it stands on the page
 * colour, --card-fill for another fill of the filled card, such as the light red of a part that misses something,
 * and --card-line for the colour of the thin line around it (transparent for none, at a width where the card
 * has no surface); otherwise the design system's card padding, Card's own gap, the colorset's background and its border
 * colour apply, what it holds takes only its own height, and the head shows, with no space of its own around it. In
 * the inset card the surface is the positioning context of what it holds, so a link stretched over it covers the
 * surface, not the head. Inside an element marked data-cards="flat" (the dashboard's white panel) nothing gets a line
 * around it: the standard and the outline card draw no surface at all, so their head and what they hold line up with
 * the rest of the panel, and the inset card keeps its fill without the line.
 */
const Card = ({
	variant,
	title,
	note,
	link,
	action,
	ariaLabel,
	children,
	className,
}) => (
	<article
		className={classNames(
			'card',
			variant && `is-${variant}`,
			className,
		)}
		aria-label={ariaLabel ?? title}
	>
		<div className="card-body">
			{(title || note || link || action) && (
				<div className={classNames('card-head', note && 'has-note')}>
					{title && (
						<Title
							text={title}
							size={getHeadSize(variant)}
							element="h2"
						/>
					)}
					{note && <p className="body is-small card-note">{note}</p>}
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
							variant={getActionVariant(variant, action)}
						/>
					)}
				</div>
			)}
			{children && <div className="card-content">{children}</div>}
		</div>
	</article>
);

export default Card;

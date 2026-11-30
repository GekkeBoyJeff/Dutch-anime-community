// EmptyState is what the dashboard shows where a list is empty, a task is done, or a page is not yours: centred, with
// Amelia or an icon, a short title, one sentence, and at most one button. An error is not one of these: it stays small
// and in place (InlineError).

import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Media from '@/materials/basics/Media/Media';

// Which drawing of Amelia, the DAC mascot, stands above the text: peeking over the edge when nothing waits, waving
// when something is done.
export type EmptyStateAmelia = 'peeking' | 'waving';

// How much room it takes: 'default' inside a card or under a list; 'page' fills the page, for a page you have no
// access to.
export type EmptyStateSize = 'default' | 'page';

export type EmptyStateProps = {
	// The text, under the title when there is one ("Nieuwe aanvragen komen hier te staan.").
	text: string;
	// A short title above the text ("Niets dat op je wacht").
	title?: string;
	// Amelia above the text (see EmptyStateAmelia), for a list that is empty or a task that is done.
	amelia?: EmptyStateAmelia;
	// An icon in a small square above the text, for a quiet empty part of a card ("Nog geen notities"). Ignored when
	// Amelia is there.
	icon?: IconName;
	// One button under the text, such as "Notitie maken" or "Naar Start".
	action?: ButtonProps;
	// How much room it takes (see EmptyStateSize). Defaults to 'default'.
	size?: EmptyStateSize;
	// Extra classes on the root element.
	className?: string;
};

// The picture of each drawing of Amelia.
const AMELIA_IMAGES: Record<EmptyStateAmelia, string> = {
	peeking: '/media/amelia-gluurt.webp',
	waving: '/media/amelia-zwaait.webp',
};

const EmptyState = ({
	text,
	title,
	amelia,
	icon,
	action,
	size = 'default',
	className,
}: EmptyStateProps) => {
	return (
		<div className={classNames('empty-state', `is-${size}`, className)}>
			{amelia && (
				<Media
					variant="plain"
					src={AMELIA_IMAGES[amelia]}
					alt=""
					size={128}
					ratio="1by1"
					className="empty-state-amelia"
				/>
			)}
			{!amelia && icon && (
				<span className="empty-state-icon">
					<Icon name={icon} />
				</span>
			)}
			{title && (
				<p className={classNames('title', size === 'page' ? 'is-h3' : 'is-h4')}>{title}</p>
			)}
			<p className="empty-state-text">{text}</p>
			{action && (
				<Button
					size="small"
					className="empty-state-action"
					{...action}
				/>
			)}
		</div>
	);
};

export default EmptyState;

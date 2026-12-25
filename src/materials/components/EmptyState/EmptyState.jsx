import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import Media from '@/materials/basics/Media/Media';
import Title from '@/materials/basics/Title/Title';

// The picture of each drawing of Amelia.
const AMELIA_IMAGES = {
	peeking: '/media/amelia-gluurt.webp',
	waving: '/media/amelia-zwaait.webp',
};

/**
 * EmptyState is what a page shows where a list is empty, a task is done, or a page is not yours: centred, with Amelia
 * or an icon, a short title, one sentence, and at most one button, never one the page's header already offers. An error
 * is not one of these: it stays small and in place (InlineError).
 * A consumer can hide the button with --empty-state-action-display (none) at a width where the page shows the same
 * button elsewhere; not set, it shows.
 * A consumer can round the square of the icon with --empty-state-icon-radius (50% for a circle); not set, it has the
 * corners of a small tile.
 */
const EmptyState = ({
	text,
	title,
	amelia,
	icon,
	action,
	size = 'default',
}) => {
	return (
		<div className={`empty-state is-${size}`}>
			{amelia && (
				<Media
					variant="plain"
					src={AMELIA_IMAGES[amelia]}
					alt=""
					size={128}
					ratio="1by1"
					mode="fit"
				/>
			)}
			{!amelia && icon && (
				<span className="empty-state-icon">
					<Icon name={icon} />
				</span>
			)}
			{title && (
				<Title
					value={title}
					size={size === 'page' ? 3 : 4}
					element="p"
				/>
			)}
			<p className="empty-state-text">{text}</p>
			{action && (
				<Button
					{...action}
				/>
			)}
		</div>
	);
};

export default EmptyState;

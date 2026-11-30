// ListItem is one row of a list, such as an evening that happens on Discord every week: an icon in a small square, a
// title with a line under it, and an icon at the end, such as an arrow when it leads somewhere. On hover and keyboard
// focus the row gets a card background and shadow, so you see what you are about to press.

import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';

export type ListItemProps = {
	// The name of the thing: 'Gamenight'.
	title: string;
	// One line under the title, usually when and where: 'Elke woensdag · 20:30 · Discord'.
	sub?: string;
	// The icon in a small square at the start of the row. Defaults to none.
	icon?: IconName;
	// An icon at the end of the row, such as 'arrow-right' for a row that leads on to more. Defaults to none.
	trailingIcon?: IconName;
	// Where the row goes. The whole row is the link.
	url?: string;
	// What happens when the row is pressed, when it is a button instead of a link.
	onClick?: () => void;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

// The icon, the text and the trailing icon of a row; the same whether the row is a link, a button or plain.
const ListItemContent = ({
	title,
	sub,
	icon,
	trailingIcon,
}: ListItemProps) => {
	return (
		<>
			{icon && (
				<span className="list-item-icon">
					<Icon name={icon} />
				</span>
			)}

			<span className="list-item-text">
				<span className="list-item-title">{title}</span>
				{sub && <span className="list-item-sub">{sub}</span>}
			</span>

			{trailingIcon && (
				<span className="list-item-trail">
					<Icon name={trailingIcon} />
				</span>
			)}
		</>
	);
};

const ListItem = ({
	url,
	onClick,
	className,
	...content
}: ListItemProps) => {
	const isInteractive = Boolean(url || onClick);
	const rootClassName = classNames('list-item', isInteractive && 'is-interactive', className);

	if (isInteractive) {
		return (
			<Interactive
				url={url}
				onClick={onClick}
				className={rootClassName}
			>
				<ListItemContent {...content} />
			</Interactive>
		);
	}

	return (
		<div className={rootClassName}>
			<ListItemContent {...content} />
		</div>
	);
};

export default ListItem;

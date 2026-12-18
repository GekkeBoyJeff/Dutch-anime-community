// ListItem is one row of a list, such as an evening that happens on Discord every week: an icon in a small square, a
// title with a line under it, and at the end a tag that says where it stands, a short text and an icon, such as an
// arrow when it leads somewhere. On hover and keyboard focus the row gets a card background and shadow, so you see what
// you are about to press. The quiet variant is a
// smaller row with the icon on its own, for a row at the foot of a card or in a list of settings.

import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import IconMark from '@/materials/basics/IconMark/IconMark';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Tag from '@/materials/basics/Tag/Tag';
import type { TagProps } from '@/materials/basics/Tag/Tag';

// How a row looks: 'default', the icon in a small square and the title in an item's size; 'quiet', the icon on its own
// and the title and its line a size smaller.
export type ListItemVariant = 'default' | 'quiet';

export type ListItemProps = {
	// How the row looks (see ListItemVariant). Defaults to 'default'.
	variant?: ListItemVariant;
	// The name of the thing: 'Gamenight'.
	title: string;
	// One line under the title, usually when and where: 'Elke woensdag · 20:30 · Discord'.
	sub?: string;
	// The icon at the start of the row, in a small square unless the row is quiet. Defaults to none.
	icon?: IconName;
	// A tag at the end of the row that says where the thing stands ("Te betalen", "Live"), or how many wait in it (tone
	// 'count'). Defaults to none.
	tag?: TagProps;
	// A short text at the end of the row, before the trailing icon, such as how many have it: '24 mensen'. Defaults to
	// none.
	value?: string;
	// An icon at the end of the row, such as 'arrow-right' for a row that leads on to more. Defaults to none.
	trailingIcon?: IconName;
	// Where the row goes. The whole row is the link.
	url?: string;
	// What happens when the row is pressed, when it is a button instead of a link.
	onClick?: () => void;
	// Shows the row in red, for a row that removes something for good ('Account verwijderen'). Defaults to false.
	isDanger?: boolean;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

// The icon, the text and the trailing icon of a row; the same whether the row is a link, a button or plain.
const ListItemContent = ({
	variant,
	isDanger,
	title,
	sub,
	icon,
	tag,
	value,
	trailingIcon,
}: ListItemProps) => {
	return (
		<>
			{icon && variant === 'quiet' && <Icon name={icon} />}
			{icon && variant !== 'quiet' && (
				<IconMark
					icon={icon}
					size="l"
					tone={isDanger ? 'red' : 'default'}
					shape="square"
				/>
			)}

			<span className="list-item-text">
				<span className="list-item-title">{title}</span>
				{sub && <span className="list-item-sub">{sub}</span>}
			</span>

			{tag && <Tag {...tag} />}

			{value && <span className="list-item-value">{value}</span>}

			{trailingIcon && (
				<span className="list-item-trail">
					<Icon name={trailingIcon} />
				</span>
			)}
		</>
	);
};

const ListItem = ({
	variant = 'default',
	url,
	onClick,
	isDanger = false,
	className,
	...content
}: ListItemProps) => {
	const isInteractive = Boolean(url || onClick);
	const rootClassName = classNames(
		'list-item',
		variant !== 'default' && `is-${variant}`,
		isInteractive && 'is-interactive',
		isDanger && 'is-danger',
		className,
	);

	if (isInteractive) {
		return (
			<Interactive
				url={url}
				onClick={onClick}
				className={rootClassName}
			>
				<ListItemContent
				variant={variant}
				isDanger={isDanger}
				{...content}
			/>
			</Interactive>
		);
	}

	return (
		<div className={rootClassName}>
			<ListItemContent
				variant={variant}
				isDanger={isDanger}
				{...content}
			/>
		</div>
	);
};

export default ListItem;

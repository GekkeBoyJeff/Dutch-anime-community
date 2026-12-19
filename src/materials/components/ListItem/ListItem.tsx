// ListItem is one row of a list: at the start a face, an icon or a time, then a title with a line under it, and at the
// end a tag, a short text, buttons or an arrow. It is an li, so a ul holds it, and it draws the line between itself and
// the row above it. Its words stand at the edges of what holds the list, and the colour under a row that can be pressed
// reaches a little past them. Every row in the dashboard that says what something is and leads to it is this one. A row with a
// field in it (the access to a module, the holders of a mailbox) is a part of a form instead.

import { classNames } from '@/lib/classNames';
import { formatCount } from '@/lib/formatCount';
import Avatar from '@/materials/basics/Avatar/Avatar';
import type { AvatarProps } from '@/materials/basics/Avatar/Avatar';
import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import IconMark from '@/materials/basics/IconMark/IconMark';
import type { IconMarkProps } from '@/materials/basics/IconMark/IconMark';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Tag from '@/materials/basics/Tag/Tag';
import type { TagProps } from '@/materials/basics/Tag/Tag';
import Menu from '@/materials/components/Menu/Menu';
import type { MenuItem } from '@/materials/components/Menu/Menu';

// When the thing of a row is, at its start.
export type ListItemTime = {
	// When it starts: '13:00'.
	from: string;
	// When it ends, under the start. Defaults to none.
	until?: string;
};

export type ListItemProps = {
	// What the row is about: 'Gamenight', 'Name Surname'.
	title: string;
	// How many the thing holds, light beside the title: 14 documents. What waits to be done is a tag at the end instead.
	// Defaults to 0: no number.
	count?: number;
	// One line under the title: 'Elke woensdag · 20:30 · Discord'. Defaults to none.
	sub?: string;
	// A face at the start (see Avatar), for a row about a person. Defaults to none.
	avatar?: AvatarProps;
	// An icon on a coloured square at the start (see IconMark), for a row about a thing. Defaults to none.
	mark?: IconMarkProps;
	// An icon on its own at the start, for a row of settings or at the foot of a card. Defaults to none.
	icon?: IconName;
	// A time at the start, for a row of a programme. Defaults to none.
	time?: ListItemTime;
	// A tag at the end that says where the thing stands ("Te betalen", "Live"), or how many wait in it (tone 'count').
	// Defaults to none.
	tag?: TagProps;
	// A short text at the end, such as how many have it or when it came: '24 mensen'. Defaults to none.
	value?: string;
	// Buttons at the end ("Tellen", or an icon to mail and one to call). Defaults to none.
	actions?: ButtonProps[];
	// The ⋯ menu at the end. Defaults to none.
	menuItems?: MenuItem[];
	// An icon at the very end, such as 'chevron-right' for a row that leads on. Defaults to none.
	trailingIcon?: IconName;
	// Where the row leads: its title is the link, and the whole row opens it. Defaults to none.
	url?: string;
	// What pressing the row does, when it leads to no page or does something besides. Defaults to none.
	onClick?: () => void;
	// Shows the row in red, for one that removes something for good ('Account verwijderen'). Defaults to false.
	isDanger?: boolean;
	// Shows the row in grey, for one that only stands there, such as when the doors open. Defaults to false.
	isMuted?: boolean;
	// Whether this is the row just added, such as the visitor counted last: it stands out in green. Defaults to false.
	isNew?: boolean;
};

// A row as a loader or a helper makes it: with a key that stays the same for that row.
export type KeyedListItem = ListItemProps & {
	// The key React knows the row by.
	key: string;
};

const ListItem = ({
	title,
	count = 0,
	sub,
	avatar,
	mark,
	icon,
	time,
	tag,
	value,
	actions,
	menuItems,
	trailingIcon,
	url,
	onClick,
	isDanger = false,
	isMuted = false,
	isNew = false,
}: ListItemProps) => {
	const isInteractive = Boolean(url || onClick);
	const hasEnd = Boolean(tag || value || actions?.length || menuItems || trailingIcon);

	return (
		<li
			className={classNames(
				'list-item',
				isInteractive && 'is-interactive',
				isDanger && 'is-danger',
				isMuted && 'is-muted',
				isNew && 'is-new',
			)}
		>
			{avatar && (
				<Avatar
					{...avatar}
					size={40}
				/>
			)}
			{mark && (
				<IconMark
					{...mark}
					shape="square"
				/>
			)}
			{icon && <Icon name={icon} />}
			{time && (
				<span className="list-item-time">
					<span className="body is-small">{time.from}</span>
					{time.until && <span className="body is-caption list-item-until">{time.until}</span>}
				</span>
			)}

			<span className="list-item-text">
				<span className="body is-small list-item-title">
					{isInteractive && (
						<Interactive
							url={url}
							onClick={onClick}
							value={title}
						/>
					)}
					{!isInteractive && title}
					{count > 0 && (
						<Tag
							value={formatCount(count)}
							isPill
						/>
					)}
				</span>
				{sub && <span className="body is-caption list-item-sub">{sub}</span>}
			</span>

			{hasEnd && (
				<span className="list-item-end">
					{tag && <Tag {...tag} />}
					{value && <span className="body is-caption list-item-value">{value}</span>}
					{actions?.map((action) => (
						<Button
							key={action.value ?? action.ariaLabel}
							size="compact"
							{...action}
						/>
					))}
					{menuItems && (
						<Menu
							triggerLabel={`Acties voor ${title}`}
							items={menuItems}
						/>
					)}
					{trailingIcon && <Icon name={trailingIcon} />}
				</span>
			)}
		</li>
	);
};

export default ListItem;

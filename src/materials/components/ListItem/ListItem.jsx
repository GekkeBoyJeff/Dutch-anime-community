import { classNames } from '@/lib/classNames';
import { formatCount } from '@/lib/formatCount';
import Avatar from '@/materials/basics/Avatar/Avatar';
import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import IconMark from '@/materials/basics/IconMark/IconMark';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Tag from '@/materials/basics/Tag/Tag';
import Menu from '@/materials/components/Menu/Menu';
import type { ListItemProps } from '@/types/shapes';

/**
 * ListItem is one row of a list: at the start a face, an icon or a time, then a title with a line under it, and at the
 * end a tag, a short text, buttons or an arrow. It is an li, so a ul holds it, and it draws the line between itself and
 * the row above it. Its words stand at the edges of what holds the list, and the colour under a row that can be pressed
 * reaches a little past them. Every row in the dashboard that says what something is and leads to it is this one. A row
 * with a field in it (the access to a module, the holders of a mailbox) is a part of a form instead.
 */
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

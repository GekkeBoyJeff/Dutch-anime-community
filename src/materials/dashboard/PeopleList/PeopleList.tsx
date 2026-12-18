// PeopleList is people as rows: each with their face, a name and a line under it, and at the end a tag that says where
// they stand or buttons to act on them, such as the waiting list of a meetup, who has a role, or the people at a con.
// A row can open what it is about, and end in a short text and an icon, such as the date of a mail and an arrow.

import { classNames } from '@/lib/classNames';
import Avatar from '@/materials/basics/Avatar/Avatar';
import type { AvatarProps } from '@/materials/basics/Avatar/Avatar';
import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Tag from '@/materials/basics/Tag/Tag';
import type { TagProps } from '@/materials/basics/Tag/Tag';

// One row of the list.
export type PeopleListItem = {
	// A key that stays the same for this row.
	key: string;
	// The face (see Avatar): a photo, or the letters of a name for someone without one. Defaults to none: Amelia shows.
	avatar?: AvatarProps;
	// The name, or the thing the row is about ("Tafelkleed").
	name: string;
	// A line under the name ("Bij Daan"). Defaults to none.
	sub?: string;
	// Where the row leads: its name is the link, and the whole row opens it. Defaults to none.
	url?: string;
	// The tag at the end of the row ("Plek 2", "Ingepakt"). Defaults to none.
	tag?: TagProps;
	// Buttons at the end of the row, instead of a tag ("Tellen", or an icon to mail and one to call). Defaults to none.
	actions?: ButtonProps[];
	// A short text at the end of the row, after the tag, such as when it happened: '18 nov'. Defaults to none.
	value?: string;
	// An icon at the very end of the row, such as 'chevron-right' for a row that opens. Defaults to none.
	trailingIcon?: IconName;
	// Whether this is the row just added, such as the visitor counted last: it stands out on a light green fill.
	// Defaults to false.
	isNew?: boolean;
};

export type PeopleListProps = {
	// The rows, in the order they show.
	items: PeopleListItem[];
};

const PeopleList = ({ items }: PeopleListProps) => (
	<ul className="people-list">
		{items.map((person) => (
			<li
				key={person.key}
				className={classNames('people-list-item', person.url && 'has-link', person.isNew && 'is-new')}
			>
				<Avatar
					src={person.avatar?.src}
					name={person.avatar?.name}
					alt={person.avatar?.alt}
					size={32}
				/>
				<span className="people-list-name">
					<span>
						{person.url && (
							<Interactive
								url={person.url}
								value={person.name}
							/>
						)}
						{!person.url && person.name}
					</span>
					{person.sub && <span className="body is-caption people-list-sub">{person.sub}</span>}
				</span>
				{person.tag && <Tag {...person.tag} />}
				{person.actions?.map((action) => (
					<Button
						key={action.value ?? action.ariaLabel}
						size="compact"
						{...action}
					/>
				))}
				{person.value && <span className="body is-caption people-list-value">{person.value}</span>}
				{person.trailingIcon && (
					<span className="people-list-trail">
						<Icon name={person.trailingIcon} />
					</span>
				)}
			</li>
		))}
	</ul>
);

export default PeopleList;

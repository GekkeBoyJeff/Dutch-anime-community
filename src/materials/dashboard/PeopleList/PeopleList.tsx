// PeopleList is people as rows: each with their face, a name and a line under it, and at the end a tag that says where
// they stand or a button to act on them, such as the waiting list of a meetup, who has a role, or who brings what.

import Avatar from '@/materials/basics/Avatar/Avatar';
import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Tag from '@/materials/basics/Tag/Tag';
import type { TagProps } from '@/materials/basics/Tag/Tag';

// One row of the list.
export type PeopleListItem = {
	// A key that stays the same for this row.
	key: string;
	// The address of the face. Defaults to none: Amelia shows.
	avatarUrl?: string;
	// The name, or the thing the row is about ("Tafelkleed").
	name: string;
	// A line under the name ("Bij Daan"). Defaults to none.
	sub?: string;
	// The tag at the end of the row ("Plek 2", "Ingepakt"). Defaults to none.
	tag?: TagProps;
	// A button at the end of the row, instead of a tag ("Tellen"). Defaults to none.
	action?: ButtonProps;
};

export type PeopleListProps = {
	// The rows, in the order they show.
	items: PeopleListItem[];
};

// A name with a line under it is set small, so the two lines fit the row of a single name.
const PeopleList = ({ items }: PeopleListProps) => (
	<ul className="people-list">
		{items.map((person) => (
			<li
				key={person.key}
				className="people-list-item"
			>
				<Avatar
					src={person.avatarUrl}
					size={32}
				/>
				<span className="people-list-name">
					{!person.sub && person.name}
					{person.sub && <span className="body is-small">{person.name}</span>}
					{person.sub && <span className="body is-caption people-list-sub">{person.sub}</span>}
				</span>
				{person.tag && <Tag {...person.tag} />}
				{person.action && (
					<Button
						size="compact"
						{...person.action}
					/>
				)}
			</li>
		))}
	</ul>
);

export default PeopleList;

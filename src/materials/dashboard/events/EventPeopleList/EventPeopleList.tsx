// EventPeopleList is people around an event as rows: each with their face, a name, a line under it and a tag that says
// where they stand, such as the waiting list of a meetup or who brings what to a con, or a button to act on them.

import Avatar from '@/materials/basics/Avatar/Avatar';
import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Tag from '@/materials/basics/Tag/Tag';
import type { TagProps } from '@/materials/basics/Tag/Tag';

// One row of the list.
export type EventPerson = {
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

export type EventPeopleListProps = {
	// The rows, in the order they show.
	items: EventPerson[];
};

// A name with a line under it is set small, so the two lines fit the row of a single name.
const EventPeopleList = ({ items }: EventPeopleListProps) => (
	<ul className="event-people-list">
		{items.map((person) => (
			<li
				key={person.key}
				className="event-people-list-item"
			>
				<Avatar
					src={person.avatarUrl}
					size={32}
				/>
				<span className="event-people-list-name">
					{!person.sub && person.name}
					{person.sub && <span className="body is-small">{person.name}</span>}
					{person.sub && <span className="body is-caption event-people-list-sub">{person.sub}</span>}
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

export default EventPeopleList;

// ConTaskList is the things to arrange for a con, each a row with a tinted icon, what it is and a line under it, how
// many it is about, and a chevron to where it is arranged. The con's "Overzicht", its "Na afloop" and Start on a con day
// show it.

import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Tag from '@/materials/basics/Tag/Tag';

// One thing the event team should arrange, as a row of the list.
export type ConTask = {
	// A key that stays the same for this row.
	key: string;
	// What to arrange, as the row's title.
	title: string;
	// The line under it: who, which block, or how far it is.
	sub: string;
	// The icon in the square at the start of the row.
	icon: IconName;
	// The colour of the square behind the icon: a request purple, a gap red, the packing plain.
	tone: 'purple' | 'red' | 'plain';
	// Where the row leads. Defaults to none: then onClick.
	url?: string;
	// What the row does when it leads to no page, such as opening a dialog. Defaults to none.
	onClick?: () => void;
	// How many it is about, in a badge: people asking or short. Left out when the row names its one thing.
	count?: number;
};

export type ConTaskListProps = {
	// The things to arrange, in the order they show.
	items: ConTask[];
};

const ConTaskList = ({ items }: ConTaskListProps) => (
	<ul className="con-task-list">
		{items.map((task) => (
			<li
				key={task.key}
				className="con-task-list-item"
			>
				<Interactive
					url={task.url}
					onClick={task.onClick}
				>
					<span className={`con-task-list-icon is-${task.tone}`}>
						<Icon name={task.icon} />
					</span>
					<span className="con-task-list-text">
						<span className="body is-small con-task-list-title">{task.title}</span>
						<span className="body is-caption con-task-list-sub">{task.sub}</span>
					</span>
					{task.count !== undefined && (
						<Tag
							value={String(task.count)}
							tone="count"
						/>
					)}
					<Icon name="chevron-right" />
				</Interactive>
			</li>
		))}
	</ul>
);

export default ConTaskList;

// NotificationList is the signed-in member's unread notifications, under the bell and on the "Meldingen" page.

import { animateListRows } from '@/lib/animateListRows';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import IconMark from '@/materials/basics/IconMark/IconMark';
import Interactive from '@/materials/basics/Interactive/Interactive';
import EmptyState from '@/materials/components/EmptyState/EmptyState';

// One notification in the list.
export type NotificationListItem = {
	// Unique in the list.
	id: number;
	// What happened ("Je declaratie is betaald").
	title: string;
	// One line under it with the details ("Treinkaartje · € 18,40").
	text?: string;
	// The icon in the small square before it, after what the notification is about.
	icon: IconName;
	// When it came, as the list writes it ("10 min", "Gisteren", "17 nov").
	when: string;
	// It came today: it stands under "Vandaag", the others under "Eerder".
	isToday: boolean;
	// Where it leads, in the dashboard or on the site. Without it, pressing the row only marks it as read.
	url?: string;
};

export type NotificationListProps = {
	// The notifications, newest first.
	items: NotificationListItem[];
	// Called with the id of the notification that was pressed, to mark it as read (and close a panel around the list).
	onItemOpen?: (id: number) => void;
};

// The groups of the list, in order.
const GROUPS = [
	{
		label: 'Vandaag',
		isToday: true,
	},
	{
		label: 'Eerder',
		isToday: false,
	},
];

// The rows stand under "Vandaag" and "Eerder": an icon in a small square, what happened with a line under it, and when.
// Pressing a row opens where it leads and counts as reading it. The rows in a group glide (animateListRows), not the
// groups as well: rows are what comes and goes, when loading again brings new ones and when one that was read leaves.
const NotificationList = ({
	items,
	onItemOpen,
}: NotificationListProps) => (
	<div className="notification-list">
		{items.length === 0 && (
			<EmptyState
				icon="bell"
				text="Je hebt geen nieuwe meldingen."
			/>
		)}

		{GROUPS.map((group) => {
			const groupItems = items.filter((item) => item.isToday === group.isToday);

			if (groupItems.length === 0) {
				return null;
			}

			return (
				<section
					key={group.label}
					className="notification-list-group"
				>
					<h2 className="notification-list-group-label">{group.label}</h2>
					<ul
						ref={animateListRows}
						className="notification-list-rows"
					>
						{groupItems.map((item) => (
							<li
								key={item.id}
								className="notification-list-row"
							>
								<Interactive
									url={item.url}
									onClick={() => onItemOpen?.(item.id)}
								>
									<IconMark
										icon={item.icon}
										tone="muted"
										shape="square"
									/>
									<span className="notification-list-text">
										<span className="notification-list-title">{item.title}</span>
										{item.text && <span className="notification-list-sub">{item.text}</span>}
									</span>
									<span className="notification-list-when">{item.when}</span>
								</Interactive>
							</li>
						))}
					</ul>
				</section>
			);
		})}
	</div>
);

export default NotificationList;

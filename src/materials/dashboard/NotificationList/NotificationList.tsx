'use client';

// NotificationList is the signed-in member's notifications, under the bell and on the phone's "Meldingen" page. It runs
// in the browser ('use client': React code that also runs on the visitor's device) because the switch between
// "Voor jou" and "Alles" changes the list without loading a new page.

import { useState } from 'react';

import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import VisuallyHidden from '@/materials/basics/VisuallyHidden/VisuallyHidden';
import EmptyState from '@/materials/dashboard/EmptyState/EmptyState';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';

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
	// Not read yet: a tinted row with a dot, and counted in "Voor jou". Defaults to false.
	isNew?: boolean;
	// Where it leads, in the dashboard or on the site. Without it, pressing the row only marks it as read.
	url?: string;
};

export type NotificationListProps = {
	// The notifications, newest first.
	items: NotificationListItem[];
	// Called with the id of the notification that was pressed, to mark it as read (and close a panel around the list).
	onItemOpen?: (id: number) => void;
	// Extra classes on the root element.
	className?: string;
};

// The two filters: what you have not read yet ("Voor jou"), and everything.
type NotificationFilter = 'new' | 'all';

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

// A switch above chooses between "Voor jou" (what is not read yet, with its count) and "Alles"; it opens on "Voor jou"
// when something waits there. The rows stand under "Vandaag" and "Eerder": an icon in a small square, what happened
// with a line under it, and when. An unread row is tinted with a dot. Pressing a row opens where it leads.
const NotificationList = ({
	items,
	onItemOpen,
	className,
}: NotificationListProps) => {
	const newCount = items.filter((item) => item.isNew).length;
	const [filter, setFilter] = useState<NotificationFilter>(newCount > 0 ? 'new' : 'all');
	const visibleItems = filter === 'new' ? items.filter((item) => item.isNew) : items;

	return (
		<div className={classNames('notification-list', className)}>
			<SegmentedControl
				items={[
					{
						value: 'new',
						label: 'Voor jou',
						// No count when everything is read: "Voor jou 0" says nothing.
						count: newCount > 0 ? newCount : undefined,
					},
					{
						value: 'all',
						label: 'Alles',
					},
				]}
				value={filter}
				ariaLabel="Welke meldingen"
				onValueChange={setFilter}
			/>

			{visibleItems.length === 0 && (
				<EmptyState
					icon="bell"
					text={filter === 'new' ? 'Je hebt alles gelezen.' : 'Je hebt nog geen meldingen.'}
				/>
			)}

			{GROUPS.map((group) => {
				const groupItems = visibleItems.filter((item) => item.isToday === group.isToday);

				if (groupItems.length === 0) {
					return null;
				}

				return (
					<section
						key={group.label}
						className="notification-list-group"
					>
						<h2 className="notification-list-group-label">{group.label}</h2>
						<ul className="notification-list-rows">
							{groupItems.map((item) => (
								<li key={item.id}>
									<Interactive
										url={item.url}
										onClick={() => onItemOpen?.(item.id)}
										className={classNames('notification-list-row', item.isNew && 'is-new')}
									>
										<span className="notification-list-icon">
											<Icon name={item.icon} />
										</span>
										<span className="notification-list-text">
											<span className="notification-list-title">
												{/* The dot of an unread row is only colour, so a screen reader hears "Nieuw". */}
												{item.isNew && <VisuallyHidden value="Nieuw: " />}
												{item.title}
											</span>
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
};

export default NotificationList;

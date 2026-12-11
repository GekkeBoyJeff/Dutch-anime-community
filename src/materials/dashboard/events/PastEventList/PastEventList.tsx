// PastEventList is the events that have been, under "Geweest", as short rows, with a button for more where there is
// more; from a tablet up the list stands in a line-drawn box.

import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Title from '@/materials/basics/Title/Title';
import EventList from '@/materials/dashboard/EventList/EventList';
import type { EventListItem } from '@/materials/dashboard/EventList/EventList';

export type PastEventListProps = {
	// The events that have been, newest first.
	items: EventListItem[];
	// A button beside "Geweest", such as "Alles uit 2026": its words, icon and click; it looks outline and small.
	// Defaults to none.
	action?: ButtonProps;
};

const PastEventList = ({
	items,
	action,
}: PastEventListProps) => (
	<section className="past-event-list">
		<div className="past-event-list-head">
			<Title
				value="Geweest"
				size={4}
				element="h2"
			/>
			{action && (
				<Button
					variant="outline"
					size="small"
					{...action}
				/>
			)}
		</div>
		<EventList
			layout="rows"
			items={items}
		/>
	</section>
);

export default PastEventList;

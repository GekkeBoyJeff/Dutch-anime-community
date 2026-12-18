// PastEventList is the events that have been, under "Geweest", as the rows of EventList with a line around them, with a
// button for more where there is more.

import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Title from '@/materials/basics/Title/Title';
import EventList from '@/modules/events/components/EventList/EventList';
import type { EventListItem } from '@/modules/events/components/EventList/EventList';

export type PastEventListProps = {
	// The events that have been, newest first.
	items: EventListItem[];
	// A button beside "Geweest", such as "Alles uit 2026": its words and click; it is drawn as words only.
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
				size="part"
				element="h2"
			/>
			{action && (
				<Button
					variant="text"
					{...action}
				/>
			)}
		</div>
		<EventList
			variant="past"
			items={items}
		/>
	</section>
);

export default PastEventList;

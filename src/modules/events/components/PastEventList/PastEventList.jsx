import Button from '@/materials/basics/Button/Button';
import Title from '@/materials/basics/Title/Title';
import EventList from '@/modules/events/components/EventList/EventList';

/**
 * PastEventList is the events that have been, under "Geweest", as the rows of EventList with a line around them, with a
 * button for more where there is more.
 */
const PastEventList = ({
	// The events that have been, newest first.
	items,
	// A button beside "Geweest", such as "Alles uit 2026": its words and click; it is drawn as words only.
	action,
}) => (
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

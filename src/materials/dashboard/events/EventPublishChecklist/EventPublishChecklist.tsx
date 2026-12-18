// EventPublishChecklist is "Nog nodig om te publiceren": what a draft needs before "Publiceren" works, each line
// ticked once it is there. It shows in the event form and beside a draft, and follows the same rule as the "Publiceren"
// button: a place, and for a meetup or a con a photo, which is the first thing people see in the agenda.

import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';
import ListItem from '@/materials/components/ListItem/ListItem';
import type { Enums } from '@/types/database.types';

export type EventPublishChecklistProps = {
	// The kind: an online event needs no photo.
	kind: Enums<'event_kind'>;
	// Whether the name, the date and the place are filled in.
	hasWhenAndWhere: boolean;
	// Whether there is a photo.
	hasPhoto: boolean;
	// The photo's file name, under "Een foto" once it is known. Defaults to none.
	photoName?: string;
	// The spots as the team set them ("12", "Geen limiet"). They are never missing (no limit is a choice too), but they
	// are listed so the team sees them once more before it goes out. Leave it out in the form, whose preview shows the
	// spots in its head already. Defaults to none.
	spots?: string;
	// 'card' is a card with a heading (beside a draft); 'list' is the list under a small caption (in the form). Defaults
	// to 'card'.
	layout?: 'card' | 'list';
};

// One thing a draft needs.
type PublishRequirement = {
	// What it is ("Een foto").
	label: string;
	// What is filled in, such as the number of spots or the photo's file name. Defaults to none.
	sub?: string;
	// Whether it is there: then it shows a tick and "Klaar".
	isDone: boolean;
};

type RequirementListProps = {
	// What the draft needs, in the order the form asks for it.
	items: PublishRequirement[];
};

// The requirements as a list, each with a tick once it is there and a clock until then.
const RequirementList = ({ items }: RequirementListProps) => (
	<ul>
		{items.map((requirement) => (
			<ListItem
				key={requirement.label}
				mark={{
					icon: requirement.isDone ? 'check' : 'clock',
					tone: requirement.isDone ? 'green' : 'muted',
				}}
				title={requirement.label}
				sub={requirement.sub}
				value={requirement.isDone ? 'Klaar' : 'Nog nodig'}
			/>
		))}
	</ul>
);

const EventPublishChecklist = ({
	kind,
	hasWhenAndWhere,
	hasPhoto,
	photoName,
	spots,
	layout = 'card',
}: EventPublishChecklistProps) => {
	const requirements: PublishRequirement[] = [
		{
			label: 'Naam, datum en plek',
			isDone: hasWhenAndWhere,
		},
	];

	if (spots) {
		requirements.push({
			label: 'Plekken',
			sub: spots,
			isDone: true,
		});
	}

	if (kind !== 'online') {
		requirements.push({
			label: 'Een foto',
			sub: photoName,
			isDone: hasPhoto,
		});
	}

	if (layout === 'list') {
		return (
			<section className={`event-publish-checklist is-${layout}`}>
				<Title
					text="Nog nodig om te publiceren"
					size="caption"
					element="h2"
				/>
				<RequirementList items={requirements} />
			</section>
		);
	}

	return (
		<Card
			variant="outline"
			title="Nog nodig om te publiceren"
			className={`event-publish-checklist is-${layout}`}
		>
			<RequirementList items={requirements} />
		</Card>
	);
};

export default EventPublishChecklist;

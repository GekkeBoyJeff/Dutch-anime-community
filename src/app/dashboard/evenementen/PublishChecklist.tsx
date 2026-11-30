import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import VisuallyHidden from '@/materials/basics/VisuallyHidden/VisuallyHidden';
import type { Database } from '@/types/database.types';

// "Nog nodig om te publiceren": what a concept needs before "Publiceren" works, each line ticked once it is there. It
// shows in the event form and beside a concept, and follows the same rule as the "Publiceren" button: a place, and for
// a meetup or a con a photo, which is the first thing people see in the agenda.

type EventKind = Database['public']['Enums']['event_kind'];

type PublishChecklistProps = {
	// The kind: an online event needs no photo.
	kind: EventKind;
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
	// In the form the list sits under a small caption and a ticked line stays as it is; beside a concept it is a card
	// with a heading and a ticked line is struck through. Defaults to false.
	isInForm?: boolean;
};

// One thing a concept needs.
type Requirement = {
	label: string;
	// What is filled in, such as the number of spots or the photo's file name.
	sub?: string;
	isDone: boolean;
};

const PublishChecklist = ({
	kind,
	hasWhenAndWhere,
	hasPhoto,
	photoName,
	spots,
	isInForm = false,
}: PublishChecklistProps) => {
	const requirements: Requirement[] = [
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

	return (
		<section className={classNames('publish-checklist', isInForm ? 'is-in-form' : 'event-page-card')}>
			<h2 className={isInForm ? 'body is-caption' : 'title is-h4'}>Nog nodig om te publiceren</h2>
			<ul className="publish-checklist-list">
				{requirements.map((requirement) => (
					<li
						key={requirement.label}
						className={requirement.isDone ? 'is-done' : undefined}
					>
						<span className="publish-checklist-box">
							{requirement.isDone && <Icon name="check" />}
						</span>
						<span className="publish-checklist-text">
							<span className="body is-small publish-checklist-label">{requirement.label}</span>
							{requirement.sub && <span className="body is-caption">{requirement.sub}</span>}
						</span>
						{/* The tick alone does not tell a screen reader it is done. */}
						<VisuallyHidden value={requirement.isDone ? 'klaar' : 'nog nodig'} />
					</li>
				))}
			</ul>
		</section>
	);
};

export default PublishChecklist;

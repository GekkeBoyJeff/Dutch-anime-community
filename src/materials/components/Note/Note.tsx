// Note is a small note in a line-drawn box, under or beside the main content of a block: a title, a sentence and one
// way on, such as "Rollen worden gevraagd, niet verdiend" under the team or "Liever tijd dan geld?" beside the donation.

import { classNames } from '@/lib/classNames';
import type { Action } from '@/materials/basics/Actions/Actions';
import Button from '@/materials/basics/Button/Button';
import Link from '@/materials/basics/Link/Link';

export type NoteProps = {
	// The short title: 'Rollen worden gevraagd, niet verdiend'.
	title: string;
	// One or two sentences under it.
	text?: string;
	// Where the note leads: its words and url, and for a button its look (outline by default) and icon. Leave it out for
	// a note without a way on, as one filled in the page editor before its button is.
	action?: Action;
	// How the action looks: a button, or a text link with an arrow for a note beside a bigger choice, such as the amount
	// on "Steun DAC". Defaults to 'button'.
	actionStyle?: 'button' | 'link';
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

// The words stand above the action on a phone and beside it from a tablet up.
const Note = ({
	title,
	text,
	action,
	actionStyle = 'button',
	className,
}: NoteProps) => {
	return (
		<div className={classNames('note', className)}>
			<div>
				<p className="title is-h4">{title}</p>
				{text && (
					<p className="body is-small note-text">{text}</p>
				)}
			</div>
			{action && (actionStyle === 'link' && action.url ? (
				<Link
					value={action.value}
					url={action.url}
					target={action.target}
					icon={action.target === '_blank' ? 'arrow-up-right' : 'arrow-right'}
					className="note-action"
				/>
			) : (
				<Button
					variant={action.variant ?? 'outline'}
					value={action.value}
					url={action.url}
					target={action.target}
					icon={action.icon}
					className="note-action"
				/>
			))}
		</div>
	);
};

export default Note;

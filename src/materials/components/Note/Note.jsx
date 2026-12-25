import { classNames } from '@/lib/classNames';
import Actions from '@/materials/basics/Actions/Actions';
import Link from '@/materials/basics/Link/Link';
import Title from '@/materials/basics/Title/Title';

/**
 * Note is a small note in a line-drawn box, under or beside the main content of a block: a title, a sentence and one
 * way on, such as "Rollen worden gevraagd, niet verdiend" under the team or "Ook een verhaal?" under the stories.
 *
 * The words stand above the action on a phone and beside it from a tablet up.
 */
const Note = ({
	title,
	text,
	action,
	actionStyle = 'button',
	className,
}) => {
	return (
		<div className={classNames('note', className)}>
			<div>
				<Title
					value={title}
					size={4}
					element="p"
				/>
				{text && (
					<p className="body is-small note-text">{text}</p>
				)}
			</div>
			{action && (actionStyle === 'link' ? (
				<Link
					value={action.value}
					url={action.url}
					target={action.target}
					icon={action.target === '_blank' ? 'arrow-up-right' : 'arrow-right'}
				/>
			) : (
				<Actions
					actions={[action]}
					defaultVariant="outline"
				/>
			))}
		</div>
	);
};

export default Note;

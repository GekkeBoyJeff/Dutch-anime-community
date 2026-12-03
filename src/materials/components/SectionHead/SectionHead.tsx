// SectionHead is the head every section of the site opens with: a label (the word from the menu), a title of one
// sentence and an intro, under each other. A link or the one button of a page head sits under the intro; every other
// button goes under the section's content. It takes the width it is given, up to a readable line, so in a narrow column
// beside its content it fills that column.

import { classNames } from '@/lib/classNames';
import type { Action } from '@/materials/basics/Actions/Actions';
import Button from '@/materials/basics/Button/Button';
import Content from '@/materials/basics/Content/Content';
import Link from '@/materials/basics/Link/Link';
import Title from '@/materials/basics/Title/Title';

// A text link with an arrow under the intro, to more of what the section shows ("Al het nieuws").
export type SectionHeadLink = {
	// The link text.
	value: string;
	// Where the link goes.
	url: string;
};

export type SectionHeadProps = {
	// A word above the title, the word from the menu that leads to this part: 'Agenda'.
	label?: string;
	// One sentence with a full stop: 'Dit gaat er gebeuren.'. May contain HTML, such as a <br>.
	title: string;
	// One or two sentences under the title. May contain simple HTML.
	intro?: string;
	// A text link with an arrow under the intro.
	link?: SectionHeadLink;
	// One button under the intro, only in the head of a page that leads somewhere at once ('Naar de Discord-server'
	// on "Word lid"). Buttons without a variant are 'primary'.
	action?: Action;
	// The heading level of the title: 2 for a section on a page, 1 for the head of the page itself. Defaults to 2.
	level?: 1 | 2;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

const SectionHead = ({
	label,
	title,
	intro,
	link,
	action,
	level = 2,
	className,
}: SectionHeadProps) => {
	return (
		<div className={classNames('section-head', className)}>
			<div className="section-head-title">
				{label && (
					<p className="section-head-label">{label}</p>
				)}
				<Title
					value={title}
					size={1}
					element={`h${level}`}
				/>
			</div>

			{(intro || link || action) && (
				<div className="section-head-body">
					{intro && (
						<Content
							value={intro}
							size="large"
							className="section-head-intro"
						/>
					)}
					{link && (
						<Link
							value={link.value}
							url={link.url}
							icon="arrow-right"
							className="section-head-link"
						/>
					)}
					{action && (
						<Button
							variant={action.variant ?? 'primary'}
							value={action.value}
							url={action.url}
							target={action.target}
							icon={action.icon}
						/>
					)}
				</div>
			)}
		</div>
	);
};

export default SectionHead;

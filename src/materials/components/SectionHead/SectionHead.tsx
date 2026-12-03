// SectionHead is the head every section of the site opens with: a label (the word from the menu), a title of one
// sentence and an intro, under each other in one column. A link or the one button of a page head sits under the intro;
// every other button goes under the section's content.

import { classNames } from '@/lib/classNames';
import type { Action } from '@/materials/basics/Actions/Actions';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import type { ResponsiveSpan } from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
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

// How the head is laid out. In every layout the intro sits under the title.
// default: on the left edge, the title on up to eight columns and the intro on six, the head of nearly every section.
// stacked: the title and the intro take the whole width they are given at every screen width, the intro in body size
// ("Vragen", with the questions beside it).
// beside: the title takes the whole width it is given; the intro stays large and keeps the default head's nine columns
// on a tablet, and takes the whole width on a desktop, where the head stands in a column beside the content.
export type SectionHeadLayout = 'default' | 'stacked' | 'beside';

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
	// How the head is laid out (see SectionHeadLayout). Defaults to 'default'.
	layout?: SectionHeadLayout;
	// The heading level of the title: 2 for a section on a page, 1 for the head of the page itself. Defaults to 2.
	level?: 1 | 2;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

// Where the title sits per layout. On a desktop it keeps to eight columns, so a long sentence breaks before it runs
// across the section. The title column holds the label too, so the label stays right above it.
const TITLE_SPANS: Record<SectionHeadLayout, ResponsiveSpan> = {
	default: {
		default: 12,
		desktop: 8,
	},
	stacked: 12,
	beside: 12,
};

// Where the intro and the link sit per layout: on a short line, nine columns on a tablet and six on a desktop. Together
// with the title they are always wider than the twelve columns, so the intro starts on a row of its own.
const ASIDE_SPANS: Record<SectionHeadLayout, ResponsiveSpan> = {
	default: {
		default: 12,
		tablet: 9,
		desktop: 6,
	},
	stacked: 12,
	beside: {
		default: 12,
		tablet: 9,
		desktop: 12,
	},
};

const SectionHead = ({
	label,
	title,
	intro,
	link,
	action,
	layout = 'default',
	level = 2,
	className,
}: SectionHeadProps) => {
	return (
		<Columns className={classNames('section-head', `is-${layout}`, className)}>
			<Column span={TITLE_SPANS[layout]}>
				{label && (
					<p className="section-head-label">{label}</p>
				)}
				<Title
					value={title}
					size={1}
					element={`h${level}`}
				/>
			</Column>

			{(intro || link || action) && (
				<Column
					span={ASIDE_SPANS[layout]}
					className="section-head-aside"
				>
					{intro && (
						<Content
							value={intro}
							size={layout === 'stacked' ? 'standard' : 'large'}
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
				</Column>
			)}
		</Columns>
	);
};

export default SectionHead;

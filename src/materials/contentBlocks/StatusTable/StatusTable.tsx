// StatusTable is the "Tabel met status" block: a table of rows with a name, what it is about and whether it is open,
// such as the teams volunteers can help in on "Help mee". A role is asked for, never earned, and there is not always
// room, so every row says plainly whether it is open.

import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import Content from '@/materials/basics/Content/Content';
import Link from '@/materials/basics/Link/Link';
import Section from '@/materials/basics/Section/Section';
import type { Colorset } from '@/materials/basics/Section/Section';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import SectionHead from '@/materials/components/SectionHead/SectionHead';
import type { SectionHeadProps } from '@/materials/components/SectionHead/SectionHead';

// A text link after the status, to the Help mee form: 'Geef je op', 'Laat het weten'.
export type StatusTableLink = {
	// The link text.
	value: string;
	// Where the link goes.
	url: string;
};

// One team volunteers can help in, with whether it takes people now.
export type StatusTableRow = {
	// The name of the team: 'Standcrew'.
	team: string;
	// Where or what, in a few words under the name: 'Op de stand bij een con'.
	subtitle?: string;
	// What you do there, in a sentence or two.
	task: string;
	// Whether the team takes people now: a green tag when it does, a grey one when it does not. The editor sets it per
	// team on the page.
	isOpen: boolean;
	// The words in the tag: 'Open', 'Open voor Dutch Comic Con', 'Nu niet open'.
	status: string;
	// The link to sign up or to let us know. Leave it out where nobody can sign up: the leaders ask moderators
	// themselves.
	action?: StatusTableLink;
};

// The words above the three columns of the table, shown on a desktop only.
export type StatusTableHeadings = {
	// Above the teams: 'Team'.
	team: string;
	// Above what you do: 'Wat je doet'.
	task: string;
	// Above the status: 'Nu'.
	status: string;
};

export type StatusTableProps = {
	// The section's colour, one of the five colorsets. Defaults to White ('white').
	colorset?: Colorset;
	// The head of the section (see SectionHeadProps): a word above the title, one sentence with a full stop ('Wat er nu
	// open staat.') and an intro beside it.
	heading: SectionHeadProps;
	// The heading level of the block's title: 1 when the block opens the page, so its title is the page's only <h1>; 2
	// lower on a page. The page sets it from the block's place (PageBlocks). Defaults to 2.
	level?: 1 | 2;
	// The words above the columns of the table. Without them the table has no header row.
	headings?: StatusTableHeadings;
	// The teams, in the order they are shown. Defaults to none.
	items?: StatusTableRow[];
};

const StatusTable = ({
	colorset = 'white',
	heading,
	level = 2,
	headings,
	items = [],
}: StatusTableProps) => {
	return (
		<Section
			colorset={colorset}
			className="status-table"
		>
			<Container>
				<SectionHead
					{...heading}
					level={level}
					className="status-table-head"
				/>

				<div className="status-table-table">
					{headings && (
						<Columns className="status-table-headings">
							<Column span={4}>{headings.team}</Column>
							<Column span={5}>{headings.task}</Column>
							<Column span={3}>{headings.status}</Column>
						</Columns>
					)}

					{items.map((role) => (
						<Columns
							key={role.team}
							className="status-table-row"
						>
							<Column
								span={{
									default: 12,
									desktop: 4,
								}}
							>
								<Title
									value={role.team}
									size={3}
									element="h3"
								/>
								{role.subtitle && (
									<p className="body is-small status-table-subtitle">{role.subtitle}</p>
								)}
							</Column>

							<Column
								span={{
									default: 12,
									desktop: 5,
								}}
							>
								<Content
									value={role.task}
									size="standard"
									className="status-table-task"
								/>
							</Column>

							<Column
								span={{
									default: 12,
									desktop: 3,
								}}
								className="status-table-status"
							>
								<Tag
									value={role.status}
									tone={role.isOpen ? 'good' : 'expired'}
								/>
								{role.action && (
									<Link
										value={role.action.value}
										url={role.action.url}
										icon="arrow-right"
									/>
								)}
							</Column>
						</Columns>
					))}
				</div>
			</Container>
		</Section>
	);
};

export default StatusTable;

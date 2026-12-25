import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import Content from '@/materials/basics/Content/Content';
import Link from '@/materials/basics/Link/Link';
import Section from '@/materials/basics/Section/Section';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import SectionHead from '@/materials/components/SectionHead/SectionHead';

/**
 * StatusTable is the "Tabel met status" block: a table of rows with a name, what it is about and whether it is open,
 * such as the teams volunteers can help in on "Help mee". A role is asked for, never earned, and there is not always
 * room, so every row says plainly whether it is open.
 */
const StatusTable = ({
	// The section's colour, one of the colorsets. Defaults to White ('white').
	colorset = 'white',
	// The head of the section (see SectionHead): a word above the title, one sentence with a full stop ('Wat er nu
	// open staat.') and an intro beside it.
	heading,
	// The heading level of the block's title: 1 when the block opens the page, so its title is the page's only <h1>; 2
	// lower on a page. The page sets it from the block's place (PageBlocks). Defaults to 2.
	level = 2,
	// The words above the three columns of the table, shown on a desktop only. Without them the table has no header
	// row.
	// team: Above the teams: 'Team'.
	// task: Above what you do: 'Wat je doet'.
	// status: Above the status: 'Nu'.
	headings,
	// The teams volunteers can help in, in the order they are shown, each with whether it takes people now.
	// team: The name of the team: 'Standcrew'.
	// subtitle: Where or what, in a few words under the name: 'Op de stand bij een con'.
	// task: What you do there, in a sentence or two.
	// isOpen: Whether the team takes people now: a green tag when it does, a grey one when it does not. The editor sets it
	//   per team on the page.
	// status: The words in the tag: 'Open', 'Open voor Dutch Comic Con', 'Nu niet open'.
	// action: The link to sign up or to let us know, a text link after the status to the Help mee form: 'Geef je op',
	//   'Laat het weten'. Leave it out where nobody can sign up: the leaders ask moderators themselves.
	//   value: The link text.
	//   url: Where the link goes.
	items = [],
}) => {
	return (
		<Section
			colorset={colorset}
			className="status-table"
		>
			<Container>
				<SectionHead
					{...heading}
					level={level}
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
							<Column span={{ desktop: 4 }}>
								<Title
									value={role.team}
									size={3}
									element="h3"
								/>
								{role.subtitle && (
									<p className="body is-small status-table-subtitle">{role.subtitle}</p>
								)}
							</Column>

							<Column span={{ desktop: 5 }}>
								<Content
									value={role.task}
									size="standard"
								/>
							</Column>

							<Column
								span={{ desktop: 3 }}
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

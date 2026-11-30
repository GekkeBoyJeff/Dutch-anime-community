// TeamGrid is the "Teamkaarten" block: the people who run DAC, each with their own member card and what they are
// responsible for. Large (Het team) puts them under a short head per group; small (Over DAC) shows everyone in one row.
// Under it a note that roles are asked for, never earned.

import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import Section from '@/materials/basics/Section/Section';
import type { Colorset } from '@/materials/basics/Section/Section';
import Title from '@/materials/basics/Title/Title';
import Note from '@/materials/components/Note/Note';
import type { NoteProps } from '@/materials/components/Note/Note';
import SectionHead from '@/materials/components/SectionHead/SectionHead';
import type { SectionHeadProps } from '@/materials/components/SectionHead/SectionHead';
import TeamMember from '@/materials/components/TeamMember/TeamMember';
import type { TeamMemberProps, TeamMemberSize } from '@/materials/components/TeamMember/TeamMember';

// The groups of the team, each named after what it does: the leaders (oyabun, hoofd yakuza), the moderators
// (yakuza, trial yakuza), the event team (event manager, stand-staff) and the site (redacteur, web-developer).
export type TeamGroup = 'leadership' | 'moderation' | 'events' | 'site';

// One person in the team: their card, role and points, and the group they stand in. Someone without a group
// stands after the groups, under no head.
export type TeamPerson = TeamMemberProps & {
	// The group they stand in. Leave it out for no group.
	group?: TeamGroup;
};

export type TeamGridProps = {
	// The section's colour: White ('white') on Het team and Over DAC, Paper ('light') where the section above is
	// white. Defaults to 'white'.
	colorset?: Colorset;
	// The head (see SectionHeadProps): a word above the title ('Het team'), one sentence with a full stop ('Wie DAC
	// draait.' on Het team, 'Wie wat doet.' on Over DAC), an intro, and a text link under it ('Het hele team', to Het
	// team, on Over DAC).
	heading: SectionHeadProps;
	// The heading level of the title: 1 when the block is the head of the page (Het team), 2 for a section lower on
	// a page (Over DAC). The group heads are one level lower. The page sets it from the block's place (PageBlocks).
	// Defaults to 2.
	level?: 1 | 2;
	// The people of the team, each with their card, role, points and group. loadTeam fills them from the ranks.
	// Defaults to none.
	items?: TeamPerson[];
	// large: per group a short head and the cards beside it, two to a row, at L from the desktop up (Het team).
	// small: everyone in one grid of three, cards at M, without the group heads (Over DAC). Defaults to large.
	cardSize?: TeamMemberSize;
	// The note under the team, with one button: that a role is asked for, and where to see what is open now
	// ('Wat er nu open staat', to Help mee).
	note?: NoteProps;
	// An id, so a button can jump to the team: 'team' for 'Wie wat doet' in the head of Over DAC. Defaults to none.
	id?: string;
};

// The people of one group, or of no group, in the order they were given.
type TeamRow = {
	// The group, or nothing for the people without one.
	group?: TeamGroup;
	members: TeamPerson[];
};

// The short head of each group. The groups are fixed (they follow the roles), so their heads are written here,
// not in the page editor.
const GROUP_HEADS: Record<TeamGroup, { title: string; intro: string }> = {
	leadership: {
		title: 'De leiding',
		intro: 'Beslist over de koers, het geld en wie welke rol krijgt.',
	},
	moderation: {
		title: 'De moderatie',
		intro: 'Houdt Discord, de meetups en de stand veilig. Elke melding en elk ticket komt bij hen.',
	},
	events: {
		title: 'Events en de stand',
		intro: 'Bedenkt en regelt de meetups en de cons, en staat zelf op de stand.',
	},
	site: {
		title: 'De site',
		intro: 'Schrijft het nieuws en houdt de pagina’s bij.',
	},
};

// The groups in the order they stand on the page.
const GROUPS: TeamGroup[] = ['leadership', 'moderation', 'events', 'site'];

// Puts the people in rows per group, in the order of GROUPS, and leaves out a group without people. People without a
// group come last, in a row of their own.
const sortIntoGroups = (members: TeamPerson[]): TeamRow[] => {
	const rows: TeamRow[] = [];

	for (const group of GROUPS) {
		const groupMembers = members.filter((member) => member.group === group);

		if (groupMembers.length > 0) {
			rows.push({
				group,
				members: groupMembers,
			});
		}
	}

	const ungrouped = members.filter((member) => member.group === undefined);

	if (ungrouped.length > 0) {
		rows.push({ members: ungrouped });
	}

	return rows;
};

const TeamGrid = ({
	colorset = 'white',
	heading,
	level = 2,
	items = [],
	cardSize = 'large',
	note,
	id,
}: TeamGridProps) => {
	const rows = sortIntoGroups(items);
	const membersInGroupOrder = rows.flatMap((row) => row.members);

	return (
		<Section
			id={id}
			colorset={colorset}
			className={`team-grid is-${cardSize}`}
		>
			<Container>
				<SectionHead
					{...heading}
					level={level}
					className="team-grid-head"
				/>

				{cardSize === 'large' && rows.map((row) => (
					<Columns
						key={row.group ?? 'ungrouped'}
						className="team-grid-group"
					>
						{row.group && (
							<Column
								span={{
									default: 12,
									desktop: 4,
								}}
								className="team-grid-group-head"
							>
								<Title
									value={GROUP_HEADS[row.group].title}
									size={2}
									element={level === 1 ? 'h2' : 'h3'}
								/>
								<p className="body is-large team-grid-group-intro">{GROUP_HEADS[row.group].intro}</p>
							</Column>
						)}

						{/* Without a head the cards still stand on columns 5–12, in line with the groups above. */}
						<Column
							span={{
								default: 12,
								desktop: 8,
							}}
							offset={row.group ? undefined : { desktop: 4 }}
						>
							<Columns className="team-grid-group-members">
								{row.members.map((member, index) => (
									<Column
										key={`${member.card.name}-${index}`}
										span={{
											default: 12,
											tablet: 6,
										}}
									>
										<TeamMember
											card={member.card}
											role={member.role}
											responsibilities={member.responsibilities}
											size="large"
										/>
									</Column>
								))}
							</Columns>
						</Column>
					</Columns>
				))}

				{cardSize === 'small' && (
					<Columns
						scroll={{
							default: 93,
							tablet: 47,
						}}
						label={heading.label ?? heading.title}
						className="team-grid-members"
					>
						{membersInGroupOrder.map((member, index) => (
							<Column
								key={`${member.card.name}-${index}`}
								span={{
									default: 12,
									desktop: 4,
								}}
							>
								<TeamMember
									card={member.card}
									role={member.role}
									responsibilities={member.responsibilities}
									size="small"
								/>
							</Column>
						))}
					</Columns>
				)}

				{items.length === 0 && (
					<p className="body team-grid-empty">Het team-grid staat hier binnenkort.</p>
				)}

				{note && (
					<Note
						{...note}
						className="team-grid-note"
					/>
				)}
			</Container>
		</Section>
	);
};

export default TeamGrid;

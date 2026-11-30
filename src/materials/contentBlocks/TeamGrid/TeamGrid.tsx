'use client';

// TeamGrid is the "Teamkaarten" block: everyone who runs DAC as a wall of faces, each with their name and role. With
// the groups ("Het team") the groups stand beside the wall with what each does, and pointing at a group or picking it
// keeps only its faces in colour. Without them ("Over DAC") the wall stands alone. A face turns into the person's member
// card with what they are responsible for (TeamMember). Under the wall a note that roles are asked for, never earned.

// 'use client' makes this block also run in the browser: the group a visitor points at or picks is state there.

import { Fragment, useState } from 'react';

import { classNames } from '@/lib/classNames';
import type { Responsive } from '@/lib/responsive';
import Avatar from '@/materials/basics/Avatar/Avatar';
import Column from '@/materials/basics/Column/Column';
import type { ResponsiveSpan } from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Pill from '@/materials/basics/Pill/Pill';
import Section from '@/materials/basics/Section/Section';
import type { Colorset } from '@/materials/basics/Section/Section';
import Title from '@/materials/basics/Title/Title';
import Note from '@/materials/components/Note/Note';
import type { NoteProps } from '@/materials/components/Note/Note';
import SectionHead from '@/materials/components/SectionHead/SectionHead';
import type { SectionHeadProps } from '@/materials/components/SectionHead/SectionHead';
import TeamMember from '@/materials/components/TeamMember/TeamMember';
import type { TeamMemberProps, TeamMemberSide } from '@/materials/components/TeamMember/TeamMember';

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
	// Shows the groups beside the faces, each with what it does, and lets a visitor pick one (Het team). Off, the faces
	// stand alone, six to a row on a desktop (Over DAC). Defaults to true.
	hasGroups?: boolean;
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

// One person in the wall, with the way their card opens, worked out from where they stand.
type PlacedPerson = {
	person: TeamPerson;
	opensTo: Responsive<TeamMemberSide>;
};

// The people of one group in the wall, or of no group.
type WallRow = {
	// The group, or nothing for the people without one.
	group?: TeamGroup;
	faces: PlacedPerson[];
};

// How the wall is laid out: how many faces stand in a row on each screen, and how many of the 12 grid columns one
// face takes.
type WallLayout = {
	phone: number;
	tablet: number;
	desktop: number;
	cellSpan: ResponsiveSpan;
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

// Beside the groups the wall has four faces to a row. Alone it has the whole width: six on a desktop, three on a tablet.
// On a phone there are always two; with the groups, each group starts a row of its own under its head.
const WALL_WITH_GROUPS: WallLayout = {
	phone: 2,
	tablet: 4,
	desktop: 4,
	cellSpan: {
		default: 6,
		tablet: 3,
	},
};

const WALL_ALONE: WallLayout = {
	phone: 2,
	tablet: 3,
	desktop: 6,
	cellSpan: {
		default: 6,
		tablet: 4,
		desktop: 2,
	},
};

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

// A face in the left half of its row opens its card towards the end, one in the right half towards the start, so the
// card and the list stay on the screen.
const getSide = (column: number, columns: number): TeamMemberSide => (column < columns / 2 ? 'end' : 'start');

// Works out for every person which way their card opens on each screen. On a phone with the groups, each group starts a
// row of its own, so the column there counts within the group; everywhere else the wall runs on from group to group.
const placeFaces = (rows: TeamRow[], wall: WallLayout, hasGroups: boolean): WallRow[] => {
	const wallRows: WallRow[] = [];
	let wallIndex = 0;

	for (const row of rows) {
		const faces: PlacedPerson[] = [];

		row.members.forEach((person, indexInGroup) => {
			const phoneIndex = hasGroups ? indexInGroup : wallIndex;

			faces.push({
				person,
				opensTo: {
					default: getSide(phoneIndex % wall.phone, wall.phone),
					tablet: getSide(wallIndex % wall.tablet, wall.tablet),
					desktop: getSide(wallIndex % wall.desktop, wall.desktop),
				},
			});
			wallIndex += 1;
		});

		wallRows.push({
			group: row.group,
			faces,
		});
	}

	return wallRows;
};

const TeamGrid = ({
	colorset = 'white',
	heading,
	level = 2,
	items = [],
	hasGroups = true,
	note,
	id,
}: TeamGridProps) => {
	// The group a visitor picked, and the one under the pointer now. The one under the pointer goes first.
	const [pickedGroup, setPickedGroup] = useState<TeamGroup>();
	const [pointedGroup, setPointedGroup] = useState<TeamGroup>();
	const litGroup = pointedGroup ?? pickedGroup;

	const wall = hasGroups ? WALL_WITH_GROUPS : WALL_ALONE;
	const wallRows = placeFaces(sortIntoGroups(items), wall, hasGroups);
	const groupHeadElement = level === 1 ? 'h2' : 'h3';

	return (
		<Section
			id={id}
			colorset={colorset}
			className="team-grid"
		>
			<Container>
				<SectionHead
					{...heading}
					level={level}
					className="team-grid-head"
				/>

				{items.length > 0 && (
					<Columns className="team-grid-body">
						{hasGroups && (
							<Column
								span={{
									default: 12,
									desktop: 4,
								}}
								className="team-grid-groups"
							>
								<Pill
									value="Iedereen"
									count={items.length}
									isActive={pickedGroup === undefined}
									onClick={() => setPickedGroup(undefined)}
									className="team-grid-everyone"
								/>
								<Columns className="team-grid-group-list">
									{wallRows.map((row) => row.group && (
										<Column
											key={row.group}
											span={{
												default: 12,
												tablet: 6,
												desktop: 12,
											}}
										>
											<Interactive
												ariaPressed={pickedGroup === row.group}
												onClick={() => setPickedGroup(row.group)}
												onMouseEnter={() => setPointedGroup(row.group)}
												onMouseLeave={() => setPointedGroup(undefined)}
												onFocus={() => setPointedGroup(row.group)}
												onBlur={() => setPointedGroup(undefined)}
												className={classNames('team-grid-group', `is-${row.group}`, pickedGroup === row.group && 'is-picked')}
											>
												<span className="team-grid-group-top">
													<span className="title is-h4">{GROUP_HEADS[row.group].title}</span>
													<span
														className="team-grid-group-faces"
														aria-hidden="true"
													>
														{row.faces.map(({ person }, index) => (
															<Avatar
																key={`${person.card.name}-${index}`}
																src={person.card.photoUrl}
																size={32}
																className="team-grid-group-face"
															/>
														))}
													</span>
												</span>
												<span className="body is-small team-grid-group-intro">{GROUP_HEADS[row.group].intro}</span>
											</Interactive>
										</Column>
									))}
								</Columns>
							</Column>
						)}

						<Column
							span={hasGroups ? {
								default: 12,
								desktop: 8,
							} : undefined}
						>
							<Columns className="team-grid-wall">
								{wallRows.map((row) => (
									<Fragment key={row.group ?? 'ungrouped'}>
										{/* On a phone each group starts with its head, since the list of groups beside the wall is
										    left out there. From a tablet up that list shows, so these heads are hidden. */}
										{hasGroups && row.group && (
											<Column className="team-grid-wall-head">
												<Title
													value={GROUP_HEADS[row.group].title}
													size={4}
													element={groupHeadElement}
												/>
												<p className="body is-small team-grid-group-intro">{GROUP_HEADS[row.group].intro}</p>
											</Column>
										)}
										{row.faces.map(({ person, opensTo }, index) => (
											<Column
												key={`${person.card.name}-${index}`}
												span={wall.cellSpan}
												className={classNames(
													'team-grid-cell',
													row.group && `is-${row.group}`,
													litGroup !== undefined && row.group === litGroup && 'is-lit',
													litGroup !== undefined && row.group !== litGroup && 'is-dimmed',
												)}
											>
												<TeamMember
													card={person.card}
													role={person.role}
													responsibilities={person.responsibilities}
													opensTo={opensTo}
												/>
											</Column>
										))}
									</Fragment>
								))}
							</Columns>
						</Column>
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

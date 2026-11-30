'use client';

// TeamGrid is the "Teamkaarten" block: everyone who runs DAC, each as a card with their face, name, Discord username,
// role and what they do (TeamMember). With the groups ("Het team") a row of pills above the cards picks one group.
// "Bekijk ledenkaart" on a card opens that person's member card large (TeamMemberViewer), from where a visitor goes
// through the rest of the team. Under the cards a note that roles are asked for, never earned.

// 'use client' makes this block also run in the browser: the picked group and the open member card are state there.

import { useState } from 'react';

import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import Pill from '@/materials/basics/Pill/Pill';
import Section from '@/materials/basics/Section/Section';
import type { Colorset } from '@/materials/basics/Section/Section';
import type { MemberCardProps } from '@/materials/components/MemberCard/MemberCard';
import Note from '@/materials/components/Note/Note';
import type { NoteProps } from '@/materials/components/Note/Note';
import SectionHead from '@/materials/components/SectionHead/SectionHead';
import type { SectionHeadProps } from '@/materials/components/SectionHead/SectionHead';
import TeamMember from '@/materials/components/TeamMember/TeamMember';
import type { TeamMemberPerson } from '@/materials/components/TeamMember/TeamMember';
import TeamMemberViewer from '@/materials/components/TeamMemberViewer/TeamMemberViewer';

// The groups of the team, each named after what it does: the leaders (oyabun, hoofd yakuza), the moderators
// (yakuza, trial yakuza), the event team (event manager, stand-staff) and the site (redacteur, web-developer).
export type TeamGroup = 'leadership' | 'moderation' | 'events' | 'site';

// One person in the team, as loadTeam fills them and the page stores what the editor wrote for them.
export type TeamPerson = {
	// Their member card: face, name, username and rank.
	card: MemberCardProps;
	// What they do in the team: 'Oyabun', 'Redacteur'. Without it their card has no role.
	role?: string;
	// What they are responsible for, written by the editor: three short points. Defaults to none.
	responsibilities?: string[];
	// The group they stand in. Leave it out for no group.
	group?: TeamGroup;
};

export type TeamGridProps = {
	// The section's colour: Plum ('dark') on Het team, White ('white') on Over DAC. The card takes its colours from
	// it. Defaults to 'white'.
	colorset?: Colorset;
	// The head (see SectionHeadProps): a word above the title ('Het team'), one sentence with a full stop ('Wie DAC
	// draait.' on Het team, 'Wie wat doet.' on Over DAC), an intro, and a text link under it ('Het hele team', to Het
	// team, on Over DAC).
	heading: SectionHeadProps;
	// The heading level of the title: 1 when the block is the head of the page (Het team), 2 for a section lower on
	// a page (Over DAC). The page sets it from the block's place (PageBlocks). Defaults to 2.
	level?: 1 | 2;
	// The people of the team, each with their card, role, points and group. loadTeam fills them from the ranks.
	// Defaults to none.
	items?: TeamPerson[];
	// Shows a pill per group above the cards, so a visitor can pick one (Het team). Off, only the cards (Over DAC).
	// Defaults to true.
	hasGroups?: boolean;
	// The note under the team, with one button: that a role is asked for, and where to see what is open now
	// ('Wat er nu open staat', to Help mee).
	note?: NoteProps;
	// An id, so a button can jump to the team: 'team' for 'Wie wat doet' in the head of Over DAC. Defaults to none.
	id?: string;
};

// The name of each group, on its pill and after the username on a card. The groups are fixed (they follow the roles),
// so their names are written here, not in the page editor.
const GROUP_TITLES: Record<TeamGroup, string> = {
	leadership: 'De leiding',
	moderation: 'De moderatie',
	events: 'Events en de stand',
	site: 'De site',
};

// The groups in the order they stand on the page.
const GROUPS: TeamGroup[] = ['leadership', 'moderation', 'events', 'site'];

// Puts the people in the order of GROUPS, each group in the order the people were given. People without a group come
// last.
const sortByGroup = (people: TeamPerson[]): TeamPerson[] => {
	const sorted: TeamPerson[] = [];

	for (const group of GROUPS) {
		sorted.push(...people.filter((person) => person.group === group));
	}

	sorted.push(...people.filter((person) => person.group === undefined));

	return sorted;
};

// A person as their card and the large view show them: the name of their group in place of its key.
const toTeamMember = (person: TeamPerson): TeamMemberPerson => ({
	card: person.card,
	role: person.role,
	groupTitle: person.group && GROUP_TITLES[person.group],
	responsibilities: person.responsibilities,
});

const TeamGrid = ({
	colorset = 'white',
	heading,
	level = 2,
	items = [],
	hasGroups = true,
	note,
	id,
}: TeamGridProps) => {
	// The group a visitor picked, or nothing for everyone.
	const [pickedGroup, setPickedGroup] = useState<TeamGroup>();
	// Whether the large view is open, and which of the shown people it shows.
	const [isViewerOpen, setIsViewerOpen] = useState(false);
	const [viewerIndex, setViewerIndex] = useState(0);

	const people = sortByGroup(items);
	const groupsInTeam = GROUPS.filter((group) => people.some((person) => person.group === group));
	const shownPeople = pickedGroup ? people.filter((person) => person.group === pickedGroup) : people;
	const members = shownPeople.map(toTeamMember);

	// Picking a group starts the large view at its first person, so it never points past the shown cards.
	const handlePickGroup = (group?: TeamGroup) => () => {
		setPickedGroup(group);
		setViewerIndex(0);
	};

	const handleOpen = (index: number) => () => {
		setViewerIndex(index);
		setIsViewerOpen(true);
	};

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
					<div className="team-grid-body">
						{hasGroups && (
							<div className="team-grid-groups">
								<Pill
									value="Iedereen"
									count={items.length}
									isActive={pickedGroup === undefined}
									onClick={handlePickGroup(undefined)}
								/>
								{groupsInTeam.map((group) => (
									<Pill
										key={group}
										value={GROUP_TITLES[group]}
										isActive={pickedGroup === group}
										onClick={handlePickGroup(group)}
									/>
								))}
							</div>
						)}

						<Columns>
							{members.map((member, index) => (
								<Column
									key={`${member.card.handle}-${index}`}
									span={{
										default: 12,
										tablet: 6,
										desktop: 3,
									}}
								>
									<TeamMember
										card={member.card}
										role={member.role}
										groupTitle={member.groupTitle}
										responsibilities={member.responsibilities}
										onOpen={handleOpen(index)}
									/>
								</Column>
							))}
						</Columns>

						<TeamMemberViewer
							open={isViewerOpen}
							items={members}
							value={viewerIndex}
							onOpenChange={setIsViewerOpen}
							onValueChange={setViewerIndex}
						/>
					</div>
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

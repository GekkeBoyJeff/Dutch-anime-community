'use client';

// TeamList is the "Team per groep" block: the people of the team as rows, under a head per group that says how many
// they are, what the group does and what each of its roles does. A row shows a person's face, name, role and the
// start of what they wrote about themselves; hovering it shows all of that and the site role they hold besides
// ("Ook redacteur"), and a click opens their member card large (CardViewer), from where a visitor goes through the rest
// of the team.

// 'use client' makes this block also run in the browser: the open member card is state there.

import { useState } from 'react';

import { getRoleName } from '@/lib/access/internalRoles';
import type { RoleKey } from '@/lib/access/internalRoles';
import { formatPeople } from '@/lib/formatPeople';
import { TEAM_GROUP_ROLES, TEAM_GROUP_TITLES, TEAM_GROUPS } from '@/lib/getTeamGroup';
import type { TeamGroup } from '@/lib/getTeamGroup';
import { AMELIA_PHOTO } from '@/materials/basics/Avatar/Avatar';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import type { MediaSize } from '@/materials/basics/Media/Media';
import Section from '@/materials/basics/Section/Section';
import type { Colorset } from '@/materials/basics/Section/Section';
import Title from '@/materials/basics/Title/Title';
import SectionHead from '@/materials/components/SectionHead/SectionHead';
import type { SectionHeadProps } from '@/materials/components/SectionHead/SectionHead';
import CardViewer from '@/modules/members/components/CardViewer/CardViewer';
import type { CardViewerItem } from '@/modules/members/components/CardViewer/CardViewer';
import type { TeamPerson } from '@/modules/members/data/team';

// What the editor writes for one group.
export type TeamListGroup = {
	// The anchor of the group, so a button can jump to it: 'de-leiding' for '#de-leiding'. Defaults to none.
	id?: string;
	// What the group does, in a sentence: 'Zij houden de server veilig en prettig: tickets, meldingen, warns en bans.'.
	// Defaults to none.
	text?: string;
};

// What each role does, by its key: two or three short points ('Een warn geven'). A role without points is left out of
// its group's head.
export type TeamListResponsibilities = Partial<Record<RoleKey, string[]>>;

export type TeamListProps = {
	// The section's colour, one of the colorsets. Defaults to Paper ('light').
	colorset?: Colorset;
	// A head above the groups: label, title, intro and a link. Defaults to none.
	heading?: SectionHeadProps;
	// The heading level of the block: 1 when the block opens the page, 2 lower on a page. The page sets it from the
	// block's place (PageBlocks). With a head, the head takes it and the groups the level under it; without one, the
	// groups take it. Defaults to 2.
	level?: 1 | 2;
	// The people of the team, highest rank first. loadTeam fills them from the roles. Defaults to none.
	items?: TeamPerson[];
	// What the editor wrote for each group. A group without people is left out. Defaults to none.
	groups?: Partial<Record<TeamGroup, TeamListGroup>>;
	// What each role does (see TeamListResponsibilities). Defaults to none.
	responsibilities?: TeamListResponsibilities;
	// An id, so a button can jump to the team: 'team' for 'Wie wat doet' on Over DAC. Defaults to none.
	id?: string;
};

// The largest a face in a row is drawn.
const PHOTO_SIZE: MediaSize = {
	default: 80,
	tablet: 96,
};

// The element of a group's title: the block's own level, or the level under the block's head when it has one.
const getGroupElement = (level: 1 | 2, hasHeading: boolean): 'h1' | 'h2' | 'h3' => {
	if (!hasHeading) {
		return `h${level}`;
	}

	return level === 1 ? 'h2' : 'h3';
};

// A person as the large view shows them: their role and group beside their card, and what they do, for their role and
// for each site role they hold besides.
const toViewerItem = (person: TeamPerson, responsibilities: TeamListResponsibilities): CardViewerItem => {
	const ownPoints = responsibilities[person.roleKey] ?? [];
	const extraPoints = person.extraRoles.flatMap((role) => responsibilities[role] ?? []);

	return {
		card: person.card,
		role: person.role,
		groupTitle: TEAM_GROUP_TITLES[person.group],
		responsibilities: [...ownPoints, ...extraPoints],
	};
};

type TeamListHeadProps = {
	// The group.
	group: TeamGroup;
	// Its people, for the count and for which of its roles are held.
	people: TeamPerson[];
	// What the editor wrote for it. Defaults to nothing.
	written?: TeamListGroup;
	// What each role does.
	responsibilities: TeamListResponsibilities;
	// The element of the group's title.
	element: 'h1' | 'h2' | 'h3';
};

// The head of one group: how many they are, its name, what it does, and what each role someone in it holds does.
const TeamListHead = ({
	group,
	people,
	written,
	responsibilities,
	element,
}: TeamListHeadProps) => {
	const describedRoles = TEAM_GROUP_ROLES[group].filter((role) => {
		const isHeld = people.some((person) => person.roleKey === role);

		return isHeld && (responsibilities[role] ?? []).length > 0;
	});

	return (
		<Column
			span={{
				default: 12,
				desktop: 4,
			}}
			className="team-list-head"
		>
			<p className="body is-caption team-list-count">
				{formatPeople(people.length)}
			</p>
			<Title
				id={written?.id}
				text={TEAM_GROUP_TITLES[group]}
				size={2}
				element={element}
			/>
			{written?.text && (
				<p className="body team-list-text">{written.text}</p>
			)}
			{describedRoles.length > 0 && (
				<Columns>
					{describedRoles.map((role) => (
						<Column
							key={role}
							span={{
								default: 12,
								tablet: 6,
								desktop: 12,
							}}
						>
							<Title
								text={getRoleName(role)}
								size="card"
								element="p"
							/>
							<ul className="team-list-points">
								{responsibilities[role]?.map((point) => (
									<li
										key={point}
										className="body is-small team-list-point"
									>
										{point}
									</li>
								))}
							</ul>
						</Column>
					))}
				</Columns>
			)}
		</Column>
	);
};

type TeamListPersonProps = {
	// The person.
	person: TeamPerson;
	// What each role does, for the site roles they hold besides their own.
	responsibilities: TeamListResponsibilities;
	// Called by a click on the row: the block opens their member card large.
	onOpen: () => void;
};

// One person as a row: their face, name, role and the first two lines of what they wrote about themselves. Hovering it
// shows all of that in a balloon above it, with each site role they hold besides.
const TeamListPerson = ({
	person,
	responsibilities,
	onOpen,
}: TeamListPersonProps) => {
	return (
		<div className="team-list-person">
			<Media
				src={person.card.photoUrl || AMELIA_PHOTO}
				alt=""
				size={PHOTO_SIZE}
				ratio="1by1"
			/>
			<div className="team-list-words">
				<Title
					text={person.card.name}
					size={4}
					element="p"
				/>
				<p className="body is-small team-list-role">{person.role}</p>
				{person.card.about && (
					<p className="body is-small team-list-about">{person.card.about}</p>
				)}
			</div>
			<div
				className="team-list-balloon"
				// The balloon repeats what the row and the member card say, so a screen reader skips it.
				aria-hidden="true"
			>
				{person.card.about && (
					<p className="body team-list-balloon-about">{person.card.about}</p>
				)}
				{person.extraRoles.map((role) => (
					<div
						key={role}
						className="team-list-balloon-role"
					>
						<Title
							text={`Ook ${getRoleName(role).toLowerCase()}`}
							size="card"
							element="p"
						/>
						<ul className="team-list-balloon-points">
							{responsibilities[role]?.map((point) => (
								<li
									key={point}
									className="body is-small team-list-balloon-point"
								>
									{point}
								</li>
							))}
						</ul>
					</div>
				))}
				<p className="body is-caption team-list-balloon-hint">Klik voor de ledenkaart</p>
			</div>
			<Interactive
				className="team-list-open"
				ariaLabel={`Ledenkaart van ${person.card.name}`}
				onClick={onOpen}
			/>
		</div>
	);
};

const TeamList = ({
	colorset = 'light',
	heading,
	level = 2,
	items = [],
	groups = {},
	responsibilities = {},
	id,
}: TeamListProps) => {
	// Whether the large view is open, and which person it shows.
	const [isViewerOpen, setIsViewerOpen] = useState(false);
	const [viewerIndex, setViewerIndex] = useState(0);

	const teamGroups = TEAM_GROUPS.map((group) => ({
		group,
		people: items.filter((person) => person.group === group),
	}));
	const visibleGroups = teamGroups.filter((teamGroup) => teamGroup.people.length > 0);
	// Everyone in the order they stand on the page, so the large view goes through them in that order.
	const people = visibleGroups.flatMap((teamGroup) => teamGroup.people);

	const handleOpen = (person: TeamPerson) => () => {
		setViewerIndex(people.indexOf(person));
		setIsViewerOpen(true);
	};

	return (
		<Section
			id={id}
			colorset={colorset}
			className="team-list"
		>
			<Container>
				{heading && (
					<SectionHead
						{...heading}
						level={level}
					/>
				)}

				{visibleGroups.map((teamGroup) => (
					<Columns key={teamGroup.group}>
						<TeamListHead
							group={teamGroup.group}
							people={teamGroup.people}
							written={groups[teamGroup.group]}
							responsibilities={responsibilities}
							element={getGroupElement(level, heading !== undefined)}
						/>
						<Column
							span={{
								default: 12,
								desktop: 8,
							}}
						>
							<Columns>
								{teamGroup.people.map((person) => (
									<Column
										key={person.card.handle}
										span={{
											default: 12,
											tablet: 6,
										}}
									>
										<TeamListPerson
											person={person}
											responsibilities={responsibilities}
											onOpen={handleOpen(person)}
										/>
									</Column>
								))}
							</Columns>
						</Column>
					</Columns>
				))}

				<CardViewer
					open={isViewerOpen}
					items={people.map((person) => toViewerItem(person, responsibilities))}
					value={viewerIndex}
					canTurn
					onOpenChange={setIsViewerOpen}
					onValueChange={setViewerIndex}
				/>
			</Container>
		</Section>
	);
};

export default TeamList;

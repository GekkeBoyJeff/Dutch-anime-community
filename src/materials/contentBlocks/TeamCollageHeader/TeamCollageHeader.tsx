// TeamCollageHeader is the "Kop met het team" block: the collage head (CollageHeader) with the faces of the team as its
// photos, each a square print with the person's first name and role under it, such as at the top of Het team. Who is
// in the team comes from the roles (loadTeam); the words, the buttons and the picture are the editor's.

import type { Action } from '@/materials/basics/Actions/Actions';
import { AMELIA_PHOTO } from '@/materials/basics/Avatar/Avatar';
import type { Colorset } from '@/materials/basics/Section/Section';
import CollageHeader from '@/materials/contentBlocks/CollageHeader/CollageHeader';
import type { CollageHeaderPhoto } from '@/materials/contentBlocks/CollageHeader/CollageHeader';
import type { TeamPerson } from '@/modules/members/data/team';

export type TeamCollageHeaderProps = {
	// The section's colour, one of the colorsets. Defaults to White ('white').
	colorset?: Colorset;
	// The word from the menu: 'Het team'.
	label?: string;
	// One sentence with a full stop: 'Wie DAC draait.'.
	title: string;
	// The heading level of the block's title: 1 when the block opens the page, so its title is the page's only <h1>; 2
	// lower on a page. The page sets it from the block's place (PageBlocks). Defaults to 1.
	level?: 1 | 2;
	// One or two sentences under the title.
	intro?: string;
	// The buttons under the intro: one to each group further down the page ('De leiding', to '#de-leiding'). Defaults to
	// none.
	actions?: Action[];
	// The people of the team, highest rank first. loadTeam fills them from the roles. Defaults to none.
	items?: TeamPerson[];
	// An image that peeks up from the bottom edge under the buttons, from the tablet up: Amelia, the DAC mascot.
	mascotUrl?: string;
};

// The collage has room for six faces.
const MOST_FACES = 6;

// The six faces of the collage: the first person of each role, highest first, so every role is seen, then whoever comes
// next until the collage is full. CollageHeader puts its first three photos on the left and the last three on the
// right; the faces take turns between the two sides, so the highest roles stand at the top of both.
const getFaces = (people: TeamPerson[]): TeamPerson[] => {
	const firstOfEachRole = people.filter((person, index) => people.findIndex((other) => other.roleKey === person.roleKey) === index);
	const others = people.filter((person) => !firstOfEachRole.includes(person));
	const faces = [...firstOfEachRole, ...others].slice(0, MOST_FACES);
	const leftSide = faces.filter((_, index) => index % 2 === 0);
	const rightSide = faces.filter((_, index) => index % 2 === 1);

	return [...leftSide, ...rightSide];
};

// A person as a print of the collage: their face (Amelia for whoever has no photo), their first name and their role.
// Their name stands under the photo, so the photo itself needs no description.
const toPhoto = (person: TeamPerson): CollageHeaderPhoto => ({
	src: person.card.photoUrl || AMELIA_PHOTO,
	alt: '',
	title: person.card.name.split(' ')[0],
	detail: person.role,
});

const TeamCollageHeader = ({
	items = [],
	...collage
}: TeamCollageHeaderProps) => {
	return (
		<CollageHeader
			{...collage}
			items={getFaces(items).map(toPhoto)}
		/>
	);
};

export default TeamCollageHeader;

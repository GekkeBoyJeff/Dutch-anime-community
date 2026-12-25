import { AMELIA_PHOTO } from '@/materials/basics/Avatar/Avatar';
import CollageHeader from '@/materials/contentBlocks/CollageHeader/CollageHeader';

// The collage has room for six faces.
const MOST_FACES = 6;

// The six faces of the collage: the first person of each role, highest first, so every role is seen, then whoever comes
// next until the collage is full. CollageHeader puts its first three photos on the left and the last three on the
// right; the faces take turns between the two sides, so the highest roles stand at the top of both.
const getFaces = (people) => {
	const firstOfEachRole = people.filter((person, index) => people.findIndex((other) => other.roleKey === person.roleKey) === index);
	const others = people.filter((person) => !firstOfEachRole.includes(person));
	const faces = [...firstOfEachRole, ...others].slice(0, MOST_FACES);
	const leftSide = faces.filter((_, index) => index % 2 === 0);
	const rightSide = faces.filter((_, index) => index % 2 === 1);

	return [...leftSide, ...rightSide];
};

// A person as a print of the collage: their face (Amelia for whoever has no photo), their first name and their role.
// Their name stands under the photo, so the photo itself needs no description.
const toPhoto = (person) => ({
	src: person.card.photoUrl || AMELIA_PHOTO,
	alt: '',
	title: person.card.name.split(' ')[0],
	detail: person.role,
});

/**
 * TeamCollageHeader is the "Kop met het team" block: the collage head (CollageHeader) with the faces of the team as its
 * photos, each a square print with the person's first name and role under it, such as at the top of Het team. Who is
 * in the team comes from the roles (loadTeam); the words, the buttons and the picture are the editor's.
 *
 * The rest of its props are those of CollageHeader, which gets them as they are: its colour, the word from the menu
 * ('Het team'), the title ('Wie DAC draait.'), its level, the intro, the buttons to each group further down the page
 * ('De leiding', to '#de-leiding') and Amelia, the DAC mascot, as the image that peeks up under them.
 */
const TeamCollageHeader = ({
	// The people of the team, highest rank first. loadTeam fills them from the roles.
	items = [],
	...collage
}) => {
	return (
		<CollageHeader
			{...collage}
			items={getFaces(items).map(toPhoto)}
		/>
	);
};

export default TeamCollageHeader;

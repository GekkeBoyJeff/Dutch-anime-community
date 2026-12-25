import Note from './Note';

const meta = {
	title: 'Components/Note',
	component: Note,
};

export default meta;

export const Default = {
	args: {
		title: 'Rollen worden gevraagd, niet verdiend',
		text: 'Iedereen begint als lid. Soms zoeken we vrijwilligers voor de stand, events of de site; de leiding vraagt mensen als er plek is.',
		action: {
			value: 'Wat er nu open staat',
			url: '/help-mee/',
			icon: 'arrow-right',
		},
	},
};

export const WithLink = {
	args: {
		title: 'Liever tijd dan geld?',
		text: 'Help op de stand of bij een meetup, als er plek is.',
		action: {
			value: 'Help mee',
			url: '/help-mee/',
		},
		actionStyle: 'link',
	},
};

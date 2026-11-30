import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Note from './Note';

const meta: Meta<typeof Note> = {
	title: 'Components/Note',
	component: Note,
	parameters: {
		docs: {
			description: {
				component: 'A small note in a line-drawn box under or beside the main content of a block: a title, a sentence and one button or link.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof Note>;

export const Default: Story = {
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

export const WithLink: Story = {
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

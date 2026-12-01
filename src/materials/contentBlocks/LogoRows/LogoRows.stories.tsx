// Storybook stories for the LogoRows block: Default is a new block, with the names until logos are uploaded; WithLogos
// is the same list where three cons have a demo logo (in .storybook/public/media).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import LogoRows from './LogoRows';
import { logoRowsEditor } from './LogoRows.editor';

const meta: Meta<typeof LogoRows> = {
	title: 'ContentBlocks/Beeld/LogoRows',
	component: LogoRows,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'A section head with the logos of a list of organisations (the cons DAC goes to) sliding past in two rows that move the opposite way, or in one row on Home. A logo stops and grows under the pointer; without a logo the name shows.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof LogoRows>;

export const Default: Story = {
	args: logoRowsEditor.startProps,
};

export const WithLogos: Story = {
	args: {
		...logoRowsEditor.startProps,
		items: [
			{ name: 'Dutch Comic Con' },
			{
				name: 'Heroes Made in Asia',
				media: { src: '/media/demo-logo-heroes-made-in-asia.svg' },
			},
			{ name: 'Abunai!' },
			{
				name: 'AnimeCon',
				media: { src: '/media/demo-logo-animecon.svg' },
			},
			{
				name: 'Castlefest',
				media: { src: '/media/demo-logo-castlefest.svg' },
			},
			{ name: 'Elfia' },
			{ name: 'Fantasy Fest' },
		],
	},
};

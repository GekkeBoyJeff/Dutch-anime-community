// Storybook stories for PrintSheet: a line of text to print.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import PrintSheet from './PrintSheet';

const meta: Meta<typeof PrintSheet> = {
	title: 'Dashboard/PrintSheet',
	component: PrintSheet,
	// The sheet opens the browser's print dialog as soon as it shows, so it stays off the docs page, where every story
	// would show at once.
	tags: ['!autodocs'],
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'Prints one or more A4 pages: the sheet is hidden on screen, opens the print dialog once its pictures have loaded, and only it is on paper.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof PrintSheet>;

export const Default: Story = {
	args: {
		children: 'Jaaroverzicht 2026 · Dutch Anime Community',
	},
};

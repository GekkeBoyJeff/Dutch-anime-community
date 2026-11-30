// Storybook stories for the Hero block. Default shows it as a new block starts in the page editor (its startProps).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Hero from './Hero';
import { heroEditor } from './Hero.editor';

const meta: Meta<typeof Hero> = {
	title: 'ContentBlocks/Koppen/Hero',
	component: Hero,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'The opening section of the home page: a low banner with a group photo, darker on the left and at the bottom. In the bottom left: a pill with the logo and the name, the title, the intro, two buttons and four key figures. A phone hides the tagline in the pill and shows the shorter button texts.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof Hero>;

export const Default: Story = {
	args: heroEditor.startProps,
};

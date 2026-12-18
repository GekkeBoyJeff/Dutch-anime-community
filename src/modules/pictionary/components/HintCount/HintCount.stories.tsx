// Storybook stories for HintCount: an anime with one of its three hints written (Default). The other counts are a
// number in the controls.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import HintCount from './HintCount';

const meta: Meta<typeof HintCount> = {
	title: 'Dashboard/Pictionary/HintCount',
	component: HintCount,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'How many of an anime\'s own hints are written in Anime Pictionary: three dots, one filled per hint, and "1 van 3 hints". The library\'s posters and the page of one anime\'s hints show it.',
			},
		},
	},
	argTypes: {
		value: {
			control: {
				type: 'range',
				min: 0,
				max: 3,
			},
		},
	},
	args: {
		value: 1,
	},
};

export default meta;

type Story = StoryObj<typeof HintCount>;

export const Default: Story = {};

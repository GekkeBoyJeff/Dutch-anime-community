import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { LOADED_CONVENTION } from '@/modules/cons/consStoryData';

import ConventionContactSheet from './ConventionContactSheet';

const meta: Meta<typeof ConventionContactSheet> = {
	title: 'Dashboard/Cons/ConventionContactSheet',
	component: ConventionContactSheet,
	parameters: {
		docs: {
			story: {
				inline: false,
				height: '36rem',
			},
		},
	},
	args: {
		contact: LOADED_CONVENTION.people[1],
		onClose: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof ConventionContactSheet>;

export const Default: Story = {};

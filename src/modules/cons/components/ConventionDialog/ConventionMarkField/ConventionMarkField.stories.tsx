import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import ConventionMarkField from './ConventionMarkField';

const meta: Meta<typeof ConventionMarkField> = {
	title: 'Dashboard/Cons/ConventionMarkField',
	component: ConventionMarkField,
	args: {
		shortName: '',
		suggestedShortName: 'CA',
		colour: 'teal',
		onShortNameChange: fn(),
		onColourChange: fn(),
		onLogoChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof ConventionMarkField>;

export const Default: Story = {};

export const Logo: Story = {
	args: {
		shortName: 'DAC',
		logo: {
			path: 'logo.svg',
			previewUrl: '/media/dac-logo-cutout.svg',
		},
	},
};

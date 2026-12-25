import { fn } from 'storybook/test';

import ConventionMarkField from './ConventionMarkField';

const meta = {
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

export const Default = {};

export const Logo = {
	args: {
		shortName: 'DAC',
		logo: {
			path: 'logo.svg',
			previewUrl: '/media/dac-logo-cutout.svg',
		},
	},
};

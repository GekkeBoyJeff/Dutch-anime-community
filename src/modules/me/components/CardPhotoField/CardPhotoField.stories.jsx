import { fn } from 'storybook/test';

import CardPhotoField from './CardPhotoField';

const meta = {
	title: 'Dashboard/Me/CardPhotoField',
	component: CardPhotoField,
	parameters: {
		dashboardPanel: true,
	},
	args: {
		value: 'discord',
		discordPhotoUrl: '/media/demo-avatar.jpg',
		onValueChange: fn(),
	},
};

export default meta;

export const Default = {};

export const Amelia = {
	args: {
		value: 'amelia_waving',
	},
};

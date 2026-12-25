import { fn } from 'storybook/test';

import Switch from './Switch';

const meta = {
	title: 'Forms/Switch',
	component: Switch,
	args: {
		onCheckedChange: fn(),
	},
};

export default meta;

export const Default = {
	args: {
		label: 'Enquêtes',
		description: 'Als er een nieuwe voor je klaarstaat',
		checked: true,
	},
};

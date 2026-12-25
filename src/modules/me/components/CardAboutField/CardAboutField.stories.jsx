import { fn } from 'storybook/test';

import CardAboutField from './CardAboutField';

const meta = {
	title: 'Dashboard/Me/CardAboutField',
	component: CardAboutField,
	parameters: {
		dashboardPanel: true,
	},
	args: {
		value: 'Staat sinds 2024 op de stand. Help je graag op weg bij de fotobooth.',
		onValueChange: fn(),
	},
};

export default meta;

export const Default = {};

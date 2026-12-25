import { fn } from 'storybook/test';

import CardNameField from './CardNameField';

const meta = {
	title: 'Dashboard/Me/CardNameField',
	component: CardNameField,
	parameters: {
		dashboardPanel: true,
	},
	args: {
		label: 'Naam',
		value: 'Name Surname',
		discordName: 'Name',
		description: 'Je Discord-naam @namesurname staat er altijd onder.',
		onValueChange: fn(),
	},
};

export default meta;

export const Default = {};

export const Missing = {
	args: {
		value: '',
		error: 'Je kaart heeft een naam nodig.',
	},
};

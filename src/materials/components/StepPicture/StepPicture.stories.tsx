import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import StepPicture from './StepPicture';

const meta: Meta<typeof StepPicture> = {
	title: 'Components/StepPicture',
	component: StepPicture,
	parameters: {
		docs: {
			description: {
				component: 'A small picture of what you will see at one step of joining DAC, drawn as the real thing. It stands above the title and text of the step, in a row of four on a desktop.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof StepPicture>;

export const Default: Story = {
	args: {
		step: 'invite',
		server: 'Dutch Anime Community',
		online: '1.000+ online',
		members: '4.500+ leden',
		button: 'Lid worden',
	},
};

export const Rules: Story = {
	args: {
		step: 'rules',
		channel: '# regels',
		rules: [
			'Wees aardig, ook als grap.',
			'Spoilers met een spoilertag.',
		],
		agreement: 'Ik heb de regels gelezen',
		question: 'Kies je rollen',
		roles: [
			{
				name: 'Aankondigingen',
				isPicked: true,
			},
			{
				name: 'Events',
				isPicked: true,
			},
			{
				name: 'Anime',
				isPicked: true,
			},
			{
				name: 'Gaming',
			},
		],
	},
};

export const General: Story = {
	args: {
		step: 'general',
		channel: '# general',
		messages: [
			{
				name: 'Name Surname',
				text: 'Wie gaat er zaterdag mee naar de bios?',
			},
			{
				name: 'Name Surname',
				text: 'Ik! Eerste keer, kan ik gewoon aanschuiven?',
			},
		],
	},
};

export const Login: Story = {
	args: {
		step: 'login',
		address: 'dutchanimecommunity.nl',
		title: 'Log in op de site',
		text: 'Met je Discord-account. Je kaart staat dan klaar.',
		button: 'Inloggen met Discord',
	},
};

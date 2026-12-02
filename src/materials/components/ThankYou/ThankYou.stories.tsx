import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import ThankYou from './ThankYou';

const meta: Meta<typeof ThankYou> = {
	title: 'Components/ThankYou',
	component: ThankYou,
	parameters: {
		docs: {
			description: {
				component: 'The names of everyone who gave or helped, in lines under one big word: the highest tier first and largest, then the helpers. The dot shows the metal of the supporter tier, or a ring for a helper.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof ThankYou>;

export const Default: Story = {
	args: {
		label: 'Supporters',
		title: 'Thank you',
		items: [
			{
				name: 'Name Surname',
				kind: 'kyoudai',
			},
			{
				name: 'Name Surname',
				kind: 'kyoudai',
			},
			{
				name: 'Name Surname',
				kind: 'kyoudai',
			},
			{
				name: 'Name Surname',
				kind: 'kaikei',
			},
			{
				name: 'Name Surname',
				kind: 'kaikei',
			},
			{
				name: 'Name Surname',
				kind: 'kaikei',
			},
			{
				name: 'Name Surname',
				kind: 'kaikei',
			},
			{
				name: 'Name Surname',
				kind: 'kaikei',
			},
			{
				name: 'Name Surname',
				kind: 'kaikei',
			},
			{
				name: 'Name Surname',
				kind: 'shatei',
			},
			{
				name: 'Name Surname',
				kind: 'shatei',
			},
			{
				name: 'Name Surname',
				kind: 'shatei',
			},
			{
				name: 'Name Surname',
				kind: 'shatei',
			},
			{
				name: 'Name Surname',
				kind: 'shatei',
			},
			{
				name: 'Name Surname',
				kind: 'shatei',
			},
			{
				name: 'Name Surname',
				kind: 'shatei',
			},
			{
				name: 'Name Surname',
				kind: 'shatei',
			},
			{
				name: 'Name Surname',
				kind: 'shatei',
			},
			{
				name: 'Name Surname',
				kind: 'shatei',
			},
			{
				name: 'Name Surname',
				kind: 'shatei',
			},
			{
				name: 'Name Surname',
				kind: 'shatei',
			},
			{
				name: 'Name Surname',
				kind: 'helper',
			},
			{
				name: 'Name Surname',
				kind: 'helper',
			},
			{
				name: 'Name Surname',
				kind: 'helper',
			},
			{
				name: 'Name Surname',
				kind: 'helper',
			},
			{
				name: 'Name Surname',
				kind: 'helper',
			},
			{
				name: 'Name Surname',
				kind: 'helper',
			},
			{
				name: 'Name Surname',
				kind: 'helper',
			},
		],
		legend: [
			{
				kind: 'kyoudai',
				name: 'Kyoudai',
			},
			{
				kind: 'kaikei',
				name: 'Kaikei',
			},
			{
				kind: 'shatei',
				name: 'Shatei',
			},
			{
				kind: 'helper',
				name: 'Helpt mee',
			},
		],
		note: 'Iedereen die gaf of meehielp, en zijn naam wilde laten zien. En 7 mensen die liever anoniem blijven. Je naam zet je zelf aan of uit, bij Jij › Supporter.',
	},
};

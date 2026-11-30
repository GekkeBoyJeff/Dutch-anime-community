import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Accordion from './Accordion';

const meta: Meta<typeof Accordion> = {
	title: 'Components/Accordion',
	component: Accordion,
	parameters: {
		docs: {
			description: {
				component:
					'Questions between thin lines that each open to show their answer, such as the questions at the bottom of a page.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof Accordion>;

export const Default: Story = {
	args: {
		items: [
			{
				id: 'yakuza',
				title: 'Kan ik yakuza worden?',
				text: 'Niet door het aan te vragen. De leiding vraagt mensen als er plek is.',
			},
			{
				id: 'geld',
				title: 'Waar gaat mijn geld heen?',
				text: 'Naar de stand op de cons, de reizen van de standcrew, meetups en de server. Niemand van het team krijgt er geld van.',
			},
			{
				id: 'lid',
				title: 'Kost lid worden iets?',
				text: 'Nee, DAC is gratis. Wie wil, kan DAC steunen, maar dat hoeft niet.',
			},
		],
		defaultOpen: ['yakuza'],
	},
};

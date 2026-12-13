import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Content from '@/materials/basics/Content/Content';

import Card from './Card';

const meta: Meta<typeof Card> = {
	title: 'Components/Card',
	component: Card,
	parameters: {
		docs: {
			description: {
				component:
					'One surface for a part of a page: a head with its title and a link or one button beside it, and what the page puts in under it. Surfaces: standard, `outline`, and `inset` with the head above a surface in the card colour.',
			},
		},
	},
	argTypes: {
		variant: {
			control: 'inline-radio',
			options: [undefined, 'outline', 'inset'],
		},
	},
	args: {
		title: 'Je volgende evenement',
		link: {
			value: 'Agenda',
			url: '/dashboard/evenementen/',
		},
	},
	// What a card holds is JSX children, so the render puts one text inside; everything else comes from args.
	render: (args) => (
		<Card {...args}>
			<Content
				size="small"
				value="Wat de pagina in de kaart zet: een lijst, een formulier of een paar regels tekst."
			/>
		</Card>
	),
};

export default meta;

type Story = StoryObj<typeof Card>;

export const Default: Story = {};

export const Outline: Story = {
	args: {
		variant: 'outline',
		title: 'Programma',
		link: undefined,
		action: {
			value: 'Onderdeel toevoegen',
			icon: 'plus',
		},
	},
};

export const Inset: Story = {
	args: {
		variant: 'inset',
		title: 'Badges',
		link: {
			value: 'Alles',
			url: '/dashboard/jij/badges/',
		},
	},
};

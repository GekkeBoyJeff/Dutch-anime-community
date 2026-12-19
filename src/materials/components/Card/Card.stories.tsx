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
					'One surface for a part of a page: a head with its title and a link or one button beside it, and what the page puts in under it. Surfaces: standard, `outline`, `filled` in the card colour without a line, `inset` with the head above a surface in the card colour, and `plain` without a surface, with a small heading (grey capitals on a phone) for a page drawn without cards. In the dashboard\'s white panel (`InDashboardPanel`) nothing gets a line around it: the standard and the outline card draw no surface at all, and the inset card keeps its fill without the line.',
			},
		},
	},
	argTypes: {
		variant: {
			control: 'inline-radio',
			options: [undefined, 'outline', 'filled', 'inset', 'plain'],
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

export const Filled: Story = {
	args: {
		variant: 'filled',
		title: 'Dagen',
		link: undefined,
		action: {
			value: 'Aanpassen',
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

export const Plain: Story = {
	args: {
		variant: 'plain',
		title: 'Mensen bij de con',
		link: undefined,
		action: {
			value: 'Contact toevoegen',
			icon: 'plus',
		},
	},
};

// In the dashboard's white panel, where the standard card draws no surface of its own.
export const InDashboardPanel: Story = {
	parameters: {
		dashboardPanel: true,
	},
};

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import RadioGroup from './RadioGroup';

const meta: Meta<typeof RadioGroup> = {
	title: 'Forms/RadioGroup',
	component: RadioGroup,
	parameters: {
		docs: {
			description: {
				component:
					'A set of choices of which one can be selected: dots, option cards, or option cards side by side. Name the group with ariaLabel.',
			},
		},
	},
	args: {
		ariaLabel: 'Hoe was het?',
		value: 'good',
		options: [
			{
				value: 'very-good',
				label: 'Heel goed, ik kom terug',
			},
			{
				value: 'good',
				label: 'Goed',
			},
			{
				value: 'okay',
				label: 'Gaat wel',
			},
		],
	},
};

export default meta;

type Story = StoryObj<typeof RadioGroup>;

export const Default: Story = {};

// One choice from a few, each with a line under it.
export const Cards: Story = {
	args: {
		ariaLabel: 'Blok',
		variant: 'card',
		value: 'sunday',
		options: [
			{
				value: 'sunday',
				label: 'Zondag 14:00 – 16:00',
				description: 'Eén blok',
			},
			{
				value: 'saturday',
				label: 'Zaterdag 14:00 – 18:00',
				description: 'Twee blokken',
			},
		],
	},
};

// Cards side by side, each with an icon: choosing what kind of event to make.
export const CardsInColumns: Story = {
	args: {
		ariaLabel: 'Soort',
		variant: 'card',
		columns: 3,
		value: 'meetup',
		options: [
			{
				value: 'online',
				label: 'Online',
				description: 'Eén ding in Discord',
				icon: 'tv',
			},
			{
				value: 'meetup',
				label: 'Meetup',
				description: 'Ergens in het land',
				icon: 'user',
			},
			{
				value: 'con',
				label: 'Con',
				description: 'Stand of events',
				icon: 'ticket',
			},
		],
	},
};

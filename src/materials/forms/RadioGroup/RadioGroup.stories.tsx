import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import RadioGroup from './RadioGroup';

const meta: Meta<typeof RadioGroup> = {
	title: 'Forms/RadioGroup',
	component: RadioGroup,
	parameters: {
		docs: {
			description: {
				component:
					'A set of choices of which one can be selected: dots, option cards, option cards side by side, boxes of equal width with only their words, or the rows of one list. Name the group with ariaLabel.',
			},
		},
	},
	args: {
		ariaLabel: 'Hoe was het?',
		value: 'good',
		items: [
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
		items: [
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

// The rows of one list, each with a line under it: in a box from the tablet up, flat on a phone.
export const List: Story = {
	args: {
		ariaLabel: 'Welke afsluiting krijg jij',
		variant: 'list',
		value: 'own',
		items: [
			{
				value: 'everyone',
				label: 'Die van DAC',
				description: 'Groetjes, Name Surname · Dutch Anime Community',
			},
			{
				value: 'own',
				label: 'Mijn eigen',
				description: 'Alleen voor jouw antwoorden',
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
		items: [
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

// Boxes of equal width with only their words: a score from 1 to 5.
export const Boxes: Story = {
	args: {
		ariaLabel: 'Hoe vond je de stand?',
		variant: 'box',
		value: '4',
		items: ['1', '2', '3', '4', '5'].map((score) => ({
			value: score,
			label: score,
		})),
	},
};

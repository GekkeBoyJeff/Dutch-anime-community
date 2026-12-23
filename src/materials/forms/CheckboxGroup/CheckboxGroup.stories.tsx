import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import CheckboxGroup from './CheckboxGroup';

const meta: Meta<typeof CheckboxGroup> = {
	title: 'Forms/CheckboxGroup',
	component: CheckboxGroup,
	parameters: {
		docs: {
			description: {
				component:
					'A set of checkboxes that share one list of ticked values, as boxes or as rows, with a face where the options are people. Name the group with ariaLabel.',
			},
		},
	},
	args: {
		ariaLabel: 'Pushmeldingen',
		value: ['events'],
		items: [
			{
				value: 'events',
				label: 'Nieuwe evenementen',
			},
			{
				value: 'surveys',
				label: 'Enquêtes',
			},
			{
				value: 'news',
				label: 'Nieuws van DAC',
			},
		],
	},
};

export default meta;

type Story = StoryObj<typeof CheckboxGroup>;

export const Default: Story = {};

// Rows to act on at once, such as declarations to pay out. One cannot be selected and says why.
export const Rows: Story = {
	args: {
		ariaLabel: 'Declaraties',
		variant: 'row',
		value: ['claim-1'],
		items: [
			{
				value: 'claim-1',
				label: 'Name Surname',
				description: 'Treinkaartje',
				detail: '€ 18,40',
			},
			{
				value: 'claim-2',
				label: 'Name Surname',
				description: 'Printwerk voor de stand',
				detail: '€ 42,00',
			},
			{
				value: 'claim-3',
				label: 'Name Surname',
				description: 'Je eigen declaratie. Iemand anders betaalt hem uit.',
				detail: '€ 14,95',
				disabled: true,
			},
		],
	},
};

// Small rows of people, each with their face and their rank under the name, such as who holds a mailbox.
export const People: Story = {
	args: {
		ariaLabel: 'Houders',
		variant: 'row',
		size: 'small',
		value: ['1'],
		items: [
			{
				value: '1',
				label: 'Name Surname',
				description: 'Oyabun',
				avatar: {
					name: 'Name Surname',
				},
			},
			{
				value: '2',
				label: 'Second Member',
				description: 'Hoofd yakuza',
				avatar: {
					src: '/media/demo-avatar.jpg',
					name: 'Second Member',
				},
			},
			{
				value: '3',
				label: 'Third Member',
				description: 'Yakuza',
				avatar: {
					name: 'Third Member',
				},
			},
		],
	},
};

// Option cards, a few choices of which any can be ticked, such as what someone did at the stand.
export const Cards: Story = {
	args: {
		ariaLabel: 'Wat heb je gedaan?',
		variant: 'card',
		value: ['photo-booth', 'pictionary'],
		items: [
			{
				value: 'photo-booth',
				label: 'De fotobooth',
			},
			{
				value: 'pictionary',
				label: 'Pictionary',
			},
			{
				value: 'merch',
				label: 'Merch gekocht',
			},
		],
	},
};

// A list of rows with a line above, between and below them, each with a line under its label, such as the cons to link
// to a convention.
export const Divided: Story = {
	args: {
		ariaLabel: 'Cons zonder conventie',
		isDivided: true,
		value: ['12'],
		items: [
			{
				value: '11',
				label: 'Dutch Comic Con Winter 2022',
				description: '10 – 11 dec 2022 · Jaarbeurs Utrecht',
			},
			{
				value: '12',
				label: 'Comic Con Weekend',
				description: '2 – 3 apr 2022 · Ahoy, Rotterdam',
			},
		],
	},
};

// Two option cards side by side with the box at their end, such as what DAC does at a con.
export const SideBySide: Story = {
	args: {
		ariaLabel: 'Wat DAC er doet',
		variant: 'card',
		boxPosition: 'end',
		isSideBySide: true,
		value: ['events'],
		items: [
			{
				value: 'stand',
				label: 'Stand',
				description: 'Een eigen plek op de beursvloer',
			},
			{
				value: 'events',
				label: 'Events',
				description: 'Panels, een quiz of een meetup in de zalen',
			},
		],
	},
};

// Storybook stories for EventPublishChecklist: "Nog nodig om te publiceren" as a card beside a draft meetup that has its
// name, date and place and its spots, but no photo yet (Default), and the same list under a small caption, as the event
// form shows it, without the spots (List).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import EventPublishChecklist from './EventPublishChecklist';

const meta: Meta<typeof EventPublishChecklist> = {
	title: 'Dashboard/Events/EventPublishChecklist',
	component: EventPublishChecklist,
	parameters: {
		layout: 'padded',
		column: 5,
		docs: {
			description: {
				component: '"Nog nodig om te publiceren": what a draft needs before "Publiceren" works, each line ticked once it is there. It follows the same rule as the button: a place, and for a meetup or a con a photo.',
			},
		},
	},
	args: {
		kind: 'meetup',
		hasWhenAndWhere: true,
		hasPhoto: false,
		spots: '10',
		layout: 'card',
	},
};

export default meta;

type Story = StoryObj<typeof EventPublishChecklist>;

export const Default: Story = {};

export const List: Story = {
	args: {
		spots: undefined,
		layout: 'list',
	},
};

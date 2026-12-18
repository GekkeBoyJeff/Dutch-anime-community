// Storybook stories for EventGoodToKnowFields: an event for everyone with something to bring (Default), and one for an
// age typed in under "Ouder" (OtherAge). The page keeps the event, so choosing here changes nothing.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { EMPTY_EVENT_DRAFT } from '@/modules/events/data/eventDraft';

import EventGoodToKnowFields from './EventGoodToKnowFields';

const meta: Meta<typeof EventGoodToKnowFields> = {
	title: 'Dashboard/Events/EventGoodToKnowFields',
	component: EventGoodToKnowFields,
	parameters: {
		layout: 'padded',
		column: 5,
		docs: {
			description: {
				component: 'What visitors read under "Goed om te weten": what they bring, and from which age they may come.',
			},
		},
	},
	args: {
		value: {
			...EMPTY_EVENT_DRAFT,
			bringAlong: 'Een spel dat je graag speelt',
		},
		onChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof EventGoodToKnowFields>;

export const Default: Story = {};

export const OtherAge: Story = {
	args: {
		value: {
			...EMPTY_EVENT_DRAFT,
			minimumAge: 30,
			isOtherAge: true,
		},
	},
};

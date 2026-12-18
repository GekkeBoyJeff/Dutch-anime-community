// Storybook stories for EventAddressFields: an address only for who signed up (Default), and no address apart from the
// place everyone sees (WithoutAddress). The page keeps the event, so choosing here changes nothing.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { EMPTY_EVENT_DRAFT } from '@/modules/events/data/eventDraft';

import EventAddressFields from './EventAddressFields';

const meta: Meta<typeof EventAddressFields> = {
	title: 'Dashboard/Events/EventAddressFields',
	component: EventAddressFields,
	parameters: {
		layout: 'padded',
		column: 5,
		docs: {
			description: {
				component: 'Whether the exact address of an event shows only after signing up, and that address.',
			},
		},
	},
	args: {
		value: {
			...EMPTY_EVENT_DRAFT,
			hasPrivateAddress: true,
			address: 'Straatnaam 1, Den Haag',
		},
		onChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof EventAddressFields>;

export const Default: Story = {};

export const WithoutAddress: Story = {
	args: {
		value: EMPTY_EVENT_DRAFT,
	},
};

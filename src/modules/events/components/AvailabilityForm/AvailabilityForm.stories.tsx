// Storybook stories for AvailabilityForm: a weekend with the whole Saturday, a part of the Sunday and a line for the
// event team (Default). The page keeps what is filled in, so choosing here changes nothing.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { EDITION_DAYS } from '@/modules/events/components/EditionDaysStep/EditionDaysStep.stories';
import type { ConEditionDay } from '@/modules/events/data/conEdition';

import AvailabilityForm from './AvailabilityForm';

const DAYS: ConEditionDay[] = EDITION_DAYS.map((day, index) => ({
	...day,
	id: index + 1,
	date: new Date(`${day.day}T11:00:00Z`),
	blocks: [],
}));

const meta: Meta<typeof AvailabilityForm> = {
	title: 'Dashboard/Events/AvailabilityForm',
	component: AvailabilityForm,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'Where someone on a con\'s staff passes on when they can, for an event team that deals out the roster: per day the whole day, a part of it, or not, and a line for the team.',
			},
		},
	},
	args: {
		days: DAYS,
		value: {
			days: [
				{
					dayId: 1,
					presence: 'whole',
					part: {
						from: '10:00',
						until: '01:00',
					},
				},
				{
					dayId: 2,
					presence: 'part',
					part: {
						from: '12:00',
						until: '17:00',
					},
				},
			],
			note: 'Ik kom met de trein.',
		},
		contactName: 'het event-team',
		onValueChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof AvailabilityForm>;

export const Default: Story = {};

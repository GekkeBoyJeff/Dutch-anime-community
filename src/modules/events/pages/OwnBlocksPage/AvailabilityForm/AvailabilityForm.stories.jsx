import { fn } from 'storybook/test';

import { EDITION_DAYS } from '@/modules/events/eventsStoryData';

import AvailabilityForm from './AvailabilityForm';

const DAYS = EDITION_DAYS.map((day, index) => ({
	...day,
	id: index + 1,
	date: new Date(`${day.day}T11:00:00Z`),
	blocks: [],
}));

const meta = {
	title: 'Dashboard/Events/AvailabilityForm',
	component: AvailabilityForm,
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

export const Default = {};

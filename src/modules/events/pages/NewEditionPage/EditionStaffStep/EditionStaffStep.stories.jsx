import { fn } from 'storybook/test';

import { HOST_SEARCH_ANSWERS } from '@/modules/events/eventsStoryData';

import EditionStaffStep from './EditionStaffStep';

const LATEST_STAFF = [
	{
		memberId: 1,
		name: 'Name Surname',
		rank: 'event_manager',
	},
	{
		memberId: 2,
		name: 'Second Member',
		rank: 'stand_staff',
	},
	{
		name: 'Friend Surname',
	},
];

const meta = {
	title: 'Dashboard/Events/EditionStaffStep',
	component: EditionStaffStep,
	parameters: {
		dashboard: true,
		msw: HOST_SEARCH_ANSWERS,
	},
	args: {
		value: LATEST_STAFF.slice(0, 2),
		latest: {
			name: 'Zomer 2027',
			staff: LATEST_STAFF,
		},
		ownMemberId: 1,
		onValueChange: fn(),
	},
};

export default meta;

export const Default = {};

export const WithoutLatest = {
	args: {
		value: [],
		latest: undefined,
	},
};

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import type { PickedStaff } from '@/modules/events/components/AddStaffDialog/AddStaffDialog';
import { HOST_SEARCH_ANSWERS } from '@/modules/events/components/AddStaffDialog/AddStaffDialog.stories';

import EditionStaffStep from './EditionStaffStep';

const LATEST_STAFF: PickedStaff[] = [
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

const meta: Meta<typeof EditionStaffStep> = {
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

type Story = StoryObj<typeof EditionStaffStep>;

export const Default: Story = {};

export const WithoutLatest: Story = {
	args: {
		value: [],
		latest: undefined,
	},
};

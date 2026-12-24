import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { HOST_SEARCH_ANSWERS } from '@/modules/events/components/AddStaffDialog/AddStaffDialog.stories';

import ProgrammePartFields from './ProgrammePartFields';

const meta: Meta<typeof ProgrammePartFields> = {
	title: 'Dashboard/Events/ProgrammePartFields',
	component: ProgrammePartFields,
	parameters: {
		column: 5,
		dashboard: true,
		msw: HOST_SEARCH_ANSWERS,
	},
	args: {
		value: {
			startsAt: '13:00',
			endsAt: '13:30',
			title: 'Meet & greet',
			place: 'Zaal 2',
			isStaffOnly: false,
			host: {
				id: 4,
				name: 'Name Surname',
			},
		},
		day: '2027-12-11',
		canBeStaffOnly: true,
		onValueChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof ProgrammePartFields>;

export const Default: Story = {};

export const New: Story = {
	args: {
		value: {
			startsAt: '',
			endsAt: '',
			title: '',
			place: '',
			isStaffOnly: false,
		},
		day: undefined,
		canBeStaffOnly: false,
	},
};

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import type { ConEditionStaff } from '@/modules/events/data/conEdition';
import { CON_TODAY, HOST_SEARCH_ANSWERS } from '@/modules/events/eventsStoryData';

import StaffTab from './StaffTab';

// Someone on the staff without an account, as just a name: no member id, handle, photo or rank, and no blocks yet.
const STAND_FRIEND: ConEditionStaff = {
	id: 14,
	name: 'Stand Friend',
	isMe: false,
};

const meta: Meta<typeof StaffTab> = {
	title: 'Dashboard/Events/StaffTab',
	component: StaffTab,
	parameters: {
		// Adding and removing staff save from the tab, and "Staff toevoegen" searches members with a query of its own.
		dashboard: true,
		msw: HOST_SEARCH_ANSWERS,
		docs: {
			story: {
				inline: false,
				height: '36rem',
			},
		},
	},
	args: {
		edition: {
			...CON_TODAY,
			staff: [...CON_TODAY.staff, STAND_FRIEND],
		},
	},
};

export default meta;

type Story = StoryObj<typeof StaffTab>;

export const Default: Story = {};

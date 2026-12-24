import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { HOST_SEARCH_ANSWERS } from '@/modules/events/components/AddStaffDialog/AddStaffDialog.stories';
import { CON_TODAY, HOST_NAMES, PROGRAMME } from '@/modules/events/eventsStoryData';

import ProgrammeCard from './ProgrammeCard';

const meta: Meta<typeof ProgrammeCard> = {
	title: 'Dashboard/Events/ProgrammeCard',
	component: ProgrammeCard,
	parameters: {
		// Adding, moving and removing a part save by themselves, and the host search reads a query.
		dashboard: true,
		msw: HOST_SEARCH_ANSWERS,
		docs: {
			story: {
				inline: false,
				height: '32rem',
			},
		},
	},
	args: {
		eventId: 2,
		items: PROGRAMME,
		hostNames: HOST_NAMES,
		isEditable: false,
	},
};

export default meta;

type Story = StoryObj<typeof ProgrammeCard>;

export const Default: Story = {};

export const Editable: Story = {
	args: {
		isEditable: true,
	},
};

export const Con: Story = {
	args: {
		eventId: CON_TODAY.loaded.event.id,
		days: CON_TODAY.days,
		items: [
			{
				...CON_TODAY.programme[0]!,
				id: 62,
				starts_at: '09:00:00',
				title: 'Opbouw',
				note: null,
				is_staff_only: true,
			},
			...CON_TODAY.programme,
		],
		isEditable: true,
	},
};

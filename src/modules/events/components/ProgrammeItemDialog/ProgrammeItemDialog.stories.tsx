import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { HOST_SEARCH_ANSWERS } from '@/modules/events/components/AddStaffDialog/AddStaffDialog.stories';
import { CON_TODAY } from '@/modules/events/eventsStoryData';

import ProgrammeItemDialog from './ProgrammeItemDialog';

const meta: Meta<typeof ProgrammeItemDialog> = {
	title: 'Dashboard/Events/ProgrammeItemDialog',
	component: ProgrammeItemDialog,
	parameters: {
		dashboard: true,
		msw: HOST_SEARCH_ANSWERS,
		docs: {
			story: {
				inline: false,
				height: '48rem',
			},
		},
	},
	args: {
		eventId: CON_TODAY.loaded.event.id,
		item: CON_TODAY.programme[0],
		days: CON_TODAY.days,
		hostNames: new Map(),
		onClose: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof ProgrammeItemDialog>;

export const Default: Story = {};

export const NewPart: Story = {
	args: {
		item: undefined,
	},
};

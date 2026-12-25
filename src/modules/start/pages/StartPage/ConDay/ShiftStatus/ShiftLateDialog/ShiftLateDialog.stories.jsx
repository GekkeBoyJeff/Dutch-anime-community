import { fn } from 'storybook/test';

import { OWN_SHIFT } from '@/modules/events/eventsStoryData';

import ShiftLateDialog from './ShiftLateDialog';

const meta = {
	title: 'Dashboard/Start/ShiftLateDialog',
	component: ShiftLateDialog,
	parameters: {
		docs: {
			story: {
				inline: false,
				height: '40rem',
			},
		},
	},
	args: {
		shift: OWN_SHIFT,
		contactName: 'Name',
		isPending: false,
		onReport: fn(),
		onAskOut: fn(),
		onClose: fn(),
	},
};

export default meta;

export const Default = {};

export const SaidBefore = {
	args: {
		isLate: true,
	},
};

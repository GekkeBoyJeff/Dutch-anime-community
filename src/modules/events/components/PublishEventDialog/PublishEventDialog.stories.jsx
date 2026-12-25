import { fn } from 'storybook/test';

import PublishEventDialog from './PublishEventDialog';

const meta = {
	title: 'Dashboard/Events/PublishEventDialog',
	component: PublishEventDialog,
	parameters: {
		docs: {
			story: {
				inline: false,
				height: '32rem',
			},
		},
	},
	args: {
		name: 'Samen naar de bios',
		open: true,
		isPending: false,
		onClose: fn(),
		onConfirm: fn(),
	},
};

export default meta;

export const Default = {};

import { fn } from 'storybook/test';

import AddBlockDialog from './AddBlockDialog';

const meta = {
	title: 'Dashboard/Content/AddBlockDialog',
	component: AddBlockDialog,
	parameters: {
		docs: {
			story: {
				inline: false,
				height: '48rem',
			},
		},
	},
	args: {
		open: true,
		placeLabel: 'onder Tekst met beeld',
		onAdd: fn(),
		onClose: fn(),
	},
};

export default meta;

export const Default = {};

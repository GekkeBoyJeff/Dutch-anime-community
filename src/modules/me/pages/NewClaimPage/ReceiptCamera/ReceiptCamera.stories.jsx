import { fn } from 'storybook/test';

import ReceiptCamera from './ReceiptCamera';

const meta = {
	title: 'Dashboard/Me/ReceiptCamera',
	component: ReceiptCamera,
	parameters: {
		layout: 'fullscreen',
		docs: {
			story: {
				inline: false,
				height: '44rem',
			},
		},
	},
	args: {
		onFile: fn(),
		onClose: fn(),
		onUnavailable: fn(),
	},
};

export default meta;

export const Default = {};

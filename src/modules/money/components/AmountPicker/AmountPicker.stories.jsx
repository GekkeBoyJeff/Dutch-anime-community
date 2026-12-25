import { fn } from 'storybook/test';

import AmountPicker from './AmountPicker';

const meta = {
	title: 'Components/AmountPicker',
	component: AmountPicker,
	args: {
		value: {
			option: 'kaikei',
			ownAmount: '',
		},
		onValueChange: fn(),
	},
};

export default meta;

export const Default = {};

export const Own = {
	args: {
		value: {
			option: 'own',
			ownAmount: '20',
		},
	},
};

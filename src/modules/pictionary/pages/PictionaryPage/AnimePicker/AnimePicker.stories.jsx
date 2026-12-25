import { fn } from 'storybook/test';

import { PICTIONARY_ANIME } from '@/modules/pictionary/pictionaryStoryData';

import AnimePicker from './AnimePicker';

const meta = {
	title: 'Dashboard/Pictionary/AnimePicker',
	component: AnimePicker,
	args: {
		catalog: {
			data: PICTIONARY_ANIME,
		},
		value: null,
		onValueChange: fn(),
	},
};

export default meta;

export const Default = {};

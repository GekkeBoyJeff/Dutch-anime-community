import { fn } from 'storybook/test';

import HintFields, { EMPTY_HINT_DRAFT } from './HintFields';

const meta = {
	title: 'Dashboard/Pictionary/HintFields',
	component: HintFields,
	parameters: {
		fullScreenTool: true,
		column: 6,
	},
	args: {
		items: [
			{
				kind: 'character',
				text: 'Anya met haar pinda’s',
			},
			EMPTY_HINT_DRAFT,
			EMPTY_HINT_DRAFT,
		],
		onItemsChange: fn(),
	},
};

export default meta;

export const Default = {};

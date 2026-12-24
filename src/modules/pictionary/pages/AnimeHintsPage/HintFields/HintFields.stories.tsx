import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import HintFields, { EMPTY_HINT_DRAFT } from './HintFields';

const meta: Meta<typeof HintFields> = {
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

type Story = StoryObj<typeof HintFields>;

export const Default: Story = {};

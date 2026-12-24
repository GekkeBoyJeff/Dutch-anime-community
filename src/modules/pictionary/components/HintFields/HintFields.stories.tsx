// Storybook stories for HintFields: the hints of Spy x Family with its first hint written, a character in four words,
// and two rows that wait for the next ones (Default). The fields stay as the args hold them: the page that places them
// keeps what is typed.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import HintFields, { EMPTY_HINT_DRAFT } from './HintFields';

const meta: Meta<typeof HintFields> = {
	title: 'Dashboard/Pictionary/HintFields',
	component: HintFields,
	parameters: {
		layout: 'padded',
		fullScreenTool: true,
		column: 6,
		docs: {
			description: {
				component: 'The hints of one anime of Anime Pictionary as rows to fill in and order: each row its number, its kind with the kind\'s icon, and what to draw with how many words it has (at most six), dragged by its grip, or moved with the arrow keys on it, into another order. A filled row is emptied with ×, and goes last; a text written before the six-word rule says it is too long. The page keeps what is typed and saves it.',
			},
		},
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

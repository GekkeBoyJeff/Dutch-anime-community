// Storybook stories for AnimePicker: the field with nothing chosen, over the six anime of the stories (Default). Typing
// "one" or "op" puts One Piece under it as a row with its cover, title and facts, "aot" Attack on Titan; the story only
// reports a choice, so the field shows an anime chosen only while `value` is set in the controls.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { PICTIONARY_ANIME } from '@/materials/dashboard/pictionary/AnimeStack/AnimeStack.stories';

import AnimePicker from './AnimePicker';

const meta: Meta<typeof AnimePicker> = {
	title: 'Dashboard/Pictionary/AnimePicker',
	component: AnimePicker,
	parameters: {
		docs: {
			description: {
				component: 'A field for choosing any anime of Anime Pictionary\'s catalog by typing: under it stand the anime the search finds, abbreviations and typos included, each as a row with its cover, title and facts, the best match first, which Enter chooses. Once one is chosen the field holds its title, with its row under it.',
			},
		},
	},
	args: {
		catalog: {
			data: PICTIONARY_ANIME,
		},
		value: null,
		onValueChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof AnimePicker>;

export const Default: Story = {};

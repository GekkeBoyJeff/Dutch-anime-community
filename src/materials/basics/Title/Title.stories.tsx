import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Title from './Title';

const meta: Meta<typeof Title> = {
	title: 'Basics/Title',
	component: Title,
	parameters: {
		docs: { description: { component: 'A heading. `size` sets how big it looks (display, headline (as large as 1 but heavy, for the name or greeting a dashboard page opens with, or the big word of a dark block), then 1 to 4, part (as large as 4 but semibold) for the heading of a part of a dashboard page over cream cards or a row of cards, card (the size of running text, semibold) for the heading in the head of a card, section for the small heading of a part of a dashboard page drawn without cards (grey capitals on a phone), caption for the small title over a group of fields, and caption-caps for the same in grey capitals over a list or a group of options) and `element` sets the HTML tag, so an `<h2>` can look like a size-4 title.' } },
	},
	argTypes: {
		size: {
			control: 'select',
			options: ['display', 'headline', 1, 2, 3, 4, 'part', 'card', 'section', 'caption', 'caption-caps'],
		},
		element: {
			control: 'select',
			options: [undefined, 'h1', 'h2', 'h3', 'h4', 'p', 'span', 'div'],
			description: 'The HTML tag. Omit to use the heading that matches the size.',
		},
	},
};

export default meta;

type Story = StoryObj<typeof Title>;

export const Default: Story = {
	args: {
		value: 'Tot op Discord.',
	},
};

export const Display: Story = {
	args: {
		value: 'Dit gaat er gebeuren.',
		size: 'display',
	},
};


import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import JsonLd from './JsonLd';

const meta: Meta<typeof JsonLd> = {
	title: 'Basics/JsonLd',
	component: JsonLd,
	parameters: {
		docs: { description: { component: 'A page’s structured data for search engines, written as a script that shows nothing on screen. Look at it in the page’s source.' } },
	},
};

export default meta;

type Story = StoryObj<typeof JsonLd>;

export const Default: Story = {
	args: {
		data: {
			'@context': 'https://schema.org',
			'@type': 'Organization',
			name: 'Dutch Anime Community',
			url: 'https://dutchanimecommunity.nl/',
		},
	},
};

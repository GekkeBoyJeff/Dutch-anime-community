import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import JsonLd from './JsonLd';

const meta: Meta<typeof JsonLd> = {
	title: 'Basics/JsonLd',
	component: JsonLd,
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

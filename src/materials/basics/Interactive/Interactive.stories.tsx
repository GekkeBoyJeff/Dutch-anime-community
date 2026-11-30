import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Interactive from './Interactive';

const meta: Meta<typeof Interactive> = {
	title: 'Basics/Interactive',
	component: Interactive,
	parameters: {
		docs: {
			description: {
				component:
					'The base of everything you can click. Without a url it is a `<button>`, with a path on this site a Next.js link, and with an outside address a normal `<a>`. Button, Link and Pill are built on it.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof Interactive>;

export const Default: Story = {
	args: {
		children: 'Word lid',
	},
};


import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Tag from './Tag';

const meta: Meta<typeof Tag> = {
	title: 'Basics/Tag',
	component: Tag,
	parameters: {
		docs: {
			description: {
				component:
					'A small label for a fact, a kind or a status. Tags cannot be clicked; for a filter use Pill.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof Tag>;

export const Default: Story = {
	args: {
		value: 'Gratis',
	},
};

export const Purple: Story = {
	args: {
		value: 'Con',
		tone: 'purple',
	},
};

export const Butter: Story = {
	args: {
		value: 'Stand',
		tone: 'butter',
	},
};

export const Glass: Story = {
	args: {
		value: 'Eerstvolgende meetup',
		tone: 'glass',
	},
	parameters: {
		onPhoto: true,
	},
};

export const Good: Story = {
	args: {
		value: 'In orde',
		tone: 'good',
	},
};

export const Open: Story = {
	args: {
		value: 'Open',
		tone: 'open',
	},
};

export const GoodText: Story = {
	args: {
		value: 'Staff ziet dit',
		tone: 'good-text',
		icon: 'eye',
	},
};

export const Pill: Story = {
	args: {
		value: 'Live',
		tone: 'good',
		isPill: true,
	},
};

export const Count: Story = {
	args: {
		value: '3',
		tone: 'count',
	},
};

export const Small: Story = {
	args: {
		value: 'Bot',
		tone: 'ink',
		size: 'small',
	},
};

export const Control: Story = {
	args: {
		value: 'Publieksscherm verbonden',
		tone: 'good',
		look: 'control',
	},
};

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Actions from './Actions';

const meta: Meta<typeof Actions> = {
	title: 'Basics/Actions',
	component: Actions,
	decorators: [
		(Story) => (
			<div style={{
				display: 'flex',
				flexWrap: 'wrap',
				alignItems: 'center',
				gap: '1rem',
			}}>
				<Story />
			</div>
		),
	],
};

export default meta;

type Story = StoryObj<typeof Actions>;

export const Default: Story = {
	args: {
		actions: [
			{
				value: 'Get started',
				url: '/get-started',
			},
			{
				value: 'Learn more',
				url: '/about',
				variant: 'secondary',
			},
		],
	},
};

export const WithIcons: Story = {
	args: {
		actions: [
			{
				value: 'View the calendar',
				url: '/calendar',
				icon: 'calendar',
			},
			{
				value: 'Read the docs',
				url: '/docs',
				variant: 'secondary',
				icon: 'arrow-up-right',
			},
		],
	},
};

export const DefaultVariant: Story = {
	args: {
		actions: [
			{
				value: 'All articles',
				url: '/articles',
			},
			{
				value: 'About us',
				url: '/about',
			},
		],
		defaultVariant: 'secondary',
	},
};

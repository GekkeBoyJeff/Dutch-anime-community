import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Actions from './Actions';

const meta: Meta<typeof Actions> = {
	title: 'Basics/Actions',
	component: Actions,
	parameters: {
		docs: { description: { component: 'A row of buttons, each made from a plain `{ value, url, variant, icon }` object. The row wraps onto a new line when it runs out of space.' } },
	},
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

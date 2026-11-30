import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import ScrollProgress from './ScrollProgress';

const meta: Meta<typeof ScrollProgress> = {
	title: 'Components/ScrollProgress',
	component: ScrollProgress,
	parameters: {
		docs: {
			description: {
				component:
					'A thin bar that fills up as you scroll down the page. CSS only; hidden in browsers without scroll-driven animations. Scroll the preview to see it fill.',
			},
		},
	},
	// Tall filler so there is something to scroll past in the preview.
	decorators: [
		(Story) => {
			return (
				<div style={{ minBlockSize: '250vh', padding: '2rem' }}>
					<p>Scroll the page to watch the progress bar fill.</p>
					<Story />
				</div>
			);
		},
	],
};

export default meta;

type Story = StoryObj<typeof ScrollProgress>;

export const Default: Story = {
	args: {
		position: 'top',
		color: 'primary',
		height: '3px',
	},
};

export const Bottom: Story = {
	...Default,
	args: {
		...Default.args,
		position: 'bottom'
	}
};

export const Secondary: Story = {
	...Default,
	args: {
		...Default.args,
		color: 'secondary'
	}
};

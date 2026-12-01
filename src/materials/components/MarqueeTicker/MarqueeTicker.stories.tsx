import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import MarqueeTicker from './MarqueeTicker';

const meta: Meta<typeof MarqueeTicker> = {
	title: 'Components/MarqueeTicker',
	component: MarqueeTicker,
	parameters: {
		docs: {
			description: {
				component:
					'A strip of short texts or logos that scrolls sideways without end. Pure CSS; under the pointer it stops and the item under it grows while the rest fade, and it stands still under reduced motion.',
			},
		},
	},
	argTypes: {
		speed: {
			control: {
				type: 'range',
				min: 5,
				max: 60,
				step: 1,
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof MarqueeTicker>;

export const Default: Story = {
	args: {
		speed: 30,
		direction: 'left',
		variant: 'primary',
		items: [
			{ label: 'New episodes every Friday' },
			{ label: 'Community watch parties' },
			{ label: 'Subtitles in Dutch and English' },
			{ label: 'Join 12,000+ members' },
		],
	},
};

export const Reverse: Story = {
	...Default,
	args: {
		...Default.args,
		direction: 'right'
	}
};

export const WithIcons: Story = {
	...Default,
	args: {
		...Default.args,
		items: [
			{ label: 'Trending now', icon: 'star' },
			{ label: 'Live events', icon: 'calendar' },
			{ label: 'Top rated', icon: 'heart' },
		],
	},
};

export const Logos: Story = {
	args: {
		speed: 30,
		direction: 'left',
		variant: 'plain',
		items: [
			{
				label: 'AnimeCon',
				media: { src: '/media/demo-logo-animecon.svg' },
			},
			{
				label: 'Heroes Made in Asia',
				media: { src: '/media/demo-logo-heroes-made-in-asia.svg' },
			},
			{
				label: 'Castlefest',
				media: { src: '/media/demo-logo-castlefest.svg' },
			},
			{ label: 'Elfia' },
		],
	},
};

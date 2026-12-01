import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import MarqueeTicker from './MarqueeTicker';

const meta: Meta<typeof MarqueeTicker> = {
	title: 'Components/MarqueeTicker',
	component: MarqueeTicker,
	parameters: {
		docs: {
			description: {
				component:
					'A strip of short texts or logos that scrolls sideways without end. Pure CSS; under the pointer it stops and the item under it grows while the rest fade, the consumer\'s pause button stops it with isPaused, and it stands still under reduced motion.',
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
			{ value: 'New episodes every Friday' },
			{ value: 'Community watch parties' },
			{ value: 'Subtitles in Dutch and English' },
			{ value: 'Join 12,000+ members' },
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
			{ value: 'Trending now', icon: 'star' },
			{ value: 'Live events', icon: 'calendar' },
			{ value: 'Top rated', icon: 'heart' },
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
				value: 'AnimeCon',
				media: { src: '/media/demo-logo-animecon.svg' },
			},
			{
				value: 'Heroes Made in Asia',
				media: { src: '/media/demo-logo-heroes-made-in-asia.svg' },
			},
			{
				value: 'Castlefest',
				media: { src: '/media/demo-logo-castlefest.svg' },
			},
			{ value: 'Elfia' },
		],
	},
};

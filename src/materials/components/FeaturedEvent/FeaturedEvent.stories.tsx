import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import FeaturedEvent from './FeaturedEvent';

const meta: Meta<typeof FeaturedEvent> = {
	title: 'Components/FeaturedEvent',
	component: FeaturedEvent,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'The next meetup at the top of the agenda: a full photo with the date, the name, what happens, time and place, and the buttons "Ik ga ook" and "Meer info".',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof FeaturedEvent>;

export const Default: Story = {
	args: {
		title: 'Spelletjesmiddag',
		label: 'Eerstvolgende meetup',
		dateLabel: 'Zaterdag 29 november',
		text: 'Bordspellen, kaartspellen en de rest van de middag kletsen. Neem gerust een spel mee.',
		timeLabel: '13:00 – 18:00',
		placeLabel: 'Den Haag',
		media: {
			src: '/media/demo-photo.jpg',
			alt: '',
			crop: '50% 40%',
		},
		signUpUrl: '/agenda',
		url: '/agenda',
	},
};

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import EventCard from './EventCard';

const meta: Meta<typeof EventCard> = {
	title: 'Components/EventCard',
	component: EventCard,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'One event in an agenda: a photo with the cost as a tag, the date, what happens, time and place, who hosts it and "In je agenda". With a url the whole card is the link. An event without a photo shows its `placeholder` (PhotoPlaceholder) instead.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof EventCard>;

export const Default: Story = {
	args: {
		title: 'Dutch Comic Con',
		dateLabel: '21 november',
		weekdayLabel: 'zaterdag',
		text: 'De DAC-stand staat in de Fan Village. Zaterdag om 15:00 is de DAC Meet, de grote groepsfoto.',
		timeLabel: 'Za en zo, hele dag',
		placeLabel: 'Jaarbeurs Utrecht',
		tag: 'Eigen conticket',
		media: {
			src: '/media/demo-photo.jpg',
			alt: '',
		},
		hostLabel: 'Het standteam',
		hostAvatarUrl: '/media/demo-avatar.jpg',
		url: '/agenda',
		calendarUrl: '/agenda',
	},
};

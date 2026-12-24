import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import EventCard from './EventCard';

const meta: Meta<typeof EventCard> = {
	title: 'Components/EventCard',
	component: EventCard,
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

export const FullBleed: Story = {
	args: {
		variant: 'full-bleed',
		title: 'Spelletjesmiddag',
		countdown: 'Over 10 dagen',
		timeLabel: 'Zo 29 nov · 13:00 – 18:00',
		placeLabel: 'Den Haag',
		placeholder: 'creative',
		status: {
			value: 'Aangemeld',
			tone: 'good',
			icon: 'check',
		},
		url: '/dashboard/evenementen/evenement/?id=21',
	},
};

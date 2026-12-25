import Meta from './Meta';

const meta = {
	title: 'Basics/Meta',
	component: Meta,
};

export default meta;

export const Default = {
	args: {
		items: [
			{
				icon: 'clock',
				text: '20:00',
			},
			{
				icon: 'map-pin',
				text: 'Discord, #cinema',
			},
			{
				icon: 'ticket',
				text: 'Gratis',
			},
		],
	},
};

export const WithLink = {
	args: {
		items: [
			{
				icon: 'calendar',
				text: '12 – 13 juni',
			},
			{
				icon: 'map-pin',
				text: 'Jaarbeurs Utrecht',
			},
			{
				icon: 'ticket',
				text: 'Dutch Comic Con',
				url: '/dashboard/cons/conventie/?id=1',
			},
		],
	},
};

// Facts that are tags, before the others: what DAC does at a con, then where it is and how often it comes back.
export const WithTags = {
	args: {
		items: [
			{
				text: 'Stand',
				tone: 'butter',
			},
			{
				text: 'Events',
				tone: 'purple',
			},
			{
				icon: 'map-pin',
				text: 'Jaarbeurs Utrecht',
			},
			{
				icon: 'calendar',
				text: '2 keer per jaar',
			},
		],
	},
};

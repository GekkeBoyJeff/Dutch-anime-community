import { fn } from 'storybook/test';

import TimelineItem from './TimelineItem';

const meta = {
	title: 'Components/TimelineItem',
	component: TimelineItem,
	parameters: {
		// A moment stands in a list.
		list: true,
	},
};

export default meta;

export const Default = {
	args: {
		title: 'Ingediend',
		sub: 'Vandaag 17:42',
		icon: 'check',
		tone: 'green',
	},
};

export const Waiting = {
	args: {
		title: 'Name kijkt ernaar',
		sub: 'Meestal binnen 3 dagen',
		icon: 'clock',
		tone: 'yellow',
	},
};

export const Next = {
	args: {
		title: 'Betalen',
		icon: 'euro',
	},
};

export const WithActions = {
	args: {
		title: 'Gele warn · spoilers zonder spoilertag',
		sub: 'Name Surname · 10 november 2026',
		link: {
			value: 'Bericht in Discord',
			url: 'https://discord.com/channels/100000000000000001/100000000000000002/100000000000000003',
			target: '_blank',
		},
		text: 'Telt tot 10 november 2027',
		icon: 'flag',
		tone: 'yellow',
		actions: [{
			variant: 'outline',
			value: 'Intrekken',
			onClick: fn(),
		}],
	},
};

export const Note = {
	args: {
		title: 'Notitie',
		sub: 'Second · 12 november 2026',
		quote: 'Reageert goed op een DM. Eerst rustig aanspreken voordat er een warn komt.',
		icon: 'file',
		tone: 'purple',
		menuItems: [{
			label: 'Verwijderen',
			icon: 'trash',
			isDanger: true,
			onClick: fn(),
		}],
	},
};

export const Quiet = {
	args: {
		title: 'Rode warn · schelden in #algemeen',
		sub: 'Second · 3 april 2026',
		text: 'Ingetrokken: Het was een ander lid',
		icon: 'flag',
		tone: 'red',
		isQuiet: true,
	},
};

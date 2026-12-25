import { fn } from 'storybook/test';

import ListItem from './ListItem';

const meta = {
	title: 'Components/ListItem',
	component: ListItem,
	parameters: {
		// A row stands in a list.
		list: true,
	},
};

export default meta;

export const Default = {
	args: {
		mark: { icon: 'gamepad' },
		title: 'Gamenight',
		sub: 'Elke woensdag · 20:30 · Discord',
		trailingIcon: 'chevron-right',
		url: '/agenda/',
	},
};

export const WithCount = {
	args: {
		mark: { icon: 'folder' },
		title: 'Documenten',
		count: 14,
		sub: 'Per editie; de plattegrond en de handleiding',
		trailingIcon: 'chevron-right',
		url: '/dashboard/cons/',
	},
};

export const Person = {
	args: {
		avatar: { name: 'Second Member' },
		title: 'Second Member',
		sub: '@second.member',
		tag: {
			value: 'Geteld 11:42',
			tone: 'good',
			isPill: true,
		},
	},
};

export const Actions = {
	args: {
		avatar: { name: 'Name Surname' },
		title: 'Name Surname',
		sub: 'Standhouders · Dutch Comic Con',
		actions: [
			{
				variant: 'outline',
				icon: 'mail',
				ariaLabel: 'Name Surname mailen',
				onClick: fn(),
			},
			{
				variant: 'outline',
				icon: 'phone',
				ariaLabel: 'Name Surname bellen',
				onClick: fn(),
			},
		],
		onClick: fn(),
	},
};

export const WithMenu = {
	args: {
		mark: {
			icon: 'file',
			tone: 'orange',
		},
		title: 'Plattegrond hal 7.pdf',
		sub: '880 kB · Name · 4 dec',
		menuItems: [
			{
				label: 'Naam wijzigen',
				icon: 'edit',
				onClick: fn(),
			},
		],
		onClick: fn(),
	},
};

export const Time = {
	args: {
		time: {
			from: '13:00',
			until: '13:30',
		},
		title: 'Meet & greet',
		sub: 'Zaal 2',
	},
};

export const Muted = {
	args: {
		time: { from: '10:00' },
		title: 'Deuren open',
		sub: 'Uit Dagen',
		trailingIcon: 'lock',
		isMuted: true,
	},
};

export const Setting = {
	args: {
		icon: 'bell',
		title: 'Meldingen',
		value: 'Push aan',
		trailingIcon: 'chevron-right',
		url: '/dashboard/jij/meldingen/',
	},
};

export const Danger = {
	args: {
		icon: 'trash',
		title: 'Account verwijderen',
		trailingIcon: 'chevron-right',
		onClick: fn(),
		isDanger: true,
	},
};

export const New = {
	args: {
		avatar: { name: 'Third Member' },
		title: 'Third Member',
		sub: '@third.member · 11:42',
		actions: [{
			value: 'Ongedaan',
			variant: 'secondary',
			onClick: fn(),
		}],
		isNew: true,
	},
};

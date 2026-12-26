import { fn } from 'storybook/test';

import SendAnnouncementDialog from './SendAnnouncementDialog';

const meta = {
	title: 'Dashboard/Notifications/SendAnnouncementDialog',
	component: SendAnnouncementDialog,
	parameters: {
		docs: {
			story: {
				inline: false,
				height: '36rem',
			},
		},
	},
	args: {
		announcement: {
			title: 'Nieuwe huisregels',
			text: 'Vanaf zaterdag gelden de nieuwe huisregels, ook in de voice-kanalen. Lees ze even door voor de volgende meetup.',
			url: '',
			ranks: ['member', 'stand_staff', 'event_manager', 'trial_yakuza', 'yakuza', 'head_yakuza', 'oyabun'],
			internalRoles: [],
		},
		recipients: 'Elk lid in de Discord-server met een account',
		reach: 214,
		onClose: fn(),
		onSent: fn(),
	},
};

export default meta;

export const Default = {};

export const ToRoles = {
	args: {
		announcement: {
			title: 'Kijk het dossier na',
			text: 'Er is een melding over een lid binnengekomen. Lees het dossier voor het overleg van donderdag.',
			url: '/dashboard/leden/',
			ranks: ['trial_yakuza', 'yakuza', 'head_yakuza', 'oyabun'],
			internalRoles: [],
		},
		recipients: 'Trial yakuza, Yakuza, Hoofd yakuza en Oyabun',
		reach: 12,
	},
};

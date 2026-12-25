import { fn } from 'storybook/test';

import SidePanel from './SidePanel';

const meta = {
	title: 'Dashboard/SidePanel',
	component: SidePanel,
	parameters: {
		column: 4,
		docs: {
			story: {
				inline: false,
				height: '28rem',
			},
		},
	},
	args: {
		title: 'Name Surname kan toch niet',
		text: 'Zondag 14:00 – 16:00',
		tag: {
			value: 'Vraag',
			tone: 'yellow',
		},
		children: 'Haal je diegene eruit, dan is het 1 tekort.',
		confirmLabel: 'Uit het rooster',
		action: {
			value: 'Laten staan',
			variant: 'outline',
		},
		onConfirm: fn(),
		onClose: fn(),
	},
};

export default meta;

export const Default = {};

export const Sheet = {
	args: {
		isSheet: true,
	},
};

export const NothingToDecide = {
	args: {
		title: '€ 18,99',
		text: 'Printwerk flyers · Name Surname',
		tag: {
			value: 'Open',
			tone: 'yellow',
		},
		children: 'Dit is je eigen declaratie. Iemand anders van Geld keurt hem goed of af.',
		confirmLabel: undefined,
		action: undefined,
	},
};

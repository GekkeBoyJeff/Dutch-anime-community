import EmptyState from './EmptyState';

const meta = {
	title: 'Components/EmptyState',
	component: EmptyState,
};

export default meta;

export const Default = {
	args: {
		amelia: 'peeking',
		title: 'Niets dat op je wacht',
		text: 'Nieuwe aanvragen komen hier te staan.',
	},
};

export const WithIcon = {
	args: {
		icon: 'file',
		text: 'Nog geen notities',
		action: {
			value: 'Notitie maken',
			variant: 'outline',
			icon: 'plus',
		},
	},
};

export const NoAccess = {
	args: {
		size: 'page',
		amelia: 'peeking',
		title: 'Deze pagina bestaat niet',
		text: 'Amelia heeft overal gezocht, maar hier is niets. Mis je iets? Vraag het in #staff.',
		action: {
			value: 'Naar Start',
			url: '/dashboard/',
		},
	},
};

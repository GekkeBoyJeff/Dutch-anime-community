import AppCard from './AppCard';

const meta = {
	title: 'Dashboard/Apps/AppCard',
	component: AppCard,
	parameters: {
		column: 3,
	},
	args: {
		media: {
			src: '/media/app-pictionary.webp',
			alt: 'Anime Pictionary: een getekende kraai, de tijd en de hints',
		},
		screen: 'laptop',
		title: 'Anime Pictionary',
		text: 'Iemand tekent een anime, het publiek raadt welke het is.',
		facts: [
			{
				icon: 'presentation',
				text: 'Podium, met publieksscherm',
			},
		],
		url: '/dashboard/apps/pictionary/',
	},
};

export default meta;

export const Default = {};

export const Phone = {
	args: {
		media: {
			src: '/media/app-scanner.webp',
			alt: 'Kaart scannen: de camera met een DAC-kaart in het kader',
		},
		screen: 'phone',
		title: 'Kaart scannen',
		text: 'Scan de DAC-kaart van een bezoeker. Het bezoek telt mee voor vandaag.',
		facts: [
			{
				icon: 'smartphone',
				text: 'Telefoon, tablet of laptop',
			},
		],
		url: '/dashboard/evenementen/scannen/',
	},
};

export const WithIcon = {
	args: {
		media: undefined,
		screen: undefined,
		icon: 'bell',
		title: 'Melding versturen',
		text: 'Stuur iedereen of een paar rollen een push met je eigen woorden.',
		facts: [
			{
				icon: 'smartphone',
				text: 'Telefoon, tablet of laptop',
			},
		],
		url: '/dashboard/apps/melding-versturen/',
	},
};

export const ComingSoon = {
	args: {
		media: {
			src: '/media/app-photo-booth.webp',
			alt: 'Fotobooth: de foto met de rand van DAC en een QR-code naar Discord',
		},
		title: 'Fotobooth',
		text: 'Een peace-teken en klik: de foto staat meteen in onze Discord.',
		facts: [
			{
				icon: 'camera',
				text: 'Laptop of tablet met camera',
			},
		],
		url: undefined,
		tag: 'Binnenkort',
	},
};

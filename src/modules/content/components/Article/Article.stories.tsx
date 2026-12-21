import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Article from './Article';

const meta: Meta<typeof Article> = {
	title: 'Structures/Article',
	component: Article,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'One post of Inhoud › Posts as its own page at /nieuws/<slug>: the photo filling the head with the title and the description (on white without a photo); under it the kind with Delen and Kopieer de link, and the facts with an icon (Geplaatst op, the event, the partner); the text, a thank-you post\'s figures, photos and who helped, and who wrote it. Meer nieuws beside the text, under it on a tablet and a phone.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof Article>;

export const Default: Story = {
	args: {
		post: {
			slug: 'kom-langs-bij-de-stand',
			kind: 'news',
			date: '12 november',
			title: 'Kom langs bij de stand op Dutch Comic Con',
			intro: 'Twee dagen DAC in de Jaarbeurs: de stand, de DAC Meet en een fotobooth met Amelia.',
			media: {
				src: '/media/dac-stand.webp',
				alt: 'De stand van DAC op Dutch Comic Con',
			},
			author: {
				name: 'Name Surname',
				role: 'Redacteur',
			},
			text: '<p>Op zaterdag en zondag staan we in hal 7. Kom langs voor een praatje, een kaart of een foto.</p><h2>De DAC Meet</h2><p>Zaterdag om 14:00 bij de stand. Iedereen is welkom.</p>',
			facts: [
				{
					icon: 'calendar',
					value: 'Geplaatst op 12 november 2026',
				},
				{
					icon: 'ticket',
					value: 'Dutch Comic Con winter',
					url: '/events/dutch-comic-con-winter/',
					note: 'Za 21 en zo 22 november · Jaarbeurs Utrecht',
				},
			],
		},
		morePosts: [
			{
				title: 'Nieuwe standcrew gezocht voor 2027',
				label: 'Nieuws',
				date: '3 november',
				media: {
					src: '/media/dcc-2024-groep.webp',
					alt: '',
				},
				url: '/nieuws',
			},
			{
				title: 'Bedankt voor Heroes Made in Asia',
				label: 'Bedankpost',
				date: '28 oktober',
				media: {
					src: '/media/hmia-2024-groep.webp',
					alt: '',
				},
				url: '/nieuws',
			},
		],
	},
};

// A thank-you post: the figures of the con, its seven photos in the photo block on Paper (five show, the last says +2,
// with Alle 7 foto’s), and the staff who want to be on the site.
export const ThankYou: Story = {
	args: {
		post: {
			slug: 'bedankt-voor-dutch-comic-con',
			kind: 'thankYou',
			date: '24 november',
			title: 'Bedankt voor Dutch Comic Con',
			intro: 'Twee drukke dagen, veel nieuwe gezichten en een stand die nooit leeg was.',
			media: {
				src: '/media/dcc-2024-groep.webp',
				alt: 'De groep bij de stand op Dutch Comic Con',
			},
			author: {
				name: 'Name Surname',
				role: 'Redacteur',
			},
			facts: [
				{
					icon: 'calendar',
					value: 'Geplaatst op 24 november 2026',
					note: 'Bijgewerkt op 25 november om 09:40',
				},
				{
					icon: 'ticket',
					value: 'Dutch Comic Con winter',
					url: '/events/dutch-comic-con-winter/',
					note: 'Za 21 en zo 22 november · Jaarbeurs Utrecht',
				},
			],
			thanks: {
				figures: [
					{
						value: '412',
						label: 'kaarten gescand',
					},
					{
						value: '86',
						label: 'mensen bij de DAC Meet',
					},
					{
						value: '12',
						label: 'mensen in de standcrew',
					},
				],
				photos: [
					{
						src: '/media/dac-stand.webp',
						alt: 'De stand',
					},
					{
						src: '/media/dac-meetup.webp',
						alt: 'De DAC Meet',
					},
					{
						src: '/media/spelletjesmiddag.webp',
						alt: 'Spelletjes bij de stand',
					},
					{
						src: '/media/dcc-winter-stand.webp',
						alt: 'De stand in de winter',
					},
					{
						src: '/media/dcc-2024-groep.webp',
						alt: 'De groepsfoto bij de stand',
					},
					{
						src: '/media/efteling-groep.webp',
						alt: 'De groep in de Efteling',
					},
					{
						src: '/media/picknick-groep.webp',
						alt: 'De groep bij de picknick',
					},
				],
				staff: ['Name', 'Name', 'Name'],
			},
		},
		morePosts: [],
	},
};

// News with a partner, not paid: "Samen met" under the photo, with their site; and no photo, so the head is in words.
export const WithPartnerWithoutPhoto: Story = {
	args: {
		post: {
			slug: 'fotografen-gezocht',
			kind: 'news',
			date: '8 november',
			title: 'Cosplay Collective zoekt fotografen voor de winterwandeling',
			intro: 'Loop je mee met een camera? Cosplay Collective zoekt mensen die de wandeling vastleggen.',
			author: {
				name: 'Name Surname',
				role: 'Redacteur',
			},
			text: '<p>De wandeling begint om 11:00 bij het station.</p>',
			facts: [
				{
					icon: 'calendar',
					value: 'Geplaatst op 8 november 2026',
				},
				{
					icon: 'users',
					lead: 'Samen met',
					value: 'Cosplay Collective',
					url: 'https://example.com',
					note: 'example.com',
				},
			],
		},
		morePosts: [],
	},
};

// A paid partnership: the yellow "In samenwerking met …" beside the kind, the partner's name linking to their site.
export const Partnership: Story = {
	args: {
		post: {
			slug: 'early-bird-tickets',
			kind: 'partnership',
			date: '5 november',
			title: 'Early bird-tickets voor Dutch Comic Con zomer',
			intro: 'De early bird-tickets voor Dutch Comic Con zomer zijn er, tot en met 30 november voor de laagste prijs.',
			media: {
				src: '/media/dcc-2024-groep.webp',
				alt: 'Leden op een con',
			},
			author: {
				name: 'Name Surname',
				role: 'Redacteur',
			},
			paidBy: {
				name: 'Dutch Comic Con',
				url: 'https://example.com',
			},
			facts: [
				{
					icon: 'calendar',
					value: 'Geplaatst op 5 november 2026',
				},
			],
		},
		morePosts: [],
	},
};

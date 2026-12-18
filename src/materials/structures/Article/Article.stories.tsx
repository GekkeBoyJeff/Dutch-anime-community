import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Article from './Article';

const meta: Meta<typeof Article> = {
	title: 'Structures/Article',
	component: Article,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'One post of Inhoud › Posts as its own page at /nieuws/<slug>: the photo, the tag, the title and the description, the text, a thank-you post\'s figures, photos and staff, and who wrote it with Delen. Beside the text: the event or the partner it is about, and Meer nieuws.',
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
			aside: {
				label: 'Over dit evenement',
				title: 'Dutch Comic Con winter',
				detail: 'Za 21 en zo 22 november · Jaarbeurs Utrecht',
				date: {
					day: '21',
					month: 'nov',
				},
				link: {
					value: 'Bekijk in de agenda',
					url: '/agenda',
				},
			},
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

// A thank-you post: the figures of the con, three photos and the staff who want to be on the site.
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
				],
				staff: ['Name', 'Name', 'Name'],
			},
		},
		morePosts: [],
	},
};

// A paid partnership: "In samenwerking met …" above the title, and the partner with its button beside the text.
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
			paidBy: 'Dutch Comic Con',
			aside: {
				label: 'Over de partner',
				title: 'Dutch Comic Con',
				logo: {
					name: 'Dutch Comic Con',
				},
				text: 'De grootste comic con van Nederland, twee keer per jaar in de Jaarbeurs.',
				action: {
					value: 'Naar Dutch Comic Con',
					url: 'https://example.com',
					variant: 'outline',
				},
			},
		},
		morePosts: [],
	},
};

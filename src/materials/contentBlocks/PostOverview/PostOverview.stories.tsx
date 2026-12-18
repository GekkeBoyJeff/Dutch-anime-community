// Storybook stories for the PostOverview block. Default shows the editor's startProps with example posts in place of
// what loadAllPosts reads from Supabase.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import PostOverview from './PostOverview';
import { postOverviewEditor } from './PostOverview.editor';

const meta: Meta<typeof PostOverview> = {
	title: 'ContentBlocks/Agenda en nieuws/PostOverview',
	component: PostOverview,
	parameters: {
		// Known: a heading level is skipped (heading-order).
		a11y: { test: 'todo' },
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'The page Nieuws: the head, the filters with how many posts each keeps, and every post as a news card, the newest with who wrote it. "Meer laden" shows the next page.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof PostOverview>;

export const Default: Story = {
	args: {
		...postOverviewEditor.startProps,
		items: [
			{
				title: 'Kom langs bij de stand op Dutch Comic Con',
				label: 'Nieuws',
				kind: 'news',
				date: '12 november',
				intro: 'Zaterdag en zondag staan we in de Fan Village, plek F12. Kom even zitten, doe mee met de quiz of laat je kaart scannen.',
				media: {
					src: '/media/dac-stand.webp',
					alt: 'Leden in cosplay bij de DAC-stand',
				},
				author: {
					name: 'Name Surname',
					role: 'Redacteur',
				},
				url: '/nieuws/kom-langs-bij-de-stand',
			},
			{
				title: 'Cosplay Collective zoekt fotografen voor de winterwandeling',
				label: 'Nieuws',
				kind: 'news',
				date: '8 november',
				intro: 'Cosplay Collective loopt op 13 december door het Wilhelminapark en zoekt mensen die foto’s willen maken. Ervaring is niet nodig.',
				media: {
					src: '/media/dcc-2023-collage.webp',
					alt: 'Cosplayers op Dutch Comic Con',
				},
				url: '/nieuws/fotografen-gezocht',
			},
			{
				title: 'Early bird-tickets voor Dutch Comic Con zomer',
				label: 'Samenwerking',
				kind: 'partnership',
				date: '5 november',
				intro: 'De early bird-tickets voor Dutch Comic Con zomer zijn er, tot en met 30 november voor de laagste prijs.',
				media: {
					src: '/media/dcc-2024-groep.webp',
					alt: 'Leden op een con',
				},
				url: '/nieuws/early-bird-tickets',
			},
			{
				title: 'Nieuwe standcrew gezocht voor 2027',
				label: 'Nieuws',
				kind: 'news',
				date: '3 november',
				intro: 'Vind je het leuk om op de stand te staan? We zoeken vijf mensen voor de cons van volgend jaar.',
				media: {
					src: '/media/hmia-2024-groep.webp',
					alt: 'De standcrew bij de DAC-stand',
				},
				url: '/nieuws/standcrew-gezocht',
			},
		],
	},
};

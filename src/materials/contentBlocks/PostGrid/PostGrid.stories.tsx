// Storybook stories for the PostGrid block. Default shows the editor's startProps with example posts in place of what
// loadPostGrid reads from Supabase.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import PostGrid from './PostGrid';
import { postGridEditor } from './PostGrid.editor';

const meta: Meta<typeof PostGrid> = {
	title: 'ContentBlocks/Agenda en nieuws/PostGrid',
	component: PostGrid,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'The newest posts as news cards, under a head with a link to all news: three in a row on a desktop, the first two on a tablet (side by side) and on a phone (one under the other).',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof PostGrid>;

export const Default: Story = {
	args: {
		...postGridEditor.startProps,
		items: [
			{
				title: 'Kom langs bij de stand op Dutch Comic Con',
				label: 'Nieuws',
				date: '12 november',
				intro: 'Zaterdag en zondag staan we in de Fan Village, plek F12. Kom even zitten, doe mee met de quiz of laat je kaart scannen.',
				media: {
					src: '/media/dac-stand.webp',
					alt: '',
				},
				url: '/nieuws/kom-langs-bij-de-stand/',
			},
			{
				title: 'Cosplay Collective zoekt fotografen voor de winterwandeling',
				label: 'Nieuws',
				date: '8 november',
				intro: 'Op 13 december lopen ze door het Wilhelminapark. Ervaring is niet nodig.',
				media: {
					src: '/media/dcc-2023-collage.webp',
					alt: '',
				},
				url: '/nieuws/fotografen-gezocht/',
			},
			{
				title: 'Early bird-tickets voor Dutch Comic Con zomer',
				label: 'Samenwerking',
				date: '5 november',
				intro: 'De early bird-tickets voor Dutch Comic Con zomer zijn er, tot en met 30 november voor de laagste prijs.',
				media: {
					src: '/media/dcc-2024-groep.webp',
					alt: '',
				},
				url: '/nieuws/early-bird-tickets/',
			},
		],
	},
};

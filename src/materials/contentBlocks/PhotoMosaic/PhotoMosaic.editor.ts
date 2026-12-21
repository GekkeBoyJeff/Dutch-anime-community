// What the page editor knows about the PhotoMosaic block ("Foto's"): its group in "Blok toevoegen", the props a new
// block starts with, and the fields an editor may change. It sits beside the block, so its props and its fields change
// together.

import type { BlockEditor } from '@/modules/content/lib/blockEditor';

export const photoMosaicEditor: BlockEditor = {
	label: 'Foto’s',
	group: 'pictures',
	startProps: {
		heading: {
			label: 'Foto’s',
			title: 'Zo ziet de stand eruit.',
		},
		items: [
			{
				src: '/media/dcc-winter-stand.webp',
				alt: 'De groep bij de stand op Dutch Comic Con winter',
			},
			{
				src: '/media/efteling-groep.webp',
				alt: 'De groep in de Efteling',
			},
			{
				src: '/media/isekaicon-zaal.webp',
				alt: 'De zaal bij Guess the Anime op IsekaiCon',
			},
			{
				src: '/media/picknick-groep.webp',
				alt: 'De groep bij de picknick in het Zuiderpark',
			},
			{
				src: '/media/mha-concertmeet.webp',
				alt: 'Leden bij My Hero Academia in concert',
			},
			{
				src: '/media/hmia-2024-groep.webp',
				alt: 'De groep op Heroes Made in Asia',
			},
			{
				src: '/media/spelletjesmiddag.webp',
				alt: 'Leden aan tafel bij een spelletjesmiddag',
			},
		],
	},
	sections: [
		{
			title: 'Kop',
			fields: [
				{
					kind: 'text',
					path: 'heading.label',
					label: 'Woord boven de titel',
					max: 30,
				},
				{
					kind: 'text',
					path: 'heading.title',
					label: 'Titel',
					max: 60,
				},
			],
		},
		{
			title: 'Foto’s',
			text: 'Vijf staan in het blok; met meer zegt de laatste hoeveel er nog zijn en toont die ze allemaal. Een foto opent groot.',
			fields: [
				{
					kind: 'list',
					path: 'items',
					label: 'Foto’s',
					noun: ['foto', 'foto’s'],
					fields: [
						{
							kind: 'image',
							path: 'src',
							label: 'Foto',
							altPath: 'alt',
						},
						{
							kind: 'textarea',
							path: 'alt',
							label: 'Beschrijving',
							max: 120,
							hint: 'Voor wie de foto niet ziet.',
						},
					],
				},
			],
		},
	],
};

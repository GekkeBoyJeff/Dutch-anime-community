// What the page editor knows about the DownloadRows block ("Downloads"): its group in "Blok toevoegen", the props a new
// block starts with, and the fields an editor may change. It sits beside the block, so its props and its fields change
// together.

import { ANCHOR_SECTION } from '@/materials/basics/Section/Section.editor';
import type { BlockEditor } from '@/modules/content/lib/blockEditor';

export const downloadRowsEditor: BlockEditor = {
	label: 'Downloads',
	group: 'lists',
	startProps: {
		heading: {
			label: 'Voor pers',
			title: 'Logo en foto’s.',
			intro: 'Voor een stuk over DAC. Heb je iets anders nodig, mail <a href="mailto:contact@dutchanimecommunity.nl">contact@dutchanimecommunity.nl</a>.',
		},
		logo: {
			title: 'Het logo',
			text: 'Op licht en op donker. Laat er ruimte omheen en zet de naam erbij: Dutch Anime Community.',
			action: {
				value: 'Logo’s downloaden',
				url: '/downloads/dac-logo.zip',
				note: 'SVG en PNG, in een ZIP',
			},
			src: '/media/dac-logo.svg',
			srcOnDark: '/media/dac-logo-white.svg',
			alt: 'Het logo van Dutch Anime Community',
		},
		photos: {
			title: 'Foto’s',
			text: 'De DAC Meet, de stand en meetups. Vermeld er Dutch Anime Community bij.',
			action: {
				value: 'Foto’s downloaden',
				url: '/downloads/dac-fotos.zip',
				note: '12 foto’s, in een ZIP',
			},
			items: [
				{
					src: '/media/dac-meetup.webp',
					alt: 'De groepsfoto van de DAC Meet',
				},
				{
					src: '/media/dac-stand.webp',
					alt: 'De DAC-stand op een con, vol leden in cosplay',
				},
				{
					src: '/media/dcc-2024-groep.webp',
					alt: 'DAC-leden op Dutch Comic Con 2024',
					crop: '50% 100%',
				},
			],
		},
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
					hint: 'Meestal het woord uit het menu.',
				},
				{
					kind: 'text',
					path: 'heading.title',
					label: 'Titel',
					max: 60,
				},
				{
					kind: 'textarea',
					path: 'heading.intro',
					label: 'Intro',
					max: 200,
					hint: 'Een link mag, zoals naar het e-mailadres: <a href="mailto:…">…</a>.',
				},
			],
		},
		{
			title: 'Het logo',
			fields: [
				{
					kind: 'text',
					path: 'logo.title',
					label: 'Titel',
					max: 60,
				},
				{
					kind: 'textarea',
					path: 'logo.text',
					label: 'Tekst',
					max: 200,
				},
				{
					kind: 'link',
					path: 'logo.action',
					label: 'Download',
					max: 30,
					hint: 'Het bestand om te downloaden, zoals /downloads/dac-logo.zip.',
				},
				{
					kind: 'text',
					path: 'logo.action.note',
					label: 'Regel onder de knop',
					max: 40,
				},
				{
					kind: 'image',
					path: 'logo.src',
					label: 'Logo op licht',
					altPath: 'logo.alt',
				},
				{
					kind: 'image',
					path: 'logo.srcOnDark',
					label: 'Logo op donker',
				},
				{
					kind: 'text',
					path: 'logo.alt',
					label: 'Beschrijving',
					max: 80,
					hint: 'Voor wie het logo niet ziet.',
				},
			],
		},
		{
			title: 'Foto’s',
			fields: [
				{
					kind: 'text',
					path: 'photos.title',
					label: 'Titel',
					max: 60,
				},
				{
					kind: 'textarea',
					path: 'photos.text',
					label: 'Tekst',
					max: 200,
				},
				{
					kind: 'link',
					path: 'photos.action',
					label: 'Download',
					max: 30,
					hint: 'Het bestand om te downloaden, zoals /downloads/dac-logo.zip.',
				},
				{
					kind: 'text',
					path: 'photos.action.note',
					label: 'Regel onder de knop',
					max: 40,
				},
				{
					kind: 'list',
					path: 'photos.items',
					label: 'Voorbeelden',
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
						{
							kind: 'focus',
							path: 'crop',
							label: 'Wat in beeld blijft',
							srcPath: 'src',
							hint: 'Sleep de stip naar wat in beeld moet blijven als de foto wordt bijgesneden.',
						},
					],
				},
			],
		},
		ANCHOR_SECTION,
	],
};

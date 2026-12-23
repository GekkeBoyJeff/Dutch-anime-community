// What the page editor shows for Footer ("Footer"): the fields an editor may change, on Home and on a page with a footer
// of its own. It is a part of the page around its blocks, so it is never in "Blok toevoegen" and has no colour of its
// own.

import { createButtonLookFields } from '@/materials/basics/Actions/Actions.editor';
import type { BlockEditor } from '@/modules/content/lib/blockEditor';

export const footerEditor: BlockEditor = {
	label: 'Footer',
	icon: 'link',
	sections: [
		{
			title: 'Bovenaan',
			fields: [
				{
					kind: 'text',
					path: 'brand.title',
					label: 'Naam naast het logo',
					max: 40,
					hint: 'Ook in de regel met het copyright.',
				},
				{
					kind: 'image',
					path: 'brand.src',
					label: 'Logo',
				},
				{
					kind: 'textarea',
					path: 'about',
					label: 'Zin over DAC',
					max: 160,
				},
			],
		},
		{
			title: 'Knoppen',
			fields: [
				{
					kind: 'list',
					path: 'actions',
					label: 'Knoppen',
					noun: ['knop', 'knoppen'],
					fields: [
						{
							kind: 'text',
							path: 'value',
							label: 'Tekst',
							max: 30,
						},
						{
							kind: 'address',
							path: 'url',
							label: 'Naar',
						},
						...createButtonLookFields('primary'),
					],
				},
			],
		},
		{
			title: 'Sociale media',
			fields: [
				{
					kind: 'list',
					path: 'socials',
					label: 'Sociale media',
					noun: ['netwerk', 'netwerken'],
					fields: [
						{
							kind: 'text',
							path: 'value',
							label: 'Naam',
							max: 20,
							hint: 'Een schermlezer leest hem voor in plaats van het icoon.',
						},
						{
							kind: 'address',
							path: 'url',
							label: 'Naar',
						},
						{
							kind: 'choice',
							path: 'icon',
							label: 'Icoon',
							items: [
								{
									value: 'discord',
									label: 'Discord',
								},
								{
									value: 'instagram',
									label: 'Instagram',
								},
								{
									value: 'tiktok',
									label: 'TikTok',
								},
							],
							defaultValue: 'discord',
						},
					],
				},
			],
		},
		{
			title: 'Kolommen',
			fields: [
				{
					kind: 'list',
					path: 'navColumns',
					label: 'Kolommen',
					noun: ['kolom', 'kolommen'],
					fields: [
						{
							kind: 'text',
							path: 'title',
							label: 'Kop',
							max: 30,
						},
						{
							kind: 'list',
							path: 'links',
							label: 'Links',
							noun: ['link', 'links'],
							fields: [
								{
									kind: 'text',
									path: 'value',
									label: 'Tekst',
									max: 30,
								},
								{
									kind: 'address',
									path: 'url',
									label: 'Naar',
								},
							],
						},
					],
				},
			],
		},
		{
			title: 'Onderaan',
			fields: [
				{
					kind: 'list',
					path: 'legalLinks',
					label: 'Kleine links',
					noun: ['link', 'links'],
					fields: [
						{
							kind: 'text',
							path: 'value',
							label: 'Tekst',
							max: 30,
						},
						{
							kind: 'address',
							path: 'url',
							label: 'Naar',
						},
					],
				},
			],
		},
	],
};

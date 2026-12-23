// What the page editor shows for Navigation ("Menubalk"): the fields an editor may change, on Home and on a page with a
// menu bar of its own. It is a part of the page around its blocks, so it is never
// in "Blok toevoegen" and has no colour of its own. The whole menu is here: its items in order, the links under an item
// and the card beside them. Which item is current is a setting of each page ("Actief in het menu").

import type { BlockEditor } from '@/modules/content/lib/blockEditor';

export const navigationEditor: BlockEditor = {
	label: 'Menubalk',
	icon: 'menu',
	sections: [
		{
			title: 'Logo',
			fields: [
				{
					kind: 'text',
					path: 'brand.title',
					label: 'Naam naast het logo',
					max: 40,
				},
				{
					kind: 'image',
					path: 'brand.src',
					label: 'Logo',
				},
			],
		},
		{
			title: 'Knoppen',
			fields: [
				{
					kind: 'link',
					path: 'login',
					label: 'Inloggen',
					max: 30,
					hint: 'Op de computer naast de knoppen, op de telefoon onder in het menu.',
				},
				{
					kind: 'link',
					path: 'dashboard',
					label: 'Als je bent ingelogd',
					max: 30,
					hint: 'Staat voor wie al is ingelogd in plaats van "Inloggen".',
				},
				{
					kind: 'link',
					path: 'support',
					label: 'Tweede knop',
					max: 30,
				},
				{
					kind: 'link',
					path: 'action',
					label: 'Grote knop',
					max: 30,
				},
			],
		},
		{
			title: 'Menu',
			text: 'De items in de balk, in volgorde. Een item met links eronder opent een menu; zonder links is het een gewone link.',
			fields: [
				{
					kind: 'list',
					path: 'items',
					label: 'Items',
					noun: ['item', 'items'],
					fields: [
						{
							kind: 'text',
							path: 'value',
							label: 'Naam',
							max: 30,
						},
						{
							kind: 'text',
							path: 'text',
							label: 'Regel onder de naam',
							max: 60,
							hint: 'Op de telefoon en de tablet staat hij in het menu onder de naam.',
						},
						{
							kind: 'address',
							path: 'url',
							label: 'Naar',
							hint: 'Op dit adres en alles eronder is het item actief. Met links eronder opent het item zijn menu.',
						},
						{
							kind: 'list',
							path: 'menu.items',
							label: 'Links in het menu',
							noun: ['link', 'links'],
							fields: [
								{
									kind: 'text',
									path: 'value',
									label: 'Naam',
									max: 40,
								},
								{
									kind: 'text',
									path: 'text',
									label: 'Regel onder de naam',
									max: 60,
								},
								{
									kind: 'address',
									path: 'url',
									label: 'Naar',
								},
							],
						},
						{
							kind: 'image',
							path: 'menu.featured.imageUrl',
							label: 'Kaart: plaatje',
						},
						{
							kind: 'text',
							path: 'menu.featured.caption',
							label: 'Kaart: regel boven de titel',
							max: 40,
						},
						{
							kind: 'text',
							path: 'menu.featured.title',
							label: 'Kaart: titel',
							max: 60,
							hint: 'De kaart staat naast de links van het menu. Zonder titel is er geen kaart.',
						},
						{
							kind: 'textarea',
							path: 'menu.featured.text',
							label: 'Kaart: zin onder de titel',
							max: 120,
							hint: 'De computer en de tablet laten hem zien.',
						},
						{
							kind: 'link',
							path: 'menu.featured.action',
							label: 'Kaart: link onderaan',
							max: 30,
						},
						{
							kind: 'toggle',
							path: 'menu.featured.hasNextEvent',
							label: 'Kaart: eerstvolgend event',
							hint: 'Het eerstvolgende event, of anders de eerstvolgende wekelijkse avond, in plaats van wat hierboven staat. Is er geen van beide, dan is er geen kaart.',
						},
						{
							kind: 'toggle',
							path: 'menu.featured.hasTeamFaces',
							label: 'Kaart: gezichten van het team',
							hint: 'De eerste vijf van Het team, met hun foto of Amelia.',
						},
					],
				},
			],
		},
	],
};

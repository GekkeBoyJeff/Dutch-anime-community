// What the page editor knows about the PostOverview block ("Overzicht van posts"): its group in "Blok toevoegen", the
// props a new block starts with, and the fields an editor may change. It sits beside the block, so its props and its
// fields change together.

import { HEADING_FIELDS } from '@/materials/components/SectionHead/SectionHead.editor';
import type { BlockEditor } from '@/modules/content/lib/blockEditor';

export const postOverviewEditor: BlockEditor = {
	label: 'Overzicht van posts',
	group: 'eventsAndPosts',
	dataFrom: 'Posts',
	startProps: {
		heading: {
			label: 'Nieuws',
			title: 'Wat er speelt bij DAC.',
			intro: 'Van DAC en van de cons en groepen waarmee we samenwerken. Een samenwerking zegt altijd met wie.',
			link: {
				value: 'Ook in #aankondigingen op Discord',
				url: 'https://discord.gg/dutchanimecommunity',
			},
		},
		filters: [
			{
				value: 'Alles',
			},
			{
				value: 'Nieuws',
				kind: 'news',
			},
			{
				value: 'Bedankposts',
				kind: 'thankYou',
			},
			{
				value: 'Samenwerkingen',
				kind: 'partnership',
			},
		],
		moreLabel: 'Meer laden',
	},
	sections: [
		{
			title: 'Wat erin staat',
			text: 'Uit Posts: dit zet de site er zelf in.',
			fields: [],
		},
		{
			title: 'Kop',
			fields: HEADING_FIELDS,
		},
		{
			title: 'Filters',
			fields: [
				{
					kind: 'list',
					path: 'filters',
					label: 'Filters',
					noun: ['filter', 'filters'],
					fields: [
						{
							kind: 'text',
							path: 'value',
							label: 'Naam',
							max: 20,
						},
					],
					isFixed: true,
				},
			],
		},
		{
			title: 'Onderaan',
			fields: [
				{
					kind: 'text',
					path: 'moreLabel',
					label: 'Op de knop voor meer posts',
					max: 20,
				},
			],
		},
	],
};

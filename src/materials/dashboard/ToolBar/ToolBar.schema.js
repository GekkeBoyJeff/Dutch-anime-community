import { buttonSchema } from '@/materials/basics/Button/Button.schema';
import { tagSchema } from '@/materials/basics/Tag/Tag.schema';
import { menuSchema } from '@/materials/components/Menu/Menu.schema';

export const toolBarSchema = {
	title: 'ToolBar',
	type: 'object',
	additionalProperties: false,
	required: ['action'],
	properties: {
		action: {
			...buttonSchema,
			description: 'The round button at the start that leaves the screen or stops what runs on it ("Terug naar het dashboard", "Sluiten", "Ronde stoppen"), with its icon and its name for a screen reader, and a url or an onClick. Its look is always the bar\'s.',
		},
		title: {
			description: 'The screen\'s name, beside DAC\'s logo ("Anime Pictionary"). Defaults to none: a screen in the middle of a task shows only its controls.',
			type: 'string',
		},
		clock: {
			description: 'The clock of what runs on the screen, after the round button at the start.\n\nThe clock of a screen that runs against the time, such as a round of Anime Pictionary.',
			type: 'object',
			additionalProperties: false,
			required: ['value'],
			properties: {
				value: {
					description: 'The time as the clock shows it ("1:12").',
					type: 'string',
				},
				left: {
					description: 'How much of the time is left, from 1 (all of it) to 0; the ring before the time empties with it. Defaults to none: an empty ring, before the time starts or while it has no limit.',
					type: 'number',
				},
				tone: {
					description: 'How the clock looks: \'waiting\' in grey before the time starts, \'running\' while it runs, and \'ending\' in red in the last seconds. Defaults to \'running\'.',
					enum: ['waiting', 'running', 'ending'],
				},
				action: {
					...buttonSchema,
					description: 'A button beside the clock that changes it ("+ 30 sec"), with its words on every width.',
				},
			},
		},
		tag: {
			...tagSchema,
			description: 'A pill about the screen\'s state ("Publieksscherm verbonden"): on a row under the bar below the computer width, before the buttons at the end from there.',
		},
		tagAction: {
			description: 'What tapping the pill does, which makes it a button: the click, and its name for a screen reader, which says the state and what a tap does ("Publieksscherm verbonden, openen"). Defaults to none: the pill is only a label.',
			type: 'object',
			additionalProperties: false,
			required: ['ariaLabel', 'onClick'],
			properties: {
				ariaLabel: {
					type: 'string',
				},
				onClick: {
					kind: 'function',
				},
			},
		},
		actions: {
			description: 'The screen\'s own round buttons at the end, each with its icon and its name for a screen reader; their look is always the bar\'s, and each of the bar\'s own round buttons fades and grows in when it is drawn. One with words of its own (`value`) shows them from the computer width up ("Bibliotheek").',
			type: 'array',
			items: buttonSchema,
		},
		menuItems: {
			description: 'The actions under ⋯ at the very end, for what a screen in the middle of a task keeps out of the way ("Instellingen").',
			type: 'array',
			items: menuSchema.properties.items.items,
		},
		logoUrl: {
			description: 'The address of DAC\'s logo. Defaults to the dark cut-out, for a light screen; a dark screen passes the light one (\'/media/dac-logo-cutout-white.svg\').',
			type: 'string',
		},
	},
};

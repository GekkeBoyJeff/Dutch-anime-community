import { listItemSchema } from '@/materials/components/ListItem/ListItem.schema';
import { radioGroupSchema } from '@/materials/forms/RadioGroup/RadioGroup.schema';

export const searchChoiceSchema = {
	title: 'SearchChoice',
	type: 'object',
	additionalProperties: false,
	required: ['label', 'placeholder', 'query', 'items', 'noneText', 'onQueryChange', 'onValueChange'],
	properties: {
		label: {
			description: 'The field\'s label, also the name of the choices for a screen reader ("Met wie").',
			type: 'string',
		},
		placeholder: {
			description: 'The grey text in the empty field.',
			type: 'string',
		},
		query: {
			description: 'What was typed.',
			type: 'string',
		},
		items: {
			description: 'What was found, each a choice with its name and a line under it.',
			type: 'array',
			items: radioGroupSchema.properties.items.items,
		},
		value: {
			description: 'The value of the chosen one.',
			type: 'string',
		},
		controlPosition: {
			description: 'Where the dot of a choice stands (see RadioGroup). Defaults to RadioGroup\'s own.',
			enum: ['start', 'end'],
		},
		action: {
			...listItemSchema,
			description: 'A row above the choices that makes what is not there yet ("Nieuwe conventie").',
		},
		status: {
			description: '\'none\' says nothing was found; \'failed\' shows an error with a retry. Defaults to nothing to say.\n\nHow the last search went.',
			enum: ['none', 'failed'],
		},
		noneText: {
			description: 'What it says when nothing was found ("Niemand gevonden.").',
			type: 'string',
		},
		failedText: {
			description: 'What it says when the search failed ("De leden zijn niet geladen."). Defaults to none: a list that was loaded before cannot fail here.',
			type: 'string',
		},
		onQueryChange: {
			description: 'Called with what was typed.',
			kind: 'function',
		},
		onValueChange: {
			description: 'Called with the value of the chosen one.',
			kind: 'function',
		},
		onRetry: {
			description: 'Called by the retry after a failed search.',
			kind: 'function',
		},
	},
};

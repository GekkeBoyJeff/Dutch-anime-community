import { progressSchema } from '@/materials/basics/Progress/Progress.schema';

export const numberTileSchema = {
	title: 'NumberTile',
	type: 'object',
	additionalProperties: false,
	required: ['value'],
	properties: {
		label: {
			description: 'What the number counts ("Leden"), above it. Defaults to none: the small white tile, which says it in `context`.',
			type: 'string',
		},
		value: {
			description: 'The number, which counts up as CountUp does, written by `format`; or a text that is no single number ("4 van 6", "za 12 dec").',
			anyOf: [
				{
					type: 'string',
				},
				{
					type: 'number',
				},
			],
		},
		format: {
			description: 'Writes the number, such as formatEuros for cents (see CountUp). Defaults to a plain count.',
			kind: 'function',
		},
		change: {
			description: 'How the number changed, in a pill beside it.\n\nHow the number changed, in a pill beside it ("+86 deze maand").',
			type: 'object',
			additionalProperties: false,
			required: ['value'],
			properties: {
				value: {
					description: 'The change as written ("+86 deze maand", "103%").',
					type: 'string',
				},
				tone: {
					description: 'Whether it is good news, bad news or neither (see NumberTileTone). Defaults to \'neutral\'.\n\nWhether a change is good news, bad news or neither: green, red or quiet.',
					enum: ['good', 'bad', 'neutral'],
				},
			},
		},
		context: {
			description: 'One line under the number that says more ("Samen € 97,75"), or without a label what it counts ("kaarten gescand").',
			type: 'string',
		},
		progress: {
			...progressSchema,
			description: 'A bar under the context for how far along it is, such as the day of a con.',
		},
	},
};

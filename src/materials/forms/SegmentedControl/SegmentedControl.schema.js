import { iconSchema } from '@/materials/basics/Icon/Icon.schema';

export const segmentedControlSchema = {
	title: 'SegmentedControl',
	type: 'object',
	additionalProperties: false,
	required: ['items', 'value', 'ariaLabel', 'onValueChange'],
	properties: {
		items: {
			description: 'The choices, left to right.',
			type: 'array',
			items: {
				type: 'object',
				additionalProperties: false,
				required: ['value', 'label'],
				properties: {
					value: {
						description: 'What the parent knows the choice by (\'all\', \'staff\', \'Zaterdag\').',
						type: 'string',
					},
					label: {
						description: 'The visible word ("Alles").',
						type: 'string',
					},
					count: {
						description: 'How many things the choice shows, after the word ("Alles 6"). Defaults to none: no count.',
						type: 'number',
					},
					sub: {
						description: 'A short line under the word in the track, such as the amount a supporter tier starts at ("€ 5,00"). Defaults to none.',
						type: 'string',
					},
					icon: {
						...iconSchema.properties.name,
						description: 'An icon before the word.',
					},
				},
			},
		},
		value: {
			description: 'The value of the chosen item.',
			type: 'string',
		},
		ariaLabel: {
			description: 'The name a screen reader reads for the group ("Welke leden", "Dag").',
			type: 'string',
		},
		onValueChange: {
			description: 'Called with the value of the item that was pressed.',
			kind: 'function',
		},
		size: {
			description: 'How big the control is (see SegmentedControlSize). Defaults to default.\n\nHow big the control is: default (a round track that scrolls sideways when it has no room) or compact (small type and square corners, the full width, and choices that go on to a second line instead of scrolling: for a narrow panel full of fields, such as the page editor\'s) or large (the full width, in equal parts, with the word as large as a small title: the one choice of a page of the site, such as how much to give).',
			enum: ['default', 'compact', 'large'],
		},
		variant: {
			description: 'How the choices look (see SegmentedControlVariant). Defaults to track.\n\nHow the choices look: track (one round track, the chosen choice white on it: a switch between days or between two views of a page), pills (a row of Pills, the filter pills above a list, with the chosen one in ink) or tabs (words in a row over a line, the chosen one dark with a line under it, drawn as Tabs draws its links, with the mixin tab-row: two views of a flat page on a phone). On a phone the pills scroll sideways when they have no room.',
			enum: ['track', 'pills', 'tabs'],
		},
		disabled: {
			description: 'Locks every choice, for someone who may only look. Defaults to false.',
			type: 'boolean',
		},
	},
};

import { iconSchema } from '@/materials/basics/Icon/Icon.schema';
import { letterMarkSchema } from '@/materials/basics/LetterMark/LetterMark.schema';
import { mediaSchema } from '@/materials/basics/Media/Media.schema';

export const radioGroupSchema = {
	title: 'RadioGroup',
	type: 'object',
	additionalProperties: false,
	required: ['items', 'value', 'onValueChange'],
	properties: {
		items: {
			description: 'The choices to show.',
			type: 'array',
			items: {
				type: 'object',
				additionalProperties: false,
				required: ['value', 'label'],
				properties: {
					value: {
						description: 'The value that is submitted when this option is chosen.',
						type: 'string',
					},
					label: {
						description: 'The text shown for the option. Defaults to the value.',
						type: 'string',
					},
					icon: {
						...iconSchema.properties.name,
						description: 'An icon before the text, in the list and in the field once it is chosen.',
					},
					disabled: {
						description: 'Makes this option impossible to choose. Defaults to false.',
						type: 'boolean',
					},
					description: {
						description: 'A line under the label.',
						type: 'string',
					},
					media: {
						...mediaSchema,
						description: 'A picture before the text of a card, such as the one an event gets, or the picture of a face.',
					},
					heading: {
						description: 'A small heading above a face where a new group starts ("Discord", "Amelia"); a line parts it from the group before it.',
						type: 'string',
					},
					letterMark: {
						...letterMarkSchema,
						description: 'The logo or the letters of a con before the text of a card.',
					},
					error: {
						description: 'What is wrong with the choice, in red in the place of its description, such as a file that is no photo. Defaults to none.',
						type: 'string',
					},
				},
			},
		},
		value: {
			description: 'The value of the chosen option; an empty string when none is chosen yet.',
			type: 'string',
		},
		onValueChange: {
			description: 'Called with the newly chosen value.',
			kind: 'function',
		},
		isHorizontal: {
			description: 'Lays plain choices out in a row instead of a column; defaults to false.',
			type: 'boolean',
		},
		variant: {
			description: 'The look of every choice (see RadioGroupVariant); defaults to default.\n\nHow the choices look: default: a dot with its label beside it. card: an option card, one choice from a few with a line under it ("Zondag 14:00 – 16:00", "Eén blok"). The whole card can be tapped. With `columns` the cards stand side by side, with the dot in the corner and an optional icon on top, as when choosing what kind of event to make. box: a row of boxes of equal width with only the choice\'s words in them and no dot, the chosen one in ink with light text: a score from 1 to 5 or 10, or two answers such as Ja and Nee. Below the tablet width at most five stand in a row, so ten scores wrap into two rows of five. list: the rows of one list with a line between them, each with a line under its label ("Die van DAC", "Mijn eigen"): from the tablet up in one box with the dot first and the chosen row filled, below it flat with the dot at the end, as a phone\'s settings. face: round pictures with the choice\'s word under each, at most four in a row, the chosen one in a dark ring with a check: whose face or which drawing it is. Their groups stand side by side, and all shrink together with little room. tile: an icon over its word, four in a row, the chosen one in a dark ring: which icon stands before something.',
			enum: ['default', 'card', 'box', 'list', 'face', 'tile'],
		},
		columns: {
			description: 'Puts cards side by side, this many per row from a tablet up; on a phone three stand under each other and four two by two. Defaults to one card per row.',
			enum: [2, 3, 4],
		},
		dotPosition: {
			description: 'On which side of its text the dot of a card stands (see RadioDotPosition). Defaults to start.\n\nOn which side of its text the dot of a card stands: before it, or at the end of the card, where a logo comes first.',
			enum: ['start', 'end'],
		},
		disabled: {
			description: 'Disables every choice in the group; defaults to false.',
			type: 'boolean',
		},
		ariaLabel: {
			description: 'Accessible name for the group; use this or aria-labelledby. The group needs one of the two.',
			type: 'string',
		},
		'aria-labelledby': {
			description: 'The id of a visible heading that names the group; use this or ariaLabel.',
			type: 'string',
		},
		className: {
			description: 'Extra classes on the root element.',
			type: 'string',
		},
	},
};

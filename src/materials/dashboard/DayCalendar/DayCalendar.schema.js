import { avatarSchema } from '@/materials/basics/Avatar/Avatar.schema';

const dayCalendarLookSchema = {
	enum: ['default', 'mine', 'past', 'new', 'asked', 'leaving', 'open', 'free', 'full'],
};

const dayCalendarItemSchema = {
	type: 'object',
	additionalProperties: false,
	required: ['id', 'startsAt', 'title'],
	properties: {
		id: {
			description: 'Unique within its column.',
			type: 'string',
		},
		startsAt: {
			description: 'When it starts.',
			kind: 'date',
		},
		endsAt: {
			description: 'When it ends. Defaults to none: a moment, drawn as a line with the title under it ("10:00 Deuren open").',
			kind: 'date',
		},
		presentFrom: {
			description: 'From when it holds: the time before it is hatched, such as for someone who comes later than their shift starts. Defaults to none: from its start.',
			kind: 'date',
		},
		title: {
			description: 'The first line ("Daan", "10:00 – 12:00", "13:00 Meet").',
			type: 'string',
		},
		text: {
			description: 'The line under it ("10:00 – 14:00", "Jij en 3 anderen").',
			type: 'string',
		},
		face: {
			...avatarSchema,
			description: 'One face before the title, for an item that is one person.',
		},
		faces: {
			description: 'A row of faces under the text, for an item that holds several people.',
			type: 'array',
			items: avatarSchema,
		},
		openPlaces: {
			description: 'How many open places follow the faces, each a dashed circle with a plus. Defaults to 0.',
			type: 'number',
		},
		look: {
			...dayCalendarLookSchema,
			description: 'How it looks. Defaults to \'default\'.\n\nHow an item looks: plain, yours (dark), over (faded), new (green), people were asked for it (yellow), someone who asked to leave (purple), an open place (a dashed red edge), a place that may stay empty (a dashed grey edge) or full (faded, nothing to tick).',
		},
		isSelected: {
			description: 'It is the one worked on beside the calendar: a dark ring. Defaults to false.',
			type: 'boolean',
		},
		isChecked: {
			description: 'Whether it is ticked, for a day you choose items in. Without onCheckedChange there is no box.',
			type: 'boolean',
		},
		onCheckedChange: {
			description: 'Called when it is ticked or unticked. Defaults to none: no box.',
			kind: 'function',
		},
		onClick: {
			description: 'Called when it is pressed, such as an open place that opens the panel to fill it.',
			kind: 'function',
		},
	},
};

const dayCalendarColumnSchema = {
	type: 'object',
	additionalProperties: false,
	required: ['heading', 'items'],
	properties: {
		heading: {
			description: 'The heading above the column ("Op de stand").',
			type: 'string',
		},
		sub: {
			description: 'A grey line beside the heading ("6 plekken · min. 3").',
			type: 'string',
		},
		items: {
			description: 'What happens in it. Items that overlap stand side by side, each in the first lane that is free.',
			type: 'array',
			items: dayCalendarItemSchema,
		},
		lanes: {
			description: 'How many lanes the column is split into, so the width of an item stays the same however many people there are. Defaults to 1: every item across the column.',
			type: 'number',
		},
	},
};

export const dayCalendarSchema = {
	title: 'DayCalendar',
	type: 'object',
	additionalProperties: false,
	required: ['startsAt', 'endsAt', 'main'],
	properties: {
		startsAt: {
			description: 'Where the day begins and ends on the calendar: whole hours.',
			kind: 'date',
		},
		endsAt: {
			description: 'Where the day ends on the calendar: a whole hour.',
			kind: 'date',
		},
		main: {
			...dayCalendarColumnSchema,
			description: 'The wide column.\n\nA column of the day, with its heading.',
		},
		side: {
			...dayCalendarColumnSchema,
			description: 'The narrow column before it, such as the programme.\n\nA column of the day, with its heading.',
		},
		counts: {
			description: 'The numbers at the end, with their heading ("Staan er"). Each stretch also gets a firmer line on its top. Defaults to none.',
			type: 'object',
			additionalProperties: false,
			required: ['heading', 'items'],
			properties: {
				heading: {
					type: 'string',
				},
				items: {
					type: 'array',
					items: {
						type: 'object',
						additionalProperties: false,
						required: ['id', 'startsAt', 'endsAt', 'value', 'text'],
						properties: {
							id: {
								description: 'Unique within the counts.',
								type: 'string',
							},
							startsAt: {
								kind: 'date',
							},
							endsAt: {
								kind: 'date',
							},
							value: {
								description: 'The number ("4").',
								type: 'string',
							},
							text: {
								description: 'The words under it ("van 6", "1 tekort").',
								type: 'string',
							},
							isShort: {
								description: 'It is too few: red. Defaults to false.',
								type: 'boolean',
							},
							isPast: {
								description: 'The stretch is over: grey. Defaults to false.',
								type: 'boolean',
							},
						},
					},
				},
			},
		},
		now: {
			description: 'The moment shown as a red line with its time. Defaults to none: no line, also when it falls outside the day.',
			kind: 'date',
		},
		className: {
			description: 'Extra classes on the root element.',
			type: 'string',
		},
	},
};

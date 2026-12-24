import { actionsSchema } from '@/materials/basics/Actions/Actions.schema';

export const nextConCardSchema = {
	title: 'NextConCard',
	type: 'object',
	additionalProperties: false,
	required: ['day', 'month', 'title', 'sub'],
	properties: {
		day: {
			description: 'The day of the month: \'21\'.',
			type: 'string',
		},
		month: {
			description: 'The month, short: \'nov\'.',
			type: 'string',
		},
		title: {
			description: 'The name, with the word in front: \'Volgende: Dutch Comic Con winter\'.',
			type: 'string',
		},
		sub: {
			description: 'When and where: \'Za 21 en zo 22 november · Jaarbeurs Utrecht\'.',
			type: 'string',
		},
		tags: {
			description: 'Short facts as tags, from the desktop up: \'Fan Village, hal 7\', \'DAC Meet za 15:00\'.',
			type: 'array',
			items: {
				type: 'string',
			},
		},
		action: {
			...actionsSchema.properties.actions.items,
			description: 'The button: \'Ik ga ook\', to the con in the agenda.',
		},
	},
};

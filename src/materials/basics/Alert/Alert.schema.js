import { buttonSchema } from '@/materials/basics/Button/Button.schema';
import { iconSchema } from '@/materials/basics/Icon/Icon.schema';

export const alertSchema = {
	title: 'Alert',
	type: 'object',
	additionalProperties: false,
	required: ['text'],
	properties: {
		tone: {
			description: 'What the message asks; it sets the colour (see ALERT_TONES). Defaults to \'info\'.',
			enum: ['neutral', 'info', 'open', 'good', 'warning', 'error'],
		},
		title: {
			description: 'A bold title above the message.',
			type: 'string',
		},
		text: {
			description: 'The message.',
			type: 'string',
		},
		icon: {
			...iconSchema.properties.name,
			description: 'An icon before the title and the message ("warning", a clock, a lock).',
		},
		action: {
			...buttonSchema,
			description: 'A button at the end, under the message where there is no room beside it.',
		},
	},
};

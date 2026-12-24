export const stepsSchema = {
	title: 'Steps',
	type: 'object',
	additionalProperties: false,
	required: ['items', 'ariaLabel'],
	properties: {
		items: {
			description: 'The steps in order.',
			type: 'array',
			items: {
				type: 'object',
				additionalProperties: false,
				required: ['value'],
				properties: {
					value: {
						description: 'The step\'s name, e.g. "Bestand" or "Pagina 2".',
						type: 'string',
					},
					isSkipped: {
						description: 'Whether the task skips this step, so it is neither done nor still to come. Defaults to false.',
						type: 'boolean',
					},
				},
			},
		},
		current: {
			description: 'The index (from 0) of the step you are on; the steps before it that are not skipped are done. Defaults to none, before the first step.',
			type: 'number',
		},
		ariaLabel: {
			description: 'What these steps are, read out by a screen reader, e.g. "Stappen van het uploaden".',
			type: 'string',
		},
	},
};

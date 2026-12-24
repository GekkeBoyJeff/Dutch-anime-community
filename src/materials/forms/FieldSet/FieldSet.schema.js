export const fieldSetSchema = {
	title: 'FieldSet',
	type: 'object',
	additionalProperties: false,
	required: ['legend'],
	properties: {
		legend: {
			description: 'The name of the section, such as "Wanneer en waar"; screen readers read it as the name of the group.',
			type: 'string',
		},
		size: {
			description: 'How large the name and the space between the fields are: default, or compact (the name in caption size, small gaps) for a narrow panel. Defaults to default.',
			enum: ['default', 'compact'],
		},
		isLegendHidden: {
			description: 'Shows the name to screen readers only, for a section whose fields already say what it is. Defaults to false.',
			type: 'boolean',
		},
		children: {
			description: 'The Fields or controls of the section.',
			kind: 'node',
		},
	},
};

export const fileUploadSchema = {
	title: 'FileUpload',
	type: 'object',
	additionalProperties: false,
	required: ['label', 'onFiles'],
	properties: {
		label: {
			description: 'The text inside the drop area, such as "Sleep een foto hierheen", or the name of the file already chosen.',
			type: 'string',
		},
		onFiles: {
			description: 'Called with the accepted files whenever the choice changes.',
			kind: 'function',
		},
		accept: {
			description: 'The file types that are allowed, e.g. \'image/*,.pdf\'; defaults to every type.',
			type: 'string',
		},
		multiple: {
			description: 'Allow picking more than one file; defaults to false.',
			type: 'boolean',
		},
		maxSize: {
			description: 'Files larger than this many bytes are refused; defaults to no limit.',
			type: 'number',
		},
		isPending: {
			description: 'Something is being uploaded or processed: shows a spinner and blocks new files. Defaults to false.',
			type: 'boolean',
		},
		description: {
			description: 'A hint on the allowed types and size: under the label in the area, after the label in the bar.',
			type: 'string',
		},
		buttonLabel: {
			description: 'The words that open the same file picker, e.g. "Kies een bestand": a button-styled part under the hint in the area, an underlined link after the label and "of" in the bar.',
			type: 'string',
		},
		variant: {
			description: 'How the drop area looks (see FileUploadVariant). Defaults to area.\n\nHow the drop area looks: area, a filled block with the icon, the label and the hint in the middle and the button under them (a photo or a receipt to pick); bar, one slim line inside a dashed edge, left-aligned, that reads as one sentence: the label in bold, "of" and the button as an underlined link, then the hint (above a list of files).',
			enum: ['area', 'bar'],
		},
		className: {
			description: 'Extra classes on the root element.',
			type: 'string',
		},
	},
};

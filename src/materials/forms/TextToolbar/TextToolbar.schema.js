import { iconSchema } from '@/materials/basics/Icon/Icon.schema';

export const textToolbarSchema = {
	title: 'TextToolbar',
	type: 'object',
	additionalProperties: false,
	required: ['isLinkOpen', 'onLinkOpenChange', 'onChange'],
	properties: {
		items: {
			description: 'The tools the field adds, in order.',
			type: 'array',
			items: {
				type: 'object',
				additionalProperties: false,
				required: ['value', 'onClick'],
				properties: {
					value: {
						description: 'The name of the tool, shown as its text.',
						type: 'string',
					},
					icon: {
						...iconSchema.properties.name,
						description: 'An icon before the text (\'plus\' for a tool that puts something in).',
					},
					isPressed: {
						description: 'Whether the tool is switched on now, for a tool that switches ("Lijst" while the cursor is in a list). Leave it out for a tool that does something once.',
						type: 'boolean',
					},
					position: {
						description: 'Where the tool stands: before bold, italic and the link (\'start\') or after them, behind a thin line (\'end\'). Defaults to \'end\'.',
						enum: ['start', 'end'],
					},
					onClick: {
						description: 'Called when the tool is pressed. The selection stays in the text.',
						kind: 'function',
					},
				},
			},
		},
		isLinkOpen: {
			description: 'Whether the fields of a link are open. The field keeps track of it, so it can open them from somewhere else too (a "/" menu).',
			type: 'boolean',
		},
		onLinkOpenChange: {
			description: 'Called with whether the fields of a link open or close.',
			kind: 'function',
		},
		onChange: {
			description: 'Called after bold, italic or a link changed the text, so the field reads its HTML back.',
			kind: 'function',
		},
		linkPattern: {
			description: 'The addresses a link may have, the same rule the field cleans its HTML with, so "Toevoegen" never puts in a link the field would drop. Defaults to LINK_ADDRESS_PATTERN.',
			kind: 'regexp',
		},
		linkPlaceholder: {
			description: 'The grey example in "Adres", which shows what kind of address a link may have. Defaults to "https://… of /agenda": a web page or a page of this site.',
			type: 'string',
		},
		variant: {
			description: '\'dark\': a dark bar of its own, which stands apart over or above the text. \'plain\': only the tools, grey, in a row of tools its field or the field\'s consumer draws (the bottom row of a mail in "Berichten", the bar on a phone\'s keyboard). Defaults to \'dark\'.',
			enum: ['dark', 'plain'],
		},
	},
};

import { mediaSchema } from '@/materials/basics/Media/Media.schema';

export const richTextFieldSchema = {
	title: 'RichTextField',
	type: 'object',
	additionalProperties: false,
	required: ['value', 'onValueChange', 'ariaLabel'],
	properties: {
		value: {
			description: 'The text as simple HTML (`<p>`, `<br>`, `<strong>`, `<em>`, `<a>`), each token as its text.',
			type: 'string',
		},
		onValueChange: {
			description: 'Called with the cleaned HTML after every change; empty when no text is left.',
			kind: 'function',
		},
		ariaLabel: {
			description: 'The name a screen reader reads out for the text ("Afsluiting").',
			type: 'string',
		},
		tokens: {
			description: 'The stand-ins the text may hold, each with a tool at the start of the bar that puts it in.',
			type: 'array',
			items: {
				type: 'object',
				additionalProperties: false,
				required: ['value', 'text'],
				properties: {
					value: {
						description: 'The text of its chip in the field, and of its tool ("Naam").',
						type: 'string',
					},
					text: {
						description: 'What it stands for in the stored HTML ("{name}").',
						type: 'string',
					},
				},
			},
		},
		placeholder: {
			description: 'The grey text shown while nothing is typed ("Schrijf een antwoord aan Anouk").',
			type: 'string',
		},
		variant: {
			description: '\'field\': the text with its own bar, from the tablet up in a box with the bar inside, on a phone flat under it. \'plain\': only the text, without a box, inside a box its consumer draws; the bar stands just above words while they are selected, on a phone on the keyboard. Defaults to \'field\'.',
			enum: ['field', 'plain'],
		},
		barTarget: {
			description: 'Where the bar of a plain text stands, always, without "Klaar": an element in a row of tools its consumer draws (the bottom row of a mail in "Berichten"); null while that element is not there yet. Defaults to none: the bar stands as the variant says.',
			anyOf: [
				{
					kind: 'element',
				},
				{
					type: 'null',
				},
			],
		},
		isReadOnly: {
			description: 'Shows the text and its chips without a bar and without typing, on a filled surface, for someone who may only read it. Defaults to false.',
			type: 'boolean',
		},
		media: {
			...mediaSchema,
			description: 'A picture that always stands under the text, inside the field, and that nobody can change or take out, such as the banner under a closing; its caption says so, after a lock. Its width and shape come from its className, the consumer\'s class for that picture.',
		},
	},
};

export const titleSchema = {
	title: 'Title',
	type: 'object',
	additionalProperties: false,
	properties: {
		value: {
			description: 'The editor\'s text. May contain a little HTML, such as an `<em>` or a `<br>`, which Title cleans. Use this or text.',
			type: 'string',
		},
		text: {
			description: 'Plain text, shown exactly as typed, for text from outside the team such as a mail subject or a member\'s name. Use this or value.',
			type: 'string',
		},
		size: {
			description: 'How big it looks: \'jumbo\' (a single big word, such as Thank you), \'display\' (the largest title, once per page), \'headline\' (as large as 1 but heavy: the name or greeting a dashboard page opens with, or the big word of a dark block), then 1 (section titles) to 4 (item titles and names), \'part\' (as large as 4 but semibold: the heading of a part of a dashboard page that stands over cream cards or a row of cards, such as "Je status" or "Op de planning"), \'card\' (the heading in the head of a card, such as "Komend" or "Programma": in the size of running text and semibold, on every screen), \'section\' (the small heading of a part of a dashboard page drawn without cards: in grey capitals on a phone, in the size of running text and semibold from the tablet up), \'caption\' (the small title over a group of fields or choices) and \'caption-caps\' (the same size in grey capitals, over a list or a group of options in a panel or a dialog). Defaults to 2.\n\nHow big a title looks (see TitleProps).',
			enum: [
				'jumbo',
				'display',
				'headline',
				1,
				2,
				3,
				4,
				'part',
				'card',
				'section',
				'caption',
				'caption-caps',
			],
		},
		element: {
			description: 'The HTML element. Defaults to the heading that matches the size (size 3 gives an `<h3>`, display, headline and jumbo an `<h1>`, a caption of either kind a `<p>`), so you can make an `<h2>` look like an h4, or give a `<p>` the look of a heading.',
			anyOf: [
				{
					type: 'string',
				},
				{
					kind: 'component',
				},
			],
		},
		id: {
			description: 'The element\'s id, for an anchor or an aria-labelledby.',
			type: 'string',
		},
		className: {
			description: 'Extra class names on the root element, for the consumer\'s own styling.',
			type: 'string',
		},
	},
};

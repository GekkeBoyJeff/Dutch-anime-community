export const columnsSchema = {
	title: 'Columns',
	type: 'object',
	additionalProperties: false,
	properties: {
		children: {
			description: 'The `<Column>` cells in this row.',
			kind: 'node',
		},
		scroll: {
			description: 'Makes the row one line of cells that scrolls sideways on a phone (and a tablet), with the next cell peeking in at the edge of the section, e.g. `{ default: 74, tablet: 39 }` for a row of photos. Leave it out for the grid.\n\nHow wide each cell is while the row scrolls sideways, as a percentage of the row: on a phone (`default`) and, when given, on a tablet. From the first width without a value up, the row is the normal grid again.',
			type: 'object',
			additionalProperties: false,
			required: ['default'],
			properties: {
				default: {
					description: 'The width of each cell on a phone, in percent of the row.',
					type: 'number',
				},
				tablet: {
					description: 'The width of each cell on a tablet, in percent of the row. Leave it out to show the grid from a tablet up.',
					type: 'number',
				},
			},
		},
		label: {
			description: 'The name of a scrolling row for screen readers. With it the row takes keyboard focus, so the arrow keys scroll it; give it when the cells hold nothing to tab to.',
			type: 'string',
		},
		className: {
			description: 'Extra class names on the root element, for the consumer\'s own styling.',
			type: 'string',
		},
	},
};

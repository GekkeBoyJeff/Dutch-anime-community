import { avatarSchema } from '@/materials/basics/Avatar/Avatar.schema';
import { iconSchema } from '@/materials/basics/Icon/Icon.schema';
import { letterMarkSchema } from '@/materials/basics/LetterMark/LetterMark.schema';
import { tagSchema } from '@/materials/basics/Tag/Tag.schema';
import { menuSchema } from '@/materials/components/Menu/Menu.schema';

const dataTableItemSchema = {
	type: 'object',
	additionalProperties: false,
	required: ['id', 'cells'],
	properties: {
		id: {
			description: 'A key that stays the same for this item.',
			anyOf: [
				{
					type: 'string',
				},
				{
					type: 'number',
				},
			],
		},
		cells: {
			description: 'The cells, one per column in the same order; undefined leaves that cell empty.',
			type: 'array',
			items: {
				description: 'One cell, as data: what kind it is decides how it looks, the same on every page.',
				anyOf: [
					{
						description: 'The name of the item, as a link: the whole row opens it.',
						type: 'object',
						additionalProperties: false,
						required: ['kind', 'value'],
						properties: {
							kind: {
								enum: ['title'],
							},
							value: {
								description: 'The name: \'Contact\'.',
								type: 'string',
							},
							url: {
								description: 'Where the row leads. Defaults to none: the name is plain text, as in the summary row.',
								type: 'string',
							},
							sub: {
								description: 'A line under the name: \'@name_surname\'.',
								type: 'string',
							},
							summary: {
								description: 'The line under the name below the tablet width, in place of the sub, standing in for the detail columns: \'Nieuws · 3 dec\'.',
								type: 'string',
							},
							summaryHighlight: {
								description: 'A second line under the summary below the tablet width, in the text colour, for what matters most in the row: \'Zomer 2027 · 12 – 13 juni\'.',
								type: 'string',
							},
							icon: {
								...iconSchema.properties.name,
								description: 'An icon in a square before the name, from the tablet width up.',
							},
							avatar: {
								...avatarSchema,
								description: 'A face before the name.',
							},
							letterMark: {
								...letterMarkSchema,
								description: 'For a con: its logo, or its short name (\'DCC\') in a square of its colour, before the name; the table sets its size.',
							},
						},
					},
					{
						description: 'A line of text: a date, a count, a reason, or an address that opens, such as an e-mail address.',
						type: 'object',
						additionalProperties: false,
						required: ['kind', 'value'],
						properties: {
							kind: {
								enum: ['text'],
							},
							value: {
								description: 'The text: \'3 dec 2026\'.',
								type: 'string',
							},
							url: {
								description: 'Where the text leads, such as \'mailto:\' and an e-mail address: the text is then a text link of its own, above the row\'s link.',
								type: 'string',
							},
							tone: {
								description: 'The colour of the text: quiet is the secondary colour, for what matters less (\'Twee weken geleden\'). Defaults to the text colour.',
								enum: ['quiet'],
							},
							sub: {
								description: 'A line under the text in the secondary colour: \'sinds 2023\' under \'9 edities\'.',
								type: 'string',
							},
						},
					},
					{
						description: 'A status or a rank as a Tag pill.',
						type: 'object',
						additionalProperties: false,
						required: ['kind', 'value'],
						properties: {
							kind: {
								enum: ['tag'],
							},
							value: {
								description: 'The words on the tag: \'Live\'.',
								type: 'string',
							},
							tone: {
								...tagSchema.properties.tone,
								description: 'The colour of the tag (see Tag). Defaults to default.',
							},
						},
					},
					{
						description: 'A few tags side by side, such as what DAC does at a con: \'Stand\' and \'Events\'.',
						type: 'object',
						additionalProperties: false,
						required: ['kind', 'items'],
						properties: {
							kind: {
								enum: ['tags'],
							},
							items: {
								description: 'The tags, in order; each its words, its colour and its icon (see Tag).',
								type: 'array',
								items: tagSchema,
							},
						},
					},
					{
						description: 'One person: their face and their name.',
						type: 'object',
						additionalProperties: false,
						required: ['kind', 'name', 'avatar'],
						properties: {
							kind: {
								enum: ['person'],
							},
							name: {
								description: 'The name: \'Name Surname\'.',
								type: 'string',
							},
							avatar: {
								...avatarSchema,
								description: 'Their face (see Avatar).',
							},
						},
					},
				],
			},
		},
		actions: {
			description: 'The ⋯ menu at the end of the row (\'Verwijderen\').',
			type: 'array',
			items: menuSchema.properties.items.items,
		},
	},
};

export const dataTableSchema = {
	title: 'DataTable',
	type: 'object',
	additionalProperties: false,
	required: ['columns', 'items'],
	properties: {
		columns: {
			description: 'The columns, in order.',
			type: 'array',
			items: {
				type: 'object',
				additionalProperties: false,
				required: ['heading'],
				properties: {
					heading: {
						description: 'The text in the header row: \'Naam\'.',
						type: 'string',
					},
					isDetail: {
						description: 'Hidden below the tablet width, where the name\'s summary line stands in for it. Defaults to false.',
						type: 'boolean',
					},
					isNowrap: {
						description: 'Keeps the text on one line, such as a date with a time. Defaults to false.',
						type: 'boolean',
					},
				},
			},
		},
		items: {
			description: 'The rows, in order; with `pages`, all of them, of which the table shows one page.',
			type: 'array',
			items: dataTableItemSchema,
		},
		summaryRow: {
			...dataTableItemSchema,
			description: 'A row above the rows that is never sorted with them, such as an average or a total; its title cell has no url.',
		},
		sort: {
			description: 'The column the rows are sorted by, and which way, marked in its heading: ascending is A to Z, the lowest number or the earliest date first. The page sorts `items` itself.',
			type: 'object',
			additionalProperties: false,
			required: ['column', 'direction'],
			properties: {
				column: {
					description: 'The column\'s place in `columns`, from 0.',
					type: 'number',
				},
				direction: {
					enum: ['ascending', 'descending'],
				},
			},
		},
		onSortChange: {
			description: 'Makes every heading a button that sorts by its column, and is called with the new sort: the same column turns the other way, another column starts ascending. Defaults to none: the headings are plain text.',
			kind: 'function',
		},
		pages: {
			description: 'Shows the rows a page at a time, with the line "1 – 10 van 23 edities" and ‹ and › under the table; the summary row stays above every page. Defaults to none: every row shows.',
			type: 'object',
			additionalProperties: false,
			required: ['page', 'pageSize', 'itemName', 'onPageChange'],
			properties: {
				page: {
					description: 'The page that shows, from 1.',
					type: 'number',
				},
				pageSize: {
					description: 'How many rows one page holds.',
					type: 'number',
				},
				itemName: {
					description: 'What the rows are, in the plural, for the line under the table: \'edities\' in "1 – 9 van 9 edities".',
					type: 'string',
				},
				onPageChange: {
					description: 'Called with the page to show, when ‹ or › is pressed.',
					kind: 'function',
				},
			},
		},
		trailingIcon: {
			...iconSchema.properties.name,
			description: 'An icon at the end of every row whose title links, such as \'chevron-right\', to say that the row opens. Defaults to none.',
		},
		phoneLook: {
			description: 'How the rows look below the tablet width: \'lines\', with a line between them, or \'cards\', each a cream card of its own, for a short list of things to open, such as the conventions.',
			enum: ['lines', 'cards'],
		},
	},
};

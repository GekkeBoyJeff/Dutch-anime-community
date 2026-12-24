import { buttonSchema } from '@/materials/basics/Button/Button.schema';
import { menuFeaturedSchema } from '@/materials/components/MenuFeatured/MenuFeatured.schema';

export const menuPanelSchema = {
	title: 'MenuPanel',
	type: 'object',
	additionalProperties: false,
	required: ['id', 'open', 'onClose', 'items'],
	properties: {
		id: {
			description: 'The id of the menu, for the aria-controls of the button that opens it.',
			type: 'string',
		},
		open: {
			description: 'Whether the menu is open. The parent keeps track of it; when it turns false, the menu folds away and then goes.',
			type: 'boolean',
		},
		onClose: {
			description: 'Called when the menu should close: on Escape, on a link to the page you are on, and when another page comes in.',
			kind: 'function',
		},
		items: {
			description: 'The rows, in order.',
			type: 'array',
			items: {
				type: 'object',
				additionalProperties: false,
				required: ['value', 'url'],
				properties: {
					value: {
						description: 'The page name, e.g. "Agenda".',
						type: 'string',
					},
					text: {
						description: 'One line under the name, e.g. "Meetups, online avonden en de cons".',
						type: 'string',
					},
					url: {
						description: 'Where the page is. A row with a group is a page too: its name goes there.',
						type: 'string',
					},
					menu: {
						description: 'The pages under this one: in place under its row, or in the second column on a tablet (the layout \'columns\'). Defaults to none: the row is a plain link.\n\nThe pages under a row of the menu, and a highlighted block beside them.',
						type: 'object',
						additionalProperties: false,
						required: ['items'],
						properties: {
							items: {
								description: 'The pages, in order.',
								type: 'array',
								items: {
									type: 'object',
									additionalProperties: false,
									required: ['value', 'url'],
									properties: {
										value: {
											description: 'The page name, e.g. "Regels en veiligheid".',
											type: 'string',
										},
										text: {
											description: 'One line under the name, e.g. "De huisregels en hoe je iets meldt".',
											type: 'string',
										},
										url: {
											description: 'Where the link goes.',
											type: 'string',
										},
										count: {
											description: 'How many things wait on the page, as a number at the end of its row.',
											type: 'number',
										},
										isActive: {
											description: 'Whether the visitor is on this page or on a page under it: the link is marked and read out as the current page. Defaults to false.',
											type: 'boolean',
										},
									},
								},
							},
							featured: {
								...menuFeaturedSchema,
								description: 'The highlighted block beside the pages, in the second column on a tablet (the layout \'columns\').',
							},
						},
					},
					isActive: {
						description: 'Whether this row is the current one. A plain row is then marked and read out as the current page; a group\'s row only while you are on the group\'s own address. Defaults to false.',
						type: 'boolean',
					},
					hasNews: {
						description: 'Whether something new waits under this row: a red dot at its end, read out as "nieuws". Defaults to false.',
						type: 'boolean',
					},
				},
			},
		},
		actions: {
			description: 'The buttons at the foot, e.g. "Inloggen".',
			type: 'array',
			items: buttonSchema,
		},
		layout: {
			description: 'Where a group\'s pages show on a tablet: in a second column beside the rows (\'columns\'), or unfolding under their row, as on a phone (\'list\'). Defaults to \'columns\'.',
			enum: ['columns', 'list'],
		},
	},
};

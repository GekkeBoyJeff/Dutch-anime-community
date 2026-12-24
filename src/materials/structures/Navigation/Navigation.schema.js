import { menuPanelSchema } from '@/materials/components/MenuPanel/MenuPanel.schema';

const navLinkSchema = {
	type: 'object',
	additionalProperties: false,
	required: ['value', 'url'],
	properties: {
		value: {
			description: 'The link text, e.g. "Naar de agenda".',
			type: 'string',
		},
		url: {
			description: 'Where the link goes.',
			type: 'string',
		},
	},
};

export const navigationSchema = {
	title: 'Navigation',
	type: 'object',
	additionalProperties: false,
	required: ['brand'],
	properties: {
		brand: {
			description: 'The logo and name on the left.\n\nThe logo and name on the left of the bar. Both link to the home page.',
			type: 'object',
			additionalProperties: false,
			required: ['title', 'src'],
			properties: {
				title: {
					description: 'The name next to the logo, on two lines.',
					type: 'string',
				},
				src: {
					description: 'The address of the logo image.',
					type: 'string',
				},
			},
		},
		items: {
			description: 'The pages in the bar, in order: a page with a menu opens it from the bar on the desktop. On a phone and a tablet they are the rows of the menu.',
			type: 'array',
			items: menuPanelSchema.properties.items.items,
		},
		login: {
			...navLinkSchema,
			description: 'The sign-in link: on the desktop beside the buttons, in the phone and tablet menu at the foot.\n\nA link: its text and where it goes.',
		},
		dashboard: {
			...navLinkSchema,
			description: 'The link in the place of the sign-in link for whoever is signed in, e.g. "Dashboard".\n\nA link: its text and where it goes.',
		},
		support: {
			...navLinkSchema,
			description: 'The outline button beside the main one, e.g. "Steun DAC"; on a phone it moves to the foot of the menu. Defaults to none.\n\nA link: its text and where it goes.',
		},
		action: {
			...navLinkSchema,
			description: 'The main button, e.g. "Word lid".\n\nA link: its text and where it goes.',
		},
	},
};

import { actionsSchema } from '@/materials/basics/Actions/Actions.schema';
import { iconSchema } from '@/materials/basics/Icon/Icon.schema';

const footerLinkSchema = {
	type: 'object',
	additionalProperties: false,
	required: ['value', 'url'],
	properties: {
		value: {
			description: 'The link text.',
			type: 'string',
		},
		url: {
			description: 'Where the link goes.',
			type: 'string',
		},
	},
};

export const footerSchema = {
	title: 'Footer',
	type: 'object',
	additionalProperties: false,
	required: ['brand'],
	properties: {
		brand: {
			description: 'The logo and name at the top.\n\nThe logo and name at the top of the footer.',
			type: 'object',
			additionalProperties: false,
			required: ['title', 'src'],
			properties: {
				title: {
					description: 'The name beside the logo. It is also used in the copyright line.',
					type: 'string',
				},
				src: {
					description: 'The address of the logo image.',
					type: 'string',
				},
			},
		},
		actions: {
			description: 'Buttons beside the name, e.g. "Steun DAC".',
			type: 'array',
			items: actionsSchema.properties.actions.items,
		},
		about: {
			description: 'One sentence about DAC above the social buttons.',
			type: 'string',
		},
		socials: {
			description: 'Round buttons to social networks.',
			type: 'array',
			items: {
				type: 'object',
				additionalProperties: false,
				required: ['value', 'url', 'icon'],
				properties: {
					value: {
						description: 'The name of the network, e.g. "Instagram". A screen reader reads it out instead of the icon.',
						type: 'string',
					},
					url: {
						description: 'Where the button goes. It opens in a new tab.',
						type: 'string',
					},
					icon: {
						...iconSchema.properties.name,
						description: 'The icon on the button.',
					},
				},
			},
		},
		navColumns: {
			description: 'Groups of links, e.g. "Meedoen" and "DAC": four in a row from the tablet width up, two by two on a phone.',
			type: 'array',
			items: {
				type: 'object',
				additionalProperties: false,
				required: ['title', 'links'],
				properties: {
					title: {
						description: 'The heading above the links.',
						type: 'string',
					},
					links: {
						description: 'The links in the group, in order.',
						type: 'array',
						items: footerLinkSchema,
					},
				},
			},
		},
		legalLinks: {
			description: 'Small links in the bottom line beside the copyright, e.g. "Cookies".',
			type: 'array',
			items: footerLinkSchema,
		},
		className: {
			description: 'Extra class names on the root element, for the consumer\'s own styling.',
			type: 'string',
		},
	},
};

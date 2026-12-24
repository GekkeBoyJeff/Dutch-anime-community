import { buttonSchema } from '@/materials/basics/Button/Button.schema';
import { sectionHeadSchema } from '@/materials/components/SectionHead/SectionHead.schema';

export const cardSchema = {
	title: 'Card',
	type: 'object',
	additionalProperties: false,
	properties: {
		variant: {
			description: 'The surface. Leave it out for the standard card, on the colorset\'s background with a thin line around it and the colorset\'s card shadow; \'outline\' is only a thin line around it, with no fill or shadow of its own; \'filled\' fills it with the colorset\'s card colour (cream on white), with no line or shadow, for a part that stands apart from the cards around it (a preview, a sign-up, the end of a list); \'inset\' puts the head above the surface instead of in it, its title semibold, and fills the surface with the colorset\'s card colour, with a thin line around it; \'plain\' has no surface at all, for a page that is drawn without cards: a small heading, in grey capitals on a phone, over what it holds.\n\nThe surfaces a card can have (see CardProps).',
			enum: ['outline', 'filled', 'inset', 'plain'],
		},
		title: {
			description: 'The title in the head, an h2.',
			type: 'string',
		},
		note: {
			description: 'A short grey note on the right of the head, beside the title ("In een ronde", "34 rondes").',
			type: 'string',
		},
		link: {
			...sectionHeadSchema.properties.link,
			description: 'A text link with an arrow on the right of the head, to where the card\'s subject continues ("Agenda"). A card has a link or an action, not both.',
		},
		action: {
			...buttonSchema,
			description: 'One button on the right of the head ("Exporteren"). Card draws it as an outline button: small with a word, round with only an icon, which then needs an ariaLabel; the filled and the plain card as a text button, the plain one as a strong one when the action asks for \'text-strong\' (adding one more, "Contact toevoegen"). A card has a link or an action, not both.',
		},
		ariaLabel: {
			description: 'The name a screen reader reads for the card. Defaults to its title; a card whose heading sits in what it holds passes that heading\'s text.',
			type: 'string',
		},
		children: {
			description: 'What the card holds under its head.',
			kind: 'node',
		},
		className: {
			description: 'Extra class names on the root element, for the consumer\'s own styling.',
			type: 'string',
		},
	},
};

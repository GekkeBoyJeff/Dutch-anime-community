import { interactiveSchema } from '@/materials/basics/Interactive/Interactive.schema';

// A Button takes what Interactive takes (InteractiveProps), but no content of its own and no ref.
const { children, ref, ...clickableProperties } = interactiveSchema.properties;

export const buttonSchema = {
	title: 'Button',
	type: 'object',
	additionalProperties: false,
	takesHtmlAttributes: 'HTMLAttributes',
	properties: {
		...clickableProperties,
		variant: {
			description: 'How the button looks (see ButtonVariant). Defaults to primary.\n\nHow a button looks: primary: the one main action on a screen, in the colorset\'s action colour (yellow; dark on the yellow \'primary\' colorset). secondary: a quieter action, a white control. tertiary: a firm action without the yellow, filled in the colour of the text with the surface\'s colour as its words: dark on a light surface, light on a dark one ("Kaart tonen"). outline: only a line, for an action next to a more important one. outline-danger: the same line with red words, for a way out next to a more important action that throws something away ("Niet opslaan"). outline-on-photo: a light line, only on top of a photo, beside a primary button. discord: sign in with Discord, the one place Discord\'s own colour is used. danger: an action that removes something for good. dashed: only a dashed line, for adding one more of something at the end of a list (a card, a line, a question). text: only its words, in the quieter text colour, small and without lifting, for a quiet action in a dense panel ("Inklappen"). It takes no size. text-danger: the same in red, for a quiet action that takes something away ("Weghalen"). text-strong: only its words, in the colour of the text and semibold, for adding one more at the end of a list in a dense panel ("Regel", "Contact toevoegen"). It takes no size. text-underline: only its words, underlined, in the quieter text colour and at the size of the line it stands in, for clearing or putting back what is chosen ("Wissen", "Terugzetten"). It takes no size.',
			enum: [
				'primary',
				'secondary',
				'tertiary',
				'outline',
				'outline-danger',
				'outline-on-photo',
				'discord',
				'danger',
				'dashed',
				'text',
				'text-danger',
				'text-strong',
				'text-underline',
			],
		},
		size: {
			description: 'How tall the button is (see ButtonSize). Defaults to the frame\'s size (useButtonDefaults), else default.\n\nHow tall a button is: default: 52 high, everywhere on the site. small: 46 high (an icon on its own 40), for a smaller spot of the site, such as the footer or a sign-in card, and every button with words in the dashboard (useButtonDefaults). compact: 36 high with small type and square corners, without lifting: for a narrow panel full of fields, such as the page editor\'s. Keyboard focus looks like the pointer on it.',
			enum: ['default', 'small', 'compact'],
		},
		iconPosition: {
			description: 'Where the icon goes: start (before the text, as on a back button) or end. Defaults to the frame\'s side (useButtonDefaults), else end. Name it only where a button differs from its frame. A button with an icon and no `value` becomes a round icon button, which then needs an ariaLabel.',
			enum: ['start', 'end'],
		},
		isWide: {
			description: 'Stretches the button to the full width of its container. Defaults to false.',
			type: 'boolean',
		},
	},
};

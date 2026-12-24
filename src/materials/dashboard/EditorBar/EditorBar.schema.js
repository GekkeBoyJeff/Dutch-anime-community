import { buttonSchema } from '@/materials/basics/Button/Button.schema';
import { interactiveSchema } from '@/materials/basics/Interactive/Interactive.schema';
import { tagSchema } from '@/materials/basics/Tag/Tag.schema';
import { menuSchema } from '@/materials/components/Menu/Menu.schema';

export const editorBarSchema = {
	title: 'EditorBar',
	type: 'object',
	additionalProperties: false,
	required: ['backUrl', 'backLabel', 'title', 'status', 'actions'],
	properties: {
		backUrl: {
			description: 'Where the arrow back leads.',
			type: 'string',
		},
		backLabel: {
			description: 'What that is called for a screen reader: \'Terug naar de pagina’s\'.',
			type: 'string',
		},
		title: {
			description: 'The name of what is edited: \'Over DAC\'.',
			type: 'string',
		},
		status: {
			description: 'Where it stands: \'Concept · opgeslagen 14:02\'.',
			type: 'string',
		},
		tag: {
			...tagSchema,
			description: 'Stands in place of the status when something asks for attention ("Wacht op jou", "1 regel klopt niet meer").',
		},
		tools: {
			description: 'Round buttons before the next steps.',
			type: 'array',
			items: {
				type: 'object',
				additionalProperties: false,
				properties: {
					url: interactiveSchema.properties.url,
					target: interactiveSchema.properties.target,
					download: interactiveSchema.properties.download,
					isSponsored: interactiveSchema.properties.isSponsored,
					isScrollKept: interactiveSchema.properties.isScrollKept,
					type: interactiveSchema.properties.type,
					disabled: interactiveSchema.properties.disabled,
					isPending: interactiveSchema.properties.isPending,
					icon: interactiveSchema.properties.icon,
					value: interactiveSchema.properties.value,
					ariaLabel: interactiveSchema.properties.ariaLabel,
					ariaExpanded: interactiveSchema.properties.ariaExpanded,
					ariaCurrent: interactiveSchema.properties.ariaCurrent,
					ariaPressed: interactiveSchema.properties.ariaPressed,
					onClick: interactiveSchema.properties.onClick,
					className: interactiveSchema.properties.className,
					variant: buttonSchema.properties.variant,
					size: buttonSchema.properties.size,
					iconPosition: buttonSchema.properties.iconPosition,
					isWide: buttonSchema.properties.isWide,
					isDesktopOnly: {
						description: 'Leaves it out below the width of a computer, where there is no room or the screen has it elsewhere. Defaults to false.',
						type: 'boolean',
					},
				},
			},
		},
		menuItems: {
			description: 'A ⋯ menu below the width of a computer, for what the editor has elsewhere on a wider screen.',
			type: 'array',
			items: menuSchema.properties.items.items,
		},
		actions: {
			description: 'The next steps, last the main one.',
			type: 'array',
			items: buttonSchema,
		},
		children: {
			description: 'What stands in the middle, such as the screen a page is looked at on.',
			kind: 'node',
		},
	},
};

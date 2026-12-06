import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Menu from './Menu';

const meta: Meta<typeof Menu> = {
	title: 'Components/Menu',
	component: Menu,
	parameters: {
		docs: {
			description: {
				component:
					'The ⋯ menu with the actions on a row, the last one red when it removes something, each with the key that does the same on the right when there is one. With a `value` it is a choice, the picked item with a tick. With `isAtPointer` it opens from its top-left corner, like the menu of a right-click.',
			},
			// An open menu floats over the page, so each story gets its own frame on the docs page.
			story: {
				inline: false,
				iframeHeight: 240,
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof Menu>;

export const Default: Story = {
	args: {
		open: true,
		items: [
			{
				label: 'Aanpassen',
				icon: 'edit',
				url: '/dashboard/evenementen/plannen/?id=1',
			},
			{
				label: 'Dupliceren',
				icon: 'copy',
				shortcut: '⌘D',
				url: '/dashboard/evenementen/plannen/?kopie=1',
			},
			{
				label: 'Verwijderen',
				icon: 'trash',
				isDanger: true,
				shortcut: '⌫',
			},
		],
	},
};

export const Choice: Story = {
	args: {
		open: true,
		value: 'Lezen',
		items: [
			{ label: 'Bewerken' },
			{ label: 'Lezen' },
			{ label: 'Geen toegang' },
		],
	},
};

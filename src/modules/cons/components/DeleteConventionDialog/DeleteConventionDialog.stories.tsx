// Storybook stories for DeleteConventionDialog: removing a convention with two editions and three contacts, which says
// what stays and what goes, each beside an icon in the colour of staying or going, and waits for its name to be typed
// (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { LOADED_CONVENTION } from '@/modules/cons/components/ConventionOverview/ConventionOverview.stories';

import DeleteConventionDialog from './DeleteConventionDialog';

const meta: Meta<typeof DeleteConventionDialog> = {
	title: 'Dashboard/Cons/DeleteConventionDialog',
	component: DeleteConventionDialog,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'Removing a convention: its editions stay under Evenementen and the mail in Berichten (a green icon); its contacts (counted), what was agreed, Informatie and its documents go (a red icon). Each point is one sentence that starts in bold. Typing its name unlocks "Verwijderen".',
			},
			story: {
				inline: false,
				height: '44rem',
			},
		},
	},
	args: {
		convention: LOADED_CONVENTION,
		isPending: false,
		onClose: fn(),
		onConfirm: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof DeleteConventionDialog>;

export const Default: Story = {};

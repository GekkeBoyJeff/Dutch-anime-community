// Storybook stories for AddBlockDialog: "Blok toevoegen" open for a place under "Tekst met beeld", with every kind of
// block per group and no block chosen yet (Default). Choosing one shows it in a frame of /voorbeeld/, which Storybook
// does not serve, so in Storybook that frame does not show the block.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import AddBlockDialog from './AddBlockDialog';

const meta: Meta<typeof AddBlockDialog> = {
	title: 'Dashboard/Content/AddBlockDialog',
	component: AddBlockDialog,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: '"Blok toevoegen": every kind of block the editor knows, per group, with a search on its name, and the chosen block beside them as it will look on the site.',
			},
			story: {
				inline: false,
				height: '48rem',
			},
		},
	},
	args: {
		open: true,
		placeLabel: 'onder Tekst met beeld',
		onAdd: fn(),
		onClose: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof AddBlockDialog>;

export const Default: Story = {};

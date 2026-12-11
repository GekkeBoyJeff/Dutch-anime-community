// Storybook stories for DeleteAccount: the row "Account verwijderen", which opens the dialog that lists what goes and
// what stays before you type VERWIJDEREN (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import DeleteAccount from './DeleteAccount';

const meta: Meta<typeof DeleteAccount> = {
	title: 'Dashboard/Me/DeleteAccount',
	component: DeleteAccount,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: '"Account verwijderen" on "Jij › Gegevens": the row, and the dialog it opens, which says what goes and what stays (warns, notes and bans, on the Discord ID only). The button stays off until VERWIJDEREN is typed; the page deletes the account.',
			},
			story: {
				inline: false,
				height: '44rem',
			},
		},
	},
	args: {
		isDeleting: false,
		onConfirm: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof DeleteAccount>;

export const Default: Story = {};

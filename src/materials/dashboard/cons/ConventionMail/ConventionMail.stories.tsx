// Storybook stories for ConventionMail: the tab "Mail" of a convention with its domain, two mails in a mailbox the
// signed-in member holds and one in a mailbox they do not (Default). Mock Service Worker answers "Adres".

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { LOADED_CONVENTION } from '@/materials/dashboard/cons/ConventionOverview/ConventionOverview.stories';

import ConventionMail from './ConventionMail';

const meta: Meta<typeof ConventionMail> = {
	title: 'Dashboard/Cons/ConventionMail',
	component: ConventionMail,
	parameters: {
		layout: 'padded',
		msw: [
			http.post('*/rest/v1/rpc/set_convention_mail_addresses', () => new HttpResponse(null, { status: 204 })),
		],
		docs: {
			description: {
				component: 'The tab "Mail" of a convention: a band with the addresses and domains whose mail belongs to the con and "Adres" to change them, and under it the mail from those addresses and from its contacts in DAC\'s mailboxes, a row each, newest first. Only who may change Cons has the tab; a mail opens in Berichten › Mail for whoever may read its mailbox, and anyone else sees its subject without the text.',
			},
			story: {
				inline: false,
				height: '36rem',
			},
		},
	},
	args: {
		convention: LOADED_CONVENTION,
	},
};

export default meta;

type Story = StoryObj<typeof ConventionMail>;

export const Default: Story = {};

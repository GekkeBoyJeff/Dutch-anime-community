import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';
import { fn } from 'storybook/test';

import MessageComposer from './MessageComposer';

// What "Versturen" sends: the files into their bucket, then the answer or the new mail, which returns its conversation.
const SEND = [
	http.post('*/storage/v1/object/mail-answer-files/*', () => HttpResponse.json({ Key: 'mail-answer-files/1/file' })),
	http.post('*/rest/v1/rpc/reply_to_message', () => new HttpResponse(null, { status: 204 })),
	http.post('*/rest/v1/rpc/send_new_mail', () => HttpResponse.json(1)),
];

// DAC's closing, as the closings table gives it.
const EVERYONE_CLOSING = {
	member_id: null,
	body: '<p>Groetjes,<br>{name}<br>Dutch Anime Community<br><a href="https://dutchanimecommunity.nl">dutchanimecommunity.nl</a></p>',
	is_used: true,
};

const meta: Meta<typeof MessageComposer> = {
	title: 'Dashboard/Messages/MessageComposer',
	component: MessageComposer,
	parameters: {
		dashboard: true,
		msw: [
			http.get('*/rest/v1/mail_closings', () => HttpResponse.json([EVERYONE_CLOSING])),
			http.post('*/rest/v1/rpc/list_mailbox_holders', () => HttpResponse.json([])),
			...SEND,
		],
		docs: {
			story: {
				inline: false,
				height: '32rem',
			},
		},
	},
	args: {
		to: [
			{
				address: 'organisatie@example.com',
				name: 'Name Surname',
			},
		],
		addressSections: [
			{
				heading: 'Voorbeeldcon',
				icon: 'building',
				items: [
					{
						address: 'organisatie@example.com',
						name: 'Name Surname',
					},
					{
						address: 'planning@example.com',
						name: 'Planning',
					},
				],
			},
		],
		target: {
			kind: 'conversation',
			id: 1,
		},
	},
};

export default meta;

type Story = StoryObj<typeof MessageComposer>;

export const Default: Story = {
	args: {
		mailboxAddress: 'contact@example.com',
	},
};

export const OwnClosing: Story = {
	args: {
		to: [{ address: 'naam@example.com' }],
		target: {
			kind: 'form',
			id: 1,
		},
	},
	parameters: {
		msw: [
			http.get('*/rest/v1/mail_closings', () => HttpResponse.json([
				EVERYONE_CLOSING,
				{
					member_id: 1,
					body: '<p>Liefs,<br>{name}<br><em>Dutch Anime Community</em></p>',
					is_used: true,
				},
			])),
			http.post('*/rest/v1/rpc/list_mailbox_holders', () => HttpResponse.json([])),
			...SEND,
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};

export const NewMail: Story = {
	args: {
		variant: 'new',
		to: [],
		mailboxes: [
			{
				id: 1,
				address: 'contact@example.com',
				otherHolders: ['Second Name'],
			},
			{
				id: 2,
				address: 'info@example.com',
				otherHolders: [],
			},
		],
		target: undefined,
		onSent: fn(),
		onClose: fn(),
	},
};

// Storybook stories for MessageList: three messages, one of them new, one open beside the list with the mailbox it came
// in at and an answer of DAC as its newest text, and one without a text from the archive, with its tag.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import MessageList from './MessageList';

const meta: Meta<typeof MessageList> = {
	title: 'Dashboard/MessageList',
	component: MessageList,
	parameters: {
		layout: 'padded',
		column: 4,
		docs: {
			description: {
				component: 'The list of Berichten › Formulieren and Mail: per message who sent it, the mailbox it came in at and the time, the subject, and the start of its newest text, after the writer when that is an answer of DAC. A row opens the message beside the list.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof MessageList>;

export const Default: Story = {
	args: {
		pageUrl: '/dashboard/berichten/',
		selectedId: 2,
		items: [
			{
				id: 1,
				sender: 'Name Surname',
				at: '2026-11-24T10:42:00+01:00',
				title: 'Ik wil graag helpen op de stand',
				preview: 'Hoi! Ik ben op beide dagen van Dutch Comic Con en help graag mee met opbouwen.',
				isNew: true,
			},
			{
				id: 2,
				sender: 'Jaarbeurs Utrecht',
				at: '2026-11-21T16:05:00+01:00',
				title: 'Standplaats Dutch Comic Con winter',
				mailbox: 'cons@',
				preview: 'Dank je, dan zien we jullie op vrijdag om 14:00.',
				previewAuthor: 'Jij',
				isNew: false,
			},
			{
				id: 3,
				sender: 'Name Surname',
				at: '2026-11-17T09:30:00+01:00',
				title: 'Vraag over het lidmaatschap',
				tag: {
					value: 'Archief',
				},
				preview: '',
				isNew: false,
			},
		],
	},
};

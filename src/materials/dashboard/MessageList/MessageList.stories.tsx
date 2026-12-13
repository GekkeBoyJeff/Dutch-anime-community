// Storybook stories for MessageList: three messages, one of them new, one open beside the list, and one from a member
// with a photo; the others show Amelia.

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
				component: 'The list of Berichten › Formulieren and Mail: per message the face and the name of the sender, the time, the subject, the start of the text, and the topic and the mailbox as tags under it. A row opens the message beside the list.',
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
				avatar: {
					src: '/media/demo-avatar.jpg',
				},
				at: '2026-11-24T10:42:00+01:00',
				title: 'Ik wil graag helpen op de stand',
				topic: 'help_mee',
				preview: 'Hoi! Ik ben op beide dagen van Dutch Comic Con en help graag mee met opbouwen.',
				isNew: true,
			},
			{
				id: 2,
				sender: 'Jaarbeurs Utrecht',
				at: '2026-11-21T16:05:00+01:00',
				title: 'Standplaats Dutch Comic Con winter',
				topic: 'cons',
				mailbox: 'cons',
				preview: 'In de bijlage vind je de plattegrond met jullie plek.',
				isNew: false,
			},
			{
				id: 3,
				sender: 'Name Surname',
				at: '2026-11-17T09:30:00+01:00',
				title: 'Vraag over het lidmaatschap',
				topic: null,
				preview: '',
				isNew: false,
			},
		],
	},
};
